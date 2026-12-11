import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {models,Geometry,Runtime,Textures} from '../game/src/assets/environment/natural-clutter/ground-clutter/index.mjs';
import {createGroundClutterChunk,fitGroundResource} from '../game/src/assets/environment/natural-clutter/ground-clutter/chunk.mjs';
import {naturalClutterPlan,naturalGroundAllowed,naturalClutterClass,naturalClutterDetail,naturalClutterBounds,naturalObstacleDistance} from '../game/src/world/natural-ground-clutter.mjs';
import {createTerrainDressing,dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {terrainResourcePlan} from '../game/src/world/resource-layout.mjs';
import {createResourceWorld} from '../game/src/world/resource-world.mjs';
import {createTownDressing,townPlan} from '../game/src/world/town-dressing.mjs';
import {terrainClutterZones,populateClutterZones} from '../game/src/world/clutter-layout.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {sites,roads,physicalRoadBounds,scale,size} from '../game/src/world/layout.mjs';
import {heightAt,normalAt,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const over=(a,b,gap=0)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap;
const actualTrees=base=>base.filter(p=>['woodland-r03','conifer-r02'].includes(p.key)).map(p=>({...p,radius:.3}));
const plan=id=>{const base=dressingPlan(id);return naturalClutterPlan(id,{base,trees:actualTrees(base)});};
test('all 144 original native ground-clutter entries retain finite geometry, material keys and ground pivots at LOD0 through LOD3',()=>{
 assert.equal(models.length,144);assert.equal(new Set(models.map(d=>d.id)).size,144);assert.equal(new Set(models.map(d=>d.kind)).size,12);
 const totals=[0,0,0,0];
 for(const d of models)for(let lod=0;lod<4;lod++){
  const data=Geometry.createMesh(d.id,lod),s=Geometry.stats(data);totals[lod]+=s.triangles;assert.ok(s.triangles>0,d.id);assert.ok(s.dimensions.every(v=>Number.isFinite(v)&&v>0),d.id);assert.ok(Math.abs(s.min[1])<1e-8,d.id);
  for(const [key,m] of Object.entries(data)){
   assert.ok(Textures.MATERIAL_KEYS.includes(key),key);const n=m.positions.length/3;assert.ok(m.positions.every(Number.isFinite)&&m.uvs.every(Number.isFinite)&&m.colors.every(Number.isFinite),d.id);assert.equal(m.uvs.length,n*2);assert.equal(m.colors.length,n*3);assert.ok(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n),d.id);
  }
  assert.equal(naturalClutterClass(d.id),[2,5].includes(d.kind)?'obstacle':'visual');
 }
 assert.deepEqual(totals,[86990,24974,8497,4673]);console.log('Ground clutter original catalog triangles',totals);
});
test('canonical 100 cells have deterministic non-overlapping natural rows, dry support, correct habitat and no pavement or parcel crossings',()=>{
 assert.equal(size*scale,300);const all=[],families=new Set(),ids=new Set(),rects=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(n=>n*scale)));
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  const id=i+':'+j,a=plan(id);assert.deepEqual(plan(id),a);
  assert.ok(a.length<=(i===0?54:24));const seen=[];
  for(const r of a){
   assert.ok(!ids.has(r.id));ids.add(r.id);families.add(r.kind);all.push(r);
   assert.ok(r.footprint[0]>=i*30&&r.footprint[2]<=(i+1)*30&&r.footprint[1]>=j*30&&r.footprint[3]<=(j+1)*30,r.id);
   assert.ok(rects.every(b=>!over(r.footprint,b)),r.id);assert.ok(seen.every(b=>!over(r.footprint,b)),r.id);seen.push(r.footprint);
   const [x0,z0,x1,z1]=r.footprint;for(const [x,z] of [[r.x,r.z],[x0,z0],[x1,z1],[x0,z1],[x1,z0]])assert.ok(naturalGroundAllowed(x,z),r.id);
   assert.ok(Math.abs(r.y-heightAt(r.x,r.z))<.13,r.id);const q=new T.Quaternion().fromArray(r.quaternion),n=new T.Vector3(0,1,0).applyQuaternion(q);assert.ok(n.distanceTo(new T.Vector3(...normalAt(r.x,r.z)))<1e-6,r.id);
   if(r.kind===4)assert.ok(r.habitat.woodland&&r.habitat.nearTree,r.id);if(r.kind===10)assert.ok(r.habitat.woodland&&r.habitat.damp&&r.habitat.shade,r.id);if(r.kind===3)assert.ok(r.habitat.roadside||r.habitat.erosion||r.habitat.bare,r.id);
   if(r.solid)assert.ok([2,5].includes(r.kind)&&r.block.height>=.22&&naturalObstacleDistance(r.block,r.block.x,r.block.z)<=0,r.id);else assert.equal(r.block,null);
   if([0,3,4,6,7,8,9,10,11].includes(r.kind))assert.equal(r.solid,false,r.id);
   const d=naturalClutterDetail(a,id,[r.x,r.y,r.z],'low');assert.ok(d.limit<=a.length&&d.lod>=0&&d.lod<=3);
  }
 }
 assert.ok(all.length>500);assert.deepEqual([...families].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i));console.log('Natural clutter map audit',JSON.stringify({rows:all.length,obstacles:all.filter(r=>r.solid).length,families:[...families]}));
});
test('native chunk instancing uses shared prototype leases, preserves solid rows at every density and retires all resources',()=>{
 const rows=plan('0:3');assert.ok(rows.length>10);const pool=new Runtime.ClutterLibrary(T,{maxIdle:2});let chunk;
 try{
  chunk=createGroundClutterChunk(T,pool,rows,{lod:0,limit:rows.length});const full=chunk.stats();assert.equal(full.instances,rows.length);assert.ok(full.draws<rows.reduce((n,r)=>n+Geometry.stats(Geometry.createMesh(r.asset,0,{condition:r.condition})).drawCalls,0));
  for(const o of chunk.group.children){assert.ok(o.isInstancedMesh);assert.ok(o.geometry instanceof T.BufferGeometry);assert.ok(o.instanceMatrix.array.every(Number.isFinite));assert.ok(o.boundingSphere.radius>0);}
  assert.equal(chunk.setDetail(3,0),true);assert.equal(chunk.stats().instances,rows.filter(r=>r.solid).length);assert.equal(chunk.setDetail(3,0),false);assert.throws(()=>chunk.setDetail(4,0),/Invalid/);assert.equal(chunk.setDetail(2,rows.length),true);
  assert.ok(chunk.stats().triangles<full.triangles);chunk.dispose();chunk.dispose();assert.equal(chunk.group.children.length,0);assert.ok([...pool.cache.values()].every(e=>e.refs===0));assert.ok(pool.cache.size<=2);
 }finally{chunk?.dispose();pool.dispose();}
 assert.equal(pool.cache.size,0);assert.equal(pool.materials.size,0);
});
test('actual terrain scheduler mounts habitat batches and stable collision, then removes them before pool closure',async()=>{
 const reset=installCanvasDouble(),errors=[],d=createTerrainDressing({interactive:false,onError:(...e)=>errors.push(e)}),tile={id:'0:3',group:new T.Group()};
 try{for(let pass=0;pass<2;pass++){
  d.register(tile);d.tick([tile],.1,{actorPosition:[15,8,105],quality:'high',rain:.9});await d.whenIdle();
  assert.deepEqual(errors,[]);const stat=d.naturalStats();assert.equal(stat.cells,1);assert.ok(stat.planned>0&&stat.instances>0&&stat.draws>0);assert.ok(stat.wetness>0);assert.ok(tile.group.children.some(o=>o.userData.hillviewAsset?.id==='chunk'));
  d.tick([tile],.25,{actorPosition:[90,7,105],quality:'low',rain:.9});await d.whenIdle();const after=d.naturalStats();assert.equal(after.planned,stat.planned);assert.equal(after.obstacles,stat.obstacles);
  d.remove(tile.id);assert.equal(d.naturalStats().cells,0);assert.equal(tile.group.children.length,0);
 }}finally{await d.close();reset();}
});
test('fit-checked native donor projection preserves quantities and LOD bounds, rejects an unsafe envelope',()=>{
 const pool=new Runtime.ClutterLibrary(T),spec={id:'resource:qa:stone',asset:'RES_Stone',quantity:2},d=models.find(x=>x.id==='GC-02-01'),b=naturalClutterBounds(d.id,'weathered'),dims=b.max.map((v,i)=>v-b.min[i]),original=(lod,q)=>({size:[dims[0]*q+.008,dims[1]+.01,dims[2]+.01]});
 let h;
 try{h=fitGroundResource(T,pool,models,Geometry,spec,original);assert.ok(h);assert.ok(h.visualAsset.startsWith('GC-'));for(const q of [1,2,0,2]){assert.ok(h.command({type:'setQuantity',value:q}).ok);assert.equal(h.getBounds().meshes>0,q>0);for(const lod of [1,2]){assert.ok(h.command({type:'setLOD',value:lod}).ok);assert.ok(h.getBounds().size.every((v,i)=>v<=original(lod,Math.max(1,q)).size[i]+.002));}}
 assert.equal(h.command({type:'setQuantity',value:3}).ok,false);assert.equal(fitGroundResource(T,pool,models,Geometry,spec,()=>({size:[.001,.001,.001]})),null);
 }finally{h?.dispose();pool.dispose();}
});
test('existing stone and wood ledgers retain stable placements, projected depletion, save/load and repeat chunk ownership',async()=>{
 const reset=installCanvasDouble(),wave=createWaveLibrary(),world=createResourceWorld(),parent=new T.Group(),town=createTownDressing({naturalClutter:true,modularRoads:true}),all=Array.from({length:100},(_,i)=>Math.floor(i/10)+':'+i%10).flatMap(townPlan);
 let projections=0,newWood=0;
 try{
  const project=await wave.prepareGroundResourceProjection();
  for(const id of ['0:3','0:6','9:1','9:2']){
   const zones=terrainClutterZones(id,all,{modular:true}),clutter=populateClutterZones(zones,'cell:'+id),old=terrainResourcePlan(id,clutter),specs=terrainResourcePlan(id,clutter,{natural:{trees:[],reserved:zones.map(z=>z.bounds)}});
   assert.deepEqual(specs.filter(s=>!s.id.endsWith(':deadwood')),old);newWood+=specs.filter(s=>s.id.endsWith(':deadwood')).length;if(!specs.length)continue;
   const reserved=await town.naturalClutterReservations(id);const base=dressingPlan(id),natural=naturalClutterPlan(id,{base,trees:actualTrees(base),reserved});
   for(const r of natural)assert.ok(reserved.every(q=>!over(r.footprint,q)),r.id);
   const state=newGame(specs[0].worldApproach);state.player.inventory={};world.bindState(state);const owner='cell:'+id;
   const mounted=world.mount(owner,parent,null,clutter,{specs,project});assert.ok(mounted);const rows=world.records(owner);projections+=rows.filter(r=>r.projected).length;
   for(const r of rows){const p=r.spec.worldApproach;state.player.position=p.slice();assert.ok(world.canSearch(r.ledger.id,p));assert.ok(world.transact(r.ledger.id,r.spec.item,r.current,'take',p));assert.equal(r.current,0);assert.equal(r.handle.root.visible,false);assert.ok(!Object.keys(state.world.containers[r.ledger.id]).length);}
   world.remove(owner);assert.equal(parent.children.length,0);const saved=validateSave(JSON.parse(JSON.stringify(state)));world.bindState(saved);world.mount(owner,parent,null,clutter,{specs,project});assert.ok(world.records(owner).every(r=>r.current===0));world.remove(owner);
  }
  assert.ok(newWood>0,'No safe short-log resource placement');console.log('Resource integration audit',JSON.stringify({projections,newWood}));
 }finally{world.close();await town.close();await wave.close();reset();}
});
