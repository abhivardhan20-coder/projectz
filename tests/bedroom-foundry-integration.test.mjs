import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Furniture,Materials,models} from '../game/src/assets/interiors/bedroom/bedroom-foundry-r02/index.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createOfficeSiteControls,nearestOfficeControl} from '../game/src/world/office-site-controls.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const finite=a=>a.every(Number.isFinite);
test('all 72 Foundry models retain finite geometry, independent mechanisms, collision and serialized state',()=>{
 const materials=Materials.createMaterialLibrary(T);
 try{assert.equal(models.length,72);assert.equal(new Set(models.map(m=>m.id)).size,72);
  for(const def of models)for(const lod of [0,1,2]){
   const h=Furniture.createFurniture(T,def.id,{lod,materials,condition:'neat',logicalId:'qa:'+def.id});
   try{assert.ok(h.stats().triangles>0,def.id);h.root.traverse(o=>{if(!o.isMesh)return;assert.ok(o.geometry instanceof T.BufferGeometry);assert.ok(finite(o.geometry.attributes.position.array),def.id);});
    assert.ok(h.getCollisionProxies().every(c=>finite(c.worldMin)&&finite(c.worldMax)&&c.size.every(v=>v>0)),def.id);
    const closed=h.snapshot();for(const m of h.moving.values()){assert.ok(h.setOpening(m.id,1));assert.equal(m.opening,1);assert.ok(h.setOpening(m.id,0));}
    h.restore(closed);assert.deepEqual(h.snapshot(),closed,def.id);
   }finally{h.dispose();}
  }
 }finally{materials.dispose();}
});
test('all 12 bed frames, mattress assemblies and made beds use matching support sockets and attached bedding',()=>{
 const materials=Materials.createMaterialLibrary(T);
 try{for(const def of models.filter(d=>d.kind===1||d.kind===2)){
  const hs=['frame','mattress','made'].map(bedMode=>Furniture.createFurniture(T,def.id,{lod:2,materials,bedMode,condition:'neat'}));
  try{
   const [frame,mattress,made]=hs;
   assert.ok(!frame.components.some(c=>c.name==='Mattress'));
   assert.ok(mattress.components.some(c=>c.name==='Mattress'));assert.ok(!mattress.components.some(c=>c.name==='Pillows'));
   assert.ok(made.components.some(c=>c.name==='Pillows'));assert.ok(made.components.some(c=>c.name==='Draped blanket'));
   assert.deepEqual(frame.sockets.mattress,made.sockets.mattress);assert.ok(finite(made.sockets.rest));
   const a=mattress.colliders.find(c=>c.part==='Mattress'),w=def.kind===1?1:1.6;
   assert.deepEqual(a.size,[w,.21,2]);assert.ok(Math.abs(a.center[1]-a.size[1]/2-frame.sockets.mattress[1])<1e-7);
   assert.ok(made.stats().triangles>mattress.stats().triangles&&mattress.stats().triangles>frame.stats().triangles);
  }finally{for(const h of hs)h.dispose();}
 }}finally{materials.dispose();}
});
test('shared furnishing controller supports Foundry drawers and isolated lamp power and state',()=>{
 const materials=Materials.createMaterialLibrary(T),group=new T.Group();group.position.set(95,0,126);group.rotation.y=Math.PI;
 const cabinet=Furniture.createFurniture(T,'BR-06-01',{materials,lod:2,logicalId:'bedside'}),lamp=Furniture.createFurniture(T,'BR-10-01',{materials,lod:2}),other=Furniture.createFurniture(T,'BR-10-01',{materials,lod:2});
 try{
  cabinet.root.position.set(2,.3,-3);lamp.root.position.set(4,.3,-3);group.add(cabinet.root,lamp.root,other.root);group.updateMatrixWorld(true);
  const boxes=[{id:'bedside',center:[2,.575,-3],size:[.53,.55,.46]}];let controller;
  const site={id:'A05',group,localToWorld:p=>group.localToWorld(new T.Vector3(...p)).toArray(),worldToLocal:p=>group.worldToLocal(new T.Vector3(...p)).toArray(),collision:()=>[...boxes,...controller.collision()]};
  const world={stream:{activeBuildings:()=>[site]}};
  controller=createOfficeSiteControls(site,{occupy:()=>true});site.bedroomControls=controller;
  const p=site.localToWorld([2,.3,-1.9]),q=site.localToWorld([4,.3,-1.9]);
  assert.ok(controller.addFurniture('bedside',cabinet,[2,.3,-1.9],[1,7,-5,1]));assert.ok(controller.addDevice('lamp',[lamp],[4,.3,-1.9],{label:'bedside lamp'}));other.setLamp(false,true);
  const initial=controller.capture();assert.ok(nearestOfficeControl(world,p).toggle());assert.ok(controller.collision().length>0);const opened=controller.capture();controller.restore(initial);assert.equal(controller.collision().length,0);controller.restore(opened);assert.ok(controller.collision().length>0);controller.restore(initial);
  boxes.push({id:'obstruction',center:[2,.7,-2.65],size:[.7,1,.1]});assert.equal(controller.nearest(p,world).toggle(),false);assert.deepEqual(controller.capture(),initial);boxes.pop();
  controller.tick(true);assert.ok(controller.nearest(q,world).toggle());assert.equal(lamp.snapshot().lamp.on,true);assert.equal(other.snapshot().lamp.on,false);
  controller.tick(false);assert.equal(lamp.snapshot().lamp.powered,false);controller.tick(true);assert.equal(lamp.snapshot().lamp.powered,true);
  const saved=controller.capture();controller.restore(initial);assert.equal(lamp.snapshot().lamp.on,false);controller.restore(saved);assert.equal(lamp.snapshot().lamp.on,true);
 }finally{for(const x of [cabinet,lamp,other])x.dispose();materials.dispose();}
});
test('A02 and A05 bedroom replacements preserve original fixture envelopes, loot and single ownership',async()=>{
 const reset=installCanvasDouble(),library=makeSiteLibrary({textureSize:64}),old=createHomeFurnisher(null,{useConverted:false,useWave:false}),candidate=createHomeFurnisher(null,{useConverted:false,useWave:true});
 const bedroomRows=a=>{const rooms=new Set(a.group.userData.houseModel.recipe.rooms.filter(r=>/Bedroom/i.test(r.label)).map(r=>r.id));return a.furnishings.filter(f=>rooms.has(f.room));};
 let native=0;
 try{
  for(const id of ['A02','A05']){
   let a=library.instantiate(id);await old.furnish(a);const before=bedroomRows(a).map(f=>({id:f.id,room:f.room,collider:f.collider,loot:f.loot}));a.dispose();
   for(let pass=0;pass<2;pass++){
    a=library.instantiate(id);try{
     await candidate.furnish(a);const rows=bedroomRows(a);assert.deepEqual(rows.map(f=>({id:f.id,room:f.room,collider:f.collider,loot:f.loot})),before);
     assert.equal(new Set(rows.map(f=>f.id)).size,rows.length);
     for(const f of rows.filter(f=>f.bedroomPack)){native++;assert.equal(f.bedroomPack,'bedroom-foundry-r02');const root=a.group.getObjectByName(f.id);assert.ok(root);
      root.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(root,true),corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(a.worldToLocal([x,y,z]));assert.ok(corners.every(p=>p.every((n,i)=>Math.abs(n-f.collider.center[i])<=f.collider.size[i]/2+.005)),f.id);
     }
    }finally{a.dispose();}
    assert.deepEqual(candidate.stats(),{sites:0,objects:0});
   }
  }
  assert.ok(native>0,'No expanded Foundry bedroom placement fit');
 }finally{await old.dispose();await candidate.dispose();library.dispose();reset();}
});
test('bedroom site state is optional for old saves and retained across A01 streaming',async()=>{
 const reset=installCanvasDouble(),furnisher=createHomeFurnisher(null,{useConverted:false,useWave:true});
 const world=createNativeWorld({siteOptions:{textureSize:64},streamOptions:{radius:0,maxNewSites:8,maxNewTerrain:1,siteCache:0,terrainCache:0},decorateSite:a=>furnisher.furnish(a)});
 try{const pos=sites.find(s=>s.id==='A01').center.map(n=>n*scale);for(let i=0;i<4;i++)await world.update(...pos);const a=world.stream.activeBuildings().find(x=>x.id==='A01');assert.ok(a);
 const wardrobe=a.furnishings.find(f=>f.id==='A01:F0_RIGHT_FRONT:wardrobe');assert.equal(wardrobe.asset,'BR-07-01');assert.deepEqual(wardrobe.loot,{cloth:2});
 const before=(await world.stream.saveSnapshot()).A01;await world.update(15,15);for(let i=0;i<4;i++)await world.update(...pos);const after=(await world.stream.saveSnapshot()).A01;assert.deepEqual(after.bedroom,before.bedroom);
 }finally{await world.close();await furnisher.dispose();reset();}
});
