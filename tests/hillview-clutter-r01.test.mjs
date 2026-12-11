import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../game/src/vendor/three.mjs';
import {ASSET_DEFINITIONS,CLUSTER_DEFINITIONS,SCATTER_PROFILES,buildModel,populateZone,createCluster,SpatialHash,definition,cacheStats} from '../game/src/assets/environment/clutter.mjs';
import {terrainClutterZones,siteClutterZones,populateClutterZones,clutterFootprint,clutterSupport} from '../game/src/world/clutter-layout.mjs';
import {createClutterWorld} from '../game/src/world/clutter-world.mjs';
import {townPlan,yardPlan,createTownDressing} from '../game/src/world/town-dressing.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {createNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
import {newGame,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {heightAt,surfaceAt,shorelineAt} from '../game/src/world/civil-mesh.mjs';
import {districtBSurfaceAt} from '../game/src/world/district-b-exterior.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const overlap=(a,b)=>Math.abs(a.x-b.x)<a.hx+b.hx-1e-5&&Math.abs(a.z-b.z)<a.hz+b.hz-1e-5;
const corners=f=>[[f.x,f.z],[f.x-f.hx,f.z-f.hz],[f.x-f.hx,f.z+f.hz],[f.x+f.hx,f.z-f.hz],[f.x+f.hx,f.z+f.hz]];
test('exact source exposes 13 families, 46 independent definitions, four cluster recipes, ten scatter profiles and stable metric LOD envelopes',()=>{
 assert.equal(ASSET_DEFINITIONS.filter(d=>!d.sub).length,13);assert.equal(ASSET_DEFINITIONS.filter(d=>d.sub).length,46);
 assert.equal(new Set(ASSET_DEFINITIONS.map(d=>d.id)).size,59);assert.equal(CLUSTER_DEFINITIONS.length,4);assert.equal(Object.keys(SCATTER_PROFILES).length,10);
 for(const d of ASSET_DEFINITIONS){const models=[0,1,2].map(lod=>buildModel(d,{seed:42},lod));for(const m of models){assert.ok(m.bounds.triangles>0,d.id);assert.ok(Math.abs(m.bounds.min[1])<1e-6,d.id);assert.ok(m.bounds.size.every(x=>Number.isFinite(x)&&x>0),d.id);assert.ok(m.colliders.every(c=>!c.blocking));}for(const m of models.slice(1))m.bounds.size.forEach((v,k)=>assert.ok(Math.abs(v-models[0].bounds.size[k])<1e-5,d.id));}
 for(const d of CLUSTER_DEFINITIONS){const cfg={definitionId:d.id,clusterId:'test:'+d.id,seed:42,position:[1,0,2]},a=createCluster(cfg);assert.deepEqual(a,createCluster(cfg));assert.ok(a.states.length>0);assert.ok(a.states.length<=a.requested);}
 for(const profileId of Object.keys(SCATTER_PROFILES)){const cfg={zoneId:profileId,profileId,bounds:[0,0,4,3],count:15,exclusions:[[1,1,2,2]],support:()=>.1},a=populateZone(cfg);assert.deepEqual(a,populateZone(cfg));for(const s of a.states){const f=clutterFootprint(s);assert.ok(corners(f).every(([x,z])=>x>=0&&x<=4&&z>=0&&z<=3));assert.ok(!overlap(f,{x:1.5,z:1.5,hx:.5,hz:.5}));assert.ok(Math.abs(s.position[1]-.1004)<1e-6);}}
 assert.ok(cacheStats().cpuGeometryTemplates<=cacheStats().maxCpuTemplates);
});
test('Hillview semantic zones cover all families, reserve clear routes and never overlap across actual site or chunk owners',async()=>{
 const clinic=await createClinic(),reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true});
 const native=createNativeLibrary(JSON.parse(fs.readFileSync(new URL('../game/data/public-native-registry.json',import.meta.url),'utf8')),{load:async url=>{const name=url.split('/').at(-1),root=new URL('../public/assets/native/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL(name,root),'utf8'));return createNativeTemplate(m,fs.readFileSync(new URL(m.geometryBuffer,root)),{images:m.images.map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1))});}});
 let farm;const all=[],profiles=new Set(),byDistrict={},spatial=new SpatialHash(.65),ids=new Set();
 function check(owner,zones,states,site=null){
  for(const z of zones)profiles.add(z.profile);
  for(const s of states){const f=clutterFootprint(s),z=zones.find(z=>z.id===s.zoneId);assert.ok(z);assert.ok(!ids.has(s.instanceId));ids.add(s.instanceId);assert.ok(s.instanceId.length<=100&&/^[A-Za-z0-9_.:-]+$/.test(s.instanceId));assert.ok(!spatial.query(f).some(q=>overlap(q,f)),s.instanceId+' intersects prior placement');spatial.insert(f);
   const hs=corners(f).map(([x,z0])=>clutterSupport(z,x,z0,{site}));assert.ok(hs.every(Number.isFinite),s.instanceId);assert.ok(Math.abs(s.position[1]-Math.max(...hs)-.0004)<1e-6,s.instanceId);assert.ok(Math.max(...hs)-Math.min(...hs)<=.035001);
   const kind=definition(s.assetId).kind;if(s.district==='H')assert.ok([6,7].includes(kind));if(s.district==='I')assert.ok(corners(f).every(([x,z])=>x<shorelineAt(z)-3.2&&heightAt(x,z)>=.13));if(!s.indoor){assert.notEqual(surfaceAt(f.x,f.z),'asphalt');assert.equal(districtBSurfaceAt(f.x,f.z),null);}if(kind===8){assert.equal(s.district,'D');assert.equal(site.group.model.components.find(c=>c.id===s.windowId).state,'broken');}
   if(s.loot)assert.ok(Object.keys(s.loot).every(k=>['wood','cloth','scrap'].includes(k)));all.push(s);byDistrict[s.district]=(byDistrict[s.district]??0)+1;
  }
 }
 try{
  for(const id of ['A01','A02','A03','A04','A05','A06','B01','B02','C01','D01','E01','F01','G01-HOUSE','G01']){
   const site=id==='C01'?clinic:id==='G01'?(farm=await createFarm(native)):lib.instantiate(id);
   const zones=siteClutterZones(site,yardPlan(site)),owner='site:'+id,states=populateClutterZones(zones,owner,{site});if(['A01','D01','E01'].includes(id))assert.deepEqual(states,populateClutterZones(zones,owner,{site}));check(owner,zones,states,site);
   if(id==='D01'){assert.ok(states.some(s=>s.indoor&&s.assetId==='CLUTTER_BrokenCardboardBox'||s.indoor&&s.assetId==='CLUTTER_DiscardedNewspaper'));assert.ok(states.some(s=>s.zoneId.includes('waste-edge')));assert.ok(states.some(s=>s.zoneId.includes('storefront-edge')));}
   if(!['C01','G01'].includes(id))site.dispose();
  }
  const plans=Array.from({length:100},(_,i)=>Math.floor(i/10)+':'+i%10).flatMap(id=>townPlan(id));
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){const id=i+':'+j,zones=terrainClutterZones(id,plans,{modular:true}),states=populateClutterZones(zones,'cell:'+id);check(id,zones,states);}
  assert.equal(new Set(all.map(s=>definition(s.assetId).kind)).size,13);assert.ok(Object.keys(SCATTER_PROFILES).every(id=>profiles.has(id)));for(const d of ['A','B','C','D','E','F','G','H','I'])assert.ok(byDistrict[d]>0,d);
  assert.ok(all.length>=450);assert.ok(all.length<=1300);console.log('R01 accepted population',all.length,JSON.stringify(byDistrict),JSON.stringify(Object.fromEntries(ASSET_DEFINITIONS.filter(d=>!d.sub).map(d=>[d.id,all.filter(s=>s.assetId===d.id).length]))));
 }finally{farm?.dispose();await native.close();clinic.dispose();lib.dispose();reset();}
});
test('native population batches preserve triangles, source state, weather, wood pickup and bag inventory across LOD and reload',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),state=newGame([80,5,190]),w=createClutterWorld(),root=new T.Group();
 const a=lib.instantiate('A01'),d=lib.instantiate('D01');
 const za=siteClutterZones(a,yardPlan(a)),zd=siteClutterZones(d,yardPlan(d)),aid='site:A01',did='site:D01';
 try{
  w.bindState(state);w.mount(aid,root,za,a);w.mount(did,root,zd,d);const s0=JSON.stringify(w.states(aid)),stats=w.stats();assert.ok(stats.draws<stats.nativeDraws,JSON.stringify(stats));assert.ok(stats.triangles>0);assert.equal(stats.triangles,stats.nativeTriangles);console.log('R01 native draw submissions',stats.nativeDraws,'->',stats.draws,'triangles',stats.triangles);
  const plan=yardPlan(a),legacy=populateClutterZones(siteClutterZones(a,plan.filter(p=>!p.hedge)),aid,{site:a});assert.deepEqual(w.states(aid),legacy,'New hedges must preserve legacy clutter and salvage IDs');
  for(const s of legacy)for(const hedge of plan.filter(p=>p.hedge)){const f=clutterFootprint(s);assert.ok(!overlap(f,{x:hedge.x,z:hedge.z,hx:hedge.pad,hz:hedge.pad}),s.instanceId+' intersects new hedge');}
  const wood=w.states(aid).find(s=>s.interactionRole==='collectible');assert.ok(wood);const p=[...wood.position];assert.ok(w.canSearch(wood.instanceId,p));assert.equal(w.nearbyLoot(p).id,wood.instanceId);assert.ok(transfer(state,wood.instanceId,'wood',1));w.syncInventory();assert.equal(w.nearbyLoot(p)?.id===wood.instanceId,false);
  const bag=w.states(did).find(s=>s.interactionRole==='searchable');assert.ok(bag);const item=Object.keys(bag.loot)[0];assert.ok(w.canSearch(bag.instanceId,bag.position));assert.ok(transfer(state,bag.instanceId,item,1));assert.deepEqual(state.world.containers[bag.instanceId],{});
  assert.equal(w.canSearch(bag.instanceId,[0,0,0]),false);
  w.tick([aid,did],{actorPosition:p,quality:'high',rain:.85,clutterTime:0});w.tick([aid,did],{actorPosition:p,quality:'high',rain:.85,clutterTime:400});assert.equal(w.stats().wetness,.5);assert.equal(JSON.stringify(w.states(aid)),s0);
  w.tick([aid,did],{actorPosition:[290,0,290],quality:'low',rain:.1,clutterTime:800});w.tick([aid,did],{actorPosition:[290,0,290],quality:'low',rain:.1,clutterTime:1200});assert.equal(w.stats().wetness,0);assert.ok(w.stats().visible.every(r=>r.lod===2));assert.equal(JSON.stringify(w.states(aid)),s0);
  const saved=validateSave(JSON.parse(JSON.stringify(state)));w.remove(aid);w.remove(did);assert.equal(root.children.length,0);w.bindState(saved);w.mount(aid,root,za,a);w.mount(did,root,zd,d);assert.equal(JSON.stringify(w.states(aid)),s0);assert.deepEqual(saved.world.containers[wood.instanceId],{});assert.deepEqual(saved.world.containers[bag.instanceId],{});assert.ok(!w.nearbyLoot(p)||w.nearbyLoot(p).id!==wood.instanceId);
  assert.ok(w.canSearch(bag.instanceId,bag.position));assert.ok(d.group.setWindowState('FRONT_5.8_03','intact'));w.tick([did],{actorPosition:bag.position,quality:'high',clutterTime:1600});assert.equal(w.stats().visible.length,1);assert.equal(w.canSearch(wood.instanceId,p),false);
 }finally{w.close();lib.dispose();reset();}assert.equal(root.children.length,0);
});
test('town scheduler mounts one semantic zone owner, removes it and does not retain legacy scatter props',async()=>{
 const reset=installCanvasDouble(),errors=[],d=createTownDressing({onError:(...e)=>errors.push(e)}),tile={id:'0:0',group:new T.Group()};
 try{assert.ok(!townPlan(tile.id).some(p=>p.key==='clutter'));d.registerTile(tile);for(let i=0;i<townPlan(tile.id).length+2;i++){d.tick([tile],[],{actorPosition:[15,8,12],quality:'high',rain:0});await d.whenIdle();}assert.deepEqual(errors,[]);assert.ok(d.stats().clutter.states>0);d.removeTile(tile.id);assert.equal(d.stats().clutter.states,0);assert.equal(tile.group.children.length,0);}finally{await d.close();reset();}
});
