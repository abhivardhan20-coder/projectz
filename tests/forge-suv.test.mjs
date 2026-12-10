import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createSUV,SUV_DIMENSIONS,SUV_ACTUATORS} from '../game/src/assets/vehicles/suv.mjs';
import {createSedan} from '../game/src/assets/vehicles/sedan.mjs';
const approx=(got,want,eps=.018)=>assert.ok(Math.abs(got-want)<eps,`${got} out of range of ${want}`);
const meshes=s=>{const rows=[];s.root.traverseVisible(o=>{if(o.isMesh&&o.material.visible)rows.push(o);});return rows;};
function hit(s,origin,direction){
 s.root.updateMatrixWorld(true);
 return new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction)).intersectObjects(meshes(s),false)[0];
}
function owns(q,id){for(let c=q?.object;c;c=c.parent)if(c.name===id)return true;return false;}
function settle(s){for(let i=0;i<80;i++)s.update(1/60);}
test('original SUV body is metre-scale with measured wheelbase, cargo and five occupant sockets',()=>{
 const s=createSUV(T);
 try{
  const b=new T.Box3().setFromObject(s.group,true);approx(b.min.y,0,.003);
  approx(b.max.z-b.min.z,4.68);approx(b.max.y,SUV_DIMENSIONS.height,.003);
  approx(s.sockets.wheelFL[2]-s.sockets.wheelRL[2],2.82,.0001);
  approx(s.sockets.wheelFL[1]*2,.73,.0001);
  assert.equal(s.metadata.id,'PZ-VEH-SUV-001');assert.strictEqual(s.metadata.drivable,false);
  assert.deepEqual(s.actuators,SUV_ACTUATORS);
  for(const name of ['driver','passenger','rearLeft','rearCenter','rearRight','cargo','spare','roofRack']){
   assert.ok(s.sockets[name].every(Number.isFinite));assert.ok(Object.isFrozen(s.sockets[name]));
  }
 }finally{s.dispose();}
});
test('distinct motion islands clear real apertures; cargo lower floor and hatch struts are preserved',()=>{
 const s=createSUV(T);
 try{
  const probes=[
   ['doorFL',[-2,.79,.18],[1,0,0]],['doorFR',[2,.79,.18],[-1,0,0]],['doorRL',[-2,.82,-.77],[1,0,0]],['doorRR',[2,.82,-.77],[-1,0,0]],
   ['hood',[0,3,1.78],[0,-1,0]],['hatch',[0,.893,-3],[0,0,1]],
   ['spareCover',[0,1.4,-1.93],[0,-1,0]],['benchFold',[0,1,-1.57],[0,0,1]]
  ];
  for(const [id,o,d] of probes)assert.ok(owns(hit(s,o,d),id),'closed '+id);
  const before=s.getArticulatedBounds(),strut=s.root.getObjectByName('Pneumatic hatch strut hinge 1'),len=strut.scale.y;
  for(const id of s.actuators)s.setActuator(id,1);settle(s);
  for(const [id,o,d] of probes)assert.ok(!owns(hit(s,o,d),id),'opened '+id);
  const after=s.getArticulatedBounds();assert.ok(after[0].min[0]<before[0].min[0]-.75);
  assert.ok(after.find(x=>x.id==='hatch').min[1]>1.4);
  assert.notEqual(strut.scale.y,len);
  approx(s.root.getObjectByName('hatch').rotation.x,87*Math.PI/180,.001);
 }finally{s.dispose();}
});
test('native three-tier surfaces are finite with usable geometry and runtime budgets',()=>{
 const s=createSUV(T);
 try{
  const counts=[];
  for(const lod of [0,1,2]){
   s.setLOD(lod);const m=meshes(s),g=new Set(m.map(o=>o.geometry));let tris=0;
   for(const o of m)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
   counts.push({meshes:m.length,tris});
   for(const a of g)for(const k of ['position','uv','normal'])assert.ok(a.attributes[k].array.every(Number.isFinite));
   assert.ok(owns(hit(s,[0,.893,-3],[0,0,1]),'hatch'));
  }
  assert.ok(counts[0].meshes<=110&&counts[0].tris<52000);
  assert.ok(counts[2].meshes<60&&counts[2].tris<13000);
  assert.ok(counts[0].tris>counts[1].tris&&counts[1].tris>counts[2].tris);
 }finally{s.dispose();}
});
test('wheel spin, steering, wipers and lighting operate separately, with validated SUV-only persistence',()=>{
 const a=createSUV(T),b=createSUV(T),sedan=createSedan(T);
 let emitted=0;
 try{
  const ax=a.root.getObjectByName('wheelFL axle'),rear=a.root.getObjectByName('wheelRL axle');
  const w=a.root.getObjectByName('Wiper sweep');
  for(const g of new Set(meshes(a).map(o=>o.geometry)))g.addEventListener('dispose',()=>{emitted++;});
  a.setSteering(.55);a.setWheelSpeed(5);a.setWipers(true);a.setLights({headlights:true,brake:true,indicator:'hazard'});a.setCondition('worn');a.setActuator('hatch',.78);
  a.update(.097);
  assert.ok(ax.rotation.y>.15);assert.equal(rear.rotation.y,0);
  assert.ok(ax.getObjectByName('Wheel rotation').rotation.x>1.2);assert.ok(w.rotation.y<-.03);
  const material=meshes(a).find(o=>o.material.name==='Clear reflector and coated projector')?.material;
  assert.ok(material?.emissiveIntensity>1);
  const state=a.serialize();
  assert.throws(()=>b.restore(sedan.serialize()),/Invalid SUV save/);
  assert.throws(()=>b.restore({...state,actuators:{...state.actuators,hatch:Infinity}}),/Invalid SUV save/);
  assert.equal(b.serialize().actuators.hatch,0);b.restore(state);assert.deepEqual(b.serialize(),state);
  assert.ok(b.root.getObjectByName('hatch').rotation.x>1.0);
  a.dispose();const n=emitted;assert.ok(n>20);a.dispose();assert.equal(emitted,n);
  b.setLOD(2);assert.ok(meshes(b).length>20);
 }finally{a.dispose();b.dispose();sedan.dispose();}
});
