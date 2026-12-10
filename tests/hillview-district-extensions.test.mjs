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
