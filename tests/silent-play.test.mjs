import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createSurvivor,shoulderFov,cameraReach} from '../game/src/host/shoulder.mjs';
import {createWearableWorld} from '../game/src/world/wearable-world.mjs';
import {newGame} from '../game/src/gameplay/survival-state.mjs';
import {createParking,parkedCars} from '../game/src/world/parking.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {undergrowth} from '../game/src/world/undergrowth.mjs';
import {createRain} from '../game/src/host/rain.mjs';
import {createClinic} from '../game/src/world/district-extensions.mjs';
import {siteFinish} from '../game/src/world/site-finish.mjs';

test('Shoulder camera sweeps to an obstruction, releases smoothly and never moves the save',()=>{
 const scene=new T.Scene(),eye=new T.Vector3(148,5.45,170),camera=new T.PerspectiveCamera(66,16/9,.15,230);
 let wall=200;
 const world={stream:{activeBuildings:()=>[],canEnterCell:()=>true},obstructs:p=>p[2]>wall,wearables:createWearableWorld({parent:scene})};
 const state=newGame([148,3.83,170]);world.wearables.bindState(state);
 const copy=structuredClone(state),v=createSurvivor(world,state);
 try{
  scene.add(v.root);
  const hoodie=v.root.getObjectByName('HD-01'),deformed=new T.Vector3(),poses=new Set();
  assert.ok(hoodie?.children.every(mesh=>mesh.isSkinnedMesh));
  for(const options of [{},{sprinting:true},{crouched:true},{swimming:true},{melee:true}]){
   v.step(state.player,{...options,velocity:[1,0,-2],dt:1/30});v.place(eye,0,1.62);v.project(camera,0,0,.016);
   v.root.updateMatrixWorld(true);v.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
   const pose=[];
   for(const mesh of hoodie.children)for(let i=0;i<mesh.geometry.attributes.position.count;i+=7){
    mesh.getVertexPosition(i,deformed);
    assert.ok(deformed.toArray().every(Number.isFinite)&&deformed.length()<2.10);
    pose.push(deformed.x,deformed.y,deformed.z);
   }
   poses.add(JSON.stringify(pose));
  }
  assert.equal(poses.size,5);
  assert.deepEqual(state,copy);assert.equal(camera.fov,shoulderFov(16/9));
  assert.ok(Math.abs(2*Math.atan(Math.tan(camera.fov*Math.PI/360)*16/9)*180/Math.PI-70)<.001);
  assert.ok(v.root.visible&&camera.position.x>eye.x);
  v.switchView();v.project(camera,0,0,.016);assert.deepEqual(camera.position,eye);
  assert.equal(camera.fov,66);assert.equal(v.root.visible,false);assert.ok(v.stats().eyeView);
  v.switchView();v.project(camera,0,0,.016);assert.equal(v.stats().reach,1);
  wall=171.5;v.project(camera,0,0,.016);assert.ok(camera.position.z<wall);
  wall=170.1;v.project(camera,0,0,.016);assert.deepEqual(camera.position,eye);assert.ok(!v.root.visible);
  wall=200;v.project(camera,0,0,.016);assert.ok(v.stats().reach<.5);
  assert.equal(cameraReach(world,eye,new T.Vector3(0,0,2)),1);
 }finally{v.dispose();world.wearables.close();}
 assert.equal(scene.children.length,0);
});
test('Existing save overlapping a new parking space can load and leave before car appears',()=>{
 const g=new T.Group(),lot=createParking(g),[x,z]=parkedCars[0],p=[x,heightAt(x,z),z],capsule={radius:.23,height:1.68};
 lot.update([],{actorPosition:p});assert.ok(!lot.obstructs(p,capsule));
 lot.update([],{actorPosition:[x+6,p[1],z]});assert.ok(lot.obstructs(p,capsule));
 lot.dispose();assert.equal(g.children.length,0);
});
test('Rain is suppressed in occupied rooms and edge batches release their resources',()=>{
 const g=new T.Group(),cc=new T.PerspectiveCamera(),rain=createRain(g);
 const wet={wind:[1,0],rain:.5};rain.update(cc,wet,1,3,[]);assert.ok(g.children[0].visible);
 rain.update(cc,wet,1,4,[{id:'C01',bounds:new T.Box3().setFromCenterAndSize(cc.position,new T.Vector3(3,3,3))}]);
 assert.ok(!g.children[0].visible);rain.dispose();
 for(const id of ['0:4','9:5']){
  const h=undergrowth({group:g,id});h.tick({...wet,camera:cc},1);
  assert.ok(g.children[0].count>0);assert.ok(g.children[0].instanceMatrix.array.every(Number.isFinite));h.dispose();
 }
 assert.equal(g.children.length,0);
});
test('Clinic power follows the circuit, and passive trim does not change collision',async()=>{
 const a=await createClinic();
 try{
  const g=a.group,n=g.children.length,boxes=structuredClone(a.collision()),release=siteFinish(a);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <opaque_fragment>'};
  g.getObjectByName('Clinic slab').material.onBeforeCompile(shader);
  const trim=g.getObjectByName('Parcel trim C01').geometry.attributes.position;
  let rails=0;
  for(let i=0;i<trim.count;i++){
   if(trim.getZ(i)<4.41||trim.getY(i)<1.05||trim.getY(i)>2.22)continue;
   rails++;
   for(const x of [-6.6,-2.2,2.2,6.6])assert.ok(Math.abs(trim.getX(i)-x)>.825);
  }
  assert.ok(rails>0);
  g.clinicPower(false);assert.equal(shader.uniforms.pzClinicalPower.value,0);
  assert.equal(g.getObjectByName('Fluorescent diffuser').material.emissiveIntensity,0);
  g.clinicPower(true);assert.equal(shader.uniforms.pzClinicalPower.value,1);assert.ok(g.getObjectByName('Fluorescent diffuser').material.emissiveIntensity>0);
  assert.deepEqual(a.collision(),boxes);release();assert.equal(g.children.length,n);
 }finally{a.dispose();}
});

test('Canonical garment batching preserves every joint, normal seam and labelled surface',async()=>{
 const {batchGarment}=await import('../game/src/host/shoulder.mjs');
 const {buildOutfit,validateSkinnedData}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const {garments}=buildOutfit([{id:'HD-01'},{id:'SH-02'},{id:'SN-02'}],{lod:1});
 let saved=0;
 for(const g of garments){
  const b=batchGarment(g),before=validateSkinnedData(g),after=validateSkinnedData(b);
  assert.deepEqual(after,{...before,parts:Object.keys(b.parts).length});
  saved+=before.parts-after.parts;
  const cursors={};
  for(const [id,part] of Object.entries(g.parts)){
   const name=({trim:'main',lining:'main',panel:'main',midsole:'sole'})[id]??id;
   const dst=b.parts[name],cursor=cursors[name]??={vertex:0,index:0};
   for(const [channel,size] of Object.entries({position:3,color:3,skinWeight:4,skinIndex:4,uv:2})){
    const start=cursor.vertex*size;
    assert.deepEqual(dst[channel].slice(start,start+part[channel].length),part[channel]);
   }
   assert.deepEqual(dst.index.slice(cursor.index,cursor.index+part.index.length),part.index.map(i=>i+cursor.vertex));
   cursor.vertex+=part.position.length/3;cursor.index+=part.index.length;
  }
 }
 assert.equal(saved,7);
});

test('Survivor fleece drapes at anatomical landmarks without changing joins or the skinning contract',async()=>{
 const {drapeSurvivorHoodie}=await import('../game/src/host/shoulder.mjs');
 const {buildOutfit,validateSkinnedData}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const make=()=>buildOutfit(['HD-01'],{lod:1}).garments[0];
 const source=make(),finished=drapeSurvivorHoodie(make()),seen=new Map();let changed=0;
 assert.deepEqual(validateSkinnedData(finished),validateSkinnedData(source));
 for(const [id,data] of Object.entries(source.parts)){
  const t=finished.parts[id];
  for(const k of ['index','uv','skinWeight','skinIndex'])assert.deepEqual(t[k],data[k]);
  for(let i=0;i<data.position.length;i+=3){
   const point=data.position.slice(i,i+3),moved=t.position.slice(i,i+3);
   const displacement=Math.hypot(...point.map((n,k)=>n-moved[k]));
   assert.ok(displacement<.02&&moved.every(Number.isFinite));
   if(displacement>.004)changed++;
   const key=point.join(':');
   if(seen.has(key))assert.deepEqual(moved,seen.get(key),'Coincident seam moved apart');
   else seen.set(key,moved);
  }
 }
 assert.ok(changed>50);
});

test('The cosmetic olive daypack uses shared native materials without changing the stock bag or state',async()=>{
 const {createRig}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const {createWearableStorageKit,bagColor}=await import('../game/src/assets/equipment/wearable.mjs');
 const state=newGame([148,3.83,170]),snapshot=structuredClone(state),scene=new T.Group();
 const w=createWearableWorld({parent:scene}),rig=createRig(T),kit=createWearableStorageKit(T);
 w.bindState(state);
 const pack=w.survivorPack(rig),stock=kit.create('BAG_SmallCivilianBackpack',{mount:'rear',wear:.32,lod:1});
 try{
  const read=part=>new T.Color().setRGB(...bagColor(part,.375),T.SRGBColorSpace);
  const material=o=>o.isMesh?o.material.color:null;
  const body=stock.root.getObjectByName('visual'),cosmetic=rig.group.getObjectByName('survivor:daypack');
  assert.ok(body.children.some(o=>material(o)?.equals(read('charcoal'))));
  assert.ok(cosmetic.children.some(o=>o!==cosmetic.getObjectByName('visual')&&o.children.some(m=>material(m)?.equals(read('olive')))));
  assert.deepEqual(state,snapshot);
 }finally{pack.dispose();rig.skeleton.dispose();kit.dispose();await w.close();}
 assert.ok(!rig.group.getObjectByName('survivor:daypack'));
});

test('Edge frustum compaction keeps tint, density and complete turn recovery',()=>{
 for(const [id,x,z] of [['0:4',15,141],['9:5',274,165]]){
  const group=new T.Group(),edge=undergrowth({id,group}),m=group.children[0];
  const camera=new T.PerspectiveCamera(43,16/9,.15,230);
  camera.position.set(x,9,z);
  edge.tick({camera,quality:'low',wind:[2,1]},0);
  const rows=()=>Array.from({length:m.count},(_,i)=>[
   ...m.instanceMatrix.array.slice(i*16,i*16+16),...m.instanceColor.array.slice(i*3,i*3+3)]);
  const source=rows(),turn=t=>{
   camera.lookAt(x,7,z+t);camera.updateMatrixWorld();edge.prepareCamera(camera);
   return rows();
  };
  const front=turn(-10);
  assert.ok(front.length>0&&front.length<source.length);
  for(const row of front.concat(turn(10)))assert.ok(source.some(s=>s.every((v,i)=>v===row[i])));
  assert.deepEqual(turn(-10),front);
  const top=new T.OrthographicCamera(-30,30,30,-30,.1,100);
  top.position.set(x,60,z);top.lookAt(x,0,z);top.updateMatrixWorld();
  edge.prepareCamera(top);assert.deepEqual(rows(),source);
  edge.dispose();assert.equal(group.children.length,0);
 }
});

test('The fitted sole keeps support during a full walk cycle and at a saved road crown',()=>{
 const state=newGame([148.8,3.68696,123.5]),snapshot=structuredClone(state);
 const actor=createSurvivor({modularRoads:{heightAt:()=>3.77996}},state);
 try{
  const sole=actor.root.getObjectByName('SN-02_sole');
  actor.place(new T.Vector3(148.8,3.68696+1.62,123.5),0,1.62);
  assert.equal(actor.root.position.y,3.77996);
  for(const velocity of [[0,0,-2.6],[0,0,2.6],[2.6,0,0],[0,0,0]]){
   for(let i=0;i<80;i++){
    actor.step(state.player,{velocity,crouched:velocity.every(x=>!x),dt:1/60});
    actor.root.updateMatrixWorld(true);sole.computeBoundingBox();
    const y=sole.boundingBox.min.y;
    assert.ok(Number.isFinite(y)&&y>-.013&&y<.022,'support height '+y);
   }
  }
  assert.deepEqual(state,snapshot);
 }finally{actor.dispose();}
});

test('Cosmetic batching preserves native per-vertex albedo, fabric maps and metal response',async()=>{
 const {batchWearable}=await import('../game/src/world/wearable-world.mjs');
 const {createWearableStorageKit}=await import('../game/src/assets/equipment/wearable.mjs');
 const kit=createWearableStorageKit(T),bag=kit.create('BAG_SmallCivilianBackpack',{mount:'rear',wear:.32,lod:1});
 const original=batchWearable(bag),merged=batchWearable(bag,()=>null);
 function read(batch){
  const rows=[];
  for(const {geometry:g,material:m} of batch.group.children){
   const p=g.attributes.position,c=g.attributes.color;
   for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i),m.map.uuid,m.bumpMap.uuid,m.bumpScale,m.roughness,m.metalness].join(',');
    rows.push([key,c.getX(i)*m.color.r,c.getY(i)*m.color.g,c.getZ(i)*m.color.b]);
   }
  }
  return rows.sort((a,b)=>a[0].localeCompare(b[0]));
 }
 try{
  const a=read(original),b=read(merged);assert.equal(a.length,b.length);
  assert.ok(merged.draws<original.draws);
  for(let i=0;i<a.length;i++){
   assert.equal(a[i][0],b[i][0]);
   for(let j=1;j<4;j++)assert.ok(Math.abs(a[i][j]-b[i][j])<1e-6);
  }
 }finally{merged.release();original.release();bag.release();kit.dispose();}
});

test('Fitted survivor cheeks and hair retain the existing weighted body and head attachment',async()=>{
 const {finishBody,civilianFeatures}=await import('../game/src/world/civilian.mjs');
 const {generateMannequin,createRig,validateSkinnedData}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const skin=generateMannequin();
 finishBody(skin);
 const p=skin.parts.skin,{triangles,maxWeightError}=validateSkinnedData(skin);
 assert.equal(skin.triangles,p.index.length/3);
 assert.ok(triangles>=skin.triangles);
 assert.ok(maxWeightError<1e-12);
 let cheek=0;
 for(let i=0;i<p.position.length/3;i++){
  if(p.skinIndex[4*i]!==4)continue;
  assert.equal(p.skinWeight[4*i],1);
  const [x,y,z]=p.position.slice(i*3,i*3+3);
  if(Math.abs(x)>.038&&Math.abs(x)<.060&&y>1.609&&y<1.645&&z>.055)cheek++;
 }
 assert.ok(cheek>20);
 const rig=createRig(T),features=civilianFeatures(rig);
 try{
  const mesh=rig.bones[4].getObjectByName('Civilian profile');
  assert.equal(mesh.parent,rig.bones[4]);
  assert.equal(mesh.geometry.index.count,features.triangles*3);
  for(const channel of ['position','normal','color']){
   assert.ok(mesh.geometry.getAttribute(channel).array.every(Number.isFinite));
  }
 }finally{features.dispose();rig.skeleton.dispose();}
 assert.equal(rig.bones[4].getObjectByName('Civilian profile'),undefined);
});

test('Survivor cuff keeps the native band and adds only a wrist-bound inner facing',async()=>{
 const {buildOutfit,validateSkinnedData}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const {drapeSurvivorHoodie,tailor}=await import('../game/src/host/shoulder.mjs');
 const outfit=buildOutfit(['HD-01','SH-02','SN-02'],{lod:1});
 const hoodie=drapeSurvivorHoodie(outfit.garments[0]),trim=hoodie.parts.trim;
 const start=trim.position.length/3,needed=trim.index.length;
 tailor(outfit);
 validateSkinnedData(hoodie);
 assert.equal(trim.position.length/3-start,108);
 assert.equal((trim.index.length-needed)/3,144);
 for(let i=start;i<trim.position.length/3;i++){
  const [x,y,z]=trim.position.slice(i*3,i*3+3);
  const side=Math.sign(x);
  assert.equal(trim.skinIndex[i*4],side<0?7:10);
  assert.equal(trim.skinWeight[i*4],1);
  assert.ok(y>=.952&&y<=.956);
  assert.ok(Math.abs(x-side*.267)<=.03700001&&Math.abs(z-.012)<=.03600001);
 }
});

test('Swept woodland leaflets stay in the existing bounded batch without changing sedge detail',()=>{
 for(const [id,count,triangles,name] of [['0:4',493,120,'Woodland fronds'],['9:4',233,150,'Estuary sedges']]){
  const group=new T.Group(),edge=undergrowth({group,id});
  try{
   const mesh=group.getObjectByName(name);
   assert.ok(mesh?.isInstancedMesh);
   assert.equal(mesh.count,count);
   assert.equal(mesh.geometry.index.count/3,triangles);
   for(const key of ['position','normal','color'])assert.ok(mesh.geometry.attributes[key].array.every(Number.isFinite));
   assert.ok(mesh.geometry.boundingBox.min.y<=0&&mesh.geometry.boundingBox.max.y<1);
  }finally{edge.dispose();}
  assert.equal(group.children.length,0);
 }
});

test('A01 woven trim keeps the room and window state in the existing parcel batch',async()=>{
 const {makeSiteLibrary}=await import('../game/src/world/native-sites.mjs');
 const {installCanvasDouble}=await import('./fixtures/canvas-double.mjs');
 const reset=installCanvasDouble(),library=makeSiteLibrary({textureSize:32}),site=library.instantiate('A01');
 let release;
 try{
  const facts=()=>JSON.stringify({collision:site.collision(),navigation:site.navigation(),anchors:site.group.userData.anchors,entry:site.entry});
  const before=facts();
  release=siteFinish(site);
  const mesh=site.group.getObjectByName('Parcel trim A01');
  assert.ok(mesh?.isMesh);
  assert.equal(site.group.children.filter(o=>o.name==='Parcel trim A01').length,1);
  assert.equal(mesh.material.map,null);
  assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  assert.equal(facts(),before);
 }finally{release?.();site.dispose();library.dispose();reset();}
});
test('all six resident infected outfits deform through civilian locomotion and release their skeletons',async()=>{
 const {createMaterialPool}=await import('../game/src/assets/characters/clothing/clothing-r01/index.mjs');
 const {makeInfectedModel}=await import('../game/src/world/infected-view.mjs');
 const pool=createMaterialPool(T),point=new T.Vector3(),counts=[];
 try{
  for(let variant=0;variant<6;variant++){
   const actor=makeInfectedModel(variant,pool);
   try{
    const parts=[];actor.root.traverse(o=>{if(o.isSkinnedMesh)parts.push(o);});
    assert.ok(parts.length>=4);assert.equal(actor.rig.bones.length,19);
    counts.push(actor.triangles);
    const poses=new Set();
    for(const [i,mode] of ['idle','walk','investigate','chase','strike','stagger','dead'].entries()){
     actor.pose({mode,phase:.21+.27*i,elapsed:.22,position:[0,0,0],yaw:0});
     actor.root.updateMatrixWorld(true);
     poses.add(actor.rig.bones[4].matrixWorld.elements.join(','));
     for(const part of parts){
      assert.equal(part.skeleton,actor.rig.skeleton);
      const {position,skinWeight}=part.geometry.attributes;
      const step=i?11:1;
      for(let v=0;v<position.count;v+=step){
       part.getVertexPosition(v,point);
       assert.ok(Number.isFinite(point.lengthSq())&&point.lengthSq()<5);
       assert.ok(Math.abs(skinWeight.getX(v)+skinWeight.getY(v)+skinWeight.getZ(v)+skinWeight.getW(v)-1)<.0001);
      }
     }
    }
    assert.equal(poses.size,7);
   }finally{actor.dispose();}
   assert.equal(actor.root.children.length,0);
  }
  console.log('Native infected triangles by variant',counts);
 }finally{pool.dispose();}
});

test('contact batches follow the near ring with hysteresis and release the same resources they allocate',()=>{
 for(const [id,x] of [['0:4',15],['9:4',274]]){
  const group=new T.Group(),h=undergrowth({id,group}),camera=new T.PerspectiveCamera();
  const plants=group.children.find(m=>m.isInstancedMesh),floor=group.children.find(m=>!m.isInstancedMesh);
  const disposed=new Set(),resources=[floor.geometry,floor.material,plants,plants.geometry,plants.material];
  for(const r of resources)r.addEventListener('dispose',()=>disposed.add(r));
  const tick=(d,quality)=>{camera.position.set(x,2,135+d);h.tick({camera,quality,wetness:.4},3);};
  try{
   for(const m of [plants,floor]){
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(m.geometry.index.array.every(i=>i<m.geometry.attributes.position.count));
   }
   tick(10,'high');const full=plants.count;assert.ok(floor.visible);
   tick(24,'low');assert.ok(floor.visible&&plants.count<full);
   tick(28,'low');assert.ok(!floor.visible);
   tick(24,'high');assert.ok(!floor.visible);
   tick(18,'high');assert.ok(floor.visible&&plants.count===full);
   tick(90,'low');assert.ok(!plants.visible&&!floor.visible);
  }finally{h.dispose();}
  assert.equal(group.children.length,0);assert.equal(disposed.size,resources.length);
 }
});
