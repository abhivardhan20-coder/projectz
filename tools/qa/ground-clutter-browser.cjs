/* Real renderer comparison on canonical Hillview terrain, and independent
 * playable-world samples. QA HTTP endpoints are never part of public dist. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createServer}=require('node:http'),{chromium}=require('playwright'),{servePublic}=require('./public-http.cjs');
const out='qa-artifacts/natural-ground-clutter-browser',serve=servePublic(path.resolve('dist')),errors=[],report={method:'Pinned Three.js public runtime; Chromium SwiftShader. Same actual map rows, camera, material maps and LOD in individual/batched comparisons. Completed render wall times are software-renderer measurements, not hardware GPU frame times.',comparison:[],gameplay:[],errors};
const server=createServer((req,res)=>{if(req.url==='/qa-ground-clutter'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#29342b;color:white;font:16px Arial}header{height:40px;display:flex;align-items:center;justify-content:center}canvas{display:block}</style></head><body><header id="label">Hillview natural ground clutter</header></body></html>');return;}return serve(req,res);});
const observe=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});};
(async()=>{
 await fs.mkdir(out,{recursive:true});const audit=JSON.parse(await fs.readFile('qa-artifacts/natural-ground-clutter/catalog-and-placement.json','utf8'));
 const chosen=['woodland','roadside'].map(name=>({name,...audit.cells.find(c=>c.id===audit.benchmarks.find(b=>b.name===name).cell)}));assert.ok(chosen.every(c=>c.rows.length>0));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:1120,height:740},deviceScaleFactor:1});observe(page);await page.goto(url+'/qa-ground-clutter');
  await page.evaluate(async()=>{
   const T=await import('/game/src/vendor/three.mjs'),{Runtime,Geometry}=await import('/game/src/assets/environment/natural-clutter/ground-clutter/index.mjs'),{createGroundClutterChunk}=await import('/game/src/assets/environment/natural-clutter/ground-clutter/chunk.mjs'),{createCivilGeometry,heightAt}=await import('/game/src/world/civil-mesh.mjs'),{createGroundMaterials}=await import('/game/src/world/surface-detail.mjs');
   const pool=new Runtime.ClutterLibrary(T),groundMaterials=createGroundMaterials(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1120,700);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
   const scene=new T.Scene();scene.background=new T.Color(0xb7c4c3);scene.add(new T.HemisphereLight(0xf1f5df,0x76705b,2.0));const sun=new T.DirectionalLight(0xfff2ce,2);sun.position.set(30,50,12);scene.add(sun);const camera=new T.PerspectiveCamera(54,1120/700,.1,180);
   let cleanup=()=>{};
   function measure(){
    for(let i=0;i<3;i++){renderer.render(scene,camera);renderer.getContext().finish();}
    const frames=[];for(let i=0;i<9;i++){const t=performance.now();renderer.render(scene,camera);renderer.getContext().finish();frames.push(performance.now()-t);}
    frames.sort((a,b)=>a-b);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,medianCompletedRenderMs:frames[4],p95CompletedRenderMs:frames[8],geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
   }
   window.compareNatural=(cell,quality,batched)=>{
    cleanup();let disposers=[];cleanup=()=>{for(const fn of disposers.reverse())fn();};
    const [i,j]=cell.id.split(':').map(Number),x=i*30+15,z=j*30+15,y=heightAt(x,z),lod=quality==='high'?0:2,limit=Math.ceil(cell.rows.length*(quality==='high'?1:.48)),rows=cell.rows.filter((r,i)=>r.solid||i<limit);
    const terrain=new T.Mesh(createCivilGeometry(T,i,j),groundMaterials.materials);scene.add(terrain);disposers.push(()=>{terrain.removeFromParent();terrain.geometry.dispose();});
    const target=rows.find(r=>r.solid)??rows.find(r=>r.habitat.roadside)??rows[0];
    camera.position.set(x+12,y+20,z+24);camera.lookAt(x,y,z);
    let stats;
    if(batched){const h=createGroundClutterChunk(T,pool,rows,{lod,limit:rows.length});scene.add(h.group);disposers.push(()=>h.dispose());stats=h.stats();}
    else{let draws=0,triangles=0;for(const row of rows){const h=pool.create(row.asset,lod,{condition:row.condition});h.group.position.set(row.x,row.y,row.z);h.group.quaternion.fromArray(row.quaternion);h.group.scale.setScalar(row.scale);scene.add(h.group);draws+=h.stats.drawCalls;triangles+=h.stats.triangles;disposers.push(()=>h.dispose());}stats={draws,triangles,instances:rows.length};}
    // Equal-workload comparison: individually culled meshes and chunk-level
    // culling are deliberately disabled in this isolated measurement only.
    // The playable host benchmark retains normal production frustum culling.
    scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    pool.setMoisture(.35);document.querySelector('#label').textContent=cell.name+' · Hillview '+cell.id+' · '+quality+' · '+(batched?'chunk instancing':'individual native meshes');
    const metrics=measure();if(!metrics.calls||!metrics.triangles||!Number.isFinite(metrics.medianCompletedRenderMs))throw Error('Invalid renderer metrics');
    return {cell:cell.id,quality,batched,lod,stats,metrics,target:target?.asset};
   };
   window.closeNatural=()=>{cleanup();pool.dispose();groundMaterials.dispose();renderer.dispose();return {leases:pool.cache.size,materials:pool.materials.size};};
   window.groundInfo={threeRevision:T.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  });
  report.renderer=await page.evaluate(()=>window.groundInfo);
  for(const cell of chosen)for(const quality of ['high','low']){
   const pair=[];
   for(const batched of [false,true]){const result=await page.evaluate(({cell,quality,batched})=>window.compareNatural(cell,quality,batched),{cell,quality,batched});pair.push(result);await page.screenshot({path:out+'/'+cell.name+'-'+quality+'-'+(batched?'instanced':'individual')+'.png',timeout:30000});}
   assert.equal(pair[0].stats.triangles,pair[1].stats.triangles);assert.ok(pair[1].stats.draws<=pair[0].stats.draws);assert.equal(pair[0].metrics.triangles,pair[1].metrics.triangles);report.comparison.push({name:cell.name,cell:cell.id,quality,individual:pair[0],instanced:pair[1]});
  }
  assert.deepEqual(await page.evaluate(()=>window.closeNatural()),{leases:0,materials:0});await page.close();
  // Public playable host sample: save a legitimate spawn on dry, clear terrain.
  for(const cell of chosen){
   const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});observe(p);
   await p.goto(url+'/?envDiagnostics=1&quality=low&weather=clear&infected=off&shadows=off');
   const state=await p.evaluate(async cell=>{
    const {newGame}=await import('/game/src/gameplay/survival-state.mjs'),{createSaveStore}=await import('/game/src/persistence/save-store.mjs'),{heightAt}=await import('/game/src/world/civil-mesh.mjs'),{naturalGroundAllowed}=await import('/game/src/world/natural-ground-clutter.mjs'),{dressingPlan}=await import('/game/src/world/hillview-terrain-dressing.mjs');
    const [i,j]=cell.id.split(':').map(Number),base=dressingPlan(cell.id),target=cell.rows.find(r=>r.kind===5||r.kind===2)??cell.rows[0],candidates=[];
    for(let x=i*30+1;x<(i+1)*30-1;x+=.6)for(let z=j*30+1;z<(j+1)*30-1;z+=.6){
     if(!naturalGroundAllowed(x,z)||cell.rows.some(r=>x>r.footprint[0]-.45&&x<r.footprint[2]+.45&&z>r.footprint[1]-.45&&z<r.footprint[3]+.45)||base.some(r=>Math.hypot(x-r.x,z-r.z)<r.pad+.5))continue;
     const d=Math.hypot(x-target.x,z-target.z);if(d>=1.5&&d<=8)candidates.push({x,z,score:Math.abs(d-4)});
    }
    candidates.sort((a,b)=>a.score-b.score);const q=candidates[0];if(!q)throw Error('No safe benchmark spawn in '+cell.id);
    const s=newGame([q.x,heightAt(q.x,q.z),q.z]);s.player.yaw=Math.atan2(q.x-target.x,q.z-target.z);s.world.time=12*3600;const store=createSaveStore();try{await store.save(s);}finally{await store.close();}return {position:s.player.position,target:[target.x,target.y,target.z]};
   },cell);
   const start=Date.now();await p.getByRole('button',{name:'Continue saved game'}).click();await p.waitForFunction(()=>document.querySelector('#menu').hidden||document.querySelector('#status').classList.contains('danger'),null,{timeout:90000,polling:300});
   assert.equal(await p.locator('#menu').isHidden(),true,await p.locator('#status').textContent());
   await p.waitForFunction(id=>window.hillviewEnvironmentDiagnostics().naturalClutter?.owners?.some(c=>c.id===id&&c.instances>0),cell.id,{timeout:90000,polling:300});
   const samples=await p.evaluate(()=>new Promise(resolve=>{let prev=performance.now(),a=[];function frame(now){a.push(now-prev);prev=now;if(a.length>=19)resolve(a.slice(1));else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
   const diag=await p.evaluate(()=>window.hillviewEnvironmentDiagnostics());assert.equal(diag.renderMode,'webgl2');samples.sort((a,b)=>a-b);report.gameplay.push({name:cell.name,cell:cell.id,...state,startAndSettleMs:Date.now()-start,medianFrameMs:samples[9],p95FrameMs:samples[17],renderer:diag.renderer,naturalClutter:diag.naturalClutter,resources:diag.town?.resources??null});
   await p.screenshot({path:out+'/'+cell.name+'-playable.png',timeout:30000});await p.close();
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({renderer:report.renderer,comparison:report.comparison,gameplay:report.gameplay.map(({name,cell,medianFrameMs,p95FrameMs,renderer,naturalClutter})=>({name,cell,medianFrameMs,p95FrameMs,renderer,naturalClutter}))},null,2));
 }catch(e){report.failure=String(e);throw e;}finally{await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
