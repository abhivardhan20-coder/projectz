/* Playable E01 native workshop before/after capture and host interaction QA.
 * Run: npm run build:public && node tools/qa/workshop-r03-browser.cjs /path/to/baseline-dist
 * Requires Playwright and Chromium. Same seed, camera, graphics profile. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const baseline=process.argv[2],report=[],output='qa-artifacts/workshop-r03';
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{for(const [build,root] of [...(baseline?[['before',path.resolve(baseline)]]:[]),['after',path.resolve('dist')]]){
  const server=createServer(async(req,res)=>{try{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(f)]??'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1}),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
  const result={build,errors,bad};report.push(result);
  try{
   await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&infected=off');
   const s=newGame([181.75,2.5847826086956522,199.55]);s.player.yaw=0;s.world.time=12*3600;result.position=s.player.position;
   await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
   const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});
   assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');result.startMs=Date.now()-start;
   await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.id==='E01'),null,{timeout:35000,polling:250});
   if(build==='after')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().workshop?.rows.filter(r=>r.id.startsWith('E01:')).length===22,null,{timeout:100000,polling:400});
   const frames=await page.evaluate(()=>new Promise(resolve=>{const a=[];let prev=performance.now();function f(t){a.push(t-prev);prev=t;if(a.length===13)resolve(a.slice(1));else requestAnimationFrame(f);}requestAnimationFrame(f);}));
   const v=frames.slice().sort((a,b)=>a-b);result.p50Ms=(v[5]+v[6])/2;result.p95Ms=v.at(-1);result.frames=frames;
   const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');result.renderer=diag.renderer;result.workshop=diag.workshop??null;
   await page.screenshot({path:output+'/E-'+build+'.jpg',type:'jpeg',quality:80,timeout:40000});
   for(const roof of [true,false]){const shot=await page.evaluate(roof=>window.hillviewUtilityCapture('E01',roof),roof);assert.ok(shot?.startsWith('data:image/png;base64,'));await fs.writeFile(output+'/E-'+build+'-'+(roof?'roof-on':'roof-off')+'.png',Buffer.from(shot.split(',')[1],'base64'));}
   if(build==='after'){
    const clickRow=async(label,button)=>{const r=page.locator('#overlay-content .row').filter({has:page.getByText(label,{exact:true})});await r.getByRole('button',{name:button,exact:true}).click({timeout:30000});};
    await page.keyboard.press('KeyR');await clickRow('Cordless drill × 1','Take');
    await clickRow('Cordless drill × 1','Equip');
    await clickRow('Cordless drill × 1','Mechanics');
    await clickRow('Trigger pressed: Off','Turn on');
    await page.locator('#close').click();
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().workshop?.equipped==='tool_drill',null,{timeout:30000});
    await page.screenshot({path:output+'/E-held-drill.jpg',type:'jpeg',quality:80,timeout:40000});
    await page.keyboard.press('KeyI');await clickRow('Cordless drill × 1','Drop');await page.locator('#close').click();
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().workshop?.dropCount===1,null,{timeout:30000});
    await page.keyboard.press('KeyR');await clickRow('Cordless drill × 1','Take');
    await page.locator('#close').click();
    await page.keyboard.press('KeyT');
    await page.waitForFunction(()=>document.querySelector('#overlay-title').textContent==='Tool mechanics',null,{timeout:25000});
    await page.screenshot({path:output+'/E-toolbox-controls.jpg',type:'jpeg',quality:80,timeout:40000});
    result.gameplay='take, equip, drill trigger, visible held model, drop, pickup and toolbox UI';
   }
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);result.ok=true;
  }catch(e){result.error=e.message;console.error('WORKSHOP_FAIL',build,e.message);}
  finally{console.log('WORKSHOP_RESULT',JSON.stringify(result));await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));await page.close();await new Promise(r=>server.close(r));}
 }}finally{await browser.close();}
 if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
