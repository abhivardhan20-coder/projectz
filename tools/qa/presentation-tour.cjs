/* Matched authored camera checkpoints on the actual public runtime.
 * The fixture seeds only disposable local IndexedDB; no game teleport API. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright'),{scenarios}=require('./district-tour.cjs');
const {captureSignature}=require('./capture-signature.cjs');
const root=path.resolve(process.env.PZ_DIST??'dist'),out=path.resolve(process.env.PZ_PRESENTATION_OUT??'qa-artifacts/presentation'),timeout=90000;
const types={'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
const server=createServer(require('./public-http.cjs').servePublic(root));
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
    // The historical suite is an eye-level comparison. Exercise the live
    // camera toggle and retain all nine original poses and thresholds.
    await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().survivor?.eyeView===false,null,{timeout});
    await page.keyboard.press('KeyO');
    await page.waitForFunction(()=>{const s=window.hillviewEnvironmentDiagnostics().survivor;return s.eyeView&&s.reach===0&&!s.visible;},null,{timeout});
    // The same readiness gates apply to both captures. Record measured counters,
    // never infer hardware performance from this software-rendered viewport.
    if(district==='D')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().interiors?.marketSlots>=12,null,{timeout});
    if(district==='I')await page.waitForFunction(()=>!!window.hillviewEnvironmentDiagnostics().water,null,{timeout});
    if(district==='B')await page.waitForFunction(()=>window.hillviewEnvironmentDiagnostics().activeSites.find(s=>s.id==='B01')?.apartment?.resident.length>0,null,{timeout});
    // The utility fence, farm and woodland all look through the streamed
    // tree line. Exclude transient empty backgrounds from visual evidence.
    if(['F','G','H'].includes(district))await page.waitForFunction(()=>{
     const v=window.hillviewEnvironmentDiagnostics().vista;
     return v?.trees>15&&v.draws>0;
    },null,{timeout});
    await page.waitForTimeout(1200);
    const d=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());row.vista=d.vista;row.renderer=d.renderer;row.camera=d.cameraPosition;row.renderMode=d.renderMode;row.activeSites=d.activeSites.map(s=>s.id);row.budget=d.renderBudget;
    // Freeze through the ordinary pause control. Use the existing live eye-camera
    // capture to avoid compositor timeouts under software rendering.
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#overlay').hidden&&document.querySelector('#overlay-title').textContent==='Paused',null,{timeout});
    const image=await page.evaluate(()=>window.hillviewWildlifeCapture('eye'));assert.ok(image?.startsWith('data:image/jpeg;base64,'),'Expected real eye-camera capture');
    const imageBytes=Buffer.from(image.split(',')[1],'base64');await fs.writeFile(path.join(out,district+'-'+name+'.jpg'),imageBytes);
    row.capture=await page.evaluate(async url=>{
     const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
     const x=Math.floor(c.width/5),y=Math.floor(c.height/5),pixels=g.getImageData(x,y,Math.floor(c.width*4/5)-x,Math.floor(c.height*4/5)-y).data;let sum=0,squares=0;
     for(let i=0;i<pixels.length;i+=4){const v=Math.round(.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2]);sum+=v;squares+=v*v;}
     const n=pixels.length/4,mean=sum/n;return {width:c.width,height:c.height,mean,deviation:Math.sqrt(Math.max(0,squares/n-mean*mean))};
    },image);row.capture.bytes=imageBytes.length;row.capture.signature=await page.evaluate(captureSignature,image);
    assert.equal(row.capture.width,1920);assert.equal(row.capture.height,1080);assert.ok(row.capture.mean>2&&row.capture.deviation>.75,'Blank or unreadable eye-camera capture');
    const captured=await page.evaluate(()=>window.hillviewEnvironmentDiagnostics());row.renderer=captured.renderer;row.camera=captured.cameraPosition;
    if(process.env.PZ_PRESENTATION_PROBES==='1'&&['F','G','H'].includes(district)){
     const probe=await page.evaluate(()=>window.hillviewPresentationProbe());
     assert.equal(probe.before,probe.restored,'Diagnostic capture did not restore the frozen frame');
     row.visualProbe={restored:true,layers:[]};
     for(const v of probe.rows){
      const detail={layer:v.layer,count:v.count};row.visualProbe.layers.push(detail);
      if(!v.image)continue;
      assert.ok(v.image.startsWith('data:image/jpeg;base64,'));
      const name=district+'-diagnostic-without-'+v.layer+'.jpg';
      await fs.writeFile(path.join(out,name),Buffer.from(v.image.split(',')[1],'base64'));
      detail.file=name;detail.signature=await page.evaluate(captureSignature,v.image);
      assert.equal(detail.signature.width,1920);assert.equal(detail.signature.height,1080);
     }
    }
    await page.locator('#close').click({timeout});
    if(district==='A'){await page.keyboard.press('KeyI');await page.locator('#overlay-title').getByText('Inventory',{exact:true}).waitFor({timeout});await page.screenshot({path:path.join(out,'inventory.png'),timeout});}
    assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);row.pass=true;
   }catch(e){row.error=e.stack??String(e);}finally{await page.close();console.log(JSON.stringify(row));}
  }
  if(report.cases.some(c=>!c.pass))process.exitCode=1;
 }finally{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
