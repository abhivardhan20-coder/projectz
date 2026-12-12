import * as THREE from "../game/src/vendor/three.mjs";
import {SuburbanHouseFactory} from "../game/src/assets/architecture/house.mjs";
import {HillviewHouseFactory} from "../game/src/assets/architecture/hillview-house-finishes.mjs";
import test from 'node:test';import assert from 'node:assert/strict';
import {makeSiteLibrary,nativeSiteIds} from '../game/src/world/native-sites.mjs';
import {sites,scale,grade} from '../game/src/world/layout.mjs';
import {Model} from '../game/src/assets/factories/apartment.mjs';
import {MarketModel} from '../game/src/assets/factories/market.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('twelve original native site models fit parcels at authored scale (geometry only)',()=>{
 const restore=installCanvasDouble(),l=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});try{assert.equal(nativeSiteIds.length,12);for(const id of nativeSiteIds){const s=sites.find(x=>x.id===id),a=l.instantiate(id);assert.deepEqual(a.group.scale.toArray(),[1,1,1]);if(['apartment','market'].includes(s.family)){assert.ok(Math.abs(a.group.position.y-grade(...s.center))<.02);assert.ok(a.bounds.min.y<=grade(...s.center)+.02);}else assert.ok(Math.abs(a.bounds.min.y-grade(...s.center))<.02);let meshes=0;a.group.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.geometry.attributes.position.count>0)}});assert.ok(meshes>0);assert.ok(a.collision().length>0);const [x0,z0,x1,z1]=s.bounds.map(x=>x*scale);assert.ok(a.bounds.min.x>=x0-.01&&a.bounds.min.z>=z0-.01&&a.bounds.max.x<=x1+.01&&a.bounds.max.z<=z1+.01);if(a.entry){const expected={N:[0,0,-1],S:[0,0,1],E:[1,0,0],W:[-1,0,0]}[s.entry];assert.ok(a.entry.direction.every((v,i)=>Math.abs(v-expected[i])<1e-6));const p=[1,2,3];assert.ok(a.worldToLocal(a.localToWorld(p)).every((v,i)=>Math.abs(v-p[i])<1e-7));}assert.throws(()=>l.instantiate(id),/Duplicate/);a.dispose();a.dispose();}assert.deepEqual(l.liveIds(),[]);assert.throws(()=>l.instantiate('C01'),/not integrated/);}finally{l.dispose();restore();}});
test('apartment recipes generate four apartments per floor with three and four floors',()=>{for(const floors of [3,4]){const m=new Model({floors,unitsPerFloor:4,seed:42}).build();assert.equal(m.units.length,4*floors);assert.ok(m.stairs.length>0);assert.ok(m.parts.length>1000);assert.ok(m.parts.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)));}});
test('market recipe has three checkout lanes and real product and navigation data',()=>{const m=new MarketModel({checkoutCount:3,storeName:'HILLVIEW SUPERMARKET',seed:42}).build();assert.equal(m.cfg.checkoutCount,3);assert.ok(m.parts.length>1000);assert.ok(m.nodes.length>100);assert.ok(m.products.length>0);});

test('furnished apartment and market geometry exposes native collision, door actions, and navigation metadata',()=>{
 const restore=installCanvasDouble(),l=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});try{for(const id of ['B01','B02','D01']){const a=l.instantiate(id);assert.ok(a.collision().length>100);const nav=a.navigation();assert.ok(nav.nodes.length>100);assert.ok(a.group.model.components.some(c=>c.id==='MAIN_ENTRY'));const door=a.group.model.components.find(c=>c.id==='MAIN_ENTRY');assert.equal(a.group.setDoorState('MAIN_ENTRY','open'),true);assert.equal(door.state,'open');assert.equal(a.group.setDoorState('MAIN_ENTRY','closed'),true);assert.equal(door.state,'closed');assert.ok(a.group.children.length>0);if(id.startsWith('B')){assert.equal(a.group.model.units.length,id==='B01'?12:16);assert.equal(a.group.model.parts.some(p=>['ground','landscape'].includes(p.zone)),false);}else{assert.equal(a.group.model.cfg.checkoutCount,3);assert.equal(a.group.model.products.length,0);assert.ok(a.group.retail.rows.length>100);assert.equal(a.group.model.parts.some(p=>p.zone==='Site'&&['ground','asphalt'].includes(p.mat)),false);}a.dispose();}assert.deepEqual(l.liveIds(),[]);}finally{l.dispose();restore();}});

test('A01 retains the original in-game shingle finish; archived clay candidate keeps exact geometry and states',()=>{
 const a=new SuburbanHouseFactory(THREE,{textureSize:64});
 const b=new HillviewHouseFactory(THREE,{textureSize:64});
 const sites=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});
 try{
  const options={id:'A01',variant:'H04',seed:48291},old=a.createHouse(options),current=b.createHouse(options);
  const placed=sites.instantiate('A01'),neighbor=sites.instantiate('A02');
  const meshes=group=>{const result=[];group.traverse(o=>{if(o.isMesh)result.push(o);});return result;};
  const oldMeshes=meshes(old),newMeshes=meshes(current),roof=newMeshes.find(o=>o.material.name==='A01 rolled clay roof').material;
  assert.equal(meshes(placed.group).some(o=>o.material.name===roof.name),false);
  const originalRoof=a.material('roof',placed.group.userData.houseModel.config);
  assert.ok(meshes(placed.group).some(o=>o.material.map?.repeat.equals(originalRoof.map.repeat)
   &&o.material.color.equals(originalRoof.color)
   &&o.material.map.image.width===originalRoof.map.image.width
   &&Buffer.from(o.material.map.image.data).equals(Buffer.from(originalRoof.map.image.data))));
  assert.equal(meshes(neighbor.group).some(o=>o.material.name===roof.name),false);
  assert.deepEqual(current.serialize(),old.serialize());
  assert.deepEqual(current.getCollisionShapes(),old.getCollisionShapes());
  assert.deepEqual(current.getNavigation(),old.getNavigation());
  assert.equal(newMeshes.length,oldMeshes.length);
  for(let i=0;i<oldMeshes.length;i++){
   const x=oldMeshes[i].geometry,y=newMeshes[i].geometry;
   for(const key of ['position','normal','color','uv'])assert.deepEqual(x.attributes[key].array,y.attributes[key].array);
   assert.deepEqual(x.index.array,y.index.array);
  }
  assert.equal(roof.map.generateMipmaps,true);
  assert.equal(roof.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(roof.normalMap.colorSpace,THREE.NoColorSpace);
  assert.equal(roof.roughnessMap.colorSpace,THREE.NoColorSpace);
  assert.deepEqual(roof.map.repeat.toArray(),[1.2/1.96,.9/1.40]);
  assert.deepEqual(roof.normalMap.repeat.toArray(),roof.map.repeat.toArray());
  assert.deepEqual(roof.roughnessMap.repeat.toArray(),roof.map.repeat.toArray());
  assert.equal(roof.map.image.width,64);
  assert.ok(new Set(roof.roughnessMap.image.data.filter((_v,i)=>i%4===0)).size>30);
  const released=[];
  for(const texture of [roof.map,roof.normalMap,roof.roughnessMap])texture.addEventListener('dispose',()=>released.push(texture));
  current.setDoorState('FRONT_ENTRY','open');old.setDoorState('FRONT_ENTRY','open');
  current.update(.83);old.update(.83);
  assert.deepEqual(current.serialize(),old.serialize());
  assert.deepEqual(current.getCollisionShapes(),old.getCollisionShapes());
  const revived=b.restoreHouse(current.serialize());
  assert.ok(meshes(revived).some(o=>o.material===roof));
  current.dispose();
  assert.deepEqual(released,[]);
  assert.ok(meshes(revived).some(o=>o.material===roof));
  b.dispose();
  assert.deepEqual(released,[roof.map,roof.normalMap,roof.roughnessMap]);
 }finally{a.dispose();b.dispose();sites.dispose();}
});
