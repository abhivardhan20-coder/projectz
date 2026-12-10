import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createSUV} from '../game/src/assets/vehicles/suv.mjs';
import {createAbandonedSUV,createVehicleConditionKit,VEHICLE_CONDITION_PRESETS as states} from '../game/src/assets/vehicles/abandoned-vehicle.mjs';

function promote(v,n=40){for(let i=0;i<n;i++)v.update(.05);}
function meshCount(root){
 let count=0;root.traverseVisible(o=>{if(o.isMesh)count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return count;
}
function bounds(o){o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true);}
const ray=(node,from,dir)=>new T.Raycaster(new T.Vector3(...from),new T.Vector3(...dir)).intersectObject(node,false);

test('F31 stock F29 factory opts in to replaceable surfaces without changing base metadata or save schema',()=>{
 const a=createSUV(T),b=createSUV(T,{conditionParts:true});
 try{
  assert.equal(a.conditionParts,undefined);assert.deepEqual(a.serialize(),b.serialize());
  assert.deepEqual(a.metadata,b.metadata);assert.deepEqual(a.sockets,b.sockets);
  assert.notEqual(a,b);assert.notEqual(a.group,b.group);
  assert.ok(b.conditionParts.bumper.length>2);
  assert.equal(b.conditionParts.windshield.name,'Raked windshield glazed surface');
  assert.throws(()=>createVehicleConditionKit(T,a));
 }finally{a.dispose();b.dispose();}
});
test('F31 broken windshield has a true aperture, while cracked glass remains a continuous surface',()=>{
 const a=createSUV(T,{conditionParts:true}),k=createVehicleConditionKit(T,a);
 try{
  const q=a.conditionParts.windshield,broken=k.group.getObjectByName('Windshield with open aperture');
  k.group.updateMatrixWorld(true);
  for(const g of [q.geometry,broken.geometry])assert.ok(g.attributes.position.array.every(Number.isFinite));
  k.setCondition({...states.intact,glazing:'cracked'});
  assert.ok(k.inspect().nativeGlass&&k.inspect().cracks);
  assert.ok(ray(q,[-.36,1.35,2],[0,0,-1]).length);
  k.setCondition({...states.intact,glazing:'broken'});
  assert.ok(!k.inspect().nativeGlass&&k.inspect().glassRemnant);
  assert.equal(ray(broken,[-.36,1.35,2],[0,0,-1]).length,0);
  assert.ok(ray(broken,[.40,1.38,2],[0,0,-1]).length);
  k.setLOD(2);assert.ok(k.inspect().glassRemnant&&!k.inspect().cracks);
 }finally{k.dispose();a.dispose();}
});
test('F31 fender dents change geometry, and lower bumper actually detaches while revealing reinforcement',()=>{
 const a=createSUV(T,{conditionParts:true}),k=createVehicleConditionKit(T,a);
 try{
  k.setCondition(states.damaged);const q=a.conditionParts.fender,fold=k.group.getObjectByName('Separate folded front left fender geometry');
  assert.equal(q.visible,false);assert.equal(fold.visible,true);
  const p=q.geometry.attributes.position.array,p2=fold.geometry.attributes.position.array;
  assert.ok(p2.every(Number.isFinite));assert.ok(p2.some((n,i)=>i%3===0&&n-p[i]>.075));
  assert.ok(a.conditionParts.bumper.every(o=>!o.visible));
  const fascia=k.group.getObjectByName('Detached lower fascia and fog-lamp molding');
  const beam=k.group.getObjectByName('Revealed front bumper reinforcement');
  assert.ok(fascia.visible&&beam.visible);
  assert.ok(bounds(fascia).max.z>2.75);
  assert.ok(bounds(fascia).min.y>=-.04&&bounds(fascia).min.y<.17);
  k.setCondition(states.intact);assert.ok(q.visible&&!fold.visible&&!fascia.visible&&!beam.visible);
 }finally{k.dispose();a.dispose();}
});
test('F31 flattened rubber meets grade and missing hardware leaves the donor brake in place',()=>{
 const a=createSUV(T,{conditionParts:true}),k=createVehicleConditionKit(T,a);
 try{
  k.setCondition(states.damaged);promote(k);
  const st=k.inspect(),{FL,RL}=a.conditionParts.wheels;
  assert.equal(st.wheels.FL.normal,false);assert.ok(st.wheels.FL.flat);assert.ok(st.wheels.RL.hub);
  assert.ok(!RL.spin.visible&&RL.rotor.visible);assert.ok(FL.rotor.visible);
  const tire=k.group.getObjectByName('Collapsed tire carcass FL');
  assert.ok(Math.abs(bounds(tire).min.y)<.003);
  assert.ok(st.driverYaw>.65);
  const rim=k.group.getObjectByName('Original alloy rim held within flat casing');
  assert.ok(rim.children.length>0);
  k.setCondition(states.intact);promote(k);assert.equal(k.inspect().driverYaw,0);
  assert.ok(FL.spin.visible&&RL.spin.visible&&Math.abs(FL.pivot.position.y-FL.radius)<.001);
 }finally{k.dispose();a.dispose();}
});
test('F31 isolated, reversible condition saves and LOD are validated before changing state',()=>{
 const a=createAbandonedSUV(T),b=createAbandonedSUV(T);
 try{
  a.setCondition(states.damaged);a.setLOD(1);
  const data=a.serialize();assert.deepEqual(b.serialize().condition,states.intact);
  assert.throws(()=>a.restore({...data,lod:9}));assert.throws(()=>a.restore({...data,condition:{...data.condition,tireFL:'bald'}}));
  assert.throws(()=>a.setCondition({...states.intact,bad:'typo'}));
  assert.deepEqual(a.serialize(),data);
  b.restore(data);assert.deepEqual(b.serialize(),data);
  b.setLOD(2);assert.ok(meshCount(b.group)<meshCount(a.group)*.5);
  assert.ok(b.inspect().bumperDebris&&b.inspect().foldedWing&&b.inspect().glassRemnant);
 }finally{a.dispose();b.dispose();}
});
test('F31 kit disposal removes preview nodes and restores an externally owned donor',()=>{
 const a=createSUV(T,{conditionParts:true});const initial=a.serialize(),refs=a.conditionParts;
 const k=createVehicleConditionKit(T,a);let n=0;
 const g=k.group.getObjectByName('Windshield with open aperture').geometry;
 g.addEventListener('dispose',()=>n++);
 k.setCondition(states.damaged);promote(k);k.setLOD(2);
 k.dispose();k.dispose();
 assert.equal(n,1);assert.equal(a.group.getObjectByName('F31 exterior visual condition'),undefined);
 assert.equal(a.group.getObjectByName('Separate folded front left fender geometry'),undefined);
 assert.deepEqual(a.serialize(),initial);assert.ok(refs.wheels.FL.spin.visible&&refs.fender.visible&&refs.windshield.visible);
 assert.throws(()=>k.inspect());a.dispose();
});
