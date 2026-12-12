const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {waitForManualSave}=require('./save-feedback.cjs');
const {activateControl,captureNativeEye}=require('./startup-evidence.cjs');
(async()=>{
 const root=path.resolve('dist');
 const server=createServer(require('./public-http.cjs').servePublic(root));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const hardware=process.env.PZ_REQUIRE_D3D11==='1';
  if(hardware&&process.platform!=='win32')throw Error('Physical D3D11 acceptance requires Windows');
  const args=hardware?['--use-gl=angle','--use-angle=d3d11']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,headless:!hardware,args});
  const url='http://127.0.0.1:'+server.address().port;
  for(const mode of ['retry','denied','legacy-2d-url']){
   const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.setDefaultTimeout(75000);
   page.on('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept();});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.addInitScript(require('./gpu-trace.cjs').installGpuTrace);
   const trace=async label=>{
    const data=await page.evaluate(()=>window.__hillviewTrace());
    await fs.mkdir('qa-artifacts',{recursive:true});
    await fs.writeFile('qa-artifacts/gpu-'+mode+'-'+label+'.json',JSON.stringify(data,null,2));
    assert.equal(data.errors,0);assert.equal(data.losses,0);
    assert.ok(data.latest.submissions>0&&data.latest.estimatedRGBA8Bytes>0);
   };
   await page.addInitScript(mode=>{
    const get=HTMLCanvasElement.prototype.getContext;let calls=0,allow=mode!=='denied'||sessionStorage.getItem('pz-qa-3d-allowed')==='yes';
    window.__pzViewContexts=[];window.__pzAllow3D=()=>{allow=true;sessionStorage.setItem('pz-qa-3d-allowed','yes');};
    HTMLCanvasElement.prototype.getContext=function(type,...args){if(this.id==='view'){window.__pzViewContexts.push(type);if(type==='webgl2'&&(!allow||mode==='retry'&&calls++===0))return null;}return get.call(this,type,...args);};
   },mode);
   await page.goto(url+'/?envDiagnostics=1'+(mode==='legacy-2d-url'?'&renderer=2d':''));
   await page.getByRole('button',{name:'New game'}).click();
   if(mode==='denied'){
    await page.waitForFunction(()=>document.querySelector('#session-loading').hidden&&document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
    const denied=await page.evaluate(()=>({d:window.hillviewEnvironmentDiagnostics(),contexts:window.__pzViewContexts}));
    assert.equal(denied.d.graphicsContextLost,true);assert.equal(denied.d.sessionActive,false);assert.equal(denied.d.renderMode,'webgl2');assert.ok(denied.contexts.length>0&&denied.contexts.every(t=>t==='webgl2'));assert.ok(await page.locator('#menu').isVisible());assert.ok(await page.locator('#hud').isHidden());
    // The deliberately denied startup is the only allowed error, not a silent fallback.
    assert.equal(errors.length,1);assert.match(errors[0],/3D graphics unavailable/);errors.length=0;
    await page.evaluate(()=>window.__pzAllow3D());await activateControl(page.getByRole('button',{name:'Retry 3D graphics',exact:true}));
    await page.waitForFunction(()=>!window.hillviewEnvironmentDiagnostics().graphicsContextLost&&document.querySelector('#status').textContent.includes('3D graphics ready'),null,{timeout:75000});
    await page.getByRole('button',{name:'New game'}).click();
   }
   await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
   const expected='webgl2';const diagnostic=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
   console.log('START',mode,await page.locator('#status').textContent(),diagnostic.renderMode);
   assert.equal(diagnostic.renderMode,expected);assert.equal(diagnostic.graphicsContextLost,false);assert.equal(await page.locator('#menu').evaluate(e=>e.hidden),true);assert.equal(await page.locator('#render-mode').count(),0);assert.deepEqual(diagnostic.framebuffer,{width:1920,height:1080,compliant:true});
   if(hardware){
    const backend=diagnostic.lighting?.backend??'';
    assert.match(backend,/Direct3D\s*11|D3D11/i);
    assert.doesNotMatch(backend,/SwiftShader|Microsoft Basic|WARP|software/i);
    assert.equal(diagnostic.lighting.shaderProfile,'angle-d3d11-compatible');
    console.log('PHYSICAL D3D11',backend);
    // Real elapsed observation window; fail on any interruption, even if
    // automatic recovery later succeeds. Do not count software runs here.
    await page.evaluate(async()=>{
     const start=performance.now(),initial=window.hillviewEnvironmentDiagnostics().graphicsRecovery.incidents;
     while(performance.now()-start<20000){
      await new Promise(r=>requestAnimationFrame(r));
      const d=window.hillviewEnvironmentDiagnostics();
      if(d.graphicsContextLost||d.graphicsRecovery.incidents!==initial||!d.framebuffer?.compliant||d.renderer.calls<=0)throw Error('D3D11 scene interrupted: '+JSON.stringify({graphics:d.graphicsRecovery,framebuffer:d.framebuffer,lighting:d.lighting}));
     }
    });
   }
   await trace('startup');
   const contexts=await page.evaluate(()=>window.__pzViewContexts);assert.ok(contexts.length>0&&contexts.every(t=>t==='webgl2'));
   const before=diagnostic.position;await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'));await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'),null,{timeout:15000});
   // Software GPU runners have variable frame times. Require actual movement, not an arbitrary input sleep.
   const walkStart=Date.now();await page.keyboard.down('KeyW');try{await page.waitForFunction(before=>{const p=window.hillviewEnvironmentDiagnostics().position;return Math.hypot(p[0]-before[0],p[2]-before[2])>.4;},before,{timeout:75000,polling:250});}catch(e){console.error('WALK FAIL',mode,JSON.stringify({before,...await page.evaluate(()=>{const d=window.hillviewEnvironmentDiagnostics();return {position:d.position,renderBudget:d.renderBudget,prompt:document.querySelector('#prompt').textContent};})}));throw e;}finally{await page.keyboard.up('KeyW');}console.log('WALK',mode,Date.now()-walkStart,'ms');
   const after=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position);assert.ok(Math.hypot(after[0]-before[0],after[2]-before[2])>.4,'player moves in '+mode);
   await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout:75000});await activateControl(page.getByRole('button',{name:/^save game$/i}));await waitForManualSave(page);
   // Verify the actual drawing buffer at the reported desktop size, not
   // merely the policy's ratio. Preserve the same disposable saved session.
   {
    for(const [width,height] of [[1917,856],[960,540],[3440,1440],[360,640],[960,540]]){
     await page.setViewportSize({width,height});
     await page.waitForFunction(([w,h])=>{
      const c=document.querySelector('#view'),gl=c.getContext('webgl2');
      return innerWidth===w&&innerHeight===h&&gl&&!gl.isContextLost()&&gl.drawingBufferWidth===1920&&gl.drawingBufferHeight===1080&&getComputedStyle(c).objectFit==='contain';
     },[width,height],{timeout:75000});
     console.log('NATIVE FULL HD PASS',width,height,'actual',1920,1080);
    }
   }
   // Every preset is checked against the actual GPU buffer before resuming.
   if(mode==='retry'){
    await activateControl(page.getByRole('button',{name:'Settings & controls',exact:true}));
    for(const q of ['low','high','auto']){await activateControl(page.locator('#setting-quality-'+q),'Space');await page.waitForFunction(q=>{const d=window.hillviewEnvironmentDiagnostics();return d.presentation.quality===q&&d.framebuffer?.compliant&&d.framebuffer.width===1920&&d.framebuffer.height===1080;},q,{timeout:75000});}
    await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout:75000});
   }
   // Exercise same-document teardown and reconstruction, not only a fresh tab.
   if(mode!=='retry'){
    await activateControl(page.getByRole('button',{name:'Return to main menu',exact:true}));
    await activateControl(page.getByRole('button',{name:'Continue saved game',exact:true}));
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
    assert.equal(await page.locator('#menu').evaluate(e=>e.hidden),true);
    assert.deepEqual(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position),after);
    console.log('RESTART PASS',mode,'same-document release and save restoration');
   }
   await trace('session');
   await page.reload();await activateControl(page.getByRole('button',{name:'Continue saved game'}));
   await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
   assert.equal(await page.locator('#menu').isHidden(),true,await page.locator('#status').textContent());
   assert.deepEqual(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position),after);
   assert.deepEqual(errors,[]);await fs.mkdir('qa-artifacts',{recursive:true});await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout:75000});await captureNativeEye(page,'qa-artifacts/'+mode+'-walk.jpg');await page.close();console.log('PASS',mode,'movement, door and save/reload');
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
