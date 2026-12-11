/* Native bamboo catalog, same-geometry allocation comparison and actual
 * Hillview terrain mount. No demo placement is added to the shipped world. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/bamboo-r01-browser',serve=servePublic(path.resolve('dist')),report={method:'Identical native Bamboo R01 geometry; custom fresh graph bypasses geometry cache to reproduce individual allocation; same textures, viewport, lights, camera and no culling. Chromium SwiftShader; unique buffer bytes are not measured VRAM.',errors:[]};
const server=createServer((req,res)=>{if(req.url==='/qa-bamboo-r01'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#778c80}canvas{display:block}</style>');return;}return serve(req,res);});
(async()=>{await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:960,height:640},deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/qa-bamboo-r01');
 await page.evaluate(async()=>{
  const T=await import('/game/src/vendor/three.mjs'),M=await import('/game/src/assets/environment/vegetation/bamboo-r01/index.mjs'),{createVegetationMotion}=await import('/game/src/systems/vegetation/interactive-vegetation.mjs');
  const scene=new T.Scene();scene.background=new T.Color(0x85978b);scene.add(new T.HemisphereLight(0xf6ffeb,0x635741,2));const sun=new T.DirectionalLight(0xfff3db,2.8);sun.position.set(12,22,8);scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,640);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(45,960/640,.005,500),gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
  let current=null;
  function draw(){renderer.render(scene,camera);gl.finish();}
  function frame(group){group.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(group,true),s=b.getBoundingSphere(new T.Sphere()),d=Math.max(.08,s.radius/Math.sin(Math.PI/8)*1.15);camera.position.copy(s.center).addScaledVector(new T.Vector3(.6,.26,1).normalize(),d);camera.lookAt(s.center);camera.updateMatrixWorld(true);}
  function clear(){current?.();current=null;}
  function countBuffers(group){const geoms=new Set(),textures=new Set();group.traverse(o=>{if(!o.isMesh)return;geoms.add(o.geometry);if(o.material.map)textures.add(o.material.map);});let geometryBytes=0,textureBytes=0;for(const g of geoms){geometryBytes+=(g.index?.array.byteLength??0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);}for(const t of textures)textureBytes+=t.image?.data?.byteLength??0;return {uniqueGeometries:geoms.size,geometryBytes,uniqueTextures:textures.size,textureBytes};}
  async function gpu(){if(!timer)return null;const q=gl.createQuery();if(!q)return null;try{gl.beginQuery(timer.TIME_ELAPSED_EXT,q);renderer.render(scene,camera);gl.endQuery(timer.TIME_ELAPSED_EXT);gl.finish();for(let i=0;i<30&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,8));if(gl.getParameter(timer.GPU_DISJOINT_EXT)||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;const t=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;return Number.isFinite(t)&&t>=0?t:null;}finally{gl.deleteQuery(q);}}
  async function measure(){draw();draw();const samples=[];for(let i=0;i<8;i++){const t=performance.now();draw();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:(samples[3]+samples[4])/2,p95CompletedRenderMs:samples[7],gpuTimerMs:await gpu(),rendererGeometries:renderer.info.memory.geometries,rendererTextures:renderer.info.memory.textures};}
  window.bambooRenderer={threeRevision:T.REVISION,renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,timerQueryAvailable:!!timer};
  window.catalogBamboo=({id,lod,cutaway=false,roots=false})=>{clear();const h=M.createBambooAsset(T,{id,lod,cutaway,roots});h.setWind(0,0);scene.add(h.group);current=()=>h.dispose();frame(h.group);draw();return {id,lod,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,...countBuffers(h.group)};};
  window.bambooCompare=async(mode)=>{clear();const group=new T.Group(),handles=[],motions=[],warm=[M.createBambooAsset(T,{id:'B4-02',lod:2}),M.createBambooAsset(T,{id:'B7-07',lod:2})];const id='B6-04',lod=2;
   try{
    const t=performance.now();for(let i=0;i<9;i++){const h=M.createBambooAsset(T,{id,lod,...(mode==='individual'?{structure:M.createBambooStructure(id)}:{})});handles.push(h);h.group.position.set((i%3-1)*8,0,(Math.floor(i/3)-1)*8);h.group.rotation.y=i*.37;h.group.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});group.add(h.group);motions.push(createVegetationMotion({group:h.group,handle:h,blocks:h.colliders.filter(c=>!c.fallen),update:dt=>h.update(dt)},'bamboo-r01'));}
    const allocationMs=performance.now()-t;scene.add(group);group.updateWorldMatrix(true,true);
    const weather={speed:.65,angle:.4,gust:.2},actor=[-7.6,0,-8],v=[1.5,0,0],t1=performance.now();for(let i=0;i<120;i++)for(const m of motions)m.update(1/60,i/60,weather,actor,v);const interactionCpuMs=performance.now()-t1;
    camera.position.set(20,13,29);camera.lookAt(0,3.5,0);camera.updateMatrixWorld(true);const metrics=await measure();draw();
    const result={mode,lod,groves:9,logicalCulms:handles.reduce((n,h)=>n+h.structure.culms.length,0),renderedCulms:handles.reduce((n,h)=>n+h.stats.culmCount,0),allocationMs,interactionCpuMs,...countBuffers(group),...metrics};
    current=()=>{for(const m of motions)m.dispose();for(const h of handles)h.dispose();for(const h of warm)h.dispose();group.removeFromParent();};return result;
   }catch(e){for(const m of motions)m.dispose();for(const h of handles)h.dispose();for(const h of warm)h.dispose();group.removeFromParent();throw e;}
  };
  window.bambooWorld=async()=>{clear();const {createNativeWorld}=await import('/game/src/world/native-world.mjs'),{dressingPlan}=await import('/game/src/world/hillview-terrain-dressing.mjs'),worldErrors=[],world=createNativeWorld({parent:scene,dressTerrain:true,richTown:false,interactiveVegetation:true,streamOptions:{radius:0,maxNewTerrain:1,maxNewSites:0,terrainCache:0,siteCache:0},onError:(...e)=>worldErrors.push(e.map(String))});
   try{let found=null,cell=null,transitionMs=0;
    for(let x=8;x<=9&&!found;x++)for(let z=0;z<10&&!found;z++){const id=x+':'+z,plan=dressingPlan(id).find(p=>p.key==='bamboo-r01');if(!plan)continue;const t=performance.now();await world.update(plan.x,plan.z);world.tick(1/60,camera,{actorPosition:[plan.x,plan.y,plan.z],wind:[.4,.2],quality:'high',power:true});await world.dressing.whenIdle();transitionMs+=performance.now()-t;const tile=world.stream.activeTerrain().find(t=>t.id===id);found=tile?.group.children.find(g=>g.userData.hillviewAsset?.key==='bamboo-r01')??null;cell=id;}
    if(!found)throw Error('No accepted native bamboo placement');const p=found.position.clone();camera.position.copy(p).add(new T.Vector3(8,4,9));camera.lookAt(p.clone().add(new T.Vector3(0,2.5,0)));camera.updateMatrixWorld(true);
    const env={actorPosition:p.clone().add(new T.Vector3(.4,0,0)).toArray(),actorVelocity:[1,0,0],wind:[.45,.1],quality:'high',power:true};const times=[];for(let i=0;i<12;i++){const t=performance.now();world.tick(1/60,camera,env);draw();times.push(performance.now()-t);}times.sort((a,b)=>a-b);
    const result={cell,asset:found.userData.hillviewAsset.id,position:p.toArray(),transitionMs,medianTickRenderMs:(times[5]+times[6])/2,p95TickRenderMs:times.at(-1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,worldErrors};
    window.closeBambooWorld=()=>world.close();return result;
   }catch(e){await world.close();throw e;}
  };
  window.closeBamboo=()=>{clear();renderer.dispose();};
 });
 report.renderer=await page.evaluate(()=>window.bambooRenderer);report.catalog=[];
 for(const row of [{id:'B1-04',lod:0},{id:'B3-09',lod:0},{id:'B4-02',lod:0},{id:'B6-04',lod:1},{id:'B7-07',lod:0,cutaway:true},{id:'B8-01',lod:0}]){report.catalog.push(await page.evaluate(r=>window.catalogBamboo(r),row));await page.screenshot({path:out+'/'+row.id+'.png',timeout:30000});}
 report.comparisons=[];
 for(const order of [['individual','shared'],['shared','individual']]){const results={};for(const mode of order){results[mode]=await page.evaluate(mode=>window.bambooCompare(mode),mode);await page.screenshot({path:out+'/dense-'+mode+'.png',timeout:30000});}assert.equal(results.shared.triangles,results.individual.triangles);assert.equal(results.shared.calls,results.individual.calls);assert.equal(results.shared.geometryBytes*9,results.individual.geometryBytes);assert.ok(results.shared.triangles>0);report.comparisons.push(results);}
 report.world=await page.evaluate(()=>window.bambooWorld());assert.deepEqual(report.world.worldErrors,[]);await page.screenshot({path:out+'/hillview-placement.png',timeout:30000});await page.evaluate(async()=>{await window.closeBambooWorld();window.closeBamboo();});assert.deepEqual(report.errors,[]);console.log('Bamboo R01 renderer evidence',JSON.stringify(report));
}catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
