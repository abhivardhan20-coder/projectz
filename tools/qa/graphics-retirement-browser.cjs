const {forceContextLoss,restoreContext}=require('./context-recovery-fixture.cjs');
const {verifySaveFeedback}=require('./save-feedback-fixture.cjs');
const {waitForManualSave}=require('./save-feedback.cjs');
/* Real context loss, isolated disposable save origin, no production writes. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.env.PZ_DIST??'dist'),timeout=60000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const report=[];
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  await verifySaveFeedback(browser);
  for(const mode of ['menu','inventory','gameplay']){
   const context=await browser.newContext({viewport:{width:800,height:560}}),page=await context.newPage(),row={mode,errors:[],failed:[]};report.push(row);
   page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)row.failed.push(r.status()+' '+r.url());});
   const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&weather=clear&dressing=off&infected=off&environment=off';
   const start=async(selector)=>{await page.locator(selector).click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());};
   const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
   const pause=async()=>{await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});};
   const read=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{return await store.load();}finally{await store.close();}});
   const save=async()=>{await page.getByRole('button',{name:'Save game',exact:true}).click({timeout});await waitForManualSave(page,{timeout});return read();};
   try{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout});await start('#new');assert.equal((await diag()).renderMode,'webgl2');
    await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'),null,{timeout});await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'),null,{timeout});
    await pause();const before=await save();assert.equal(before.world.sites.A01.components.find(c=>c.id==='FRONT_ENTRY').state.target,1);
    if(mode==='menu'){
     await page.getByRole('button',{name:'Save and return to main menu',exact:true}).click({timeout});await page.waitForFunction(()=>!document.querySelector('#menu').hidden&&!document.querySelector('#new').disabled,null,{timeout});assert.equal((await diag()).sessionActive,false);
    }else{await page.locator('#close').click();if(mode==='inventory'){await page.keyboard.press('KeyI');await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});}}
    const frozen=await forceContextLoss(page,timeout);
    if(mode==='menu'){
     await page.getByText(/Waiting for 3D recovery/).waitFor({timeout});assert.ok(await page.locator('#overlay').isHidden());
    }else assert.equal(await page.locator('#overlay-title').textContent(),mode==='inventory'?'Inventory':'Paused');
    row.inPlace3D={pass:true,elapsedMs:await restoreContext(page,timeout)};
    if(mode==='menu')await start('#continue');
    else{if(mode==='inventory')await page.getByRole('heading',{name:'Inventory',exact:true}).waitFor({timeout});else await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});await page.locator('#close').click();}
    const pos=(await diag()).position;assert.deepEqual(pos,before.player.position);
    assert.equal((await diag()).renderMode,'webgl2');
    await page.keyboard.down('KeyW');try{await page.waitForFunction(p=>{const q=window.hillviewEnvironmentDiagnostics().position;return Math.hypot(q[0]-p[0],q[2]-p[2])>.12;},pos,{timeout});}finally{await page.keyboard.up('KeyW');}
    await pause();const after=await save();assert.equal(after.world.sites.A01.components.find(c=>c.id==='FRONT_ENTRY').state.target,1);assert.deepEqual(after.player.inventory,before.player.inventory);assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);
    if(mode==='gameplay'){
     // A live context can have an invalid drawing buffer without a native
     // restoration event. Exercise the actual guard.
     const beforeRepair=await diag();
     await page.evaluate(()=>{const c=document.querySelector('#view'),gl=c.getContext('webgl2');window.__pzLiveCanvas=c;c.width=960;if(gl.isContextLost()||gl.drawingBufferWidth!==960)throw Error('Could not induce live framebuffer fault');});
     await page.waitForFunction(n=>{const d=window.hillviewEnvironmentDiagnostics();return d.graphicsRecovery.repairs>n&&d.graphicsRecovery.last?.outcome==='repair'&&!d.graphicsContextLost&&d.framebuffer?.compliant&&d.renderer.calls>0;},beforeRepair.graphicsRecovery.repairs,{timeout});
     assert.equal(await page.evaluate(()=>window.__pzLiveCanvas===document.querySelector('#view')),true);
     assert.equal(await page.locator('#graphics-recovery-dialog').evaluate(e=>e.open),false);
     assert.deepEqual((await diag()).position,beforeRepair.position);row.liveFramebufferRepair=true;
     // Also exercise a second loss that needs an explicit save/restart.
     await forceContextLoss(page,timeout);const beforeRetry=Date.now();
     await page.getByRole('button',{name:'Save and retry 3D graphics',exact:true}).click({timeout});
     await page.waitForFunction(()=>!document.querySelector('#menu').hidden||window.hillviewEnvironmentDiagnostics().renderMode==='webgl2',null,{timeout});
     await page.waitForFunction(()=>document.querySelector('#menu').hidden&&window.hillviewEnvironmentDiagnostics().renderMode==='webgl2'&&!window.hillviewEnvironmentDiagnostics().graphicsContextLost&&window.hillviewEnvironmentDiagnostics().renderer.calls>0,null,{timeout});
     const gl=await page.evaluate(()=>{const g=document.querySelector('#view').getContext('webgl2');return {lost:g.isContextLost(),antialias:g.getContextAttributes().antialias,width:g.drawingBufferWidth,height:g.drawingBufferHeight};});
     assert.equal(gl.lost,false);assert.equal(gl.antialias,false);assert.equal(gl.width,1920);assert.equal(gl.height,1080);
     assert.deepEqual((await diag()).position,after.player.position);
     await pause();const restored=await save();assert.deepEqual(restored.player.position,after.player.position);assert.deepEqual(restored.player.inventory,after.player.inventory);assert.equal(restored.world.sites.A01.components.find(c=>c.id==='FRONT_ENTRY').state.target,1);
     assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);row.retry3D={pass:true,elapsedMs:Date.now()-beforeRetry,framebuffer:[gl.width,gl.height],antialias:gl.antialias};
     // A real loss that never receives restoreContext must not wait forever.
     const beforeAutomatic=await diag();await forceContextLoss(page,timeout);
     await page.waitForFunction(n=>{const d=window.hillviewEnvironmentDiagnostics(),c=document.querySelector('#view');return c!==window.__pzContextLoss.canvas&&d.graphicsRecovery.replacements>n&&d.graphicsRecovery.last?.outcome==='replace'&&!d.graphicsContextLost&&d.framebuffer?.compliant&&d.renderer.calls>0;},beforeAutomatic.graphicsRecovery.replacements,{timeout});
     const recovered=await diag();assert.deepEqual(recovered.position,beforeAutomatic.position);assert.deepEqual(recovered.player,beforeAutomatic.player);assert.equal(await page.locator('#graphics-recovery-dialog').evaluate(e=>e.open),false);assert.equal(await page.evaluate(()=>document.querySelector('#view').getContext('webgl2').getContextAttributes().antialias),false);assert.deepEqual(await read(),restored);assert.deepEqual(row.errors,[]);row.automaticFreshContext=true;
    }
    row.pass=true;row.position=after.player.position;row.door=1;row.inventoryPreserved=true;console.log(JSON.stringify(row));
   }catch(e){console.error('CASE',mode,e,JSON.stringify(await page.evaluate(()=>{const c=document.querySelector('#view'),g=c.getContext('webgl2');return {d:window.hillviewEnvironmentDiagnostics?.(),canvas:[c.width,c.height],lost:g?.isContextLost()??null};}).catch(()=>null)));throw e;}finally{await context.close();}
  }
  if(process.env.PZ_GRAPHICS_REPORT)await fs.writeFile(process.env.PZ_GRAPHICS_REPORT,JSON.stringify(report,null,2)+'\n');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
