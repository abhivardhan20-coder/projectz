/* Controlled dense conifer fixture, NOT additional Hillview placement. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/conifer-r03-browser',serve=servePublic(path.resolve('dist')),report={method:'36-tree dense controlled stand, same camera and geometry for individual vs instanced; Chromium SwiftShader, no target hardware FPS claim.',errors:[]};
const server=createServer((req,res)=>{if(req.url==='/qa-conifer'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#6e8172}canvas{display:block}</style>');return;}return serve(req,res);});
(async()=>{await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const page=await browser.newPage({viewport:{width:960,height:640}});
 page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/qa-conifer');
 report.measurements=await page.evaluate(async()=>{
  const T=await import('/game/src/vendor/three.mjs'),{Runtime}=await import('/game/src/assets/environment/vegetation/conifer-r02/index.mjs');
  const scene=new T.Scene();scene.background=new T.Color(0x81968a);scene.add(new T.HemisphereLight(0xf7fff0,0x625844,2));const sun=new T.DirectionalLight(0xfff3d4,2.8);sun.position.set(12,25,10);scene.add(sun);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,640);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(48,960/640,.1,160);camera.position.set(18,15,38);camera.lookAt(0,3,0);camera.updateMatrixWorld(true);
  const gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const ids=['C1-01','C1-02','C1-04','C1-06','C1-07','C1-10'],placements=Array.from({length:36},(_,i)=>({id:'qa-'+i,asset:ids[(i+Math.floor(i/6))%6],x:(i%6-2.5)*6,y:0,z:(Math.floor(i/6)-2.5)*6,yaw:i*.71,scale:.92+(i%3)*.08}));
  const t0=performance.now(),lib=new Runtime.ConiferLibrary(T),textureInitMs=performance.now()-t0,field=new Runtime.ConiferField(T,lib,{placements,quality:'ultra',chunkSize:64});
  const individual=new T.Group(),handles=[];let fieldMs,individualMs,stats;
  function disableCulling(group){group.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});}
  async function gpu(){if(!timer)return null;const q=gl.createQuery();if(!q)return null;try{gl.beginQuery(timer.TIME_ELAPSED_EXT,q);renderer.render(scene,camera);gl.endQuery(timer.TIME_ELAPSED_EXT);gl.finish();for(let i=0;i<30&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,8));if(gl.getParameter(timer.GPU_DISJOINT_EXT)||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;const n=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;return Number.isFinite(n)&&n>=0?n:null;}finally{gl.deleteQuery(q);}}
  async function measure(){for(let i=0;i<2;i++){renderer.render(scene,camera);gl.finish();}const samples=[];for(let i=0;i<8;i++){const t=performance.now();renderer.render(scene,camera);gl.finish();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);const info={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:(samples[3]+samples[4])/2,p95CompletedRenderMs:samples[7],gpuTimerMs:await gpu()};return info;}
  try{
   let t=performance.now();stats=field.update(camera.position);fieldMs=performance.now()-t;disableCulling(field.group);
   t=performance.now();for(const p of field.rows.filter(p=>p.lod<4)){const h=lib.create(p.asset,p.lod,{season:field.season});handles.push(h);h.group.position.set(p.x,p.y,p.z);h.group.rotation.y=p.yaw;h.group.scale.setScalar(p.scale);individual.add(h.group);}individualMs=performance.now()-t;disableCulling(individual);
   scene.add(individual);const a=await measure();individual.removeFromParent();scene.add(field.group);const b=await measure();
   // Keep the rendered canvas pixels for screenshot while releasing resources after recording.
   renderer.render(scene,camera);gl.finish();const image=renderer.domElement.toDataURL('image/png');
   return {renderer:{threeRevision:T.REVISION,renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,timerQueryAvailable:!!timer},trees:placements.length,fieldStats:stats,textureInitMs,fieldAllocationMs:fieldMs,individualWarmHandleMs:individualMs,individual:a,instanced:b,image};
  }finally{for(const h of handles)h.dispose();field.dispose();lib.dispose();renderer.dispose();}
 });
 const m=report.measurements;assert.equal(m.fieldStats.selected,36);assert.equal(m.individual.triangles,m.instanced.triangles);assert.ok(m.instanced.triangles>0&&m.instanced.calls<m.individual.calls);await fs.writeFile(out+'/dense-conifer.png',Buffer.from(m.image.split(',')[1],'base64'));delete m.image;assert.deepEqual(report.errors,[]);console.log('Dense conifer browser measurements',JSON.stringify(m));
}catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
