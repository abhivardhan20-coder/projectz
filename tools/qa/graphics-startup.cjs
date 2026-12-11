const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {waitForManualSave}=require('./save-feedback.cjs');
(async()=>{
 const root=path.resolve('dist');
 const server=createServer(require('./public-http.cjs').servePublic(root));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const mode of ['retry','denied']){
   const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
   page.on('dialog',async dialog=>{assert.equal(dialog.type(),'confirm');await dialog.accept();});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.addInitScript(mode=>{const get=HTMLCanvasElement.prototype.getContext;let calls=0;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'&&(mode==='denied'||calls++===0))return null;return get.call(this,type,...args);};},mode);
   await page.goto(url+'/?envDiagnostics=1');await page.getByRole('button',{name:'New game'}).click();
   await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
   const expected=mode==='denied'?'compatibility-2d':'webgl2';const diagnostic=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
   console.log('START',mode,await page.locator('#status').textContent(),diagnostic.renderMode);
   assert.equal(diagnostic.renderMode,expected);assert.equal(await page.locator('#menu').evaluate(e=>e.hidden),true);assert.equal(await page.locator('#render-mode').evaluate(e=>e.hidden),mode!=='denied');
   const before=diagnostic.position;await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Open door'));await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Close door'),null,{timeout:15000});
   // Software GPU runners have variable frame times. Require actual movement, not an arbitrary input sleep.
   const walkStart=Date.now();await page.keyboard.down('KeyW');try{await page.waitForFunction(before=>{const p=window.hillviewEnvironmentDiagnostics().position;return Math.hypot(p[0]-before[0],p[2]-before[2])>.4;},before,{timeout:12000});}catch(e){console.error('WALK FAIL',mode,JSON.stringify({before,diagnostics:await page.evaluate(()=>window.hillviewEnvironmentDiagnostics()),prompt:await page.locator('#prompt').textContent()}));throw e;}finally{await page.keyboard.up('KeyW');}console.log('WALK',mode,Date.now()-walkStart,'ms');
   const after=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position);assert.ok(Math.hypot(after[0]-before[0],after[2]-before[2])>.4,'player moves in '+mode);
   await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout:75000});await page.getByRole('button',{name:/save game/i}).click();await waitForManualSave(page);
   // Verify the actual drawing buffer at the reported desktop size, not
   // merely the policy's ratio. Preserve the same disposable saved session.
   if(mode==='retry'){
    for(const [width,height] of [[1917,856],[960,540]]){
     await page.setViewportSize({width,height});
     await page.waitForFunction(([w,h])=>{
      const c=document.querySelector('#view'),gl=c.getContext('webgl2');
      return gl&&!gl.isContextLost()&&gl.drawingBufferWidth===w&&gl.drawingBufferHeight===h;
     },[width,height],{timeout:75000});
     console.log('SHARP BUFFER PASS',width,height);
    }
   }
   // Exercise same-document teardown and reconstruction, not only a fresh tab.
   if(mode==='denied'){
    await page.getByRole('button',{name:'Return to main menu',exact:true}).click();
    await page.getByRole('button',{name:'Continue saved game',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:75000});
    assert.equal(await page.locator('#menu').evaluate(e=>e.hidden),true);
    assert.deepEqual(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position),after);
    console.log('RESTART PASS',mode,'same-document release and save restoration');
   }
   await page.reload();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden,null,{timeout:75000});
   assert.deepEqual(await page.evaluate(()=>window.hillviewEnvironmentDiagnostics().position),after);
   assert.deepEqual(errors,[]);await fs.mkdir('qa-artifacts',{recursive:true});await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout:75000});await page.screenshot({path:'qa-artifacts/'+mode+'-walk.png',timeout:75000});await page.close();console.log('PASS',mode,'movement, door and save/reload');
  }
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
