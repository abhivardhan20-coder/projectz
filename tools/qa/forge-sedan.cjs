/* Test this original asset through its actual standalone browser entry point. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{createServer}=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),out=path.resolve(process.argv[2]??'/tmp/pz-forge-sedan-evidence');
const types={'.html':'text/html','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{
 const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+path.sep))throw Error();
 res.setHeader('Content-Type',types[path.extname(name)]??'application/octet-stream');res.end(await fs.readFile(name));
 }catch{res.statusCode=404;res.end();}
});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH??undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:780},deviceScaleFactor:1}),errors=[],responses=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(!r.ok())responses.push([r.status(),r.url()]);});
  const direct=process.env.PZ_FORGE_DIRECT_FILE;const href=direct?require('node:url').pathToFileURL(path.resolve(direct)).href:'http://127.0.0.1:'+server.address().port+'/asset-gallery/forge/sedan.html';
  const now=Date.now();await page.goto(href);
  await page.waitForFunction(()=>window.forgeSedanDiagnostics?.().renderer.triangles>0,null,{timeout:30000});
  const startMs=Date.now()-now,report={startMs,presets:{},lods:{}};
  report.backend=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);});
  async function read(){return page.evaluate(()=>window.forgeSedanDiagnostics());}
  const grab=()=>page.locator('#view');
  for(const preset of ['perspective','front','side','top','rear']){
    await page.locator('[data-camera='+preset+']').click();await page.waitForTimeout(110);
    await grab().screenshot({path:path.join(out,preset+'.jpg'),type:'jpeg',quality:86});
    const {renderer,uniqueVertices,geometryBytes,materialCount}=await read();report.presets[preset]={renderer,uniqueVertices,geometryBytes,materialCount};
  }
  await page.locator('[data-camera=perspective]').click();const prior=await read();
  for(const n of ['doorFL','doorRR','hood','trunk'])await page.locator('[data-actuator='+n+']').click();
  await page.locator('#headlights').check();await page.locator('#signals').selectOption('hazard');await page.locator('#wipers').check();
  await page.waitForTimeout(700);
  const opened=await read();assert.notDeepEqual(opened.state,prior.state);assert.equal(await page.locator('[data-actuator][aria-pressed=true]').count(),4);
  await grab().screenshot({path:path.join(out,'open.jpg'),type:'jpeg',quality:86});
  for(const l of ['0','1','2']){
   const lastFrame=(await read()).renderer.frame;await page.locator('#lod').selectOption(l);
   await page.waitForFunction(frame=>window.forgeSedanDiagnostics().renderer.frame>=frame+2,lastFrame,{timeout:25000});const d=await read();
   report.lods[l]={renderer:d.renderer,geometryBytes:d.geometryBytes,uniqueVertices:d.uniqueVertices,materialCount:d.materialCount,buffer:d.buffer};
  }
  assert.ok(report.lods[2].renderer.triangles<report.lods[0].renderer.triangles);
  await page.locator('#collision').check();await page.locator('#wire').check();await page.locator('#grid').uncheck();
  await page.locator('#condition').selectOption('abandoned');await page.waitForTimeout(600);
  const d=await read();const sorted=d.frameMs.toSorted((a,b)=>a-b);report.frameTiming={samples:sorted.length,median:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)]};
  assert.deepEqual(errors,[]);assert.deepEqual(responses,[]);await fs.writeFile(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
