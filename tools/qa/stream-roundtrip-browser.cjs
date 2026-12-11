const {waitForManualSave}=require('./save-feedback.cjs');
/* Continuous authored central-road route with a save/reload at each end. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.env.PZ_DIST??'dist'),base=process.cwd(),timeout=90000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
(async()=>{
 const {newGame}=await import(base+'/game/src/gameplay/survival-state.mjs'),{heightAt}=await import(base+'/game/src/world/civil-mesh.mjs'),{makeSiteLibrary}=await import(base+'/game/src/world/native-sites.mjs'),{installCanvasDouble}=await import(base+'/tests/fixtures/canvas-double.mjs');
 const x=153.9,north=48,south=242,seed=newGame([x,heightAt(x,north),north]);seed.player.yaw=Math.PI;
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});try{const a=lib.instantiate('A03'),h=a.group.userData.houseModel;assert.ok(a.group.setDoorState('FRONT_ENTRY','open'));a.group.update(5);seed.world.sites.A03={version:1,kind:'house',power:h.power,components:a.group.serialize().interactions};}finally{lib.dispose();reset();}
 const fixture='A03:F0_KITCHEN:dining-table';seed.world.containers[fixture]={};
 const door=s=>s.world.sites.A03.components.find(c=>c.id==='FRONT_ENTRY').state.target;
 assert.equal(door(seed),1);
 const report={legs:[],errors:[],failed:[],samples:0,peakTemplates:0,peakLeases:0,peakSites:0};await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const page=await browser.newPage({viewport:{width:800,height:560}});
  page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.failed.push(r.status()+' '+r.url());});
  const url='http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&dressing=off&infected=off&environment=off';
  const read=()=>page.evaluate(async()=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{return await store.load();}finally{await store.close();}});
  const diag=()=>page.evaluate(()=>window.hillviewEnvironmentDiagnostics());
  const start=async()=>{await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());const d=await diag();assert.equal(d.renderMode,'webgl2');assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});};
  const save=async()=>{await page.keyboard.press('Escape');await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({timeout});await page.getByRole('button',{name:'Save game',exact:true}).click({timeout});await waitForManualSave(page,{timeout});return read();};
  await page.goto(url,{waitUntil:'domcontentloaded',timeout});await page.evaluate(async s=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(s);}finally{await store.close();}},seed);await start();
  await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(s=>s.id==='A03'),null,{timeout});
  for(const [key,sign,target] of [['KeyW',1,south],['KeyS',-1,north]]){
   const before=await diag(),at=Date.now(),cells=new Set(),sites=new Set(),events=[];let previous=new Set(),d=before;
   await page.keyboard.down(key);
   try{while(sign*(d.position[2]-target)<0){
    assert.ok(Date.now()-at<180000,'Route movement timed out at '+d.position.join(','));
    assert.equal(d.renderMode,'webgl2');assert.deepEqual(d.framebuffer,{width:1920,height:1080,compliant:true});assert.ok(d.health>0);assert.ok(Math.abs(d.position[0]-x)<.2,'Route drift');
    const next=new Set(d.activeSites.map(s=>s.id));for(const id of next){sites.add(id);if(!previous.has(id))events.push('enter:'+id);}for(const id of previous)if(!next.has(id))events.push('exit:'+id);previous=next;
    cells.add(Math.floor(d.position[2]/30));report.samples++;report.peakSites=Math.max(report.peakSites,next.size);report.peakTemplates=Math.max(report.peakTemplates,d.nativeLibrary.templates);report.peakLeases=Math.max(report.peakLeases,d.nativeLibrary.active);
    await page.waitForTimeout(500);d=await diag();
   }}finally{await page.keyboard.up(key);}
   const saved=await save();assert.equal(door(saved),1);assert.deepEqual(saved.world.containers[fixture],{});assert.ok(cells.size>=6);assert.ok(sites.size>=3);
   if(sign>0)assert.ok(events.includes('exit:A03'),'A03 never evicted from active view');
   report.legs.push({direction:key,distance:Math.abs(saved.player.position[2]-before.position[2]),elapsedMs:Date.now()-at,cells:[...cells],sites:[...sites],events,door:door(saved),depleted:true});
   console.log('LEG',JSON.stringify(report.legs.at(-1)));
   await page.reload({waitUntil:'domcontentloaded',timeout});await start();d=await diag();assert.ok(Math.abs(d.position[2]-saved.player.position[2])<.1);
   if(sign<0)await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.some(s=>s.id==='A03'),null,{timeout});
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.failed,[]);
  await page.keyboard.press('Escape');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Return to main menu',exact:true}).click({timeout});await page.waitForFunction(()=>!document.querySelector('#menu').hidden&&!document.querySelector('#new').disabled,null,{timeout});
  assert.equal((await diag()).nativeLibrary,null);report.retired=true;const output=process.env.PZ_STREAM_REPORT??'qa-artifacts/stream-roundtrip.json';await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');console.log('PASS',JSON.stringify(report));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
