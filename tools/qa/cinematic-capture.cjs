/* Offline authoring capture. Use the actual public game and existing QA eye
 * camera, in disposable local browser contexts. Never part of runtime. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto'),{createServer}=require('node:http');
const WIDTH=1920,HEIGHT=1080;
const shots=Object.freeze([
 ['street-dusk','residential-street',17.65],
 ['street-dawn','residential-street',6.65],
 ['market','supermarket',10.5],
 ['entering','apartment-courtyard',15.75],
 ['resume','residential-kitchen',8.25]
].map(Object.freeze));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function verifyCapture(row){
 assert.equal(row.renderMode,'webgl2');assert.equal(row.graphicsContextLost,false);assert.equal(row.quality,'high');
 assert.equal(row.width,WIDTH);assert.equal(row.height,HEIGHT);assert.ok(row.renderer?.calls>0&&row.renderer?.triangles>0,'Empty native scene');
 assert.ok(row.camera?.length===3&&row.camera.every(Number.isFinite),'Invalid eye camera');
 assert.ok(Number.isFinite(row.mean)&&row.mean>2&&Number.isFinite(row.deviation)&&row.deviation>.75,'Blank capture');
 assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);
}
async function run(){
 const {chromium}=require('playwright'),{scenarios}=require('./district-tour.cjs'),{servePublic}=require('./public-http.cjs');
 const root=path.resolve('dist'),out=path.resolve('qa-artifacts/cinematic-capture'),timeout=120000,revision=process.env.GITHUB_SHA;
 assert.match(revision??'',/^[0-9a-f]{40}$/,'Capture requires a pinned checkout');
 await fs.mkdir(out,{recursive:true});const report={schema:1,revision,runId:process.env.GITHUB_RUN_ID??null,viewport:[WIDTH,HEIGHT],quality:'high',renderer:'webgl2',shots:[]};
 const server=createServer(servePublic(root));let browser;
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
  const seeds=await scenarios({includeUtility:false});
  for(const [name,fixture,hour] of shots){
   const seed=seeds.find(s=>s.name===fixture);assert.ok(seed,fixture);const state=structuredClone(seed.state);state.world.time=Math.round(hour*3600);
   const row={name,fixture,site:seed.site,seedPosition:state.player.position,yaw:state.player.yaw,time:state.world.time,errors:[],failed:[]};report.shots.push(row);
   const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage();
   page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)row.failed.push(r.status()+' '+r.url());});page.on('requestfailed',r=>row.failed.push(r.failure()?.errorText+' '+r.url()));
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=high&weather=clear&infected=off',{waitUntil:'domcontentloaded',timeout});
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},state);
    await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());
    await page.waitForFunction(({site,fixture})=>{const d=window.hillviewEnvironmentDiagnostics();if(d.renderMode!=='webgl2'||d.graphicsContextLost||d.renderer.calls<=0||!d.activeSites.some(s=>s.id===site)||!d.shading?.patches)return false;if(fixture==='supermarket')return d.interiors?.marketSlots>=12;if(fixture==='residential-kitchen')return d.interiors?.tableStock>=2&&d.activeSites.find(s=>s.id==='A01')?.extraFurnishings.some(f=>f.asset==='FUR01');if(fixture==='residential-street')return d.town?.placed>=5&&d.town.yardGrass>=180;if(fixture==='apartment-courtyard')return d.activeSites.filter(s=>s.apartment).length===2;return false;},{site:seed.site,fixture},{timeout});
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Paused',null,{timeout});
    // The existing eye-camera diagnostic submits a real scene frame. Read
    // pixels in that same task, before the default framebuffer is cleared.
    const captured=await page.evaluate(async()=>{
     const eye=window.hillviewWildlifeCapture('eye'),canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2');if(!eye?.startsWith('data:image/jpeg;base64,')||!gl||gl.isContextLost())throw Error('Native eye capture unavailable');
     const png=canvas.toDataURL('image/png'),d=window.hillviewEnvironmentDiagnostics(),img=new Image();img.src=png;await img.decode();
     const sample=document.createElement('canvas');sample.width=64;sample.height=36;const g=sample.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,64,36);const p=g.getImageData(0,0,64,36).data;let sum=0,squares=0;for(let i=0;i<p.length;i+=4){const v=.299*p[i]+.587*p[i+1]+.114*p[i+2];sum+=v;squares+=v*v;}const n=p.length/4,mean=sum/n;
     return {png,renderMode:d.renderMode,graphicsContextLost:d.graphicsContextLost,quality:d.presentation.quality,width:img.width,height:img.height,mean,deviation:Math.sqrt(Math.max(0,squares/n-mean*mean)),camera:d.cameraPosition,position:d.position,renderer:d.renderer};
    });
    const {png,...details}=captured;Object.assign(row,details);verifyCapture(row);assert.ok(png.startsWith('data:image/png;base64,'));const bytes=Buffer.from(png.slice('data:image/png;base64,'.length),'base64');assert.ok(bytes.length>0&&bytes.length<=12*1024*1024);row.file=name+'.png';row.sha256=digest(bytes);row.bytes=bytes.length;await fs.writeFile(path.join(out,row.file),bytes);row.pass=true;
   }catch(e){row.error=e.stack??String(e);}finally{await context.close();console.log(JSON.stringify(row));}
  }
  assert.ok(report.shots.length===shots.length&&report.shots.every(s=>s.pass),'Incomplete cinematic capture set');
 }finally{await fs.writeFile(path.join(out,'capture-report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
module.exports={shots,verifyCapture,WIDTH,HEIGHT};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
