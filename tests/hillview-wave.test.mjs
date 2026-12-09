import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {readFile} from 'node:fs/promises';
import {packKeys, loadPack, createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {canOccupy,nearestDoor,movePlayer} from '../game/src/player/navigation.mjs';
import {roads,physicalRoadBounds,sites,scale} from '../game/src/world/layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const counts={'bamboo-r01':90,'bedroom-foundry-r02':72,'bedroom-lab':72,'bedroom-realistic-r02':72,'climbing-r01':80,'climbing-r02':80,'clothing-r01':96,'conifer-r02':60,grassland:90,'ground-clutter':144,'office-r01':120,'shrubs-r02':120,'woodland-r03':60};
test('wave catalog accounts for 13 source packs and matches every distinct revision-qualified configuration',async()=>{
 const data=JSON.parse(await readFile(new URL('../game/data/assets/registry.json',import.meta.url)));
 const c=data.hillviewWave2.collections;
 assert.deepEqual([...packKeys].sort(),c.map(x=>x.key).sort());assert.equal(c.length,13);
 assert.equal(new Set(c.flatMap(x=>x.models.map(m=>m.registryId))).size,1156);
 for(const a of c){ const m=await loadPack(a.key);assert.equal(m.models.length,counts[a.key]);assert.deepEqual(a.models.map(x=>x.id),m.models.map(x=>x.id));assert.equal(new Set(m.models.map(x=>x.id)).size,counts[a.key]);}
});
test('all donor factories build a distinct, finite native Three.js example with one renderer namespace',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary();
 try{
  for(const key of packKeys){
   const m=await loadPack(key),id=m.models[0].id;const h=await lib.create(key,id,{lod:2});let triangles=0;
   h.group.traverse(o=>{if(!o.isMesh)return;assert.ok(o.geometry instanceof T.BufferGeometry,key);triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
   assert.ok(triangles>0,key);
   assert.ok(new T.Box3().setFromObject(h.group,true).getSize(new T.Vector3()).toArray().every(n=>Number.isFinite(n)&&n>0),key);
   h.dispose();h.dispose();
  }
 }finally{await lib.close();reset();}
});
test('seeded dressing never crosses a road or parcel envelope, and all selected kits have authored sites',()=>{
 const bounds=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(n=>n*scale))),keys=new Set();
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  const id=i+':'+j,a=dressingPlan(id);assert.deepEqual(a,dressingPlan(id));assert.ok(a.length<=10);
  for(const p of a){keys.add(p.key);assert.ok(bounds.every(([a,b,c,d])=>p.x+p.pad<=a||p.x-p.pad>=c||p.z+p.pad<=b||p.z-p.pad>=d));}
 }
 assert.deepEqual([...keys].sort(),['bamboo-r01','climbing-r02','conifer-r02','grassland','ground-clutter','shrubs-r02','woodland-r03']);
});
test('streamed vegetation mounts, blocks trunks, and releases its cell before the shared library closes',async()=>{
 const reset=installCanvasDouble(),world=createNativeWorld({dressTerrain:true,streamOptions:{radius:0,terrainCache:0,siteCache:0}});try{
  await world.update(13,106);world.tick(.017);await world.dressing.whenIdle();assert.ok(world.dressing.count()>=4);
  const tile=world.stream.activeTerrain()[0],tree=tile.group.children.find(g=>g.userData.hillviewAsset?.key==='woodland-r03');assert.ok(tree);
  const p=tree.position.toArray();assert.equal(canOccupy(world,p),false);
  assert.equal(canOccupy(world,[p[0]+.03,p[1],p[2]],{from:p}),true);
  await world.update(55,300-1);assert.equal(world.dressing.count(),0);
 }finally{await world.close();reset();}
});
test('A01 bedroom keeps loot IDs and door passage; A05 receives an office only inside the labeled study',async()=>{
 const furnisher=createHomeFurnisher(null,{useConverted:false,useWave:true}),world=createNativeWorld({siteOptions:{textureSize:64},streamOptions:{radius:1,maxNewTerrain:9,maxNewSites:1},decorateSite:a=>furnisher.furnish(a)});
 try{
  for(let i=0;i<8;i++)await world.update(64,74);const a=world.stream.activeBuildings().find(a=>a.id==='A01');assert.ok(a);
  assert.equal(a.furnishings.find(x=>x.id==='A01:F0_RIGHT_FRONT:wardrobe').asset,'BR-07-01');
  assert.deepEqual(a.furnishings.find(x=>x.id==='A01:F0_RIGHT_FRONT:wardrobe').loot,{cloth:2});
  const p=a.localToWorld([0,.3,-3.9]),door=nearestDoor(world,p);assert.equal(door.id,'FRONT_ENTRY');door.toggle();
  for(let i=0;i<10;i++)world.tick(.2);
  const [x,,z]=a.entry.direction;assert.ok(Math.hypot(...movePlayer(world,p,2.5*x,2.5*z).map((v,i)=>i===1?0:v-p[i]))>2);
  const snapshot=await world.stream.saveSnapshot();assert.equal(snapshot.A01.components.find(x=>x.id==='FRONT_ENTRY').state.target,1);
  const d=sites.find(s=>s.id==='A05');for(let i=0;i<6;i++)await world.update(...d.center.map(v=>v*scale));
  const office=world.stream.activeBuildings().find(s=>s.id==='A05').furnishings.filter(x=>/^DESK|^CHR|^FIL/.test(x.asset));
  assert.equal(office.length,3);assert.ok(office.every(x=>x.room==='F0_RIGHT_FRONT'));
 }finally{await world.close();furnisher.dispose();}
});
