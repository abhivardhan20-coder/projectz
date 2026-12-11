/* Native woodland R03 QA. The source's 100 m stress fixture is not a
 * shipped population. Existing Hillview terrain owner supplies world views. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/woodland-r03-browser',serve=servePublic(path.resolve('dist')),report={method:'Chromium SwiftShader. Source-style 100m fixture with 80 deterministic trees; matched visible tree IDs, LODs, geometry, fixed time, camera, lighting and culling disabled for submission comparison. Geometry bytes are unique typed-array payloads, not measured VRAM. World views use the existing terrain streaming owner.',errors:[]};
const server=createServer((req,res)=>{if(req.url==='/qa-woodland-r03'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#778c80}canvas{display:block}</style>');return;}return serve(req,res);});
(async()=>{await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:960,height:640},deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/qa-woodland-r03');
 await page.evaluate(async()=>{
  const T=await import('/game/src/vendor/three.mjs'),M=await import('/game/src/assets/environment/vegetation/woodland-r03/index.mjs');
  const scene=new T.Scene();scene.background=new T.Color(0x85978b);scene.add(new T.HemisphereLight(0xf5fff1,0x625342,2));const sun=new T.DirectionalLight(0xffefd2,2.8);sun.position.set(15,32,12);scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,640);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=false;document.body.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(45,960/640,.01,500),gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
  let current=null;const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0x536849,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.025;scene.add(ground);ground.visible=false;
  function clear(){current?.();current=null;ground.visible=false;}
  function draw(){renderer.render(scene,camera);gl.finish();}
  function frame(bounds){const s=bounds.getBoundingSphere(new T.Sphere()),d=Math.max(.1,s.radius/Math.sin(Math.PI/8)*1.15);camera.position.copy(s.center).addScaledVector(new T.Vector3(.62,.24,1).normalize(),d);camera.lookAt(s.center);camera.updateMatrixWorld(true);}
  function buffers(group){const geoms=new Set(),textures=new Set();group.traverse(o=>{if(!o.isMesh||!o.visible)return;geoms.add(o.geometry);if(o.material.map)textures.add(o.material.map);});let geometryBytes=0;for(const g of geoms)geometryBytes+=(g.index?.array.byteLength??0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);return {uniqueGeometries:geoms.size,geometryBytes,uniqueTextures:textures.size};}
  async function gpu(){if(!timer)return null;const q=gl.createQuery();if(!q)return null;try{gl.beginQuery(timer.TIME_ELAPSED_EXT,q);renderer.render(scene,camera);gl.endQuery(timer.TIME_ELAPSED_EXT);gl.finish();for(let i=0;i<30&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,8));if(gl.getParameter(timer.GPU_DISJOINT_EXT)||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;const t=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;return Number.isFinite(t)&&t>=0?t:null;}finally{gl.deleteQuery(q);}}
  async function measure(){draw();draw();const samples=[];for(let i=0;i<8;i++){const t=performance.now();draw();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:(samples[3]+samples[4])/2,p95CompletedRenderMs:samples[7],gpuTimerMs:await gpu(),rendererGeometries:renderer.info.memory.geometries,rendererTextures:renderer.info.memory.textures};}
  window.captureWoodland=()=>{draw();return renderer.domElement.toDataURL('image/png');};
  window.woodlandRenderer={threeRevision:T.REVISION,renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,timerQueryAvailable:!!timer};
  window.catalogWoodland=({id,lod,season='summer',derived=false})=>{clear();const structure=derived?M.deriveWoodlandStump(M.createWoodlandStructure(id),.5):undefined,t=performance.now(),h=M.createBlueprintWoodlandTree(T,{id,lod,season,structure}),allocationMs=performance.now()-t;h.setWind(0);h.group.updateWorldMatrix(true,true);scene.add(h.group);current=()=>h.dispose();
   frame(h.placementBounds(h.group.matrixWorld));draw();return {id,lod,season,derived,allocationMs,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,leafCount:h.stats.leafCount,camera:camera.position.toArray(),...buffers(h.group)};};
  window.woodlandStress=async mode=>{clear();ground.visible=true;const placements=M.sampleWoodlandPlacements({bounds:[-50,-50,50,50],count:80,seed:840125,blocked:(x,z)=>Math.abs(x)<4||Math.abs(z)<4,classify:(x,z)=>Math.abs(x)<20?'park':'woodland'}),chunkSize=16,handles=[],group=new T.Group();let batch=null;
   camera.position.set(0,52,74);camera.lookAt(0,4,0);camera.updateMatrixWorld(true);
   const chosen=placements.map(p=>{const cx=(Math.floor(p.x/chunkSize)+.5)*chunkSize,cz=(Math.floor(p.z/chunkSize)+.5)*chunkSize,d=Math.hypot(camera.position.x-cx,camera.position.z-cz);return {...p,d,lod:Math.max(2,M.selectWoodlandLOD(d,3,'medium'))};}).filter(p=>p.d<=115);
   try{const t=performance.now();
    if(mode==='batch'){batch=M.createWoodlandStaticBatch(T,{placements,season:'summer',chunkSize});batch.setWind(0);const stat=batch.update(camera.position,0,'medium');if(stat.trees!==chosen.length)throw Error('Mismatched stress population');group.add(batch.group);}
    else for(const p of chosen){const h=M.createBlueprintWoodlandTree(T,{id:p.variantId,seed:p.seed,structure:M.createWoodlandStructure(p.variantId,{seed:p.seed}),lod:p.lod,season:'summer'});handles.push(h);h.setWind(0);h.group.position.set(p.x,p.y,p.z);h.group.rotation.y=p.yaw;h.group.scale.setScalar(p.scale);group.add(h.group);}
    const allocationMs=performance.now()-t;group.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});scene.add(group);const metrics=await measure();draw();
    current=()=>{for(const h of handles)h.dispose();batch?.dispose();group.removeFromParent();};
    return {mode,planned:placements.length,trees:chosen.length,lod2:chosen.filter(p=>p.lod===2).length,lod3:chosen.filter(p=>p.lod===3).length,allocationMs,...buffers(group),...metrics};
   }catch(e){for(const h of handles)h.dispose();batch?.dispose();group.removeFromParent();throw e;}
  };
  window.woodlandWorld=async season=>{clear();const {createNativeWorld}=await import('/game/src/world/native-world.mjs'),worldErrors=[],world=createNativeWorld({parent:scene,dressTerrain:true,richTown:false,interactiveVegetation:true,woodlandSeason:season,streamOptions:{radius:1,maxNewTerrain:6,maxNewSites:1,terrainCache:0,siteCache:0},onError:(...e)=>worldErrors.push(e.map(String))});
   try{
    const start=performance.now();await world.update(13,106);const tiles=world.stream.activeTerrain();for(let i=0;i<tiles.length+1;i++){world.tick(1/60,camera,{actorPosition:[13,1,106],wind:[.35,.15],quality:'high',power:true});await world.dressing.whenIdle();}
    const transitionMs=performance.now()-start,tile=world.stream.activeTerrain().find(t=>t.id==='0:3'),found=tile?.group.children.find(g=>g.userData.hillviewAsset?.key==='woodland-r03');if(!found)throw Error('No accepted woodland anchor in 0:3');
    const p=found.position.clone();camera.position.copy(p).add(new T.Vector3(13,6,15));camera.lookAt(p.clone().add(new T.Vector3(0,4,0)));camera.updateMatrixWorld(true);
    const env={actorPosition:p.clone().add(new T.Vector3(.45,0,0)).toArray(),actorVelocity:[1,0,0],wind:[.45,.1],quality:'high',power:true},times=[];for(let i=0;i<12;i++){const t=performance.now();world.tick(1/60,camera,env);draw();times.push(performance.now()-t);}times.sort((a,b)=>a-b);
    const families={};for(const tile of world.stream.activeTerrain())tile.group.traverse(g=>{const key=g.userData.hillviewAsset?.key;if(key)families[key]=(families[key]??0)+1;});
    window.closeWoodlandWorld=()=>world.close();return {season,cell:'0:3',asset:found.userData.hillviewAsset.id,position:p.toArray(),terrainCells:tiles.length,families,transitionMs,medianTickRenderMs:(times[5]+times[6])/2,p95TickRenderMs:times.at(-1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,worldErrors};
   }catch(e){await world.close();throw e;}
  };
  window.closeWoodland=()=>{clear();ground.geometry.dispose();ground.material.dispose();renderer.dispose();};
 });
 report.renderer=await page.evaluate(()=>window.woodlandRenderer);report.catalog=[];
 const capture=async name=>{const data=await page.evaluate(()=>window.captureWoodland());await fs.writeFile(out+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));};
 const catalog=[{id:'T1-01',lod:1},{id:'T2-01',lod:1},{id:'T3-01',lod:1},{id:'T4-01',lod:0},{id:'T5-05',lod:0},{id:'T6-06',lod:0},{id:'T1-01',lod:0,derived:true},...['spring','autumn','winter'].map(season=>({id:'T2-01',lod:1,season}))];
 for(const row of catalog){const data=await page.evaluate(r=>window.catalogWoodland(r),row);report.catalog.push(data);assert.ok(data.triangles>0);await capture(row.id+'-'+(row.derived?'derived-stump':row.season??'summer'));}
 report.stress={};for(const mode of ['individual','batch']){report.stress[mode]=await page.evaluate(mode=>window.woodlandStress(mode),mode);await capture('stress-'+mode);}
 const a=report.stress.individual,b=report.stress.batch;assert.equal(a.planned,80);assert.equal(a.trees,b.trees);assert.equal(a.triangles,b.triangles);assert.ok(b.calls<=a.calls);assert.ok(b.geometryBytes<=a.geometryBytes);
 report.world=[];for(const season of ['summer','winter']){const data=await page.evaluate(s=>window.woodlandWorld(s),season);report.world.push(data);assert.deepEqual(data.worldErrors,[]);await capture('hillview-'+season);await page.evaluate(()=>window.closeWoodlandWorld());}
 assert.equal(report.world[0].asset,report.world[1].asset);assert.deepEqual(report.world[0].position,report.world[1].position);
 await page.evaluate(()=>window.closeWoodland());assert.deepEqual(report.errors,[]);console.log('Woodland R03 renderer evidence',JSON.stringify(report));
}catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
