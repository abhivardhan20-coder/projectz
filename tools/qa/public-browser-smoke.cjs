const {waitForManualSave}=require('./save-feedback.cjs');
const {activateControl}=require('./startup-evidence.cjs');
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
const root=path.resolve(process.argv[2]??'dist');
const {servePublic,routePublic}=require('./public-http.cjs');
const server=createServer(servePublic(root));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 const launch={};if(process.env.PZ_CHROMIUM_PATH)launch.executablePath=process.env.PZ_CHROMIUM_PATH;if(process.env.PZ_SOFTWARE_GL==='1')launch.args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
 browser=await chromium.launch(launch);
 const context=await browser.newContext({viewport:{width:960,height:540}}),page=await context.newPage();page.setDefaultTimeout(90000);const errs=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); const failed=[];page.on('response',r=>{if(!r.ok())failed.push([r.status(),r.url()])});const url='https://projectz-release.invalid';await context.route(url+'/**',route=>routePublic(root,route));
 const readSave=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('projectz-hillview-alpha-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;const x=db.transaction('saves').objectStore('saves').get('current');x.onerror=()=>reject(x.error);x.onsuccess=()=>{db.close();resolve(x.result);};};}));
 const save=async()=>{await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor();await activateControl(page.getByRole('button',{name:'Save game',exact:true}));await waitForManualSave(page);return readSave();};
 const start=Date.now(); await page.goto(url+'/?envDiagnostics=1&infected=off&environment=off&dressing=off&quality=low');assert.equal(await page.evaluate(()=>typeof window.hillviewEnvironmentDiagnostics),'undefined');assert.equal(await page.evaluate(()=>typeof window.hillviewWildlifeCapture),'undefined');assert.equal(await page.evaluate(()=>typeof window.hillviewPresentationProbe),'undefined');await page.getByRole('button',{name:'New game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});const msg=await page.locator('#status').textContent();console.log('START',Date.now()-start,msg);assert.equal(msg,'Playable development scene initialized');
 const renderer=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2');return gl&&{name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};});console.log('RENDERER',renderer);assert.ok(renderer?.name);assert.deepEqual(renderer.size,[1920,1080]);
 const first=await save();console.log('SPAWN',first.player.position,first.player.yaw);
 await activateControl(page.locator('#close'));await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'));await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'),null,{timeout:75000});
 const frames=async n=>page.evaluate(count=>new Promise(resolve=>{let left=count;function tick(){if(--left<=0)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);}),n);
 await frames(12);
 let second;for(let attempt=0;attempt<3;attempt++){await page.keyboard.down('KeyW');try{await frames(16);}finally{await page.keyboard.up('KeyW');}second=await save();if(Math.hypot(second.player.position[0]-first.player.position[0],second.player.position[2]-first.player.position[2])>.4)break;if(attempt<2)await activateControl(page.locator('#close'));}console.log('MOVED',second.player.position);assert.ok(Math.hypot(second.player.position[0]-first.player.position[0],second.player.position[2]-first.player.position[2])>.4);
 const open=s=>s.world.sites.A01.components.find(v=>v.id==='FRONT_ENTRY').state.target;
 assert.equal(open(second),1);await page.reload();await activateControl(page.getByRole('button',{name:'Continue saved game'}));await page.waitForFunction(()=>document.querySelector('#menu').hidden,null,{timeout:75000});const third=await save();assert.deepEqual(third.player.position,second.player.position);assert.equal(open(third),1);
 const worker=await page.evaluate(()=>new Promise((resolve,reject)=>{const w=new Worker('/game/src/assets/animals/crocodile-atlas-worker.mjs',{type:'module'}),timer=setTimeout(()=>{w.terminate();reject(Error('Worker response timeout'));},90000);w.onmessage=({data:d})=>{clearTimeout(timer);w.terminate();d.error?reject(Error(d.error)):resolve({width:d.width,height:d.height,color:d.color.length,bumps:d.bumps.length});};w.onerror=e=>{clearTimeout(timer);w.terminate();reject(Error(e.message));};w.postMessage({lod:2});}));assert.deepEqual(worker,{width:2048,height:2048,color:2048*2048*4,bumps:2048*2048*4});console.log('CSP module worker',worker);assert.deepEqual(errs,[]);assert.deepEqual(failed,[]);if(process.env.PZ_SCREENSHOT)await page.screenshot({path:process.env.PZ_SCREENSHOT,timeout:75000});console.log('PASS: real WebGL2 start, input, door, IndexedDB save and reload');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1});
