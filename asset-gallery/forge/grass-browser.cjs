// Test the actual vendored Three.js inspection page without a CDN, not the world game.
const {chromium}=require('playwright'),{createServer}=require('node:http'),{resolve,extname}=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const repo=resolve(__dirname,'../..'),output=process.env.PZ_GRASS_CAPTURE;
const types={'.mjs':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8'};
const server=createServer(async(req,res)=>{try{const path=resolve(repo,'.'+new URL(req.url,'http://local').pathname);if(!path.startsWith(repo+'/'))throw Error('outside');res.setHeader('Content-Type',types[extname(path)]??'application/octet-stream');res.end(await fs.readFile(path));}
 catch{res.statusCode=404;res.end('Not found');}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.PZ_CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1024,height:670},deviceScaleFactor:1}),errors=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failed.push(r.url());});
  const started=Date.now();
  await page.goto('http://127.0.0.1:'+server.address().port+'/asset-gallery/forge/grass.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#view[data-ready=true]');const initialMs=Date.now()-started;
  const gpu=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);});
  const records=[];
  if(output)await fs.mkdir(output,{recursive:true});
  for(const view of ['front','side','rear','top','perspective']){
   await page.locator('[data-view='+view+']').click();
   if(output)await page.screenshot({path:resolve(output,'G33-meadow-'+view+'.jpg'),quality:80});
  }
  for(const [asset,lod] of [['meadow',0],['meadow',1],['meadow',2],['tall',0],['seed-heads',0],['clover',0]]){
   await page.selectOption('#specimen',asset);await page.selectOption('#lod',String(lod));
   await page.waitForTimeout(240);
   const d=await page.evaluate(()=>window.forgeGrassDiagnostics());
   const windowMs=d.intervals.slice(-12);delete d.intervals;
   assert.equal(d.asset,asset);assert.equal(d.lod,lod);assert.ok(d.submitted.triangles>=d.patch.triangles);
   records.push({...d,worstFrameMsLast12:Number(Math.max(...windowMs).toFixed(1)),sampleCount:windowMs.length});
  }
  await page.selectOption('#specimen','meadow');await page.locator('#trample').click();
  await page.waitForFunction(()=>window.forgeGrassDiagnostics().compression>.4);
  await page.locator('#cut').click();await page.waitForFunction(()=>window.forgeGrassDiagnostics().cutCells>0);
  if(output)await page.screenshot({path:resolve(output,'G33-meadow-disturbed.jpg'),quality:80});
  await page.locator('#reset').click();await page.waitForFunction(()=>window.forgeGrassDiagnostics().field===0);
  assert.equal(await page.locator('#message').textContent(),'');assert.deepEqual(errors.filter(v=>!v.includes('404 (Not Found)')),[]);assert.deepEqual(failed,[]);
  console.log(JSON.stringify({gpu,initialMs,records,tested:['same native viewer','five angles','six specimen/LOD snapshots','field trampling, cutting and reset controls']},null,2));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
