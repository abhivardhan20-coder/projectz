import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createTiledFarGround} from '../game/src/world/far-ground-tiles.mjs';
import {MATERIALS,makeCivilChunk} from '../game/src/world/civil-mesh.mjs';

test('far terrain preserves canonical map coverage while excluding streamed cells and culling sectors',()=>{
 const materials=MATERIALS.map(()=>new T.MeshBasicMaterial()),far=createTiledFarGround(materials);
 try{
  let expected=0;for(let z=0;z<10;z++)for(let x=0;x<10;x++)expected+=makeCivilChunk(x,z).index.length/3;
  assert.equal(far.stats().tiles,25);assert.equal(far.stats().triangles,expected);
  const b=new T.Box3().setFromObject(far.group);assert.equal(b.min.x,0);assert.equal(b.min.z,0);assert.equal(b.max.x,300);assert.equal(b.max.z,300);
  const active=['0:0','1:0','0:1','1:1','2:2'];const removed=active.reduce((n,id)=>n+makeCivilChunk(...id.split(':').map(Number)).index.length/3,0);
  far.setActiveCells(active);assert.equal(far.stats().triangles,expected-removed);assert.equal(far.stats().visibleTiles,24);
  const versions=far.group.children.map(m=>m.geometry.index.version);far.setActiveCells([...active].reverse());assert.deepEqual(far.group.children.map(m=>m.geometry.index.version),versions);
  for(const m of far.group.children){let cursor=0;for(const g of m.geometry.groups){assert.equal(g.start,cursor);assert.ok(g.count>0);cursor+=g.count;}assert.equal(cursor,m.geometry.drawRange.count);assert.equal(m.visible,cursor>0);}
  far.setActiveCells([]);assert.equal(far.stats().triangles,expected);assert.equal(far.stats().visibleTiles,25);
  const camera=new T.PerspectiveCamera(66,16/9,.08,230);camera.position.set(150,8,150);camera.lookAt(150,7,0);camera.updateMatrixWorld(true);far.group.updateMatrixWorld(true);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const submitted=far.group.children.filter(m=>frustum.intersectsObject(m)).reduce((n,m)=>n+m.geometry.drawRange.count/3,0);assert.ok(submitted<expected*.75,`${submitted} / ${expected}`);console.log('Far terrain triangles in test camera',submitted,'of',expected);
 }finally{far.dispose();far.dispose();materials.forEach(m=>m.dispose());}
});
test('cooperative build counts constructed tiles, with the same geometry as synchronous preparation',async()=>{
 const {buildFarGround}=await import('../game/src/world/far-ground-tiles.mjs');
 const materials=MATERIALS.map(()=>new T.MeshBasicMaterial()),jobs=buildFarGround(materials,{span:4});
 let result=jobs.next(),n=0;
 while(!result.done){
  assert.deepEqual(result.value.measurement,{total:9,completed:n++,label:'Terrain tiles'});
  await Promise.resolve();result=jobs.next();
 }
 const sync=createTiledFarGround(materials,{span:4});
 try{assert.equal(n,10);assert.deepEqual(result.value.stats(),sync.stats());}
 finally{sync.dispose();result.value.dispose();materials.forEach(m=>m.dispose());}
});
