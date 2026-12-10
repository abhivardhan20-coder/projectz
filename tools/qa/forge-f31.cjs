const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),direct=process.env.PZ_F31_OFFLINE,out=path.resolve(process.argv[2]??'/tmp/pz-f31-evidence');
const types={'.html':'text/html','.mjs':'text/javascript','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{
 const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+path.sep))throw Error();
 res.setHeader('Content-Type',types[path.extname(name)]??'application/octet-stream');res.end(await fs.readFile(name));
 }catch{res.statusCode=404;res.end();}
});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=direct?pathToFileURL(path.resolve(direct)).href:'http://127.0.0.1:'+server.address().port+'/asset-gallery/forge/f31.html';
 const opts={executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']};
 let b,limited;
 try{
  b=await chromium.launch(opts);
  if(direct){
   const q=await b.newPage({javaScriptEnabled:false,viewport:{width:396,height:820}});await q.goto(url);
   assert.equal(await q.locator('.gallery img').count(),4);
   for(const img of await q.locator('.gallery img').all()){assert.ok(await img.isVisible());assert.equal(await img.evaluate(x=>x.naturalWidth),1000);}
   assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth),396);await q.close();
  }
  const p=await b.newPage({viewport:{width:1290,height:650},deviceScaleFactor:1}),errors=[],failed=[];
  if(!direct&&process.env.PZ_F31_MAKE_EVIDENCE==='1')await p.route('**/f31-evidence/*.jpg',route=>route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}));
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('response',r=>{if(!r.ok())failed.push(r.url());});p.on('requestfailed',r=>failed.push(r.url()));
  await p.goto(url);await p.locator('#launch').click();await p.locator('#preview').waitFor({state:'hidden',timeout:22000});
  const read=()=>p.evaluate(()=>window.f31Diagnostics());
  const backend=await p.evaluate(()=>{const g=document.querySelector('#view').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??g.RENDERER);});
  const canvas=p.locator('#view'),report={backend,offline:!!direct,presets:{},lods:{}};
  const steps=async(n=2)=>{const frame=(await read()).render.frame;await p.waitForFunction(({frame,n})=>window.f31Diagnostics().render.frame>=frame+n,{frame,n});};
  const snap=(name)=>canvas.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:86,timeout:30000});
  for(const name of ['intact','aged','damaged']){
   await p.locator('[data-preset='+name+']').click();await steps(name==='damaged'?23:2);const d=await read();report.presets[name]=d;
   if(name==='damaged'){
    assert.ok(!d.components.nativeGlass&&d.components.glassRemnant&&d.components.cracks&&d.components.foldedWing);
    assert.ok(d.components.bumperDebris&&d.components.wheels.FL.flat&&d.components.wheels.RL.hub&&d.components.plants);
    assert.ok(Math.abs(d.components.driverYaw)>.55);
   }else{assert.ok(d.components.nativeGlass);assert.ok(d.components.wheels.FL.normal);}
   await snap(name);
  }
  await p.locator('[data-camera=rear]').click();await steps();await snap('exposed');
  if(!direct){for(const k of ['hub','glass']){await p.locator('[data-camera='+k+']').click();await steps();await snap(k);}}
  await p.locator('#glazing').selectOption('cracked');await steps();assert.ok((await read()).components.nativeGlass&&(await read()).components.cracks);
  await p.locator('#glazing').selectOption('broken');await steps();assert.ok(!(await read()).components.nativeGlass&&(await read()).components.glassRemnant);
  const before=await read(),box=await canvas.boundingBox();await p.mouse.move(box.x+400,box.y+290);await p.mouse.down();await p.mouse.move(box.x+440,box.y+328,{steps:6});await p.mouse.up();await steps();
  const after=await read();assert.notEqual(before.camera.yaw,after.camera.yaw);assert.deepEqual(before.buffer,after.buffer);
  for(const l of ['0','1','2']){
   await p.locator('#lod').selectOption(l);await steps();const d=await read();assert.equal(d.state.lod,+l);
   assert.ok(d.components.glassRemnant&&d.components.foldedWing&&d.components.wheels.FL.flat&&d.components.wheels.RL.hub);
   assert.deepEqual(before.buffer,d.buffer);report.lods[l]=d.render;
  }
  assert.ok(report.lods[2].triangles<report.lods[1].triangles&&report.lods[1].triangles<report.lods[0].triangles);
  await p.locator('[data-preset=intact]').click();await steps(20);const clean=await read();
  assert.equal(clean.components.driverYaw,0);assert.ok(clean.components.nativeGlass&&!clean.components.cracks&&!clean.components.bumperDebris&&clean.components.wheels.RL.normal);
  await p.locator('#photos').click();await p.locator('#preview').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  if(direct){
   limited=await chromium.launch({...opts,args:[...opts.args,'--disable-webgl']});
   const q=await limited.newPage();await q.goto(url);await q.locator('#launch').click();
   await q.getByText(/could not start/).waitFor();assert.equal(await q.locator('.gallery img').first().evaluate(x=>x.naturalWidth),1000);
   report.noWebGLFallback=true;report.noJSFallback=true;
  }
  await fs.writeFile(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await limited?.close();await b?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
