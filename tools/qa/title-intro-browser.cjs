/* Title-specific checks share the existing presentation gate's Chromium and
 * public artifact server. Delay the actual game module only in the visual
 * fixtures, so every screenshot captures the real intro, not an invented
 * startup hold or a replacement application. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const viewports=[[1280,720],[1366,768],[1920,1080],[2048,1152],[2560,1440],[3840,2160],[3440,1440],[1024,768],[1280,800],[1920,1200],[360,640]];
const artPath='assets/ui/project-z-title.webp',modulePattern='**/game/src/host/game.mjs',timeout=45000;
async function verifyTitleIntro(browser,url,output='qa-artifacts/title-intro'){
 await fs.mkdir(output,{recursive:true});
 const manifest=require('../../game/data/assets/public-ui.json'),report={viewports:[],cases:[],startup:[]};
 const menuReady=page=>page.waitForFunction(()=>!document.querySelector('#menu').inert&&!document.querySelector('#title-screen'),null,{timeout});
 async function fixture(name,{reducedMotion='no-preference',failArt=false,failGame=false}={},fn){
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion}),page=await context.newPage(),errors=[],failed=[];
  let release;const gate=new Promise(resolve=>release=resolve);
  page.on('pageerror',error=>errors.push(error.message));page.on('requestfailed',request=>failed.push(request.url()));
  await page.addInitScript(()=>{window.__titleContextRequests=0;const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'||type==='webgl')window.__titleContextRequests++;return original.call(this,type,...args);};});
  await page.route(modulePattern,async route=>{await gate;if(failGame)await route.abort('failed');else await route.continue();});
  if(failArt)await page.route('**/'+artPath,route=>route.abort('failed'));
  try{
   await page.goto(url,{waitUntil:'commit',timeout});
   await page.waitForFunction(failed=>document.querySelector('#title-screen')?.dataset.art===(failed?'failed':'ready'),failArt,{timeout});
   assert.equal(await page.locator('#menu').evaluate(el=>el.inert),true);
   assert.equal(await page.evaluate(()=>window.__titleContextRequests),0);
   await fn(page,release);
   await menuReady(page);
   assert.equal(await page.locator('#menu').isVisible(),true);assert.equal(await page.evaluate(()=>window.__titleContextRequests),0);
   assert.deepEqual(errors,[]);assert.ok(failed.every(u=>failArt&&u.endsWith(artPath)||failGame&&u.endsWith('/game/src/host/game.mjs')),failed.join('\n'));
   report.cases.push({name,passed:true,expectedFailedRequests:failed.length});
  }finally{release();await context.close();}
 }
 await fixture('responsive-and-safe-skip',{},async(page,release)=>{
  // The binary served is the exact allowlisted derivative, at the expected MIME.
  const response=await page.request.get(new URL(artPath,url).href);assert.equal(response.ok(),true);assert.match(response.headers()['content-type'],/^image\/webp(?:;|$)/);const bytes=await response.body();assert.equal(bytes.length,manifest.runtime.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.runtime.sha256);
  // Validate the compositor push, then pin its opening pose so the original
  // exact 1:1 viewport geometry assertions still measure the unscaled box.
  assert.ok(await page.evaluate(()=>{
   const push=document.querySelector('#title-art').getAnimations().find(a=>a.animationName==='street-push');
   if(!push)return false;
   push.pause();push.currentTime=7000;
   const scale=new DOMMatrix(getComputedStyle(document.querySelector('#title-art')).transform).a;
   push.currentTime=0;return scale>1&&scale<1.05;
  }));
  await page.waitForFunction(()=>!document.querySelector('#title-lockup').hidden&&getComputedStyle(document.querySelector('.title-motto')).opacity==='1');
  for(const [width,height] of viewports){
   await page.setViewportSize({width,height});
   const metrics=await page.evaluate(()=>{const art=document.querySelector('#title-art'),r=art.getBoundingClientRect(),s=getComputedStyle(art),scale=Math.min(r.width/art.naturalWidth,r.height/art.naturalHeight);return {width:innerWidth,height:innerHeight,box:[r.x,r.y,r.width,r.height],natural:[art.naturalWidth,art.naturalHeight],fit:s.objectFit,content:[art.naturalWidth*scale,art.naturalHeight*scale],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]};});
   assert.deepEqual(metrics.box,[0,0,width,height]);assert.deepEqual(metrics.natural,[2048,1152]);assert.equal(metrics.fit,'contain');assert.deepEqual(metrics.scroll,[width,height]);assert.ok(metrics.content[0]<=width+.01&&metrics.content[1]<=height+.01);
   const file=path.join(output,`title-${width}x${height}.png`);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#title-art')).opacity==='1',null,{timeout});
   const cdp=await page.context().newCDPSession(page);try{const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});await fs.writeFile(file,Buffer.from(data,'base64'));}finally{await cdp.detach();}report.viewports.push({...metrics,file:path.basename(file)});
  }
  // A click/Enter while the game module is pending must not select a session.
  await page.mouse.click(200,200);await page.keyboard.press('Enter');assert.equal(await page.locator('#menu').evaluate(el=>el.inert),true);
  // Trigger the exact skip handler when the real readiness transition starts,
  // rather than racing the short fade on a slow software runner.
  await page.evaluate(()=>{const title=document.querySelector('#title-screen');const observer=new MutationObserver(()=>{if(!title.classList.contains('leaving'))return;observer.disconnect();const event=new KeyboardEvent('keydown',{code:'Enter',bubbles:true,cancelable:true});document.dispatchEvent(event);window.__titleSkipConsumed=event.defaultPrevented;});observer.observe(title,{attributes:true,attributeFilter:['class']});});
  release();await menuReady(page);assert.equal(await page.evaluate(()=>window.__titleSkipConsumed),true);
  assert.equal(await page.locator('#new').isEnabled(),true);
  await page.locator('#settings').click();await page.getByRole('heading',{name:'Settings & controls',exact:true}).waitFor({timeout});await page.keyboard.press('Escape');assert.equal(await page.locator('#title-screen').count(),0);
 });
 await fixture('menu-action-retires-outgoing-title',{},async(page,release)=>{
  // Exercise a real action at the exact readiness boundary, including warm
  // starts where the compositor fade has not yet completed.
  await page.evaluate(()=>{
   const title=document.querySelector('#title-screen');
   const observer=new MutationObserver(()=>{
    if(!title.classList.contains('leaving'))return;
    observer.disconnect();
    document.querySelector('#settings').click();
    window.__titleActionState={retired:!document.querySelector('#title-screen'),locked:document.querySelector('#menu').inert};
   });
   observer.observe(title,{attributes:true,attributeFilter:['class']});
  });
  release();
  await page.getByRole('heading',{name:'Settings & controls',exact:true}).waitFor({timeout});
  assert.deepEqual(await page.evaluate(()=>window.__titleActionState),{retired:true,locked:true});
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#title-screen').count(),0);
 });
 await fixture('missing-artwork',{failArt:true},async(page,release)=>{
  assert.equal(await page.locator('#title-art').isHidden(),true);assert.equal(await page.locator('#title-fallback').isVisible(),true);assert.match(await page.locator('#title-fallback').textContent(),/PROJECT Z/);release();
 });
 await fixture('reduced-motion',{reducedMotion:'reduce'},async(page,release)=>{
  assert.equal(await page.locator('#title-screen').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');assert.equal(await page.locator('#title-art').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.evaluate(()=>{const title=document.querySelector('#title-screen');window.__titleAnimated=false;new MutationObserver(()=>{if(title.classList.contains('leaving'))window.__titleAnimated=true;}).observe(title,{attributes:true,attributeFilter:['class']});});
  release();await menuReady(page);assert.equal(await page.evaluate(()=>window.__titleAnimated),false);
 });
 await fixture('game-entry-failure',{failGame:true},async(page,release)=>{
  release();await menuReady(page);assert.equal(await page.locator('#status').evaluate(el=>el.classList.contains('danger')),true);assert.equal(await page.locator('#new').isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Reload game'}).isVisible(),true);
 });
 // Unmodified timing path: no route hold, no artificial delay. Cold browser
 // context per run; navigation-to-menu is not a gameplay-start benchmark.
 for(const reducedMotion of ['no-preference','reduce']){
  const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion});try{const page=await context.newPage();await page.goto(url,{waitUntil:'domcontentloaded',timeout});await menuReady(page);report.startup.push(await page.evaluate(mode=>({motion:mode,menuMs:performance.now(),navigation:performance.getEntriesByType('navigation').map(e=>({domContentLoaded:e.domContentLoadedEventEnd})),artwork:performance.getEntriesByType('resource').filter(e=>e.name.endsWith('/assets/ui/project-z-title.webp')).map(e=>({encodedBytes:e.encodedBodySize,durationMs:e.duration}))}),reducedMotion));}finally{await context.close();}
 }
 await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS: official title, responsive captures, safe skip, reduced motion, failed artwork and game-entry recovery');return report;
}
module.exports={verifyTitleIntro};
