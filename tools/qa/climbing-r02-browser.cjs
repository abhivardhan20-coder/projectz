/* Render the real streamed Hillview world using the public native modules.
 * No synthetic wall, demo terrain, secondary Three.js or QA-only asset generator. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/climbing-r02-browser',serve=servePublic(path.resolve('dist')),errors=[],report={method:'Canonical streamed native Hillview world, actual host geometry; Chromium SwiftShader completed-render wall times, not hardware GPU performance',views:[],errors};
const server=createServer((req,res)=>{if(req.url==='/qa-climbing'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#26312c;color:white;font:16px Arial}header{height:40px;display:flex;align-items:center;justify-content:center}canvas{display:block}</style></head><body><header id="label">Hillview climbing R02</header></body></html>');return;}return serve(req,res);});
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1120,height:740},deviceScaleFactor:1});page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/qa-climbing');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{createNativeWorld}=await import('/game/src/world/native-world.mjs'),{sites,scale}=await import('/game/src/world/layout.mjs'),{heightAt}=await import('/game/src/world/civil-mesh.mjs'),{newGame}=await import('/game/src/gameplay/survival-state.mjs');
   const scene=new T.Scene();scene.background=new T.Color(0xb7c5c0);scene.add(new T.HemisphereLight(0xf1f5df,0x7c806c,2.0));const sun=new T.DirectionalLight(0xfff0dc,2.4);sun.position.set(75,90,20);scene.add(sun);
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1120,700);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
   const camera=new T.PerspectiveCamera(54,1120/700,.05,500),world=createNativeWorld({parent:scene,dressTerrain:true,richTown:true,interactiveVegetation:false,siteOptions:{textureSize:64},streamOptions:{radius:0,maxNewTerrain:1,maxNewSites:8,terrainCache:0,siteCache:0},onError:(kind,id,e)=>console.error(kind,id,e.message)});
   const state=newGame([20,6,110]);world.climbing.bindState(state);world.town.clutter.bindState(state);world.town.resources.bindState(state);
   async function settle(at,quality,time=0,rounds=8){
    for(let i=0;i<rounds;i++){
     const environment={actorPosition:at,quality,worldTime:time,wind:[.28,.15],rain:.10,power:true,containers:state.world.containers,viewportHeight:700};
     world.tick(.22,camera,environment);await Promise.all([world.dressing.whenIdle(),world.town.whenIdle(),world.climbing.whenIdle()]);
    }
   }
   window.captureClimbing=async({owner,kind,view,season})=>{
    const key=owner.split(':').slice(1).join(':'),p=owner.startsWith('site:')?sites.find(s=>s.id===key).center.map(n=>n*scale):key.split(':').map(n=>(Number(n)+.5)*30),at=[p[0],heightAt(...p),p[1]];
    for(let i=0;i<5;i++)await world.update(...p);
    let rec;
    for(let i=0;i<30&&!rec;i++){await settle(at,'high',0,1);rec=world.climbing.records(owner).find(r=>kind==='facade'?['wall','corner'].includes(r.spec.kind):r.spec.kind===kind);}
    if(!rec)return {owner,kind,status:'no-fit',stats:world.climbing.stats()};
    const s=rec.spec,h=rec.handle,b=h.stats(),center=new T.Vector3(...b.min).add(new T.Vector3(...b.max)).multiplyScalar(.5);
    const outward=s.normal?new T.Vector3(...s.normal):s.approach?new T.Vector3(s.approach[0]-s.center[0],0,s.approach[2]-s.center[2]).normalize():new T.Vector3(1,0,0);if(outward.lengthSq()<.2)outward.set(1,0,0);
    const dist=view==='close'?Math.max(2.4,center.y-b.min[1]+1.5):18;
    camera.position.copy(center).addScaledVector(outward,dist);camera.position.y+=view==='close'?.45:5.5;camera.lookAt(center);camera.updateMatrixWorld(true);
    const time=season==='autumn'?90*86400:season==='winter'?180*86400:0;
    await settle(camera.position.toArray(),view==='close'?'high':'low',time,8);
    const latest=world.climbing.records(owner).find(r=>r.spec.id===s.id);if(!latest)throw Error('Host lost during detail change');
    document.querySelector('#label').textContent=s.id+' · '+s.kind+' · '+view+' · '+latest.handle.season+' · LOD'+latest.handle.lod;
    const samples=[];for(let i=0;i<7;i++){const t=performance.now();renderer.render(scene,camera);renderer.getContext().finish();if(i>0)samples.push(performance.now()-t);}
    samples.sort((a,b)=>a-b);return {owner,kind:s.kind,status:'mounted',id:s.id,variant:s.recipe.variantId,view,season:latest.handle.season,host:latest.handle.stats(),camera:camera.position.toArray(),renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,medianCompletedRenderMs:(samples[2]+samples[3])/2},world:world.climbing.stats()};
   };
   window.closeClimbing=async()=>{await world.close();renderer.dispose();return world.climbing.stats();};
   window.climbingRenderer={threeRevision:T.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  });
  report.renderer=await page.evaluate(()=>window.climbingRenderer);
  for(const [owner,kind] of [['site:A02','facade'],['site:A05','facade'],['site:A04','fence'],['site:B02','balcony'],['cell:0:3','tree']]){
   for(const [view,season] of [['close','summer'],['distant','autumn']]){
    const v=await page.evaluate(args=>window.captureClimbing(args),{owner,kind,view,season});report.views.push(v);
    if(v.status==='mounted'){assert.ok(v.renderer.calls>0&&v.renderer.triangles>0&&v.host.triangles>0);await page.screenshot({path:out+'/'+owner.replaceAll(':','-')+'-'+kind+'-'+view+'.png',timeout:30000});}
    else break;
   }
  }
  assert.ok(report.views.some(v=>v.owner==='site:A02'&&v.status==='mounted'),'No actual streamed wall capture');
  assert.ok(report.views.some(v=>v.kind==='tree'&&v.status==='mounted'),'No actual streamed woodland trunk capture');
  const closed=await page.evaluate(()=>window.closeClimbing());assert.equal(closed.owners,0);assert.equal(closed.pool?.refs??0,0);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({renderer:report.renderer,views:report.views.map(v=>({owner:v.owner,kind:v.kind,status:v.status,view:v.view,host:v.host,renderer:v.renderer}))},null,2));
 }catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
