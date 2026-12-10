/* Actual playable C01 before/after. No detached asset viewer.
 * npm run build:public && node tools/qa/medical-r04-browser.cjs /path/to/baseline-dist
 * Optional after-only: omit the baseline argument. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
(async()=>{
 const {newGame}=await import('../../game/src/gameplay/survival-state.mjs'),output='qa-artifacts/medical-r04',report=[];
 const {createClinic}=await import('../../game/src/world/district-extensions.mjs');const site=await createClinic(),p=site.localToWorld([5.33,.14,.82]),position=p.slice();site.dispose();
 await fs.mkdir(output,{recursive:true});
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{for(const [build,root] of [...(process.argv[2]?[['before',path.resolve(process.argv[2])]]:[]),['after',path.resolve('dist')]]){
  const server=createServer(async(req,res)=>{try{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(f)]??'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const page=await browser.newPage({viewport:{width:800,height:450},deviceScaleFactor:1}),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
  const result={build,position,errors,bad};report.push(result);
  try{
   const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&weather=clear&quality=low&infected=off';
   await page.goto(url);const s=newGame(position);s.player.yaw=0;s.world.time=12*3600;
   await page.evaluate(async s=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();await store.save(s);await store.close();},s);
   const start=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');result.startMs=Date.now()-start;
   await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(a=>a.id==='C01'),null,{timeout:35000,polling:250});
   if(build==='after')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().medical?.find(a=>a.id==='C01')?.records.some(r=>r.id==='C01:trauma-shears'),null,{timeout:65000,polling:400});
   const frames=await page.evaluate(()=>new Promise(resolve=>{const a=[];let prev=performance.now();function f(t){a.push(t-prev);prev=t;if(a.length===13)resolve(a.slice(1));else requestAnimationFrame(f);}requestAnimationFrame(f);}));
   const v=frames.slice().sort((a,b)=>a-b);result.p50Ms=(v[5]+v[6])/2;result.p95Ms=v.at(-1);result.frames=frames;let diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');result.renderer=diag.renderer;
   await page.screenshot({path:output+'/C01-'+build+'.jpg',type:'jpeg',quality:80,timeout:40000});
   if(build==='after'){
    const shot=async roof=>{let image=await page.evaluate(roof=>window.hillviewClinicCapture(roof),roof);assert.ok(image?.startsWith('data:image/png;base64,'));await fs.writeFile(output+'/C01-'+(roof?'roof-on':'roof-off')+'.png',Buffer.from(image.split(',')[1],'base64'));};await shot(true);await shot(false);
    const row=label=>page.locator('#overlay-content .row').filter({has:page.getByText(label,{exact:true})});
    await page.keyboard.press('KeyH');await page.waitForFunction(()=>document.querySelector('#overlay-title').textContent==='Medical equipment',null,{timeout:25000});
    await row('Four-drawer treatment cart').getByRole('button',{name:'Inspect',exact:true}).click({timeout:30000});
    await row('drawer 01: 0.35').getByRole('button',{name:'+',exact:true}).click({timeout:30000});await page.getByRole('button',{name:'Search supplies',exact:true}).click({timeout:30000});
    await row('Bandage × 2').getByRole('button',{name:'Take',exact:true}).click({timeout:30000});
    await row('Bandage × 1').getByRole('button',{name:'Take',exact:true}).click({timeout:30000});
    await page.waitForFunction(()=>document.querySelector('#overlay-content').textContent.includes('Empty'),null,{timeout:25000});
    await page.screenshot({path:output+'/C01-looted.jpg',type:'jpeg',quality:80,timeout:40000});
    await page.locator('#close').click();await page.keyboard.press('KeyH');
    await page.waitForFunction(()=>document.querySelector('#overlay-title').textContent==='Medical equipment',null,{timeout:25000});
    await page.screenshot({path:output+'/C01-controls.jpg',type:'jpeg',quality:80,timeout:40000});
    await page.locator('#close').click();await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save game',exact:true}).click({timeout:30000});
    await page.waitForFunction(()=>document.querySelector('#overlay-content').textContent.includes('Saved to IndexedDB'),null,{timeout:25000});
    const save=await page.evaluate(async()=>{const {createSaveStore}=await import('./game/src/persistence/save-store.mjs');const store=createSaveStore();const s=await store.load();await store.close();return s;});
    assert.equal(save.world.containers['C01:treatment-cart-0'].bandage,undefined);assert.equal(save.player.inventory.bandage,3);assert.equal(save.world.medicalFixtures['C01:treatment-cart-0'].drawer_01,.6);assert.equal(save.player.health,100);
    await page.reload({waitUntil:'domcontentloaded',timeout:90000});const resume=Date.now();await page.getByRole('button',{name:'Continue saved game'}).click();await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:65000,polling:300});assert.equal(await page.locator('#status').textContent(),'Playable development scene initialized');result.reloadMs=Date.now()-resume;
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().medical?.find(a=>a.id==='C01')?.records.some(r=>r.id==='C01:treatment-cart-0'&&r.channels.drawer_01===.6),null,{timeout:35000,polling:250});
    diag=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());result.medical=diag.medical?.find(a=>a.id==='C01');result.gameplay='open native drawer, take 2 bandages, empty container, save to IndexedDB, reload drawer state and depleted stock';
   }
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);result.ok=true;
  }catch(e){result.error=e.message;console.error('MEDICAL_FAIL',build,e.message);try{await page.screenshot({path:output+'/C01-'+build+'-error.jpg',type:'jpeg',quality:70,timeout:15000});}catch{}}
  finally{console.log('MEDICAL_RESULT',JSON.stringify(result));await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));await page.close();await new Promise(r=>server.close(r));}
 }}finally{await browser.close();}if(report.some(r=>!r.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
