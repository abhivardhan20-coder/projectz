/* Run against built public game, not an asset viewer. The QA browser alone is
 * seeded through the normal save store. Baseline build is optional. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
(async()=>{
 const {roadNodes,scale}=await import('../../game/src/world/layout.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs'),{newGame}=await import('../../game/src/gameplay/survival-state.mjs');
 const [x,z]=roadNodes.MID.map(v=>v*scale),p=[x-1.6,heightAt(x-1.6,z-18)+.055,z-18];
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 await fs.mkdir('qa-artifacts',{recursive:true});
 const report=[];
 try{
 for(const [name,root] of [...(process.argv[2]?[['baseline',path.resolve(process.argv[2])]]:[]),['candidate',path.resolve('dist')]]){
  const server=createServer(async(req,res)=>{try{const n=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!n.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(n)]??'application/octet-stream');res.end(await fs.readFile(n));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1}),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
  try{
   const url='http://127.0.0.1:'+server.address().port;await page.goto(url+'/?envDiagnostics=1&weather=clear&quality=low');
   const state=newGame(p);state.player.yaw=Math.PI;state.world.time=12*3600;state.world.power=true;
   await page.evaluate(async state=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(state);await store.close();},state);
   const t=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();
   await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000});
   assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');const startMs=Date.now()-t;
   if(name==='candidate')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().town?.traffic?.mounted===12,null,{timeout:90000});
   else await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().town?.placed>=12,null,{timeout:90000});
   await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().town?.placed>=30,null,{timeout:90000});
   const frames=await page.evaluate(()=>new Promise(resolve=>{const d=[];let prev=performance.now();function f(t){d.push(t-prev);prev=t;if(d.length>=24)resolve(d);else requestAnimationFrame(f);}requestAnimationFrame(f);}));
   const diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');
   const sorted=frames.slice(1).sort((a,b)=>a-b),row={name,startMs,p50Ms:sorted[Math.floor(sorted.length*.5)],p95Ms:sorted[Math.floor(sorted.length*.95)],renderer:diag.renderer,town:diag.town,renderBudget:diag.renderBudget,roads:diag.modularRoads,errors,bad};
   await page.screenshot({path:'qa-artifacts/traffic-'+name+'-north.png'});report.push(row);console.log('TRAFFIC_QA',JSON.stringify(row));
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  }finally{await page.close();await new Promise(r=>server.close(r));}
 }
 }finally{await fs.writeFile('qa-artifacts/traffic-browser-report.json',JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
