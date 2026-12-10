import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createPickup,PICKUP_DIMENSIONS,PICKUP_ACTUATORS} from '../game/src/assets/vehicles/pickup.mjs';

function visible(root){
 const out=[];root.traverseVisible(o=>{if(o.isMesh&&o.material.visible)out.push(o);});return out;
}
const tol=(a,b,d=.015)=>assert.ok(Math.abs(a-b)<d,`${a} versus ${b} (±${d})`);
const pose=p=>{for(let i=0;i<40;i++)p.update(.025);p.root.updateWorldMatrix(true,true);};
const under=(o,id)=>{for(let p=o;p;p=p.parent)if(p.name===id)return true;return false;};
const mirror=o=>{for(let p=o;p;p=p.parent)if(p.userData.mirror)return true;return false;};
function hit(p,from,to){
 p.root.updateWorldMatrix(true,true);
 return new T.Raycaster(new T.Vector3(...from),new T.Vector3(...to)).intersectObjects(visible(p.root),false)[0];
}

test('F29 pickup geometry preserves authored track, wheelbase, roof and open cargo dimensions',()=>{
 const p=createPickup(T);
 try{
  const b=new T.Box3();p.root.updateWorldMatrix(true,true);
  for(const o of visible(p.root))if(!mirror(o))b.expandByObject(o,true);
  tol(b.min.y,0);tol(b.max.y,1.79);tol(b.max.z-b.min.z,5.08);tol(b.max.x-b.min.x,1.89);
  assert.deepEqual(p.metadata.dimensions,PICKUP_DIMENSIONS);assert.deepEqual(p.actuators,PICKUP_ACTUATORS);
  assert.equal(p.metadata.drivable,false);
  tol(p.sockets.wheelFL[2]-p.sockets.wheelRL[2],3.16);
  tol(p.sockets.wheelFR[0]-p.sockets.wheelFL[0],1.6);
  tol(p.sockets.wheelFL[1]*2,.76);
  assert.ok(Object.isFrozen(p.sockets.cargo)&&Object.isFrozen(p.colliders[0].size));
  const bed=p.colliders.find(v=>v.id==='bed-floor');
  assert.equal(bed.size[2],1.53);
  assert.equal(Object.keys(p.sockets).filter(k=>k.startsWith('tieDown')).length,4);
  const floor=hit(p,[0,3,-1.64],[0,-1,0]);assert.ok(under(floor.object,'Open lined cargo bed'));tol(floor.point.y,.77,.025);
  const skin=visible(p.root).find(o=>o.material.name==='Ribbed textured black bed liner')?.material;
  assert.ok(skin?.map?.isDataTexture);assert.equal(skin.map.colorSpace,T.SRGBColorSpace);
 }finally{p.dispose();}
});

test('all four doors and hood expose real apertures and an open tailgate lies level with the bed',()=>{
 const p=createPickup(T);
 try{
  const probes=[['doorFL',[-2,.96,.52],[1,0,0]],['doorFR',[2,.96,.52],[-1,0,0]],['doorRL',[-2,.96,-.50],[1,0,0]],['doorRR',[2,.96,-.50],[-1,0,0]],['hood',[0,3,2.02],[0,-1,0]],['tailgate',[0,.965,-3.2],[0,0,1]]];
  for(const [id,from,to] of probes)assert.ok(under(hit(p,from,to)?.object,id),'closed '+id);
  const before=Object.fromEntries(p.getArticulatedBounds().map(x=>[x.id,x]));
  for(const id of p.actuators)p.setActuator(id,1);
  pose(p);
  for(const [id,from,to] of probes)assert.ok(!under(hit(p,from,to)?.object,id),'open '+id);
  const after=Object.fromEntries(p.getArticulatedBounds().map(x=>[x.id,x]));
  assert.ok(after.doorFL.min[0]<before.doorFL.min[0]-.56);
  assert.ok(after.doorFR.max[0]>before.doorFR.max[0]+.56);
  assert.ok(after.hood.max[1]>before.hood.max[1]+.8);
  assert.ok(after.tailgate.min[2]<before.tailgate.min[2]-.30);
  tol(p.root.getObjectByName('tailgate').rotation.x,-Math.PI/2);
  const gate=hit(p,[0,3,-2.69],[0,-1,0]);assert.ok(under(gate?.object,'tailgate'));tol(gate.point.y,p.sockets.cargo[1],.035);
  assert.ok(p.root.getObjectByName('Flexible tailgate support strap -1').visible);
 }finally{p.dispose();}
});

test('pickup wheel motion, wipers and independent native signal materials update',()=>{
 const p=createPickup(T);
 try{
  p.setSteering(1);p.setWheelSpeed(7);p.setLights({headlights:true,brake:true,indicator:'left'});p.setWipers(true);p.update(.08);
  tol(p.root.getObjectByName('wheelFL axle').rotation.y,35*Math.PI/180);
  assert.equal(p.root.getObjectByName('wheelRL axle').rotation.y,0);
  assert.ok(p.root.getObjectByName('Wheel rotation').rotation.x>1);
  assert.ok(Math.abs(p.root.getObjectByName('Wiper swing').rotation.y)>.02);
  const m=Object.fromEntries(visible(p.root).map(o=>[o.material.name,o.material]));
  for(const key of ['Twin headlamp reflectors','Red vertical brake lens','Left amber lens'])assert.ok(m[key].emissiveIntensity>1);
  assert.ok(m['Right amber lens'].emissiveIntensity<.1);
  p.setWipers(false);assert.equal(p.root.getObjectByName('Wiper swing').rotation.y,0);
 }finally{p.dispose();}
});

test('pickup keeps control geometry at all LODs and saves/cleans up independently',()=>{
 const a=createPickup(T),b=createPickup(T),counts=[];let releases=0;
 try{
  for(let l=0;l<3;l++){
   a.setLOD(l);const all=visible(a.root),unique=new Set(all.map(o=>o.geometry));
   counts.push([all.length,all.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)]);
   for(const g of unique)for(const t of ['position','normal','uv'])assert.ok(g.attributes[t].array.every(Number.isFinite));
   assert.ok(under(hit(a,[0,.975,-3.2],[0,0,1])?.object,'tailgate'));
  }
  assert.ok(counts[0][0]<135&&counts[2][0]<=65);
  assert.ok(counts[0][1]<75000&&counts[2][1]<18000);
  assert.ok(counts[0][1]>counts[1][1]&&counts[1][1]>counts[2][1]);
  const map=visible(a.root).find(o=>o.material.map)?.material.map;map.addEventListener('dispose',()=>releases++);
  a.setActuator('tailgate',.8);a.setLights({indicator:'hazard'});a.setCondition('worn');
  const state=a.serialize();assert.equal(state.assetId,'PZ-VEH-PICKUP-001');assert.equal(b.serialize().actuators.tailgate,0);
  b.restore(state);assert.deepEqual(b.serialize(),state);assert.ok(Math.abs(b.root.getObjectByName('tailgate').rotation.x)>1);
  assert.throws(()=>b.restore({...state,assetId:'PZ-VEH-SUV-001'}),/Invalid pickup save/);
  assert.throws(()=>b.setActuator('trunk',1),/Invalid pickup actuator/);
  assert.deepEqual(b.serialize(),state);
  a.dispose();a.dispose();assert.equal(releases,1);assert.ok(visible(b.root).length>0);
 }finally{a.dispose();b.dispose();}
});
