/* Accessible controls and actual movement in the shipped native WebGL2 path. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const {verifyTitleIntro}=require('./title-intro-browser.cjs');
const {captureMenu}=require('./menu-presentation-browser.cjs');
const {captureConfirmation}=require('./new-game-confirmation-browser.cjs');
const {captureLoadingContinue,verifyLoadingFailure}=require('./loading-presentation-browser.cjs');
const {waitForManualSave}=require('./save-feedback.cjs');
const root=path.resolve(process.env.PZ_DIST??'dist'),timeout=45000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const report={viewports:[],errors:[],failed:[]};
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.failed.push(r.status()+' '+r.url());});
  const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&renderer=2d&dressing=off&infected=off&environment=off';
  report.titleIntro=await verifyTitleIntro(browser,url);
  await page.goto(url,{waitUntil:'domcontentloaded',timeout});
  const overflow=async()=>page.evaluate(()=>{const menu=document.querySelector('#menu'),overlay=document.querySelector('#overlay'),panel=(overlay.hidden?menu:overlay).querySelector('.panel'),r=panel.getBoundingClientRect(),content=overlay.querySelector('#overlay-content');return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&panel.scrollWidth<=panel.clientWidth+1&&(overlay.hidden||content.scrollWidth<=content.clientWidth+1);});
  for(const [width,height] of [[360,640],[800,560],[1280,720]]){
   await page.setViewportSize({width,height});assert.ok(await overflow(),'menu overflow '+width);
   await page.locator('#settings').click();await page.getByRole('heading',{name:'Settings & controls',exact:true}).waitFor({timeout});assert.ok(await overflow(),'settings overflow '+width);
   assert.equal(await page.locator('#menu').evaluate(n=>n.inert),true);
   await page.locator('#close').focus();await page.keyboard.press('Tab');assert.equal(await page.locator('#setting-quality input:checked').evaluate(n=>n===document.activeElement),true);
   await page.keyboard.press('Shift+Tab');assert.equal(await page.locator('#close').evaluate(n=>n===document.activeElement),true);
   await page.keyboard.press('Escape');assert.equal(await page.locator('#overlay').isHidden(),true);assert.equal(await page.locator('#settings').evaluate(n=>n===document.activeElement),true);report.viewports.push([width,height]);
  }
  await page.locator('#settings').click();await page.locator('#setting-quality-low').check();
  await page.locator('#setting-sensitivity').evaluate(n=>{n.value='1.6';n.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#binding-KeyW').selectOption('KeyZ');assert.ok(await page.locator('#binding-KeyS option[value=KeyZ]').isDisabled());
  await page.locator('#setting-motion').uncheck();await page.locator('#setting-motion').check();
  await page.keyboard.press('Escape');await page.reload({waitUntil:'domcontentloaded',timeout});await page.locator('#settings').click();
  assert.equal(await page.locator('#setting-quality input:checked').inputValue(),'low');assert.equal(await page.locator('#setting-sensitivity').inputValue(),'1.6');assert.equal(await page.locator('#binding-KeyW').inputValue(),'KeyZ');assert.equal(await page.locator('#setting-motion').isChecked(),true);await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.querySelector('#menu').dataset.saveState==='empty',null,{timeout});assert.equal(await page.locator('#continue').evaluate(el=>getComputedStyle(el,'::before').opacity),'0');
  await page.locator('#continue').click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='No saved game exists',null,{timeout});assert.ok(await page.locator('#settings').isEnabled());
  const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),{heightAt}=await import('../../game/src/world/civil-mesh.mjs');const seed=newGame([154,heightAt(154,125),125]);
  await page.evaluate(async s=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(s);}finally{await store.close();}},seed);
  await page.reload({waitUntil:'domcontentloaded',timeout});report.cinematicMenu=await captureMenu(browser,page,url);
  report.confirmation=await captureConfirmation(page);
  report.loadingFailure=await verifyLoadingFailure(browser,url,seed);
  report.loadingContinue=await captureLoadingContinue(page);assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());
  // The real HUD uses authoritative live values and retains the native 3D reticle.
  await page.waitForFunction(()=>document.querySelector('#place .place-time')?.textContent&&document.querySelectorAll('#stats .vital-value').length===6,null,{timeout});
  assert.ok(await page.locator('#crosshair').isVisible());assert.equal(await page.locator('#render-mode').count(),0);assert.deepEqual(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().framebuffer),{width:1920,height:1080,compliant:true});
  assert.equal(await page.locator('#stats .vital-value').count(),6);assert.ok(await page.locator('#stats .vital-value').evaluateAll(nodes=>nodes.every(n=>/^\d{3}$/.test(n.textContent))));
  assert.ok(await page.locator('#place').innerText());
  assert.equal(await page.getByRole('button',{name:'Pause',exact:true}).count(),1);
  const original=page.viewportSize();report.hud=[];
  for(const [width,height] of [[1917,856],[3440,1440],[360,640],[800,560],[960,540]]){
   await page.setViewportSize({width,height});
   const measured=await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect().toJSON();
    const w=Math.min(innerWidth,innerHeight*16/9),h=w*9/16;
    const bounds={left:(innerWidth-w)/2,right:(innerWidth+w)/2,top:(innerHeight-h)/2,bottom:(innerHeight+h)/2};
    return {bounds,boxes:Object.fromEntries(['hud','place','stats','pause','crosshair','prompt'].map(id=>[id,rect(id)]))};
   });
   const {bounds,boxes}=measured;report.hud.push({width,height,...measured});
   for(const [id,r] of Object.entries(boxes)){
    if(id==='prompt'&&!r.width)continue;
    assert.ok(r.width&&r.height&&r.left>=bounds.left-1&&r.top>=bounds.top-1&&r.right<=bounds.right+1&&r.bottom<=bounds.bottom+1,id+' outside playable frame at '+width);
   }
   const c=boxes.crosshair;
   assert.ok(Math.abs(c.left+c.right-width)<1&&Math.abs(c.top+c.bottom-height)<1,'off-centre reticle');
   assert.ok(boxes.stats.right<=boxes.place.left&&boxes.place.right<=boxes.pause.left,'overlapping HUD at '+width);
  }
  await page.setViewportSize(original);
  const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());const first=(await diag()).position;await page.keyboard.down('KeyW');await page.waitForTimeout(600);await page.keyboard.up('KeyW');assert.deepEqual((await diag()).position,first);
  await page.keyboard.down('KeyZ');try{await page.waitForFunction(p=>{const q=window.hillviewEnvironmentDiagnostics().position;return Math.hypot(q[0]-p[0],q[2]-p[2])>.2;},first,{timeout});}finally{await page.keyboard.up('KeyZ');}
  await page.keyboard.press('KeyI');await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});assert.ok(await page.getByRole('heading',{name:'Crafting',exact:true}).isVisible());assert.ok(await page.getByRole('progressbar',{name:'Carried inventory weight'}).isVisible());
  const before=(await diag()).position;await page.keyboard.press('KeyZ');assert.deepEqual((await diag()).position,before);await page.locator('#close').click();
  await page.keyboard.press('KeyM');await page.getByRole('heading',{name:'Hillview map'}).waitFor({timeout});assert.ok(await page.getByRole('img',{name:/North-up Hillview map/}).isVisible());await page.locator('#close').click();
  await page.locator('#pause').focus();await page.keyboard.press('Space');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});await page.keyboard.press('KeyI');await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});await page.keyboard.press('KeyM');await page.getByRole('heading',{name:'Hillview map',exact:true}).waitFor({timeout});await page.locator('#close').click();await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});await page.getByRole('button',{name:'Settings & controls',exact:true}).click();await page.getByRole('button',{name:'Reset preferences'}).click();assert.equal(await page.locator('#binding-KeyW').inputValue(),'KeyW');await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});
  await page.getByRole('button',{name:'Save game',exact:true}).click();await waitForManualSave(page,{timeout});await page.getByRole('button',{name:'Save and return to main menu',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#menu').hidden&&!document.querySelector('#new').disabled,null,{timeout});assert.equal((await diag()).sessionActive,false);assert.equal(await page.locator('#title-screen').count(),0);
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.failed,[]);report.passed=true;report.controlsRemapped=true;report.preferencesPersisted=true;report.saveRetired=true;console.log(JSON.stringify(report));
  if(process.env.PZ_UI_REPORT)await fs.writeFile(process.env.PZ_UI_REPORT,JSON.stringify(report,null,2)+'\n');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
