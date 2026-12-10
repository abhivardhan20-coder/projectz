import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createDeliveryVan,createUtilityTruck,createCommercialCargo} from '../game/src/assets/vehicles/commercial.mjs';

const close=(x,y,delta=.001)=>assert.ok(Math.abs(x-y)<=delta,x+' vs '+y);
const actuate=(v,n,f)=>{v.setActuator(n,f);for(let i=0;i<28;i++)v.update(.05);};
const extent=o=>new T.Box3().setFromObject(o,true);
const node=(v,id)=>v.group.getObjectByName(id);
const selectedBounds=(v,id)=>v.getArticulatedBounds().find(o=>o.id===id);
function ray(v,start,dir){
 v.group.updateMatrixWorld(true);
 return new T.Raycaster(new T.Vector3(...start),new T.Vector3(...dir)).intersectObject(v.group,true)[0]?.point;
}
function measure(m){
 let total=0,calls=0;m.group.traverseVisible(o=>{
  if(o.isMesh){calls++;total+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}
 });return {total,calls};
}
test('F30 has distinct measured profiles, separate wheelbases, ground pivots and no host dependencies',()=>{
 for(const make of [createDeliveryVan,createUtilityTruck]){
  const v=make(T),{dimensions:d}=v.metadata;
  const a=extent(v.group);
  close(a.max.z-a.min.z,d.length,.065);close(a.max.y,d.height,.009);close(a.min.y,0,.003);
  close(v.sockets.wheelFL[2]-v.sockets.wheelRL[2],d.wheelbase);
  close(v.sockets.wheelFR[0]-v.sockets.wheelFL[0],d.trackWidth);
  assert.equal(v.metadata.drivable,false);
  assert.ok(v.colliders.every(x=>x.size.every(k=>k>0)));
  v.dispose();
 }
});
test('F30 sliding leaf first pops out, then opens a real passenger-side aperture',()=>{
 const v=createDeliveryVan(T,{cargo:false});try{
  const q=node(v,'slide'),closed=q.position.clone();
  assert.ok(ray(v,[2,1.55,-.55],[-1,0,0]).x>.9);
  actuate(v,'slide',.2);close(q.position.z,closed.z);assert.ok(q.position.x>closed.x+.12);
  actuate(v,'slide',1);assert.ok(q.position.z<closed.z-1.35);assert.ok(q.position.x>closed.x+.12);
  assert.ok(ray(v,[2,1.55,-.55],[-1,0,0]).x<-.75);
  assert.ok(selectedBounds(v,'slide').min[0]>.99);
 }finally{v.dispose();}
});
test('F30 both van rear leaves independently clear the loading opening',()=>{
 const v=createDeliveryVan(T,{cargo:false});try{
  const startL=[-.35,1.6,-4],startR=[.35,1.6,-4],forward=[0,0,1];
  assert.ok(ray(v,startL,forward).z<-2.6);assert.ok(ray(v,startR,forward).z<-2.6);
  actuate(v,'rearLeft',1);assert.ok(ray(v,startL,forward).z>0);
  assert.ok(ray(v,startR,forward).z<-2.6);
  actuate(v,'rearRight',1);assert.ok(ray(v,startR,forward).z>0);
  assert.ok(node(v,'rearLeft').rotation.y>PIHalf());
  assert.ok(node(v,'rearRight').rotation.y<-PIHalf());
 }finally{v.dispose();}
});
const PIHalf=()=>Math.PI/2;
test('F30 tailgate and dropside rotate down to matching floor level, and chest is hollow',()=>{
 const v=createUtilityTruck(T,{cargo:false});try{
  const oldRear=selectedBounds(v,'tailgate'),oldSide=selectedBounds(v,'dropside');
  for(const k of ['tailgate','dropside','toolbox'])actuate(v,k,1);
  const rear=selectedBounds(v,'tailgate'),side=selectedBounds(v,'dropside');
  close(node(v,'tailgate').rotation.x,-PIHalf());close(node(v,'dropside').rotation.z,-PIHalf());
  assert.ok(node(v,'toolbox').rotation.x>1.2);
  assert.ok(rear.min[2]<oldRear.min[2]-.24);
  assert.ok(side.max[0]>oldSide.max[0]+.24);
  close(rear.min[1],v.sockets.cargo[1],.085);close(side.min[1],v.sockets.cargo[1],.085);
  const interior=ray(v,[0,1.425,-.30],[0,-1,0]);assert.ok(interior.y<1.12&&interior.y>.75);
 }finally{v.dispose();}
});
test('F30 type-safe and reversible state, validated before mutation',()=>{
 const a=createDeliveryVan(T),b=createUtilityTruck(T);
 try{
  a.setLights({headlights:true,indicator:'hazard'});a.setActuator('slide',.9);a.setWipers(true);
  a.setSteering(.48);a.setCondition('worn');a.setWheelSpeed(2.3);a.setLOD(1);
  const save=a.serialize(); a.setActuator('slide',0);a.setCondition('abandoned');
  a.restore(structuredClone(save));assert.deepEqual(a.serialize(),save);
  assert.throws(()=>b.restore(save));assert.throws(()=>a.restore({...save,speed:Infinity}));
  assert.throws(()=>a.restore({...save,cargo:false}));assert.deepEqual(a.serialize(),save);
  a.update(.096);assert.ok(node(a,'wheelFL wheel center').rotation.y>0);
  assert.ok(node(a,'wheelFL spindle').rotation.x>0);assert.ok(node(a,'Wiper glass plane').rotation.z>0);
 }finally{a.dispose();b.dispose();}
});
test('F30 steady LODs cut draw calls and triangle count with correct resource cleanup',()=>{
 for(const factory of [createDeliveryVan,createUtilityTruck]){
  const v=factory(T),rows=[];
  for(let i=0;i<3;i++){v.setLOD(i);rows.push(measure(v));}
  assert.ok(rows[0].calls<165);assert.ok(rows[0].total<56000);
  assert.ok(rows[2].total<rows[0].total*.5);
  assert.ok(rows[1].total<rows[0].total&&rows[2].total<rows[1].total);
  const geometries=new Set(),materials=new Set();let geo=0,mat=0;
  v.group.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
  for(const g of geometries)g.addEventListener('dispose',()=>geo++);
  for(const m of materials)m.addEventListener('dispose',()=>mat++);
  v.dispose();v.dispose();assert.equal(geo,geometries.size);assert.equal(mat,materials.size);
  assert.throws(()=>v.update(.1));
 }
});
test('F30 cargo packs can be authored separately and preserve layout sockets',()=>{
 const empty=createDeliveryVan(T,{cargo:false}),filled=createDeliveryVan(T),parts=createCommercialCargo(T,'van');
 const holder=new T.Group();holder.add(parts.group);
 try{
  assert.equal(node(empty,'Removable shelving, parcels and tie-down assemblies'),undefined);
  assert.ok(node(filled,'Removable shelving, parcels and tie-down assemblies'));
  assert.deepEqual(parts.sockets.tieDownRL,empty.sockets.tieDownRL);
  assert.ok(measure(parts).total>0);
  const initial=measure(parts).total;parts.setLOD(2);assert.ok(measure(parts).total<initial);
 }finally{parts.dispose();empty.dispose();filled.dispose();}
 assert.equal(holder.children.length,0);
});
