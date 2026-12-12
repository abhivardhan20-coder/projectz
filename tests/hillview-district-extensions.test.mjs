import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../game/src/vendor/three.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {createNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
import {canOccupy,nearestDoor,movePlayer} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('clinic uses original medical kit and office fixtures, has traversable doors and persistent loot',async()=>{
 const clinic=await createClinic();try{assert.ok(clinic.furnishings.some(v=>v.asset==='MED_FirstAidCase'));assert.ok(clinic.furnishings.some(v=>v.asset==='MED_TreatmentCart'));assert.ok(clinic.collision().length>20);const world={stream:{activeBuildings:()=>[clinic],canEnterCell:()=>true}};const p=clinic.localToWorld([0,.14,-5.5]);const d=nearestDoor(world,p);assert.equal(d.id,'MAIN_ENTRY');assert.equal(canOccupy(world,clinic.localToWorld([0,.14,-4.8])),false);assert.equal(d.toggle(),true);assert.equal(canOccupy(world,clinic.localToWorld([0,.14,-4.8])),true);assert.ok(Math.hypot(...movePlayer(world,p,0,-2).map((n,i)=>i===1?0:n-p[i]))>1.5);assert.equal(clinic.group.model.components.filter(c=>c.kind==='door').length,6);}finally{clinic.dispose();}
});
test('farm uses the supplied native shed, fences, resource kit and five independent converted animated hens with three shared LODs',async()=>{
 const restore=installCanvasDouble(),reg=JSON.parse(fs.readFileSync(new URL('../game/data/public-native-registry.json',import.meta.url),'utf8')),lib=createNativeLibrary(reg,{load:async url=>{const name=url.split('/').at(-1),root=new URL('../public/assets/native/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL(name,root),'utf8'));return createNativeTemplate(m,fs.readFileSync(new URL(m.geometryBuffer,root)),{images:m.images.map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1))});}});
 let farm;try{farm=await createFarm(lib);assert.equal(farm.group.userData.wildlifeCount,5);assert.equal(lib.stats().active,7);assert.equal(lib.stats().templates,3);assert.ok(farm.furnishings.some(f=>f.loot.egg));const hens=farm.group.children.filter(g=>g.name.startsWith('G01:hen-'));assert.equal(hens.length,5);for(let i=0;i<60;i++)farm.group.animate(1/60);assert.ok(hens.every(h=>h.position.toArray().every(Number.isFinite)));assert.ok(farm.collision().length>10);}finally{farm?.dispose();assert.equal(await lib.close(),0);restore();}
});
test('extended clinic is streamed under its canonical site ID and restores opened door after eviction',async()=>{
 const world=createNativeWorld({districtExtensions:true,streamOptions:{radius:0,terrainCache:0,siteCache:0}});try{await world.update(211,129);let c=world.stream.activeBuildings().find(a=>a.id==='C01');assert.ok(c);assert.equal(world.stream.canEnterCell('7:4'),true);c.group.setDoorState('MAIN_ENTRY','open');await world.update(1,1);await world.update(211,129);c=world.stream.activeBuildings().find(a=>a.id==='C01');assert.equal(c.group.model.components.find(d=>d.id==='MAIN_ENTRY').state,'open');}finally{await world.close();}
});

test('C01 approach ascends to the landing and the entire glazed leaf opens for entry and exit',async()=>{
 const clinic=await createClinic();
 try{
  const world={stream:{activeBuildings:()=>[clinic],canEnterCell:()=>true}};
  const g=clinic.group,leaf=g.getObjectByName('MAIN_ENTRY leaf'),glass=g.getObjectByName('MAIN_ENTRY glazing');
  assert.equal(leaf.parent,glass.parent);assert.equal(leaf.parent.name,'MAIN_ENTRY');
  assert.ok(glass.material.transparent);
  const start=clinic.localToWorld([0,0,-8]),threshold=clinic.localToWorld([0,.14,-4.8]);
  let pos=start;
  for(let i=0;i<27;i++){
   const next=movePlayer(world,pos,0,-.1);
   assert.ok(next[1]>=pos[1]-.001&&next[1]-pos[1]<.04);
   pos=next;
  }
  assert.ok(Math.abs(clinic.worldToLocal(pos)[1]-.14)<.001);
  assert.equal(canOccupy(world,threshold),false);
  const door=nearestDoor(world,pos);assert.equal(door.id,'MAIN_ENTRY');door.toggle();
  assert.ok(canOccupy(world,threshold));
  const inside=movePlayer(world,pos,0,-1.8);
  assert.ok(clinic.worldToLocal(inside)[2]>-3.7);
  const outside=movePlayer(world,inside,0,4.5);
  assert.ok(Math.hypot(outside[0]-start[0],outside[2]-start[2])<.01);
  nearestDoor(world,pos).toggle();assert.equal(canOccupy(world,threshold),false);
 }finally{clinic.dispose();}
});

test('C01 concrete top follows the navigation plane and the whole entry swings on one jamb',async()=>{
 const clinic=await createClinic();
 try{
  const g=clinic.group,mesh=g.getObjectByName('Apron incline');
  const {ramp}=clinic.navigation().surfaces.find(s=>s.id==='clinic-ramp');
  const {start,end,y0,y1}=ramp;
  assert.ok(Math.abs(end-start-1.95)<1e-6&&Math.abs(y1-y0-.11)<1e-6);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const x of [-1.32,0,1.32])for(let i=1;i<20;i++){
   const t=i/20,z=start+(end-start)*t;
   ray.ray.origin.fromArray(clinic.localToWorld([x,1,z]));
   const [hit]=ray.intersectObject(mesh,false);
   assert.ok(hit);
   const y=clinic.worldToLocal(hit.point.toArray())[1];
   assert.ok(Math.abs(y-(y0+(y1-y0)*t))<.001);
  }
  const leaf=g.getObjectByName('MAIN_ENTRY leaf'),glass=g.getObjectByName('MAIN_ENTRY glazing');
  function measure(open){
   assert.ok(g.setDoorState('MAIN_ENTRY',open?'open':'closed'));
   g.updateMatrixWorld(true);
   const boxes=[leaf,glass].map(part=>new T.Box3().setFromObject(part,true));
   assert.ok(boxes[0].containsBox(boxes[1]));
   assert.equal(clinic.collision().some(c=>c.id==='MAIN_ENTRY'),!open);
   return boxes.map(b=>b.getCenter(new T.Vector3()));
  }
  const closed=measure(false),open=measure(true),again=measure(false);
  for(let i=0;i<2;i++){
   assert.ok(closed[i].distanceTo(open[i])>1);
   assert.ok(closed[i].distanceTo(again[i])<1e-5);
  }
 }finally{clinic.dispose();}
});

test('G01 hen-run weathering stays visual and local to the original enclosure',async()=>{
 const reset=installCanvasDouble();let farm;
 try{
  farm=await createFarm();
  const run=farm.group.getObjectByName('chicken run'),bed=farm.group.getObjectByName('garden bed');
  assert.deepEqual(run.position.toArray(),[0,.018,0]);
  assert.deepEqual([run.geometry.parameters.width,run.geometry.parameters.height,run.geometry.parameters.depth],[15.8,.035,11.8]);
  assert.ok(run.material.map);
  assert.notEqual(run.material,bed.material);
  const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};
  run.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/henRunPosition=position/);
  assert.match(shader.fragmentShader,/nearFence/);
  assert.match(shader.fragmentShader,/#include <map_fragment>/);
  assert.ok(!farm.collision().some(c=>c.id==='chicken run'));
  assert.equal(farm.furnishings.find(f=>f.id==='G01:coop').loot.egg,4);
  let disposals=0;run.material.addEventListener('dispose',()=>disposals++);
  farm.dispose();farm=null;assert.equal(disposals,1);
 }finally{farm?.dispose();reset();}
});
