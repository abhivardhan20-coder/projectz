/* Matched authored camera checkpoints on the actual public runtime.
 * The fixture seeds only disposable local IndexedDB; no game teleport API. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright'),{scenarios}=require('./district-tour.cjs');
const root=path.resolve(process.env.PZ_DIST??'dist'),out=path.resolve(process.env.PZ_PRESENTATION_OUT??'qa-artifacts/presentation'),timeout=90000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{const f=path.resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep))throw Error('Outside build');res.setHeader('Content-Type',types[path.extname(f)]??'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
(async()=>{
 await fs.mkdir(out,{recursive:true});const all=await scenarios({includeUtility:true}),cases=[['A','residential-kitchen'],['B','apartment-b01-floor-1'],['C','clinic'],['D','supermarket'],['E','workshop-night'],['F','utility-compound'],['G','farm'],['H','woodland'],['I','estuary-wildlife']];
 const requested=(process.env.PZ_PRESENTATION_CASES??'').split(',').filter(Boolean);const report={viewport:[960,540],quality:'low',renderer:'webgl2',cases:[]};let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
  for(const [district,name] of cases.filter(([district])=>!requested.length||requested.includes(district))){
   const seed=all.find(s=>s.name===name);assert.ok(seed,name);
   const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1}),row={district,name,errors:[],failed:[],position:seed.state.player.position,yaw:seed.state.player.yaw,time:seed.state.world.time};report.cases.push(row);
   page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')row.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)row.failed.push(r.status()+' '+r.url());});
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/?envDiagnostics=1&quality=low&weather=clear&infected=off',{waitUntil:'domcontentloaded',timeout});
    if(district==='A')await page.screenshot({path:path.join(out,'menu.png'),timeout});
    await page.evaluate(async state=>{const {createSaveStore}=await import('/game/src/persistence/save-store.mjs');const store=createSaveStore();try{await store.save(state);}finally{await store.close();}},seed.state);
    const start=Date.now();await page.locator('#continue').click({timeout});await page.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout});assert.ok(await page.locator('#menu').isHidden(),await page.locator('#status').textContent());row.startMs=Date.now()-start;
    await page.waitForFunction(id=>{const d=window.hillviewEnvironmentDiagnostics();return d.renderMode==='webgl2'&&d.renderer.calls>0&&(!id||d.activeSites.some(s=>s.id===id));},seed.site,{timeout});
    // The same readiness gates apply to both captures. Record measured counters,
    // never infer hardware performance from this software-rendered viewport.
    if(district==='D')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().interiors?.marketSlots>=12,null,{timeout});
    if(district==='I')await page.waitForFunction(()=>!!window.hillviewEnvironmentDiagnostics().water,null,{timeout});
    if(district==='B')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.find(s=>s.id==='B01')?.apartment?.resident.length>0,null,{timeout});
    if(district==='H')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().vista?.trees>15,null,{timeout});
    await page.waitForTimeout(1200);
    const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());row.renderer=d.renderer;row.camera=d.cameraPosition;row.renderMode=d.renderMode;row.activeSites=d.activeSites.map(s=>s.id);row.budget=d.renderBudget;
    // Freeze through the ordinary pause control. Use the existing live eye-camera
    // capture to avoid compositor timeouts under software rendering.
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Paused',null,{timeout});
    const image=await page.evaluate(()=>window.hillviewWildlifeCapture('eye'));assert.ok(image?.startsWith('data:image/jpeg;base64,'),'Expected real eye-camera capture');
    await fs.writeFile(path.join(out,district+'-'+name+'.jpg'),Buffer.from(image.split(',')[1],'base64'));
    const captured=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());row.renderer=captured.renderer;row.camera=captured.cameraPosition;
    await page.locator('#close').click({timeout});
    if(district==='A'){await page.keyboard.press('KeyI');await page.locator('#overlay-title').getByText('Inventory',{exact:true}).waitFor({timeout});await page.screenshot({path:path.join(out,'inventory.png'),timeout});}
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);row.pass=true;
   }catch(e){row.error=e.stack??String(e);}finally{await page.close();console.log(JSON.stringify(row));}
  }
  if(report.cases.some(c=>!c.pass))process.exitCode=1;
 }finally{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
