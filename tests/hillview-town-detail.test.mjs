import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {townPlan,yardPlan,createTownDressing,compact} from '../game/src/world/town-dressing.mjs';
import {makeSurfaceTexture,createGroundMaterials,createFarGround,markingPlan,createMarkingLayer} from '../game/src/world/surface-detail.mjs';
import {sites,scale,physicalRoadBounds,roads} from '../game/src/world/layout.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('all 100 cells have stable unique roadside plan ownership and no building or road encroachment',()=>{
 const all=[];for(let x=0;x<10;x++)for(let z=0;z<10;z++){const id=x+':'+z,p=townPlan(id);assert.deepEqual(p,townPlan(id));for(const a of p){assert.equal(Math.floor(a.x/30)+':'+Math.floor(a.z/30),id);assert.ok(Number.isFinite(a.yaw));if(!a.road)for(const b of sites.map(s=>s.bounds.map(v=>v*scale)).concat(a.trafficFixture?[]:roads.map(physicalRoadBounds)))assert.ok(a.x+a.pad<=b[0]||a.x-a.pad>=b[2]||a.z+a.pad<=b[1]||a.z-a.pad>=b[3]);}all.push(...p);}
 assert.equal(new Set(all.map(a=>a.identity)).size,all.length);assert.ok(all.length>50);for(const key of ['street','electrical','traffic','drainage'])assert.ok(all.some(x=>x.key===key),key);
 console.log('planned streetscape placements',all.length);
});
test('native parcel yard placements avoid actual house footprints and reserved entrances',()=>{const lib=makeSiteLibrary({textureSize:64});try{const a=lib.instantiate('A01'),plan=yardPlan(a);assert.ok(plan.length>=2);for(const p of plan)assert.ok(p.x+p.pad+.3<=a.bounds.min.x||p.x-p.pad-.3>=a.bounds.max.x||p.z+p.pad+.3<=a.bounds.min.z||p.z-p.pad-.3>=a.bounds.max.z);assert.ok(plan.some(p=>p.key==='wave:shrubs-r02'||p.key==='wave:woodland-r03'||p.key==='boundary'));}finally{lib.dispose();}});
test('shared far-ground covers all 100 cells with seven texture materials and exact bounds',()=>{const library=createGroundMaterials(),mesh=createFarGround(library.materials);try{mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;assert.equal(b.min.x,0);assert.equal(b.max.x,300);assert.equal(b.min.z,0);assert.equal(b.max.z,300);assert.equal(mesh.geometry.groups.length,7);assert.ok(mesh.geometry.index.count>90000);const texture=makeSurfaceTexture('grass',128);assert.ok(new Set(texture.image.data).size>12);texture.dispose();}finally{mesh.geometry.dispose();library.dispose();}});
test('road markings are chunk owned and finite, no extra geometry outside the paved lanes',()=>{let count=0;const m={white:new T.MeshBasicMaterial(),yellow:new T.MeshBasicMaterial()};for(let i=0;i<10;i++)for(let j=0;j<10;j++){const id=i+':'+j,plan=markingPlan(id),g=createMarkingLayer(id,m);count+=plan.length;g.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));o.geometry.dispose();}});}assert.ok(count>100);m.white.dispose();m.yellow.dispose();});
test('native street asset factory mounts and releases within one owner',async()=>{const reset=installCanvasDouble(),d=createTownDressing({onError:(_k,id,e)=>{throw Error(id+': '+e.message)}});try{const ids=Array.from({length:100},(_,i)=>Math.floor(i/10)+':'+i%10);const id=ids.find(id=>townPlan(id)[0]?.key==='street');assert.ok(id);const tile={id,group:new T.Group()};d.registerTile(tile);d.tick([tile],[]);await d.whenIdle();assert.ok(d.stats().placed>=1);d.removeTile(id);assert.equal(d.stats().placed,0);assert.equal(tile.group.children.length,0);}finally{await d.close();reset();}});

import {grassPatchPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
test('rich grass density extends the original budget without altering the low quality plan or crossing parcels',()=>{let low=0,rich=0;for(let i=0;i<10;i++)for(let j=0;j<10;j++){const id=i+':'+j,a=grassPatchPlan(id),b=grassPatchPlan(id,144);assert.ok(a.points.length<=64);assert.ok(b.points.length<=144);assert.deepEqual(b.points.slice(0,a.points.length),a.points);low+=a.points.length;rich+=b.points.length;for(const p of b.points)for(const q of sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds)))assert.ok(p.x+1.2<=q[0]||p.x-1.2>=q[2]||p.z+1.2<=q[1]||p.z-1.2>=q[3]);}assert.ok(rich>low*1.5);console.log('Grass placement budget',low,rich);});

test('native infrastructure mounts real authored factory geometry across varied cells and disposes each lease',async()=>{const reset=installCanvasDouble(),errors=[],d=createTownDressing({onError:(kind,id,error)=>errors.push({kind,id,message:error.message})});try{const cells=Array.from({length:100},(_,i)=>Math.floor(i/10)+':'+i%10);const all=cells.flatMap(id=>townPlan(id).map(p=>({...p,cell:id})));const keys=['street','electrical','traffic','drainage'];const selected=[...new Set(keys.map(key=>all.find(p=>p.key===key).cell))];for(const id of selected){const tile={id,group:new T.Group()};d.registerTile(tile);for(let i=0;i<townPlan(id).length+1;i++){d.tick([tile],[]);await d.whenIdle();}}assert.deepEqual(errors,[]);for(const key of keys)assert.ok(d.stats().models.some(id=>all.find(p=>p.key===key&&p.id===id)),key);assert.ok(d.stats().placed>=keys.length);for(const id of selected)d.removeTile(id);assert.equal(d.stats().placed,0);}finally{await d.close();reset();}});


import {createStreetFurnitureKit} from '../game/src/assets/infrastructure/street.mjs';
test('only the static roadside hydrant opts into batching, preserving triangles, UVs, bounds and shadows',()=>{
 const kit=createStreetFurnitureKit(T),source=kit.create('URBAN_FireHydrant',{lod:2});
 let packed;
 try{
  const before=[];source.root.traverse(o=>{if(o.isMesh)before.push(o);});
  assert.equal(before.length,4);
  assert.equal(compact(source.root),null);
  packed=compact(source.root,true);
  assert.equal(packed.root.children.length,1);
  const [mesh]=packed.root.children;
  for(const o of before){
   assert.equal(o.material,mesh.material);
   assert.equal(o.castShadow,mesh.castShadow);
   assert.equal(o.receiveShadow,mesh.receiveShadow);
  }
  assert.ok(mesh.castShadow&&mesh.receiveShadow);
  assert.equal(mesh.geometry.index.count,before.reduce((n,o)=>n+o.geometry.index.count,0));
  const worldTriangles=root=>{
   root.updateMatrixWorld(true);const values=[];
   root.traverse(o=>{
    if(!o.isMesh)return;
    const {index,attributes:a}=o.geometry;
    const normalMatrix=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    for(let j=0;j<index.count;j++){
     const i=index.getX(j);
     values.push(...new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld),
      ...new T.Vector3().fromBufferAttribute(a.normal,i).applyNormalMatrix(normalMatrix),a.uv.getX(i),a.uv.getY(i));
    }
   });
   return values;
  };
  for(const root of [source.root,packed.root]){root.position.set(42,2,108);root.rotation.y=1.72;}
  const expected=worldTriangles(source.root),actual=worldTriangles(packed.root);
  assert.equal(actual.length,expected.length);
  assert.ok(actual.every((v,i)=>Math.abs(v-expected[i])<1e-6));
  const oldBounds=new T.Box3().setFromObject(source.root,true),newBounds=new T.Box3().setFromObject(packed.root,true);
  assert.ok(oldBounds.min.distanceTo(newBounds.min)<1e-6&&oldBounds.max.distanceTo(newBounds.max)<1e-6);
  let packedDisposals=0,sourceDisposals=0;
  mesh.geometry.addEventListener('dispose',()=>packedDisposals++);
  before[0].geometry.addEventListener('dispose',()=>sourceDisposals++);
  packed.dispose();packed=null;
  assert.equal(packedDisposals,1);
  assert.equal(sourceDisposals,0);
  assert.equal(source.release(),true);
  assert.equal(sourceDisposals,1);
  assert.equal(kit.stats().geometries,0);
 }finally{packed?.dispose();kit.dispose();}
});

import {heightAt} from '../game/src/world/civil-mesh.mjs';
test('woodland roadside hydrants retain collision and release their batches on tile reload',async()=>{
 const reset=installCanvasDouble(),errors=[],d=createTownDressing({onError:(kind,id,error)=>errors.push({kind,id,error})});
 const tile={id:'1:3',group:new T.Group()},hydrants=townPlan(tile.id).filter(p=>p.id==='URBAN_FireHydrant');
 assert.equal(hydrants.length,2);
 try{
  for(let run=0;run<2;run++){
   d.registerTile(tile);
   for(let i=0;i<townPlan(tile.id).length+4;i++){d.tick([tile],[]);await d.whenIdle();}
   assert.deepEqual(errors,[]);
   let disposed=0;
   for(const p of hydrants){
    const root=tile.group.children[0].children.find(o=>o.name.startsWith(p.identity+':'));
    assert.equal(root.userData.assetId,p.id);
    assert.equal(root.children.length,1);
    root.children[0].geometry.addEventListener('dispose',()=>disposed++);
    assert.equal(d.obstructs([tile],[],[p.x,heightAt(p.x,p.z),p.z],{radius:.28,height:1.8}),true);
   }
   d.removeTile(tile.id);
   assert.equal(disposed,hydrants.length);
   assert.equal(tile.group.children.length,0);
  }
 }finally{await d.close();reset();}
});


test('concrete and clinic surface panels retain deterministic bounded detail and softened joints',()=>{
 for(const name of ['sidewalk','clinicFloor','clinicCeiling']){
  for(const n of [32,64,128,256]){
   const a=makeSurfaceTexture(name,n),b=makeSurfaceTexture(name,n);
   try{
    assert.deepEqual(a.image.data,b.image.data);
    assert.equal(a.image.data.byteLength,n*n*4);
    assert.equal(a.wrapS,T.RepeatWrapping);assert.equal(a.wrapT,T.RepeatWrapping);
    assert.equal(a.generateMipmaps,true);
    assert.ok(a.image.data.every((v,i)=>i%4!==3||v===255));
    if(n===128){
     let edge=0,centre=0;
     for(let x=0;x<n;x++){edge+=a.image.data[x*4];centre+=a.image.data[(16*n+x)*4];}
     assert.ok(edge<centre,name+' panel joint should remain visible');
    }
   }finally{a.dispose();b.dispose();}
  }
 }
});
