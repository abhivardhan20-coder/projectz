/* Actual browser-process restart on a temporary profile and local origin.
 * Playable state is observed with the shipped renderer, not an in-memory mock. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright');
const {waitForManualSave}=require('./save-feedback.cjs');
const root=path.resolve(process.env.PZ_DIST??'dist'),server=createServer(require('./public-http.cjs').servePublic(root)),timeout=90000;
(async()=>{
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'pz-disposable-save-'));let context;
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs');
 const state=newGame([148.8,heightAt(148.8,125),125]),id='D01:stock:AISLE_01_ENDCAP_FRONT';
 state.world.containers[id]={};state.player.inventory.wood=2;
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&infected=off&environment=off&dressing=off',errors=[],failed=[],timings={};
 const open=async()=>{
  context=await chromium.launchPersistentContext(profile,{executablePath:process.env.PZ_CHROMIUM_PATH||undefined,viewport:{width:800,height:560},reducedMotion:'reduce',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const p=context.pages()[0]??await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push(r.status());});
  await p.goto(url,{waitUntil:'domcontentloaded',timeout});return p;
 };
 const load=page=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs'),s=createSaveStore();try{return await s.load();}finally{await s.close();}});
 const continueGame=async page=>{
  await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden&&!document.querySelector('#hud').hidden,null,{timeout});
  const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
  assert.equal(d.renderMode,'webgl2');assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});return d;
 };
 try{
  const a=await open();
  await a.evaluate(async snapshot=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs'),s=createSaveStore();try{await s.save(snapshot);}finally{await s.close();}},state);
  await continueGame(a);await a.keyboard.press('Escape');
  const t=Date.now();await a.getByRole('button',{name:'Save game',exact:true}).click({timeout});await waitForManualSave(a,{timeout});timings.manualSaveStatusMs=Date.now()-t;
  const last=await load(a);assert.equal(last.player.inventory.wood,2);assert.deepEqual(last.world.containers[id],{});
  await context.close();context=null;
  const r=Date.now(),b=await open(),restored=await load(b),diag=await continueGame(b);timings.profileReopenAndContinueMs=Date.now()-r;
  assert.deepEqual(restored,last);assert.deepEqual(diag.position,last.player.position);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  const report={profileClosedAndReopened:true,reconstructed:true,wood:restored.player.inventory.wood,depleted:restored.world.containers[id],position:diag.position,framebuffer:diag.framebuffer,softwareTiming:timings,errors,failed};
  if(process.env.PZ_RESTART_REPORT)await fs.writeFile(process.env.PZ_RESTART_REPORT,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
 }finally{await context?.close();await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
