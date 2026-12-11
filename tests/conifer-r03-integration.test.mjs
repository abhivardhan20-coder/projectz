import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Structure,Geometry,Runtime,models} from '../game/src/assets/environment/vegetation/conifer-r02/index.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
const verify=parts=>{
 let triangles=0;for(const p of Object.values(parts)){
  const n=p.positions.length/3;assert.ok(Number.isInteger(n));assert.equal(p.uvs.length,n*2);assert.equal(p.colors.length,n*3);assert.equal(p.flex.length,n);
  assert.ok(p.positions.every(Number.isFinite));assert.ok(p.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));triangles+=p.indices.length/3;
 }assert.ok(triangles>0);return triangles;
};
test('all 60 primary and 196 support assets retain finite donor geometry at four LODs',()=>{
 assert.equal(models.length,60);assert.equal(Geometry.SUPPORT.length,196);assert.equal(new Set([...models,...Geometry.SUPPORT].map(x=>x.id)).size,256);
 const primary=[],support=[],cpuMs=[];
 for(let lod=0;lod<4;lod++){
  const t=performance.now();primary.push(models.reduce((n,d)=>n+verify(Geometry.createTreeMesh(Structure.createStructure(d.id),lod)),0));cpuMs.push(performance.now()-t);
  support.push(Geometry.SUPPORT.reduce((n,d)=>n+verify(Geometry.createSupportMesh(d.id,lod)),0));
 }
 assert.deepEqual(primary,[710700,161612,45824,13196]);assert.deepEqual(support,[46574,37997,36413,35469]);
 for(const d of models)for(const season of Object.keys(Structure.SEASONS)){const g=Structure.createStructure(d.id,{season});assert.equal(g.season,season);assert.ok(Number.isFinite(g.height)&&g.height>0);}
 console.log('Conifer donor audit',JSON.stringify({primary,support,cpuMs,primaryMeshConfigs:240,supportMeshConfigs:784,seasonalGraphs:480}));
});
test('all support modules use the existing shared wave library without granting collision or loot',async()=>{
 const lib=createWaveLibrary();
 try{
  for(const d of Geometry.SUPPORT){const h=await lib.create('conifer-r02',d.id,{lod:2});try{assert.equal(h.group.userData.hillviewAsset.id,d.id);assert.equal(h.handle.graph,null);assert.deepEqual(h.blocks,[]);assert.ok(h.group.children.length>0);}finally{h.dispose();}}
  const a=await lib.create('conifer-r02','pineLog-01'),b=await lib.create('conifer-r02','pineLog-01');
  assert.equal(a.handle.entry,b.handle.entry);assert.equal(a.handle.entry.refs,2);a.dispose();a.dispose();assert.equal(b.handle.entry.refs,1);b.dispose();assert.equal(b.handle.entry.refs,0);
  const standing=await lib.create('conifer-r02','C1-02');assert.ok(standing.blocks[0].radius>0);standing.dispose();
  const fallen=await lib.create('conifer-r02','C6-01');assert.deepEqual(fallen.blocks,[]);fallen.dispose();
  await assert.rejects(lib.create('conifer-r02','pineLog-99'),/Unknown model/);
 }finally{await lib.close();}
});
test('donor state reducer requires host fall approval and cannot overharvest its own ledger',()=>{
 const s=Runtime.initialState('qa-tree','C1-02'),g=Structure.createStructure(s.asset),branch=g.branches.find(x=>x.order>0);
 const broken=Runtime.applyEvent(s,{type:'break',branch:branch.id});assert.deepEqual(broken.removedBranches,[branch.id]);assert.equal(Runtime.applyEvent(broken,{type:'break',branch:branch.id}),broken);
 const damaged=Runtime.applyEvent(broken,{type:'chop',amount:100});assert.equal(damaged.health,0);assert.equal(damaged.status,'damaged');assert.equal(Runtime.applyEvent(damaged,{type:'fell',yaw:0}),damaged);
 let f=Runtime.applyEvent(damaged,{type:'fell',yaw:0},{canFall:()=>true});assert.equal(f.status,'felled');assert.ok(f.remaining.logs>0);assert.deepEqual(s.remaining,{logs:0,branches:0,cones:0});
 for(const resource of Object.keys(f.remaining)){while(f.remaining[resource]>0)f=Runtime.applyEvent(f,{type:'harvest',resource});assert.equal(Runtime.applyEvent(f,{type:'harvest',resource}),f);}
 assert.equal(f.status,'depleted');assert.equal(Runtime.applyEvent(f,{type:'chop',amount:100}),f);
 // This is a donor reducer test, NOT an approved Hillview inventory integration.
});
test('shared conifer field instances identical meshes and releases all leases after eviction',()=>{
 const lib=new Runtime.ConiferLibrary(T),placements=[{id:'one',asset:'C1-02',x:3,y:0,z:3,yaw:0,scale:1},{id:'two',asset:'C1-02',x:9,y:0,z:3,yaw:1,scale:1}],field=new Runtime.ConiferField(T,lib,{placements,quality:'high'});
 try{const a=field.update({x:0,z:0});assert.equal(a.selected,2);assert.equal(a.batches,1);assert.ok(a.triangles>0);assert.ok(field.group.children.every(x=>x.isInstancedMesh&&x.count===2));
  assert.equal(field.update({x:1000,z:1000}).selected,0);assert.equal(field.group.children.length,0);
  assert.equal(field.update({x:0,z:0}).selected,2);
 }finally{field.dispose();assert.equal(lib.cache.size,0);lib.dispose();}
});
test('existing Hillview conifer anchors remain deterministic and use valid primary IDs',()=>{
 let count=0;for(let x=0;x<10;x++)for(let z=0;z<10;z++){const cell=x+':'+z,rows=dressingPlan(cell);assert.deepEqual(rows,dressingPlan(cell));for(const p of rows.filter(p=>p.key==='conifer-r02')){assert.ok(models.some(d=>d.id===p.id&&d.family!=='C6'));assert.ok([p.x,p.y,p.z,p.yaw].every(Number.isFinite));count++;}}
 assert.ok(count>0);console.log('Canonical conifer anchors',count);
});
