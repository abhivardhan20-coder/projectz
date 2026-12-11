/* Exercise the real shipped host. Registry interception is test-only; the
 * application never inserts a fake progress delay or fake stage. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const registry='**/game/data/native-registry.json',timeout=75000;
async function loadingState(page){
 await page.waitForFunction(()=>!document.querySelector('#session-loading').hidden&&document.querySelector('#status').textContent==='Checking native asset registry…',null,{timeout});
 const state=await page.evaluate(()=>({menuInert:document.querySelector('#menu').inert,hudHidden:document.querySelector('#hud').hidden,newDisabled:document.querySelector('#new').disabled,continueDisabled:document.querySelector('#continue').disabled,confirmationOpen:document.querySelector('#new-game-confirmation').open,progress:document.querySelector('#loading-progress').position,statusParent:document.querySelector('#status').closest('#session-loading')?.id}));
 assert.deepEqual(state,{menuInert:true,hudHidden:true,newDisabled:true,continueDisabled:true,confirmationOpen:false,progress:-1,statusParent:'session-loading'});
 await page.keyboard.press('KeyI');await page.keyboard.press('KeyW');assert.ok(await page.locator('#overlay').isHidden());return state;
}
async function watchFirstFrame(page){
 // This fixture exercises Canvas 2D. Observe a real draw, not just a flag
 // set by the loading presenter. Restore the prototype on the first draw.
 await page.evaluate(()=>{
  window.qaFirstLoadingFrame=null;const proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;
  proto.fillRect=function(...args){const result=fill.apply(this,args);if(this.canvas.id==='view'&&window.qaFirstLoadingFrame===null){window.qaFirstLoadingFrame={loadingVisible:!document.querySelector('#session-loading').hidden,hudHidden:document.querySelector('#hud').hidden};proto.fillRect=fill;}return result;};
  window.qaRestoreFirstFrame=()=>{proto.fillRect=fill;};
 });
}
async function ready(page){
 await page.waitForFunction(()=>document.querySelector('#menu').hidden&&!document.querySelector('#hud').hidden&&document.querySelector('#session-loading').hidden,null,{timeout});
 assert.equal(await page.locator('#status').textContent(),'Playable compatibility scene initialized (2D)');assert.ok(await page.locator('#loading-progress').isHidden());
 assert.deepEqual(await page.evaluate(()=>window.qaFirstLoadingFrame),{loadingVisible:true,hudHidden:true});
}
async function captureLoadingContinue(page,output='qa-artifacts/loading-presentation'){
 const start=Date.now();let resume;const barrier=new Promise(r=>resume=r),handler=async route=>{await barrier;await route.continue();};
 await watchFirstFrame(page);await page.route(registry,handler);
 try{
  await page.locator('#continue').click({timeout});await loadingState(page);const registryMs=Date.now()-start;
  await fs.mkdir(output,{recursive:true});await page.setViewportSize({width:1920,height:1080});
  await page.locator('#session-loading-art').evaluate(i=>i.decode());await page.waitForFunction(()=>{const i=document.querySelector('#session-loading-art');return !i.hidden&&i.naturalWidth===2048&&i.naturalHeight===1152;},null,{timeout});
  const geometry=await page.locator('#session-loading').evaluate(e=>({scroll:[e.scrollWidth,e.scrollHeight],rects:['.session-loading-brand','#session-loading-heading','#session-loading-progress-slot','#status'].map(s=>{const r=e.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];})}));
  assert.ok(geometry.scroll[0]<=1920&&geometry.scroll[1]<=1080&&geometry.rects.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=1921&&y+h<=1081));
  const cdp=await page.context().newCDPSession(page);try{const shot=await cdp.send('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(output,'loading-1920x1080.png'),Buffer.from(shot.data,'base64'));}finally{await cdp.detach();}
  await page.setViewportSize({width:1280,height:720});const released=Date.now();resume();await ready(page);
  const report={passed:true,registryMs,afterTestBarrierMs:Date.now()-released,geometry,firstFrame:await page.evaluate(()=>window.qaFirstLoadingFrame),note:'Registry held only by browser fixture; total elapsed is not an unbiased startup benchmark.'};
  await fs.writeFile(path.join(output,'continue-report.json'),JSON.stringify(report,null,2)+'\n');return report;
 }finally{resume();await page.unroute(registry,handler);await page.evaluate(()=>window.qaRestoreFirstFrame?.());}
}
async function verifyLoadingFailure(browser,url,seed){
 const context=await browser.newContext({viewport:{width:800,height:560},reducedMotion:'reduce'}),page=await context.newPage(),unexpected=[],expected=[];
 page.on('pageerror',e=>unexpected.push(e.message));page.on('console',m=>{if(m.type()!=='error')return;const t=m.text();if(/Native asset registry not found|Failed to load resource: the server responded with a status of (404|503)/.test(t))expected.push(t);else unexpected.push(t);});page.on('response',r=>{if(r.status()<400)return;if((r.status()===404&&r.url().endsWith('/assets/ui/loading-initial.webp'))||(r.status()===503&&r.url().endsWith('/game/data/native-registry.json')))expected.push(r.status()+' '+r.url());else unexpected.push(r.status()+' '+r.url());});
 try{
  await page.route('**/assets/ui/loading-initial.webp',r=>r.fulfill({status:404,body:'Injected artwork failure'}));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout});
  const raw=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const s=createSaveStore();try{return await s.load();}finally{await s.close();}});
  const failStartup=async selector=>{
   let resume;const barrier=new Promise(r=>resume=r),handler=async route=>{await barrier;await route.fulfill({status:503,body:'Injected registry failure'});};await page.route(registry,handler);
   try{await page.locator(selector).click({timeout});await loadingState(page);await page.waitForFunction(()=>document.querySelector('#session-loading-art').hidden,null,{timeout});resume();await page.waitForFunction(()=>document.querySelector('#session-loading').hidden&&!document.querySelector('#menu').hidden&&!document.querySelector('#menu').inert&&!document.querySelector('#new').disabled&&document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.match(await page.locator('#status').textContent(),/Native asset registry not found/);assert.ok(await page.locator('#loading-progress').isHidden());assert.ok(await page.locator('#hud').isHidden());}
   finally{resume();await page.unroute(registry,handler);}
  };
  await failStartup('#new');assert.equal(await raw(),null); // no existing save => no confirmation
  await page.evaluate(async seed=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const s=createSaveStore();try{await s.save(seed);}finally{await s.close();}},seed);
  await failStartup('#continue');assert.deepEqual(await raw(),seed);
  await watchFirstFrame(page);await page.locator('#continue').click({timeout});await ready(page);assert.deepEqual(await raw(),seed);
  assert.deepEqual(unexpected,[]);return {passed:true,noSaveStartsWithoutConfirmation:true,registryFailurePreservedSave:true,retryWithMissingArtwork:true,firstFrame:await page.evaluate(()=>window.qaFirstLoadingFrame),expectedInjectedFailures:expected};
 }finally{await context.close();}
}
module.exports={captureLoadingContinue,verifyLoadingFailure};
