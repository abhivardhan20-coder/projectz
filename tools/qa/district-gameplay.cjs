const {waitForManualSave}=require('./save-feedback.cjs');
/* Isolated authored district checkpoints. Exercises real movement and save
 * controls, not continuous traversal or complete 3D interaction certification. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright'),{scenarios}=require('./district-tour.cjs');
const root=path.resolve(process.env.PZ_DIST??'dist'),timeout=90000,report=[];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
(async()=>{
 const seeds=await scenarios({includeUtility:true});
 const cases=[['A','residential-kitchen'],['B','apartment-b01-floor-1'],['C','clinic'],['D','supermarket'],['E','workshop-night'],['F','utility-compound'],['G','farm'],['H','woodland'],['I','estuary-wildlife']];
 let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  for(const [district,name] of cases){
   const seed=seeds.find(s=>s.name===name);assert.ok(seed,name);
   const context=await browser.newContext({viewport:{width:800,height:560}}),page=await context.newPage(),row={district,name,errors:[],failed:[]};report.push(row);
   page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)row.failed.push(r.status()+' '+r.url());});
   const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&weather=clear&infected=off&dressing=off'+(district==='I'?'':'&environment=off');
   const start=async()=>{await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());};
   const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
   const read=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{return await store.load();}finally{await store.close();}});
   const panel=async title=>page.waitForFunction(t=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent===t,title,{timeout});
   try{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout});await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},seed.state);await start();
    if(seed.site)await page.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().activeSites.some(s=>s.id===id),seed.site,{timeout});
    const before=await diag();row.start=before.position;row.sites=before.activeSites.map(s=>s.id);assert.equal(before.renderMode,'webgl2');assert.deepEqual(before.framebuffer,{width:1920,height:1080,compliant:true});row.framebuffer=before.framebuffer;
    for(const key of ['KeyW','KeyS','KeyA','KeyD']){
     const p=(await diag()).position;await page.keyboard.down(key);try{await page.waitForFunction(p=>{const q=window.hillviewEnvironmentDiagnostics().position;return Math.hypot(q[0]-p[0],q[2]-p[2])>.12;},p,{timeout:12000});row.movementKey=key;break;}catch(e){if(e.name!=='TimeoutError')throw e;}finally{await page.keyboard.up(key);}
    }
    assert.ok(row.movementKey,'No reachable movement direction');const after=await diag();row.movedMetres=dist(before.position,after.position);assert.ok(row.movedMetres>.12);
    assert.ok(after.health>0);await page.keyboard.press('KeyI');await panel('Inventory');await page.locator('#close').click({timeout});
    await page.keyboard.press('Escape');await panel('Paused');await page.getByRole('button',{name:'Save game',exact:true}).click({timeout});await waitForManualSave(page,{timeout});
    const saved=await read();row.saved=saved.player.position;assert.ok(dist(row.saved,before.position)>.12);
    await page.reload({waitUntil:'domcontentloaded',timeout});await start();const reloaded=await diag();assert.equal(reloaded.renderMode,'webgl2');assert.deepEqual(reloaded.framebuffer,{width:1920,height:1080,compliant:true});assert.ok(dist(reloaded.position,row.saved)<.1,'Reload position mismatch');assert.ok(Math.abs(reloaded.position[1]-row.saved[1])<.1,'Reload height mismatch');
    row.reload=reloaded.position;row.health=reloaded.health;assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);row.pass=true;
   }catch(e){row.error=e.stack??String(e);}finally{await context.close();console.log(JSON.stringify(row));}
  }
  if(report.some(r=>!r.pass))process.exitCode=1;
 }finally{await fs.mkdir(path.dirname(process.env.PZ_DISTRICT_REPORT??'qa-artifacts/district-gameplay.json'),{recursive:true});await fs.writeFile(process.env.PZ_DISTRICT_REPORT??'qa-artifacts/district-gameplay.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
