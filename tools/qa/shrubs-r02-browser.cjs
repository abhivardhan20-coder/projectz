/* Same canonical world and geometry, comparison of native instances to
 * individually submitted meshes; public playable host captures as a separate
 * check. No donor demo scene or arbitrary vegetation fixture. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/shrubs-r02-browser',serve=servePublic(path.resolve('dist')),errors=[],report={method:'Canonical streamed world; equal-workload native instance/individual comparison; Chromium SwiftShader completed-render times and playable RAF times are software-runner measurements, not hardware GPU performance',comparisons:[],gameplay:[],errors};
const server=createServer((req,res)=>{if(req.url==='/qa-shrubs'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#27332b;color:white;font:16px Arial}header{height:40px;display:flex;align-items:center;justify-content:center}canvas{display:block}</style></head><body><header id="label">Hillview shrubs R02</header></body></html>');return;}return serve(req,res);});
const observe=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});};
(async()=>{
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const url='http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:1120,height:740},deviceScaleFactor:1});observe(page);await page.goto(url+'/qa-shrubs');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{createNativeWorld}=await import('/game/src/world/native-world.mjs'),{sites,scale}=await import('/game/src/world/layout.mjs'),{heightAt}=await import('/game/src/world/civil-mesh.mjs'),{canOccupy}=await import('/game/src/player/navigation.mjs'),{newGame}=await import('/game/src/gameplay/survival-state.mjs');
   const scene=new T.Scene();scene.background=new T.Color(0xb5c4b9);scene.add(new T.HemisphereLight(0xf0f7e5,0x77836d,2.0));const sun=new T.DirectionalLight(0xfff1dc,2.3);sun.position.set(65,100,40);scene.add(sun);
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1120,700);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
   const camera=new T.PerspectiveCamera(54,1120/700,.05,500),world=createNativeWorld({parent:scene,dressTerrain:true,richTown:true,interactiveVegetation:false,siteOptions:{textureSize:64},streamOptions:{radius:1,maxNewTerrain:9,maxNewSites:16,terrainCache:0,siteCache:0},onError:(kind,id,e)=>console.error(kind,id,e.message)});
   const state=newGame([13,6,106]);world.shrubs.bindState(state);world.climbing.bindState(state);world.town.clutter.bindState(state);world.town.resources.bindState(state);
   async function settle(at,quality,rounds=8){for(let i=0;i<rounds;i++){world.tick(.22,camera,{actorPosition:at,quality,worldTime:12*3600,wind:[.28,.15],rain:.1,power:true,containers:state.world.containers,viewportHeight:700});await Promise.all([world.dressing.whenIdle(),world.town.whenIdle(),world.climbing.whenIdle()]);}}
   function metrics(){const samples=[];for(let i=0;i<9;i++){const t=performance.now();renderer.render(scene,camera);renderer.getContext().finish();if(i>0)samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:(samples[3]+samples[4])/2,p95CompletedRenderMs:samples.at(-1),geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};}
   let restore=()=>{};
   window.chooseGarden=async()=>{
    for(const id of ['A01','A02','A03','A04','A05','A06']){
     const at=sites.find(s=>s.id===id).center.map(v=>v*scale);
     for(let i=0;i<4;i++)await world.update(...at);
     for(let i=0;i<65&&!world.shrubs.records('site:'+id).length;i++)await settle([at[0],heightAt(...at),at[1]],'high',1);
     if(world.shrubs.records('site:'+id).some(r=>r.block))return 'site:'+id;
    }
    throw Error('No streamed modular garden hedge');
   };
   window.compareShrubs=async({owner,view})=>{
    restore();const key=owner.split(':').slice(1).join(':'),p=owner.startsWith('site:')?sites.find(s=>s.id===key).center.map(n=>n*scale):key.split(':').map(n=>(Number(n)+.5)*30),at=[p[0],heightAt(...p),p[1]];
    for(let i=0;i<5;i++)await world.update(...p);
    for(let i=0;i<65&&!world.shrubs.records(owner).length;i++)await settle(at,'high',1);
    const rows=world.shrubs.records(owner),targets=owner.startsWith('site:')?rows.filter(r=>r.block):rows.filter(r=>r.kind===4||r.kind===8);
    if(!targets.length)throw Error('No fitted shrub target in '+owner);
    const candidates=[];
    for(const r of targets){
     const target=[r.position[0],r.position[1]+Math.min(.9,r.graph.height*.55*r.scale),r.position[2]];
     for(let i=0;i<24;i++)for(const d of [1.8,2.5,3.4,4.2,5.2]){
      const a=i*Math.PI/12,dx=Math.cos(a),dz=Math.sin(a),x=r.position[0]+dx*d,z=r.position[2]+dz*d,pos=[x,heightAt(x,z),z];
      if(!canOccupy(world,pos))continue;
      // Test visibility to the outside of the actual blocking hedge core,
      // not to a point inside that core. All intervening collision remains.
      const b=r.block,co=Math.cos(b?.yaw??0),si=Math.sin(b?.yaw??0);
      const edge=b?Math.min(b.hx/Math.max(1e-6,Math.abs(dx*co-dz*si)),b.hz/Math.max(1e-6,Math.abs(dx*si+dz*co)))+.10:.12;
      const contact=new T.Vector3(target[0]+dx*edge,target[1],target[2]+dz*edge),eye=new T.Vector3(x,pos[1]+1.62,z),delta=contact.sub(eye),length=delta.length();let clear=true;
      for(let t=.12;t<length-.08;t+=.12)if(!canOccupy(world,eye.clone().addScaledVector(delta,t/length).toArray(),{radius:.03,height:.05})){clear=false;break;}
      if(clear)candidates.push({r,target,pos,score:Math.abs(d-3.4)+(r.placement.role==='corner'?.25:0)});
     }
    }
    candidates.sort((a,b)=>a.score-b.score);const chosen=candidates[0];if(!chosen)throw Error('No real clear shrub approach '+owner+' among '+targets.length+' plants');
    const {r,target,pos:spawn}=chosen;
    state.player.position=spawn.slice();state.player.yaw=Math.atan2(spawn[0]-target[0],spawn[2]-target[2]);state.world.time=12*3600;
    const direction=new T.Vector3(spawn[0]-target[0],0,spawn[2]-target[2]).normalize(),center=new T.Vector3(...target);
    if(view==='close')camera.position.set(spawn[0],spawn[1]+1.62,spawn[2]);else{camera.position.copy(center).addScaledVector(direction,16);camera.position.y=spawn[1]+6;}
    camera.lookAt(center);camera.updateMatrixWorld(true);
    await settle(camera.position.toArray(),view==='close'?'high':'low',12);
    const batches=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Shrubs R02 ')){let q=o;while(q){if(!q.visible)return;q=q.parent;}batches.push(o);}});
    if(!batches.length)throw Error('No actual native shrub batches');
    const clones=[],originals=batches.map(m=>({m,cull:m.frustumCulled}));
    for(const m of batches){
     m.frustumCulled=false;const matrix=new T.Matrix4();
     for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix);const mesh=new T.Mesh(m.geometry,m.material);mesh.matrix.copy(matrix);mesh.matrixAutoUpdate=false;mesh.customDepthMaterial=m.customDepthMaterial;mesh.castShadow=m.castShadow;mesh.receiveShadow=m.receiveShadow;mesh.frustumCulled=false;mesh.visible=false;m.parent.add(mesh);clones.push(mesh);
     }
    }
    function mode(instanced){for(const m of batches)m.visible=instanced;for(const m of clones)m.visible=!instanced;document.querySelector('#label').textContent=owner+' · '+view+' · '+(instanced?'native chunk instances':'equal-workload individual meshes');}
    restore=()=>{for(const m of clones)m.removeFromParent();for(const {m,cull} of originals){m.visible=true;m.frustumCulled=cull;}restore=()=>{};};
    mode(false);const individual=metrics();mode(true);const instanced=metrics();
    window.shrubRenderMode=instanced=>{mode(instanced);renderer.render(scene,camera);renderer.getContext().finish();};return {owner,view,id:r.id,asset:r.asset,individual,instanced,world:world.shrubs.stats(),spawn:state.player.position,target,yaw:state.player.yaw};
   };
   window.closeShrubs=async()=>{restore();await world.close();renderer.dispose();return world.shrubs.stats();};
   window.shrubRenderer={threeRevision:T.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  });
  report.renderer=await page.evaluate(()=>window.shrubRenderer);const garden=await page.evaluate(()=>window.chooseGarden());
  for(const [name,owner] of [['residential',garden],['woodland','terrain:0:3']])for(const view of ['close','distant']){
   const result=await page.evaluate(args=>window.compareShrubs(args),{owner,view});report.comparisons.push({name,...result});
   assert.equal(result.individual.triangles,result.instanced.triangles,'Identical submitted geometry');assert.ok(result.instanced.calls<=result.individual.calls);assert.ok(result.world.plants>0&&result.instanced.calls>0);
   await page.evaluate(()=>{window.shrubRenderMode(true);});await page.screenshot({path:out+'/'+name+'-'+view+'-instanced.png',timeout:30000});
   await page.evaluate(()=>{window.shrubRenderMode(false);});await page.screenshot({path:out+'/'+name+'-'+view+'-individual.png',timeout:30000});
  }
  const closed=await page.evaluate(()=>window.closeShrubs());assert.equal(closed.owners,0);assert.equal(closed.pool?.leases??0,0);await page.close();
  for(const r of report.comparisons.filter(x=>x.view==='close')){
   const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});observe(p);
   await p.goto(url+'/?envDiagnostics=1&quality=low&weather=clear&infected=off&shadows=off');
   await p.evaluate(async r=>{const {newGame}=await import('/game/src/gameplay/survival-state.mjs'),{createSaveStore}=await import('/game/src/persistence/save-store.mjs'),s=newGame(r.spawn);s.player.yaw=r.yaw;s.world.time=12*3600;const store=createSaveStore();try{await store.save(s);}finally{await store.close();}},r);
   const start=Date.now();await p.getByRole('button',{name:'Continue saved game'}).click();await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000,polling:300});
   assert.equal(await p.locator('#menu').isHidden(),true,await p.locator('#status').textContent());
   await p.waitForFunction(({owner,spawn})=>window.hillviewEnvironmentDiagnostics().shrubs?.rows?.some(row=>row.id.startsWith('shrub:r02:'+owner+':')&&Math.hypot(row.position[0]-spawn[0],row.position[2]-spawn[2])<8),{owner:r.owner,spawn:r.spawn},{timeout:90000,polling:300});
   const frames=await p.evaluate(()=>new Promise(resolve=>{let prev=performance.now(),a=[];function frame(now){a.push(now-prev);prev=now;if(a.length>=21)resolve(a.slice(1));else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
   const d=await p.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(d.renderMode,'webgl2');frames.sort((a,b)=>a-b);
   report.gameplay.push({name:r.name,owner:r.owner,spawn:r.spawn,asset:r.asset,startAndSettleMs:Date.now()-start,medianFrameMs:(frames[9]+frames[10])/2,p95FrameMs:frames[18],renderer:d.renderer,sameTarget:d.shrubs.rows.some(row=>row.id===r.id),nearbyPlants:d.shrubs.rows.filter(row=>Math.hypot(row.position[0]-r.spawn[0],row.position[2]-r.spawn[2])<8),shrubs:d.shrubs});
   await p.screenshot({path:out+'/'+r.name+'-playable.png',timeout:30000});await p.close();
  }
  assert.deepEqual(errors,[]);console.log('Shrub browser measurements',JSON.stringify({renderer:report.renderer,comparisons:report.comparisons.map(({name,owner,view,individual,instanced,world})=>({name,owner,view,individual,instanced,plants:world.plants,hedges:world.hedges})),gameplay:report.gameplay.map(({name,owner,medianFrameMs,p95FrameMs,renderer,shrubs})=>({name,owner,medianFrameMs,p95FrameMs,renderer,plants:shrubs.plants}))}));
 }catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
