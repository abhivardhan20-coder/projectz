/* Actual playable WebGL2, fixed saved-player camera, same seed and quality.
 * Run after build:public: node tools/qa/clutter-r01-browser.cjs /path/to/baseline-dist A,D
 * Optional site list: A,B,C,D,Dfront,E,F,G,H,I. Requires playwright + Chromium. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const points={
 A:{owner:'site:A01',site:'A01',p:[80.5,0,63.0],target:[80.1,58.8]},
 B:{owner:'site:B01',site:'B01',p:[178.0,0,88.4],target:[175.0,87.3]},
 C:{owner:'site:C01',site:'C01',p:[225,0,132],target:[222.3,128]},
 D:{owner:'site:D01',site:'D01',p:[74.7,0,191.0],target:[77.0,195.2]},
 Dfront:{owner:'site:D01',site:'D01',p:[78,0,228],target:[79.7,223.4]},
 E:{owner:'site:E01',site:'E01',p:[195.0,0,191.4],target:[199.1,190.5]},
 F:{owner:'site:F01',site:'F01',p:[234,0,190.5],target:[234.5,194.3]},
 G:{owner:'site:G01-HOUSE',site:'G01-HOUSE',p:[57.5,0,269.7],target:[56.9,265.6]},
 H:{owner:'cell:0:3',p:[12,0,99.5],target:[12,97]},
 I:{owner:'cell:9:2',p:[273.0,0,78.8],target:[272.0,75.0]}
};
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs');
 const selected=(process.argv[3]??'A,D').split(','),baseline=process.argv[2],report=[];
 await fs.mkdir('qa-artifacts/clutter-r01',{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{for(const district of selected){const p=points[district];if(!p)throw Error('Unknown QA point '+district);
  for(const [build,root] of [...(baseline?[['before',path.resolve(baseline)]]:[]),['after',path.resolve('dist')]]){
   const server=createServer(async(req,res)=>{try{const n=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!n.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(n)]??'application/octet-stream');res.end(await fs.readFile(n));}catch{res.statusCode=404;res.end();}});
   await new Promise(r=>server.listen(0,'127.0.0.1',r));const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1}),errors=[],bad=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
   const row={district,build,errors,bad};report.push(row);
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&infected=off');
    const s=newGame([p.p[0],heightAt(p.p[0],p.p[2]),p.p[2]]);s.player.yaw=Math.atan2(p.p[0]-p.target[0],p.p[2]-p.target[1]);s.world.time=12*3600;row.position=s.player.position;row.yaw=s.player.yaw;
    await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
    const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:60000,polling:300});
    assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');row.startMs=Date.now()-start;
    if(p.site)await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.id===id),p.site,{timeout:35000,polling:250});
    if(build==='after')await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().town?.clutter?.visible.some(a=>a.id===id&&a.states>0),p.owner,{timeout:50000,polling:300});
    // Identical stationary player-camera path and interval sampling.
    const frames=await page.evaluate(()=>new Promise(resolve=>{const a=[];let prev=performance.now();function f(t){a.push(t-prev);prev=t;if(a.length===9)resolve(a.slice(1));else requestAnimationFrame(f);}requestAnimationFrame(f);}));
    const v=frames.slice().sort((a,b)=>a-b);row.p50Ms=(v[3]+v[4])/2;row.p95Ms=v.at(-1);row.frames=frames;
    const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');row.renderer=diag.renderer;row.clutter=diag.town?.clutter??null;row.townPlaced=diag.town?.placed;
    await page.screenshot({path:'qa-artifacts/clutter-r01/'+district+'-'+build+'.jpg',type:'jpeg',quality:55,timeout:30000});
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);row.ok=true;
   }catch(e){row.error=e.message;console.error('CLUTTER_FAIL',district,build,e.message);}
   finally{console.log('CLUTTER_RESULT',JSON.stringify(row));await fs.writeFile('qa-artifacts/clutter-r01/report.json',JSON.stringify(report,null,2));await page.close();await new Promise(r=>server.close(r));}
  }
 }}finally{await browser.close();}if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
