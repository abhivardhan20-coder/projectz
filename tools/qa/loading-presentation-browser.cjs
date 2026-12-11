/* Exercise the real shipped host. Registry interception is test-only; the
 * application never inserts a fake progress delay or fake stage. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const registry='**/game/data/native-registry.json',timeout=75000;
async function loadingState(page){
 await page.waitForFunction(()=>!document.querySelector('#session-loading').hidden&&document.querySelector('#status').textContent==='Checking native asset registry…',null,{timeout});
 assert.equal(await page.locator('#session-loading').getAttribute('data-screen'),'native-assets');assert.equal(await page.locator('#session-loading-heading').textContent(),'Preparing the World');
 const state=await page.evaluate(()=>({menuInert:document.querySelector('#menu').inert,hudHidden:document.querySelector('#hud').hidden,newDisabled:document.querySelector('#new').disabled,continueDisabled:document.querySelector('#continue').disabled,confirmationOpen:document.querySelector('#new-game-confirmation').open,progress:document.querySelector('#loading-progress').position,statusParent:document.querySelector('#status').closest('#session-loading')?.id}));
 assert.deepEqual(state,{menuInert:true,hudHidden:true,newDisabled:true,continueDisabled:true,confirmationOpen:false,progress:-1,statusParent:'session-loading'});
 await page.keyboard.press('KeyI');await page.keyboard.press('KeyW');assert.ok(await page.locator('#overlay').isHidden());return state;
}
async function watchFirstFrame(page){
 // Observe a real native draw in the shipped game canvas, not a flag or a
 // Canvas2D call made by a menu, texture generator, or decorative map.
 await page.evaluate(()=>{
  window.qaFirstLoadingFrame=null;
  const proto=WebGL2RenderingContext.prototype,methods=['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'],originals=new Map();
  const restore=()=>{for(const [name,method] of originals)proto[name]=method;originals.clear();};
  window.qaRestoreFirstFrame=restore;
  for(const name of methods){
   const original=proto[name];if(typeof original!=='function')continue;originals.set(name,original);
   proto[name]=function(...args){
    const result=original.apply(this,args);
    if(this.canvas.id==='view'&&window.qaFirstLoadingFrame===null){
     window.qaFirstLoadingFrame={loadingVisible:!document.querySelector('#session-loading').hidden,hudHidden:document.querySelector('#hud').hidden,width:this.drawingBufferWidth,height:this.drawingBufferHeight};
     restore();
    }
    return result;
   };
  }
 });
}
async function ready(page){
 await page.waitForFunction(()=>document.querySelector('#menu').hidden&&!document.querySelector('#hud').hidden&&document.querySelector('#session-loading').hidden,null,{timeout});
 assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');assert.ok(await page.locator('#loading-progress').isHidden());
 assert.deepEqual(await page.evaluate(()=>window.qaFirstLoadingFrame),{loadingVisible:true,hudHidden:true,width:1920,height:1080});
}
async function captureStage(page,output,filename,artSelector,statusFirst){
 await page.setViewportSize({width:1920,height:1080});
 await page.locator(artSelector).evaluate(i=>i.decode());
 await page.waitForFunction(selector=>{const i=document.querySelector(selector);return !i.hidden&&i.naturalWidth===2048&&i.naturalHeight===1152&&Number(getComputedStyle(i).opacity)===1;},artSelector,{timeout});
 const geometry=await page.locator('#session-loading').evaluate(e=>({scroll:[e.scrollWidth,e.scrollHeight],rects:['.session-loading-brand','#session-loading-heading','#session-loading-progress-slot','#status'].map(s=>{const r=e.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];}),order:[...e.querySelector('#session-loading-info').children].map(n=>n.id)}));
 assert.ok(geometry.scroll[0]<=1920&&geometry.scroll[1]<=1080&&geometry.rects.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=1921&&y+h<=1081));
 assert.deepEqual(geometry.order,statusFirst?['session-loading-heading','session-loading-status-slot','session-loading-progress-slot']:['session-loading-heading','session-loading-progress-slot','session-loading-status-slot']);
 const [,heading,progress,status]=geometry.rects;
 assert.ok(heading[1]+heading[3]<Math.min(progress[1],status[1]));assert.ok(statusFirst?status[1]+status[3]<progress[1]:progress[1]+progress[3]<status[1]);
 const cdp=await page.context().newCDPSession(page);try{const shot=await cdp.send('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(output,filename),Buffer.from(shot.data,'base64'));}finally{await cdp.detach();}
 await page.setViewportSize({width:1280,height:720});return geometry;
}
async function captureLoadingContinue(page,output='qa-artifacts/loading-presentation'){
 const start=Date.now();let resume;const barrier=new Promise(r=>resume=r),handler=async route=>{await barrier;await route.continue();};
 // Retain the original PZ-UI-004 capture before the real renderer work.
 // Hold exactly its first host paint callback in this disposable fixture;
 // then hold the genuine registry request for the new PZ-UI-005 capture.
 // Neither hold exists in production code.
 const requests=[];const track=r=>{if(r.url().endsWith('/assets/ui/loading-native-assets.webp'))requests.push(r.url());};page.on('request',track);
 await watchFirstFrame(page);await page.route(registry,handler);
 await page.evaluate(()=>{
  const original=window.requestAnimationFrame;
  window.qaRestoreInitialPaint=()=>{window.requestAnimationFrame=original;window.qaReleaseInitialPaint?.();};
  window.requestAnimationFrame=function(callback){
   const layer=document.querySelector('#session-loading');
   if(!layer.hidden&&layer.dataset.screen==='initial'){
    window.requestAnimationFrame=original;
    return original.call(window,t=>{window.qaReleaseInitialPaint=()=>{delete window.qaReleaseInitialPaint;callback(t);};});
   }
   return original.call(window,callback);
  };
 });
 try{
  await page.locator('#continue').click({timeout});await page.waitForFunction(()=>typeof window.qaReleaseInitialPaint==='function',null,{timeout});
  assert.equal(await page.locator('#status').textContent(),'Initializing native renderer…');assert.equal(await page.locator('#session-loading-heading').textContent(),'Initializing Hillview');assert.ok(await page.locator('#hud').isHidden());assert.equal(requests.length,0);
  await fs.mkdir(output,{recursive:true});const geometry=await captureStage(page,output,'loading-1920x1080.png','#session-loading-art',false);
  await page.evaluate(()=>window.qaReleaseInitialPaint());await loadingState(page);const registryMs=Date.now()-start;
  const nativeGeometry=await captureStage(page,output,'native-loading-1920x1080.png','#session-loading-native-art',true);assert.equal(requests.length,1);
  const released=Date.now();resume();await ready(page);
  const report={passed:true,registryMs,afterTestBarrierMs:Date.now()-released,geometry,nativeGeometry,nativeArtworkRequests:requests.length,firstFrame:await page.evaluate(()=>window.qaFirstLoadingFrame),note:'Initial paint and registry held only by browser fixture; elapsed includes test holds, not an unbiased startup benchmark.'};
  await fs.writeFile(path.join(output,'continue-report.json'),JSON.stringify(report,null,2)+'\n');return report;
 }finally{resume();page.off('request',track);await page.unroute(registry,handler);await page.evaluate(()=>{window.qaRestoreInitialPaint?.();window.qaRestoreFirstFrame?.();});}
}
async function verifyLoadingFailure(browser,url,seed){
 const context=await browser.newContext({viewport:{width:800,height:560},reducedMotion:'reduce'}),page=await context.newPage(),unexpected=[],expected=[];
 page.on('pageerror',e=>unexpected.push(e.message));page.on('console',m=>{if(m.type()!=='error')return;const t=m.text();if(/Native asset registry not found|Invalid native registry|Failed to load resource: the server responded with a status of (404|503)/.test(t))expected.push(t);else unexpected.push(t);});page.on('response',r=>{if(r.status()<400)return;if((r.status()===404&&/\/assets\/ui\/loading-(initial|native-assets)\.webp$/.test(r.url()))||(r.status()===503&&r.url().endsWith('/game/data/native-registry.json')))expected.push(r.status()+' '+r.url());else unexpected.push(r.status()+' '+r.url());});
 try{
  await page.route('**/assets/ui/loading-initial.webp',r=>r.fulfill({status:404,body:'Injected artwork failure'}));
  await page.route('**/assets/ui/loading-native-assets.webp',r=>r.fulfill({status:404,body:'Injected native artwork failure'}));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout});
  const raw=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const s=createSaveStore();try{return await s.load();}finally{await s.close();}});
  const failStartup=async(selector,invalid=false)=>{
   let resume;const barrier=new Promise(r=>resume=r),handler=async route=>{await barrier;await route.fulfill(invalid?{status:200,contentType:'application/json',body:'{"version":99,"units":"metres","assets":[]}'}:{status:503,body:'Injected registry failure'});};await page.route(registry,handler);
   try{await page.locator(selector).click({timeout});await loadingState(page);await page.waitForFunction(()=>document.querySelector('#session-loading-art').hidden&&document.querySelector('#session-loading-native-art').hidden,null,{timeout});resume();await page.waitForFunction(()=>document.querySelector('#session-loading').hidden&&!document.querySelector('#menu').hidden&&!document.querySelector('#menu').inert&&!document.querySelector('#new').disabled&&document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.match(await page.locator('#status').textContent(),invalid?/Invalid native registry/:/Native asset registry not found/);assert.ok(await page.locator('#loading-progress').isHidden());assert.ok(await page.locator('#hud').isHidden());}
   finally{resume();await page.unroute(registry,handler);}
  };
  await failStartup('#new');assert.equal(await raw(),null); // no existing save => no confirmation
  await page.evaluate(async seed=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const s=createSaveStore();try{await s.save(seed);}finally{await s.close();}},seed);
  await failStartup('#continue');assert.deepEqual(await raw(),seed);await failStartup('#continue',true);assert.deepEqual(await raw(),seed);
  await watchFirstFrame(page);await page.locator('#continue').click({timeout});await ready(page);assert.deepEqual(await raw(),seed);
  assert.deepEqual(unexpected,[]);return {passed:true,noSaveStartsWithoutConfirmation:true,registryFailurePreservedSave:true,invalidRegistryPreservedSave:true,retryWithMissingArtwork:true,firstFrame:await page.evaluate(()=>window.qaFirstLoadingFrame),expectedInjectedFailures:expected};
 }finally{await context.close();}
}
module.exports={captureLoadingContinue,verifyLoadingFailure};
