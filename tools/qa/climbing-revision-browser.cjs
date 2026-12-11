/* Isolated paired rendering of native catalog donors, not a new world
 * population. All paired views share the camera fitted to BOTH LOD0 meshes,
 * lighting, seed, weather/season, viewport, culling and renderer namespace. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/climbing-revision-browser',serve=servePublic(path.resolve('dist')),errors=[],report={method:'Paired native donor inspection: same default seed/host, summer, frozen wind, common LOD0 framing, identical lighting and culling. Chromium SwiftShader software renderer. Completed-render wall times are not hardware GPU benchmarks.',pairs:[],errors};
const server=createServer((req,res)=>{if(req.url==='/qa-climbing-revisions'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#202b25;color:white;font:16px Arial}header{height:36px;display:flex;align-items:center;justify-content:center}canvas{display:block}</style></head><body><header id="label">Hillview climbing revision comparison</header></body></html>');return;}return serve(req,res);});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:960,height:676},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/qa-climbing-revisions');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{createWaveLibrary,loadPack}=await import('/game/src/assets/native/hillview-wave-library.mjs'),lib=createWaveLibrary(),packs=['climbing-r01','climbing-r02'];
   const scene=new T.Scene();scene.background=new T.Color(0x889a91);scene.add(new T.HemisphereLight(0xf7f9ee,0x6f7e62,2));const light=new T.DirectionalLight(0xfff5e7,2.6);light.position.set(3,6,4);scene.add(light);
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,640);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=false;document.body.append(renderer.domElement);
   const camera=new T.PerspectiveCamera(45,960/640,.001,100),gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
   let current=null;const frames=new Map();
   const actualBounds=group=>{const b=new T.Box3();group.traverse(o=>{if(o.isMesh)b.union(new T.Box3().setFromBufferAttribute(o.geometry.attributes.position));});return b;};
   window.framePair=async id=>{
    current?.dispose();current=null;
    const bounds=new T.Box3();
    for(const key of packs){const a=await lib.create(key,id,{lod:0,season:'summer'});try{bounds.union(actualBounds(a.group));}finally{a.dispose();}}
    if(bounds.isEmpty())throw Error('No actual mesh bounds '+id);
    const sphere=bounds.getBoundingSphere(new T.Sphere()),center=sphere.center,d=Math.max(.07,sphere.radius/Math.sin(Math.PI/8)*1.16);
    const direction=new T.Vector3(.35,.17,1).normalize();camera.position.copy(center).addScaledVector(direction,d);camera.lookAt(center);camera.updateMatrixWorld(true);
    frames.set(id,{camera:camera.position.toArray(),center:center.toArray(),distance:d});
   };
   async function gpuSample(){
    if(!timer)return null;
    const q=gl.createQuery();if(!q)return null;
    try{
     gl.beginQuery(timer.TIME_ELAPSED_EXT,q);renderer.render(scene,camera);gl.endQuery(timer.TIME_ELAPSED_EXT);gl.finish();
     for(let i=0;i<30&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,8));
     if(gl.getParameter(timer.GPU_DISJOINT_EXT)||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;
     const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;return Number.isFinite(ms)&&ms>=0?ms:null;
    }finally{gl.deleteQuery(q);}
   }
   window.drawRevision=async({id,revision,lod})=>{
    current?.dispose();current=null;
    const key=packs[revision-1],m=await loadPack(key),d=m.models.find(v=>v.id===id),g=m.createClimbingStructure(id),recipe=m.serializeClimbingState(g);
    const t=performance.now();current=await lib.restoreClimbing(recipe,{lod,season:'summer'});const allocationMs=performance.now()-t,group=current.group;
    current.handle.setWind(0,0);group.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});scene.add(group);
    document.querySelector('#label').textContent=id+' · '+d.name+' · R0'+revision+' · LOD'+lod;
    for(let i=0;i<2;i++){renderer.render(scene,camera);gl.finish();}
    const times=[];for(let i=0;i<5;i++){const t=performance.now();renderer.render(scene,camera);gl.finish();times.push(performance.now()-t);}
    times.sort((a,b)=>a-b);const gpuTimerMs=await gpuSample(),native=current.handle.stats,metrics={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:times[2],p95CompletedRenderMs:times.at(-1),gpuTimerMs,allocationMs};
    let geometryBytes=0;const textures=new Set();group.traverse(o=>{if(o.isMesh){geometryBytes+=o.geometry.index.array.byteLength+Object.values(o.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);if(o.material.map)textures.add(o.material.map);}});
    return {id,revision,lod,seed:d.seed,host:g.host,camera:frames.get(id),native,metrics,geometryBytes,textures:textures.size};
   };
   window.closeRevisions=async()=>{current?.dispose();current=null;await lib.close();renderer.dispose();return scene.children.filter(o=>o.userData.hillviewAsset).length;};
   window.revisionRenderer={threeRevision:T.REVISION,renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,timerQueryAvailable:!!timer};
  });
  report.renderer=await page.evaluate(()=>window.revisionRenderer);
  // All seven families plus the relevant historic host techniques. Native
  // CPU/geometry evidence separately includes EVERY one of the 80 IDs.
  const chosen=['CV-01-06','CV-02-05','CV-02-07','CV-02-10','CV-03-04','CV-04-08','CV-05-04','CV-06-05','CV-07-02'];
  for(const [i,id] of chosen.entries()){
   await page.evaluate(id=>window.framePair(id),id);
   for(let lod=0;lod<4;lod++){
    const results=[];
    for(const revision of (i+lod)%2?[2,1]:[1,2]){
     const r=await page.evaluate(args=>window.drawRevision(args),{id,revision,lod});results[revision-1]=r;
     assert.equal(r.metrics.triangles,r.native.triangles);assert.equal(r.metrics.calls,r.native.drawCalls);assert.ok(r.metrics.triangles>0&&Number.isFinite(r.metrics.medianCompletedRenderMs));
     await page.screenshot({path:out+'/'+id+'-lod'+lod+'-r0'+revision+'.png',timeout:30000});
    }
    assert.deepEqual(results[0].camera,results[1].camera);assert.equal(results[0].seed,results[1].seed);assert.equal(results[0].host,results[1].host);
    report.pairs.push({id,lod,r01:results[0],r02:results[1]});
   }
  }
  assert.equal(await page.evaluate(()=>window.closeRevisions()),0);assert.deepEqual(errors,[]);
  console.log('Climbing paired renderer measurements',JSON.stringify({renderer:report.renderer,pairs:report.pairs.map(p=>({id:p.id,lod:p.lod,r01:p.r01.metrics,r02:p.r02.metrics}))}));
 }catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
