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

test('road loading counts each real module, paint pattern and assembled sector through handoff',async()=>{
 const {installCanvasDouble}=await import('./fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),jobs=buildRoads(),finished=new Map();let system;
 try{
  for(;;){
   const job=jobs.next();
   if(job.done){system=job.value;break;}
   const q=job.value.measurement;
   if(!q)continue;
   assert.equal(q.completed,(finished.get(q.label)??(q.label==='Road modules'?-1:0))+1);
   assert.ok(q.completed<=q.total);
   finished.set(q.label,q.completed);
  }
  const stats=system.stats();
  assert.equal(finished.get('Road modules'),stats.modules);
  assert.equal(finished.get('Paint patterns'),stats.paintAtlas.patterns);
  assert.equal(finished.get('Road sectors'),stats.sectors);
 }finally{jobs.return();system?.dispose();reset();}
});
