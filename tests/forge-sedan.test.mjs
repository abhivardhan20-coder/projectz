import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createSedan,SEDAN_DIMENSIONS,SEDAN_ACTUATORS} from '../game/src/assets/vehicles/sedan.mjs';

const tolerance=(actual,expected,eps=.008)=>assert.ok(Math.abs(actual-expected)<eps,`${actual} ≠ ${expected} (±${eps})`);
const settle=s=>{for(let i=0;i<70;i++)s.update(1/60);s.group.updateMatrixWorld(true);};
function visible(root){
 const all=[];root.traverseVisible(n=>{if(n.isMesh&&n.material.visible)all.push(n);});return all;
}
function first(s,origin,direction){
 s.root.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction));
 return ray.intersectObjects(visible(s.root),false)[0];
}
function owner(hit,n){
 for(let t=hit?.object;t;t=t.parent)if(t.name===n)return true;return false;
}
test('F28 closed geometry matches original metric axle, ground and roof datums',()=>{
 const s=createSedan(T);
 try{
  const b=new T.Box3().setFromObject(s.group,true);
  tolerance(b.min.y,0);
  tolerance(b.max.y,1.43);
  tolerance(b.max.z-b.min.z,4.55,.012);
  tolerance(s.sockets.wheelFL[2]-s.sockets.wheelRL[2],SEDAN_DIMENSIONS.wheelbase);
  tolerance(s.sockets.wheelFR[0]-s.sockets.wheelFL[0],1.5);
  assert.deepEqual(s.metadata.dimensions,SEDAN_DIMENSIONS);
  assert.ok(Object.isFrozen(s.metadata)&&Object.isFrozen(s.sockets.driver));
  assert.strictEqual(s.metadata.drivable,false);
  assert.deepEqual(s.actuators,SEDAN_ACTUATORS);
 }finally{s.dispose();}
});
test('six independent pivot trees expose genuine front, cabin and trunk apertures',()=>{
 const s=createSedan(T);
 try{
  const probes=[['doorFL',[-2,.682,.17],[1,0,0]],['doorFR',[2,.682,.17],[-1,0,0]],
    ['doorRL',[-2,.708,-.77],[1,0,0]],['doorRR',[2,.708,-.77],[-1,0,0]],
    ['hood',[0,3,1.83],[0,-1,0]],['trunk',[0,3,-2.075],[0,-1,0]]];
  for(const [id,o,d] of probes)assert.ok(owner(first(s,o,d),id),'closed aperture '+id);
  const before=s.getArticulatedBounds();
  for(const id of s.actuators)s.setActuator(id,1);
  settle(s);
  for(const [id,o,d] of probes)assert.ok(!owner(first(s,o,d),id),'clear opened aperture '+id);
  const after=s.getArticulatedBounds();
  assert.ok(after[0].min[0]<before[0].min[0]-.6);
  assert.ok(after[1].max[0]>before[1].max[0]+.6);
  assert.ok(after[4].max[1]>before[4].max[1]+.6);
  assert.ok(after[5].max[1]>before[5].max[1]+.35);
 }finally{s.dispose();}
});
test('visual steering, spin, lamp and wiper use separate transforms and native materials',()=>{
 const s=createSedan(T);
 try{
  const front=s.root.getObjectByName('wheelFL axle'),rear=s.root.getObjectByName('wheelRL axle');
  s.setSteering(.65);s.setWheelSpeed(5);s.setWipers(true);s.setLights({headlights:true,brake:true,indicator:'left'});
  const n=s.root.getObjectByName('Wiper swing');s.update(.075);
  assert.ok(front.rotation.y>.2);assert.equal(rear.rotation.y,0);
  assert.ok(front.getObjectByName('Wheel rotation').rotation.x>1);
  assert.ok(Math.abs(n.rotation.y)>.02);
  const list=visible(s.root),byName=name=>list.find(o=>o.material.name===name)?.material;
  assert.ok(byName('Headlight reflector and glass').emissiveIntensity>1);
  assert.ok(byName('Red tail lamp').emissiveIntensity>1);
  assert.ok(byName('Left amber indicator').emissiveIntensity>1);
  assert.ok(byName('Right amber indicator').emissiveIntensity<.1);
  s.setWipers(false);assert.equal(n.rotation.y,0);
 }finally{s.dispose();}
});
test('native batched LODs preserve silhouette/controls, finite buffers and drop geometry/draws',()=>{
 const s=createSedan(T);
 try{
  const counts=[];
  for(let lod=0;lod<3;lod++){
   s.setLOD(lod);const m=visible(s.root),unique=new Set(m.map(o=>o.geometry));
   counts.push([m.length,m.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)]);
   for(const g of unique){
    assert.ok(g.attributes.position.count>2);
    assert.equal(g.attributes.normal.count,g.attributes.position.count);
    assert.equal(g.attributes.uv.count,g.attributes.position.count);
    for(const key of ['position','normal','uv'])assert.ok(g.attributes[key].array.every(Number.isFinite));
   }
   assert.ok(owner(first(s,[-2,.67,.12],[1,0,0]),'doorFL'));
  }
  assert.ok(counts[0][0]<110&&counts[0][1]<70000);
  assert.ok(counts[2][0]<60&&counts[2][1]<18000);
  assert.ok(counts[0][0]>counts[1][0]&&counts[1][0]>counts[2][0]);
  assert.ok(counts[0][1]>counts[1][1]&&counts[1][1]>counts[2][1]);
 }finally{s.dispose();}
});
test('conditions and validated saves are isolated between instances and disposal releases owned resources',()=>{
 const a=createSedan(T),b=createSedan(T);let disposals=0;
 try{
  for(const g of new Set(visible(a.root).map(o=>o.geometry)))g.addEventListener('dispose',()=>disposals++);
  a.setCondition('abandoned');a.setActuator('hood',.8);a.setSteering(-.2);a.setLights({headlights:true});a.setLOD(1);
  assert.equal(b.serialize().condition,'clean');assert.equal(b.serialize().actuators.hood,0);
  const record=a.serialize();b.restore(record);assert.deepEqual(b.serialize(),record);
  assert.ok(Math.abs(b.group.getObjectByName('hood').rotation.x)>.8);
  assert.throws(()=>b.restore({...record,steering:NaN}),/Invalid sedan save/);
  assert.deepEqual(b.serialize(),record);
  a.dispose();const once=disposals;assert.ok(once>20);a.dispose();assert.equal(disposals,once);
  b.setLOD(2);assert.ok(visible(b.root).length>0);
 }finally{a.dispose();b.dispose();}
});
