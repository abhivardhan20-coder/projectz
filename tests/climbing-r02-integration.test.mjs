import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import * as C from '../game/src/assets/environment/vegetation/climbing-r02/index.mjs';
import {climbingGraph,canonicalCuts,projectedClimbingBuffers,fitClimbingGraph,createHostedClimbingPool} from '../game/src/assets/environment/vegetation/climbing-r02/hosted.mjs';
import {siteClimbingCandidates,treeClimbingCandidates,groundClimbingCandidates,fenceClimbingCandidates} from '../game/src/world/climbing-hosts.mjs';
import {createClimbingWorld,climbingSeason,hostedClimbingLOD} from '../game/src/world/climbing-world.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createBoundaryConstructionKit} from '../game/src/assets/architecture/boundary.mjs';
import {dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {yardPlan} from '../game/src/world/town-dressing.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {equipWorkshop} from '../game/src/gameplay/workshop-state.mjs';
import {savedClimbingCuts,storeClimbingCuts} from '../game/src/gameplay/climbing-state.mjs';
import {heightAt,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {canOccupy,collisionShape} from '../game/src/player/navigation.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const seasons=['spring','summer','autumn','winter'];
const fit=specs=>specs.find(s=>fitClimbingGraph(s.recipe,s.project));
const row=s=>({id:s.id,kind:s.kind,recipe:s.recipe,center:s.center,approach:s.approach,normal:s.normal});
const reserved=a=>yardPlan(a).filter(p=>p.pad>0).map(p=>[p.x-p.pad,p.z-p.pad,p.x+p.pad,p.z+p.pad]);
test('all 80 R02 donor IDs preserve the original 1280 seasonal LOD buffers, graph identity and compatible source pruning',()=>{
 assert.equal(C.models.length,80);assert.equal(new Set(C.models.map(v=>v.id)).size,80);assert.equal(new Set(C.models.map(v=>v.family)).size,7);
 const totals=[0,0,0,0];let prunable=0;
 for(const m of C.models){
  const g=C.createClimbingStructure(m.id);assert.deepEqual(C.createClimbingStructure(m.id),g);
  for(let lod=0;lod<4;lod++)for(const season of seasons){
   const b=C.buildClimbingBuffers(g,lod,{season});
   for(const p of Object.values(b.parts)){
    if(!p.index.length)continue;const n=p.position.length/3;
    assert.ok(p.position.every(Number.isFinite)&&p.normalHint.every(Number.isFinite)&&p.index.every(i=>Number.isInteger(i)&&i>=0&&i<n),m.id);
    assert.equal(p.uv.length,n*2);assert.equal(p.color.length,n*3);assert.equal(p.flex.length,n);assert.equal(p.phase.length,n);assert.equal(p.normalHint.length,n*3);
    if(season==='summer')totals[lod]+=p.index.length/3;
   }
  }
  const side=g.stems.find(s=>s.order>0);if(side){const p=C.pruneClimbingStructure(g,side.id);assert.deepEqual(C.restoreClimbingState(C.serializeClimbingState(p)).stems,p.stems);prunable++;}
 }
 assert.deepEqual(totals,[2024296,545656,104288,29058]);assert.equal(prunable,54);assert.throws(()=>C.restoreClimbingState({version:1}),/R02/);
 console.log('Climbing donor audit',JSON.stringify({variants:80,seasonalLODs:1280,triangles:totals,prunable}));
});
test('actual house and apartment source charts select fit-checked, distinct facade and balcony hosts',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),accepted=[];
 try{
  for(const id of ['A02','A04','A05','A06','G01-HOUSE','B02']){
   const a=lib.instantiate(id),candidates=siteClimbingCandidates(a,{reserved:reserved(a)}),s=fit(candidates);
   if(s){
    const g=climbingGraph(s.recipe);assert.deepEqual(siteClimbingCandidates(a,{reserved:reserved(a)}).map(row),candidates.map(row));
    const matrix=a.group.matrixWorld.clone().invert(),collisions=a.collision().filter(c=>!c.walkable&&c.blocksMovement!==false).map(c=>({c,shape:collisionShape(c)})).filter(r=>r.shape);
    for(let lod=0;lod<4;lod++){
     const b=projectedClimbingBuffers(g,lod,'summer',s.project);assert.ok(b&&b.triangles>0,s.id);
     for(const p of Object.values(b.parts)){
      const pos=p.position;for(let i=0;i<pos.length;i+=3){
       const w=new T.Vector3(pos[i],pos[i+1],pos[i+2]),q=w.applyMatrix4(matrix).toArray();
       assert.ok(q.every(Number.isFinite),s.id);
       // Exclude all authored static wall volumes, including thin exterior skins.
       for(const {c,shape} of collisions){const dx=q[0]-shape.center[0],dz=q[2]-shape.center[2],co=Math.cos(shape.yaw),si=Math.sin(shape.yaw);assert.ok(!(Math.abs(q[1]-shape.center[1])<shape.half[1]-.004&&Math.abs(dx*co-dz*si)<shape.half[0]-.004&&Math.abs(dx*si+dz*co)<shape.half[2]-.004),s.id+' penetrates '+(c.id??c.kind));}
      }
     }
    }
    accepted.push(row(s));if(s.approach)assert.ok(canOccupy({stream:{activeBuildings:()=>[a],canEnterCell:()=>true}},s.approach),s.id);
   }
   a.dispose();
  }
 }finally{lib.dispose();reset();}
 assert.ok(accepted.some(s=>s.kind==='wall'),'No verified house wall placement');assert.ok(accepted.some(s=>s.kind==='balcony'),'No verified balcony placement');
 console.log('Climbing real site hosts',JSON.stringify(accepted));
});
test('canonical groundcover, actual woodland trunk triangles and privacy-fence surfaces provide deterministic support',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary(),sitesLib=makeSiteLibrary({textureSize:64}),kit=createBoundaryConstructionKit({THREE:T}),root=new T.Group();let tree,fh;
 try{
  const id='0:3',p=dressingPlan(id).find(r=>r.key==='woodland-r03');assert.ok(p);tree=await lib.create(p.key,p.id,{lod:p.lod});tree.group.position.set(p.x,p.y,p.z);tree.group.rotation.y=p.yaw;root.add(tree.group);
  const s=fit(treeClimbingCandidates('cell:'+id,root,tree,'tree'));assert.ok(s,'No fit on actual trunk triangles');const g=climbingGraph(s.recipe),b=projectedClimbingBuffers(g,0,'summer',s.project);assert.ok(b?.triangles>0);
  const q=s.project(g.nodes[0].point,g.nodes[0].normal);assert.ok(q?.p.every(Number.isFinite));assert.ok(q.p[1]>=p.y);
  let ground=null;
  for(let i=1;i<5&&!ground;i++)for(let j=0;j<5&&!ground;j++){
   const cell=i+':'+j,a=dressingPlan(cell).find(r=>r.key==='climbing-r02');if(a)ground=fit(groundClimbingCandidates('cell:'+cell,root,a));
  }
  assert.ok(ground,'No native groundcover anchor');const gb=projectedClimbingBuffers(climbingGraph(ground.recipe),0,'summer',ground.project);for(const part of Object.values(gb.parts))for(let i=0;i<part.position.length;i+=3){const [x,y,z]=part.position.slice(i,i+3);assert.ok(y>=heightAt(x,z)-.00002);assert.ok(['grass','woodland'].includes(surfaceAt(x,z)));}
  const a=sitesLib.instantiate('A04'),fp=yardPlan(a).find(p=>p.id==='BOUNDARY_WoodenPrivacyFence');assert.ok(fp,'No actual privacy fence in A04 yard');fh=kit.create(fp.id,{length:fp.length,height:fp.height,lod:2,quality:'low'});fh.root.position.set(fp.x,heightAt(fp.x,fp.z),fp.z);fh.root.rotation.y=fp.yaw;root.add(fh.root);
  const fs=fit(fenceClimbingCandidates('site:A04',root,fh.root,fh,fp.identity));assert.ok(fs,'No actual privacy-fence fit');
  console.log('Climbing tree/ground/fence supports',JSON.stringify([row(s),row(ground),row(fs)]));
 }finally{fh?.dispose();kit.dispose();tree?.dispose();await lib.close();sitesLib.dispose();reset();}
});
test('shared native materials and cached geometry survive detail replacement and are released on world close',()=>{
 const pool=createHostedClimbingPool(T,{maxIdle:1}),root=new T.Group();let h1,h2;
 const spec={id:'climb:r02:cell:0:3:ground',kind:'ground',signature:'12345678',recipe:{variantId:'CV-03-01',host:'ground',seed:48291,stage:'emerging',state:'natural',coverage:.6,recipe:1,support:'12345678'},project:(p,n)=>({p:[p[0]+10,p[1]+1,p[2]+10],n}),center:[10,1,10]};
 try{
  h1=pool.create(spec,{lod:2});h2=pool.create(spec,{lod:2});root.add(h1.group,h2.group);const a=h1.group.children[0].children[0],b=h2.group.children[0].children[0];assert.equal(a.geometry,b.geometry);assert.equal(a.material,b.material);assert.equal(a.customDepthMaterial,b.customDepthMaterial);
  assert.equal(pool.stats().refs,2);const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};a.material.onBeforeCompile(shader);assert.match(shader.vertexShader,/pzClimbMove/);
  pool.advance(.05,{wind:[.2,.3]});assert.ok(shader.uniforms.uTime.value>.0);
  const old=h1.stats();h1.replace(0,'summer',[]);assert.ok(h1.stats().triangles>old.triangles);h1.replace(3,'winter',[]);assert.ok(h1.stats().triangles<h2.stats().triangles);assert.throws(()=>h1.replace(5,'summer',[]),/Invalid/);
  assert.equal(pool.stats().refs,2);h1.dispose();h1.dispose();h2.dispose();assert.equal(pool.stats().refs,0);assert.ok(pool.stats().geometries<=1);assert.equal(root.children.length,0);
 }finally{h1?.dispose();h2?.dispose();pool.dispose();}
 assert.deepEqual(pool.stats(),{live:0,geometries:0,materials:0,refs:0});
});
test('revision-qualified branch cuts retain identity across pruning and save load; incompatible states are rejected',()=>{
 const recipe={variantId:'CV-02-04',seed:71234,host:'brick',stage:'young',state:'natural',coverage:.72,recipe:1,support:'12345678'},g=climbingGraph(recipe),s=g.stems.find(s=>s.order>0);assert.ok(s);
 const id='climb:r02:site:A02:wall-12',state=newGame([83,5,76]);const before=climbingGraph(recipe),cuts=canonicalCuts(recipe,[s.id,s.id]);storeClimbingCuts(state,id,recipe,cuts);
 const saved=validateSave(JSON.parse(JSON.stringify(state)));assert.deepEqual(savedClimbingCuts(saved,id,recipe),cuts);assert.ok(climbingGraph(recipe,cuts).stems.length<before.stems.length);
 assert.throws(()=>savedClimbingCuts(saved,id,{...recipe,support:'87654321'}),/recipe mismatch/);
 assert.throws(()=>validateSave({...saved,world:{...saved.world,climbingR02:{...saved.world.climbingR02,version:1}}}),/R02/);
 assert.throws(()=>climbingGraph(recipe,[0]),/side-branch/);assert.throws(()=>climbingGraph(recipe,[999999]),/side-branch/);
 assert.equal(validateSave(newGame([20,5,20])).world.climbingR02,undefined);
 assert.equal(climbingSeason(0),'summer');assert.equal(climbingSeason(90*86400),'autumn');assert.equal(climbingSeason(180*86400),'winter');assert.equal(climbingSeason(270*86400),'spring');
 assert.equal(hostedClimbingLOD(4,'high'),0);assert.equal(hostedClimbingLOD(70,'high'),3);
});
test('streamed world wall plant supports existing shears, line of sight, pruning and repeat eviction',async()=>{
 const reset=installCanvasDouble(),errors=[],world=createNativeWorld({dressTerrain:true,interactiveVegetation:false,richTown:false,streamOptions:{radius:1,maxNewTerrain:9,maxNewSites:8,terrainCache:0,siteCache:0},siteOptions:{textureSize:64},onError:(...e)=>errors.push(e)});
 const state=newGame([100,5,75]);world.climbing.bindState(state);
 try{
  const def=sites.find(s=>s.id==='A02'),at=def.center.map(v=>v*scale);
  for(let i=0;i<4;i++)await world.update(...at);
  const a=world.stream.activeBuildings().find(s=>s.id==='A02');assert.ok(a);
  const env={actorPosition:[at[0],heightAt(...at),at[1]],quality:'high',worldTime:0};
  for(let i=0;i<10&&!world.climbing.records('site:A02').length;i++){world.tick(.1,null,env);await world.dressing.whenIdle();await world.climbing.whenIdle();}
  const r=world.climbing.records('site:A02')[0];assert.ok(r,'No streamed A02 host');assert.ok(r.spec.approach);
  state.player.position=r.spec.approach.slice();assert.ok(canOccupy(world,state.player.position),'Authored approach must be in a loaded, traversable cell');const cam=new T.PerspectiveCamera();cam.position.set(state.player.position[0],state.player.position[1]+1.35,state.player.position[2]);
  assert.equal(world.climbing.prune(world,cam),false,'No tool');state.player.inventory.tool_shears=1;assert.ok(equipWorkshop(state,'tool_shears'));
  let target=null;
  for(const s of r.handle.graph.stems.filter(s=>s.order>0)){
   const n=r.handle.graph.nodes[s.nodes[Math.min(2,s.nodes.length-1)]],q=r.spec.project(n.point,n.normal);if(!q)continue;cam.lookAt(...q.p);cam.updateMatrixWorld(true);target=world.climbing.target(world,cam);if(target)break;
  }
  assert.ok(target,'No reachable side branch from authored wall approach');const initial=r.handle.graph.stems.length;assert.ok(world.climbing.prune(world,cam));assert.ok(r.handle.graph.stems.length<initial);const saved=validateSave(JSON.parse(JSON.stringify(state))),cuts=savedClimbingCuts(saved,r.spec.id,r.spec.recipe);assert.ok(cuts.length);
  await world.update(14,285);assert.equal(world.climbing.records('site:A02').length,0);
  for(let i=0;i<4;i++)await world.update(...at);
  for(let i=0;i<12&&!world.climbing.records('site:A02').length;i++){world.tick(.1,null,env);await world.climbing.whenIdle();await world.dressing.whenIdle();}
  const restored=world.climbing.records('site:A02')[0];assert.ok(restored);assert.equal(restored.spec.id,r.spec.id);assert.deepEqual(restored.handle.cuts,cuts);assert.equal(restored.handle.graph.stems.length,r.handle.graph.stems.length);
  assert.deepEqual(errors,[]);
 }finally{await world.close();reset();}
 assert.equal(world.climbing.stats().owners,0);assert.equal(world.climbing.stats().pool?.refs??0,0);
});
