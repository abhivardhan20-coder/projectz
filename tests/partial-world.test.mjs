import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {MATERIALS} from '../game/src/world/civil-mesh.mjs';
import {buildFarGround} from '../game/src/world/far-ground-tiles.mjs';
import {buildNativeWorld} from '../game/src/world/native-world.mjs';
import {buildRoads} from '../game/src/world/modular-roads.mjs';

test('stopping an incremental build detaches its unpublished root and respects borrowed materials',()=>{
 const parent=new T.Group(),mat=new T.MeshBasicMaterial();let releases=0;
 mat.addEventListener('dispose',()=>releases++);
 const jobs=buildNativeWorld({parent,civilMaterials:MATERIALS.map(()=>mat),richTown:true});
 try{
  let step;
  do{step=jobs.next();}while(!step.done&&step.value.message!=='Preparing buildings and interiors…');
  assert.equal(step.done,false);
  const tiles=parent.children[0].children[0].children.slice();let disposed=0;
  for(const mesh of tiles)mesh.geometry.addEventListener('dispose',()=>disposed++);
  jobs.return();jobs.return();
  assert.equal(parent.children.length,0);assert.equal(disposed,25);assert.equal(releases,0);
 }finally{mat.dispose();}
});

test('cancellation inside terrain and road delegation releases unfinished geometry',()=>{
 const mat=new T.MeshBasicMaterial(),parent=new T.Group();
 const jobs=buildFarGround(MATERIALS.map(()=>mat));
 const original=T.BufferGeometry.prototype.dispose;let freed=0;
 try{
  T.BufferGeometry.prototype.dispose=function(){freed++;return original.call(this);};
  jobs.next();jobs.next();jobs.next();jobs.return();
  assert.equal(freed,2);
  const roads=buildRoads({parent,materials:new Map()});roads.next();roads.next();roads.return();
  assert.equal(parent.children.length,0);
  const failed=buildNativeWorld({parent,civilMaterials:[]});
  assert.throws(()=>failed.next(),/Civil materials/);assert.equal(parent.children.length,0);
 }finally{T.BufferGeometry.prototype.dispose=original;mat.dispose();}
});
