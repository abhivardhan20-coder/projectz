/* Chromium proof of both vehicle factories at the actual user entry point. */
const {createServer}=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),direct=process.env.PZ_F30_OFFLINE,out=path.resolve(process.argv[2]??'/tmp/pz-f30-evidence');
const types={'.png':'image/png','.html':'text/html','.mjs':'text/javascript','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{try{
 const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+path.sep))throw Error();
 res.setHeader('Content-Type',types[path.extname(name)]??'application/octet-stream');res.end(await fs.readFile(name));
 }catch{res.statusCode=404;res.end();}
});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=direct?pathToFileURL(path.resolve(direct)).href:'http://127.0.0.1:'+server.address().port+'/asset-gallery/forge/f30.html';
 const opt={executablePath:process.env.PZ_CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']};
 let browser,limited;
 try{
  browser=await chromium.launch(opt);
  if(direct){
   const q=await browser.newPage({javaScriptEnabled:false});await q.goto(url);
   assert.equal(await q.locator('.gallery img').count(),4);
   for(const img of await q.locator('.gallery img').all()){assert.ok(await img.isVisible());assert.ok((await img.evaluate(x=>x.naturalWidth))>0);}await q.close();
  }
  const p=await browser.newPage({viewport:{width:1290,height:650},deviceScaleFactor:1}),errors=[],failed=[];
  if(!direct&&process.env.PZ_F30_MAKE_EVIDENCE==='1')await p.route('**/f30-evidence/*.jpg',route=>route.fulfill({status:200,contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}));
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('response',r=>{if(!r.ok())failed.push(r.url());});p.on('requestfailed',r=>failed.push(r.url()));
  await p.goto(url);const begin=Date.now();await p.locator('#launch').click();await p.locator('#preview').waitFor({state:'hidden',timeout:22000});
  const read=()=>p.evaluate(()=>window.f30Diagnostics());
  const backend=await p.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);});
  const report={backend,startMs:Date.now()-begin,offline:!!direct,models:{}},canvas=p.locator('#view');
  const advance=async(prev)=>p.waitForFunction(prior=>window.f30Diagnostics().render.frame>=prior+2,prev,{timeout:25000});
  for(const k of ['van','utility']){
   await p.locator('#vehicle').selectOption(k);assert.equal((await read()).vehicle,k);
   await p.locator('#lod').selectOption('0');let prev=(await read()).render.frame;await advance(prev);
   for(const view of (direct?['perspective']:['perspective','front','side','rear','top'])){
    prev=(await read()).render.frame;await p.locator('[data-camera='+view+']').click();await advance(prev);
    await canvas.screenshot({path:path.join(out,k+'-'+view+'.jpg'),type:'jpeg',quality:82,timeout:30000});
   }
   const doors=k==='van'?['slide','rearLeft','rearRight']:['dropside','tailgate','toolbox'];
   for(const x of doors)await p.locator('[data-actuator='+x+']').click();
   await p.locator('#lamps').check();await p.locator('#signals').selectOption('hazard');
   await p.locator('[data-camera=cargo]').click();const openFrame=(await read()).render.frame;await p.waitForFunction(({frame,steps})=>window.f30Diagnostics().render.frame>=frame+steps,{frame:openFrame,steps:direct?4:24},{timeout:33000});
   const state=(await read()).state;for(const x of doors)assert.equal(state.actuators[x],1);
   assert.equal(state.lights.headlights,true);assert.equal(state.lights.indicator,'hazard');
   await canvas.screenshot({path:path.join(out,k+'-open.jpg'),type:'jpeg',quality:84,timeout:30000});
   const lods={};
   for(const l of ['0','1','2']){const prev=(await read()).render.frame;await p.locator('#lod').selectOption(l);await advance(prev);
    const d=await read();assert.equal(d.state.lod,+l);lods[l]={render:d.render,buffer:d.buffer,vertices:d.uniqueVertices,modelMeshes:d.modelMeshes,materials:d.materials,geometryBytes:d.geometryBytes};}
   assert.ok(lods[2].render.triangles<lods[1].render.triangles&&lods[1].render.triangles<lods[0].render.triangles,k+' reductions');
   assert.deepEqual(lods[2].buffer,lods[0].buffer);
   report.models[k]={lods,openActuators:state.actuators};
  }
  await p.locator('#photos').click();await p.locator('#preview').waitFor({state:'visible'});assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  if(direct){
   const m=await browser.newPage({viewport:{width:396,height:820},deviceScaleFactor:1});
   await m.goto(url);assert.ok(await m.locator('.gallery img').first().isVisible());
   assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth),396);
   await m.locator('#launch').click();await m.locator('#preview').waitFor({state:'hidden'});
   assert.ok(await m.locator('#view').isVisible());await m.close();
  }
  if(direct){
   limited=await chromium.launch({...opt,args:[...opt.args,'--disable-webgl']});
   const q=await limited.newPage();await q.goto(url);await q.locator('#launch').click();await q.getByText(/could not start/).waitFor();
   assert.ok(await q.locator('.gallery img').first().isVisible());report.noWebGLFallback=true;report.noJSFallback=true;
  }
  await fs.writeFile(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await limited?.close();await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
