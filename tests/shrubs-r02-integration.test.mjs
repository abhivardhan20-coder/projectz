import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Structure,Geometry,Runtime,Textures,Impostor,models} from '../game/src/assets/environment/vegetation/shrubs-r02/index.mjs';
import {createShrubPool,shrubLOD,shrubSeason} from '../game/src/assets/environment/vegetation/shrubs-r02/chunk.mjs';
import {terrainShrubPlan,yardHedgePlan,yardShrubAllowed,shrubGroundAllowed,shrubRect,shrubOverlap,excludePlantGrass,shrubDoorClear} from '../game/src/world/shrub-layout.mjs';
import {createShrubWorld} from '../game/src/world/shrub-world.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {dressingPlan,grassPatchPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {yardPlan} from '../game/src/world/town-dressing.mjs';
import {newGame,validateSave,items} from '../game/src/gameplay/survival-state.mjs';
import {equipWorkshop} from '../game/src/gameplay/workshop-state.mjs';
import {shrubMutation,effectiveShrubState,storeShrubMutation,SHRUB_RECOVERY} from '../game/src/gameplay/shrub-state.mjs';
import {heightAt,normalAt} from '../game/src/world/civil-mesh.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const sourceTrees=base=>base.filter(p=>['woodland-r03','conifer-r02'].includes(p.key)).map(p=>({...p,radius:.4}));
const env=(state,p=state.player.position)=>({actorPosition:p,worldTime:state.world.time,quality:'high',wind:[.3,.15],power:true,containers:state.world.containers});
test('all 120 shrubs R02 IDs across five seasons and three mesh LODs are deterministic and finite',()=>{
 const totals=[0,0,0];let count=0;
 assert.equal(models.length,120);assert.equal(new Set(models.map(x=>x.id)).size,120);assert.equal(new Set(models.map(x=>x.family)).size,10);
 for(const d of models){
  assert.deepEqual(Structure.createStructure(d.id),Structure.createStructure(d.id));
  for(const season of Structure.SEASONS)for(let lod=0;lod<3;lod++){
   const g=Structure.createStructure(d.id,{season}),parts=Geometry.createPlantMesh(g,lod);
   for(const p of Object.values(parts)){if(!p.indices.length)continue;const n=p.positions.length/3;assert.ok(p.positions.every(Number.isFinite)&&p.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n),d.id);
    assert.equal(p.uvs.length,n*2);assert.equal(p.colors.length,n*3);assert.equal(p.flex.length,n);if(season==='summer')totals[lod]+=p.indices.length/3;}
   count++;
  }
 }
 assert.equal(count,1800);assert.deepEqual(totals,[524002,238902,107552]);console.log('Shrubs R02 donor audit',JSON.stringify({count,totals,families:10,variants:120}));
});
test('native reproductive states and mesh-derived distant cards are preserved; unapproved berry harvest is refused',()=>{
 const lib=new Runtime.PlantLibrary(T);
 try{
  for(let k=1;k<=10;k++){const id='SW-'+String(k).padStart(2,'0')+'-01',e=lib.acquire(id,3,{season:'summer'});try{assert.equal(Object.keys(e.geometries).length,1);assert.equal(e.geometries.impostor.index.count,18);assert.ok(e.pixels.impostor.data.some(n=>n>0));}finally{lib.release(e);}}
  const id='SW-08-01',g=Structure.createStructure(id,{state:'fruiting'});assert.ok(g.fruits.length);assert.equal(Structure.createStructure(id,{state:'harvested'}).fruits.length,0);
  const s=Runtime.initialState('berry-test',id);assert.equal(Runtime.applyEvent(s,{type:'harvest',id:g.fruits[0].id}),s);
  assert.equal(items.berry,undefined);assert.equal(items.berries,undefined);assert.equal(items.fruit.name,'Canned fruit');
 }finally{lib.dispose();}
});
test('all canonical residential parcels have deterministic, fit-checked hedge runs with safe entrances and corners',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),pool=createShrubPool(T),summary=[];
 try{
  for(const id of ['A01','A02','A03','A04','A05','A06','G01-HOUSE']){
   const a=lib.instantiate(id);try{
    const plan=yardPlan(a),base=plan.filter(p=>!p.hedge),rows=plan.filter(p=>p.hedge),runs=new Map();
    assert.deepEqual(rows,yardHedgePlan(a,base));assert.deepEqual(yardPlan(a),plan);
    for(const p of rows){assert.ok(yardShrubAllowed(a,p,base.filter(q=>q.pad>0).map(q=>shrubRect(q,.05))),id+' '+p.identity);assert.ok(shrubDoorClear(a,p));const r=pool.fit('site:'+id,p,heightAt,normalAt);assert.ok(r,id+' cannot fit '+p.identity+' '+p.id);assert.ok(r.block);const list=runs.get(p.hedgeRun)??[];list.push(p);runs.set(p.hedgeRun,list);}
    for(const run of runs.values()){
     assert.ok(run.length>=3);for(const p of run)assert.ok(run.some(q=>q!==p&&Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-1.42)<.001));assert.ok(run.some(p=>p.role==='end'));
    }
    summary.push({id,hedges:rows.length,roles:rows.map(p=>p.role),runs:runs.size});
   }finally{a.dispose();}
  }
 }finally{pool.dispose();lib.dispose();reset();}
 console.log('Hillview actual hedge layouts',JSON.stringify(summary));assert.ok(summary.reduce((n,r)=>n+r.hedges,0)>=10);assert.ok(summary.some(r=>r.roles.includes('corner')),'No supported external corner');assert.ok(summary.some(r=>r.roles.includes('connector')||r.roles.includes('slope')));
});
test('terrain habitats obey canonical dry ground, preserve tree/grass/climbing and resource exclusions',()=>{
 const reserved=[[13,102,15,104]],counts={woodland:0,meadow:0,verge:0,'neglected-vacant':0};let total=0;
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  const cell=i+':'+j,base=dressingPlan(cell),opts={trees:sourceTrees(base),reserved},rows=terrainShrubPlan(cell,base,opts);
  assert.deepEqual(rows,terrainShrubPlan(cell,base,opts));
  for(const [n,r] of rows.entries()){
   assert.ok(shrubGroundAllowed(r,{reserved}),cell);assert.ok(rows.slice(0,n).every(q=>!shrubOverlap(shrubRect(r),shrubRect(q),.12)),cell);
   for(const q of base.filter(p=>['climbing-r02','grassland'].includes(p.key)))assert.ok(!shrubOverlap(shrubRect(r),shrubRect(q,.1),.08),cell);
   counts[r.zone]++;total++;
  }
  const grass=excludePlantGrass(grassPatchPlan(cell).points,[...rows,...base.filter(p=>p.key==='climbing-r02')]);for(const p of grass)assert.ok(rows.every(r=>!shrubOverlap([p.x-.001,p.z-.001,p.x+.001,p.z+.001],shrubRect(r,.39))));
 }
 console.log('Shrubs habitat plan',JSON.stringify({total,counts}));assert.ok(counts.woodland>15);assert.ok(counts.meadow>50);assert.ok(counts.verge>0);
});
test('instanced chunk leases share donor geometry and materials and retire them after repeated detail changes',()=>{
 const pool=createShrubPool(T),root=new T.Group(),a={id:'SW-05-03',x:14,z:106,pad:1.3,yaw:.2,identity:'fern-a'},b={...a,x:17,identity:'fern-b'};
 let chunk;
 try{
  const rows=[a,b].map(p=>pool.fit('terrain:0:3',p,heightAt,normalAt));assert.ok(rows.every(Boolean));chunk=pool.buildChunk(root,rows);
  const desired=lod=>rows.map(row=>({row,lod,options:{seed:row.seed,season:'summer',state:'mature'},hidden:false}));
  chunk.refresh(desired(0),'high');const near=chunk.stats();assert.equal(near.plants,2);assert.equal(near.selected,2);assert.ok(chunk.group.children.every(m=>m.isInstancedMesh&&m.count===2));assert.equal(pool.stats().prototypes,1);
  chunk.refresh(desired(2),'low');assert.ok(chunk.stats().triangles<near.triangles);assert.equal(pool.stats().prototypes,1);
  assert.ok(chunk.group.children.every(m=>m.customDepthMaterial&&m.material.onBeforeCompile));
  chunk.dispose();chunk.dispose();assert.equal(pool.stats().leases,0);assert.equal(pool.stats().prototypes,0);assert.equal(root.children.length,0);
 }finally{chunk?.dispose();pool.dispose();}
 assert.equal(pool.stats().chunks,0);
});
test('actual native garden shears and trampling preserve source-state edits, recovery and save compatibility without minting loot',async()=>{
 const root=new T.Group(),service=createShrubWorld(),state=newGame([13,heightAt(13,106),106]),tile={id:'0:3',group:root},errors=[];
 service.bindState(state);
 const base=dressingPlan(tile.id),plan=terrainShrubPlan(tile.id,base,{trees:sourceTrees(base)}),small=plan.filter(p=>/^SW-(05|06|07|09|10)-/.test(p.id));assert.ok(small.length);
 try{
  await service.mount('terrain:0:3',root,small,env(state));service.tick([tile],[],.25,env(state));const r=service.records('terrain:0:3')[0];assert.ok(r);
  const world={stream:{canEnterCell:()=>true,activeBuildings:()=>[]},obstructs:service.obstructs},cam=new T.PerspectiveCamera();
  state.player.position=[r.position[0]+.5,heightAt(r.position[0]+.5,r.position[2]),r.position[2]];cam.position.set(state.player.position[0],state.player.position[1]+1.12,state.player.position[2]);cam.lookAt(...r.position);cam.updateMatrixWorld(true);
  assert.equal(service.maintain(world,cam),false);state.player.inventory.tool_shears=1;assert.ok(equipWorkshop(state,'tool_shears'));const before=structuredClone(state.player.inventory);
  let target=null;for(const l of r.graph.leaves){const p=new T.Vector3(...l.pos).multiplyScalar(r.scale).applyQuaternion(new T.Quaternion().fromArray(r.quaternion)).add(new T.Vector3(...r.position));cam.lookAt(p);cam.updateMatrixWorld(true);target=service.target(world,cam);if(target?.id===r.id)break;}
  assert.equal(target?.id,r.id,'reachable leaf target');assert.equal(target.type,'cut');assert.ok(service.maintain(world,cam));assert.deepEqual(state.player.inventory,before);assert.equal(shrubMutation(state,r).mode,'cut');
  const saved=validateSave(JSON.parse(JSON.stringify(state)));assert.equal(effectiveShrubState(shrubMutation(saved,r),saved.world.time).cut,true);
  service.remove('terrain:0:3');assert.equal(service.stats().pool.leases,0);await service.mount('terrain:0:3',root,small,env(state));const restored=service.records('terrain:0:3').find(x=>x.id===r.id);assert.ok(restored.graph.cut);
  state.world.time+=SHRUB_RECOVERY.cut+1;for(let i=0;i<3;i++)service.tick([tile],[],.25,env(state));assert.equal(restored.graph.state,'regrowing');
  state.world.time+=SHRUB_RECOVERY.regrowing+1;for(let i=0;i<3;i++)service.tick([tile],[],.25,env(state));assert.equal(restored.graph.state,'mature');
  state.player.position=[restored.position[0],heightAt(restored.position[0],restored.position[2]),restored.position[2]];for(let i=0;i<3;i++)service.tick([tile],[],.25,env(state));assert.equal(shrubMutation(state,restored).mode,'trampled');assert.equal(restored.graph.state,'trampled');assert.equal(service.obstructs(state.player.position,{radius:.23,height:1.68}),false);
  state.world.time+=SHRUB_RECOVERY.trample+1;for(let i=0;i<3;i++)service.tick([tile],[],.25,env(state));assert.equal(restored.graph.state,'mature');
  assert.equal(validateSave(newGame([10,5,10])).world.shrubsR02,undefined);assert.throws(()=>validateSave({...saved,world:{...saved.world,shrubsR02:{...saved.world.shrubsR02,version:1}}}),/R02/);
 }finally{await service.close();}
 assert.equal(service.stats().pool.leases,0);assert.equal(root.children.length,0);
});
test('streamed real woodland and residential shrub chunks use existing ownership, stable IDs and hedge-only collision',async()=>{
 const reset=installCanvasDouble(),errors=[],world=createNativeWorld({dressTerrain:true,richTown:true,interactiveVegetation:false,siteOptions:{textureSize:64},streamOptions:{radius:0,maxNewTerrain:1,maxNewSites:8,terrainCache:0,siteCache:0},onError:(...e)=>errors.push(e)}),state=newGame([13,heightAt(13,106),106]);world.shrubs.bindState(state);world.town.clutter.bindState(state);world.town.resources.bindState(state);
 async function settle(x,z,owner,max=65){for(let i=0;i<4;i++)await world.update(x,z);state.player.position=[x,heightAt(x,z),z];for(let i=0;i<max&&!world.shrubs.records(owner).length;i++){world.tick(.25,null,env(state));await world.dressing.whenIdle();await world.town.whenIdle();await world.climbing.whenIdle();}world.tick(.25,null,env(state));return world.shrubs.records(owner);}
 try{
  const forest=await settle(13,106,'terrain:0:3');assert.ok(forest.length>=2);assert.ok(forest.some(r=>r.kind===4||r.kind===8));const ids=forest.map(r=>r.id);
  const yard=await settle(65,75,'site:A01');assert.ok(yard.length>0,'No actual garden plants');assert.ok(yard.some(r=>r.block),'No actual modular hedge');const block=yard.find(r=>r.block);const yardCount=yard.length;assert.ok(world.shrubs.obstructs(block.position,{radius:.23,height:1.68}));assert.equal(world.shrubs.obstructs([block.position[0]+.03,block.position[1],block.position[2]],{radius:.23,height:1.68,from:block.position}),false,'Escape an already-overlapping saved player');assert.equal(world.shrubs.records('terrain:0:3').length,0);
  const entry=world.stream.activeBuildings().find(s=>s.id==='A01').entry.position;assert.equal(world.shrubs.obstructs(entry,{radius:.23,height:1.68}),false);
  const again=await settle(13,106,'terrain:0:3');assert.deepEqual(again.map(r=>r.id),ids);assert.deepEqual(errors,[]);
  console.log('Streamed actual shrubs',JSON.stringify({forest:again.length,yard:yardCount,hedge:block.asset,stats:world.shrubs.stats()}));
 }finally{await world.close();reset();}
 assert.equal(world.shrubs.stats().owners,0);assert.equal(world.shrubs.stats().pool?.leases??0,0);
});
