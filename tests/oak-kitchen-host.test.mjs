import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../game/src/vendor/three.mjs';
import {createOakKitchenLibrary} from '../game/src/assets/interiors/oak-kitchen/index.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {nearestFurnishingLoot} from '../game/src/player/loot-interaction.mjs';
import {newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {houseFoodSupports} from '../game/src/world/food-equipment-layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const ids=['A01','A02','A03','A04','A05','A06','G01-HOUSE'];
test('45 recovered Oak catalog IDs are registered with explicit candidate roles, exact source and owner rights',async()=>{
 const l=createOakKitchenLibrary(T);try{
  const [m,p,rights]=await Promise.all(['../game/data/assets/oak-kitchen-catalog.json','../game/src/assets/interiors/oak-kitchen/provenance.json','../game/data/assets/public-rights.json'].map(async path=>JSON.parse(await readFile(new URL(path,import.meta.url)))));
  assert.equal(m.sourceSHA256,p.sourceSha256);assert.equal(m.generatedModuleSHA256,p.generatedModuleSha256);
  assert.deepEqual(m.models.map(({id,type,options})=>({id,type,options})),l.catalog.map(({id,type,options})=>({id,type,options})));
  assert.equal(m.models.length,45);assert.equal(m.models.filter(x=>x.hostRole).length,5);
  assert.equal(rights.embeddedFactories['game/src/assets/interiors/oak-kitchen/source.generated.mjs'],p.generatedModuleSha256);
 }finally{l.dispose();}
});
test('native Oak replaces four kitchen fixture groups at every authored house, keeps stock identity and reachable front approaches',async()=>{
 const reset=installCanvasDouble(),sites=makeSiteLibrary({textureSize:64}),base=createHomeFurnisher(null,{useConverted:false}),oak=createOakKitchenLibrary(T),homes=createHomeFurnisher(null,{useConverted:false,oakLibrary:oak});
 try{
  for(const id of ids){
   let a=sites.instantiate(id),expected;
   try{await base.furnish(a);expected=new Map(a.furnishings.filter(f=>['sink','pantry','fridge','range'].includes(f.id.split(':').at(-1))).map(f=>[f.id,f.loot]));}finally{a.dispose();}
   a=sites.instantiate(id);
   try{
    const r=await homes.furnish(a),rows=r.placed.filter(f=>f.oak),w={stream:{activeBuildings:()=>[a],canEnterCell:()=>true}};
    assert.equal(rows.length,4,id);assert.equal(new Set(r.placed.map(f=>f.id)).size,r.placed.length);
    assert.deepEqual(new Map(rows.map(f=>[f.id,f.loot])),expected);
    assert.equal(oak.stats().instances,5);assert.equal(oak.stats().contexts,1);
    for(const f of rows){
     const p=a.localToWorld(f.approach);assert.ok(canOccupy(w,p),f.id);
     const c=a.oakKitchen.nearest(p);assert.equal(c.id,f.id);assert.equal(c.open,false);assert.equal(c.toggle(w),true);
     assert.ok(a.oakKitchen.collision().length>0);assert.equal(a.oakKitchen.nearest(p).open,true);
     assert.equal(a.oakKitchen.nearest(p).toggle(w),true);assert.equal(a.oakKitchen.collision().length,0);
    }
    const pantry=rows.find(f=>f.id.endsWith(':pantry')),support=houseFoodSupports(a).find(f=>f.id===pantry.id);
    assert.equal(support.top,.9);assert.ok(support.points.every(p=>p.position.every(Number.isFinite)));
    const p=a.localToWorld(pantry.approach),s=newGame(p);registerContainer(s,pantry.id,pantry.loot);assert.equal(nearestFurnishingLoot(w,s,p).id,pantry.id);
    assert.equal(transfer(s,pantry.id,'beans',1),true);const stock=structuredClone(s.world.containers[pantry.id]);registerContainer(s,pantry.id,pantry.loot);assert.deepEqual(s.world.containers[pantry.id],stock);
   }finally{a.dispose();}
   assert.deepEqual(oak.stats(),{instances:0,contexts:0});
  }
 }finally{homes.dispose();base.dispose();sites.dispose();reset();}
});
test('Oak articulation and depleted containers survive streaming eviction and legacy save compatibility',async()=>{
 const reset=installCanvasDouble(),oak=createOakKitchenLibrary(T),f=createHomeFurnisher(null,{useConverted:false,oakLibrary:oak}),errors=[];
 const world=createNativeWorld({siteOptions:{textureSize:64,utilityQuality:'mobile'},streamOptions:{radius:0,siteCache:0,terrainCache:0,maxNewTerrain:9,maxNewSites:4},decorateSite:a=>f.furnish(a),onError:(...x)=>errors.push(x)});
 try{
  for(let i=0;i<4;i++)await world.update(64.5,75);const a=world.stream.activeBuildings().find(s=>s.id==='A01');assert.ok(a);
  const fridge=a.furnishings.find(f=>f.oak&&f.id.endsWith(':fridge')),p=a.localToWorld(fridge.approach),s=newGame(p);
  registerContainer(s,fridge.id,fridge.loot);assert.equal(transfer(s,fridge.id,'water',1),true);assert.equal(a.oakKitchen.nearest(p).toggle(world),true);
  s.world.sites=await world.stream.saveSnapshot();const saved=validateSave(s);assert.ok(saved.world.sites.A01.oakKitchen[fridge.id]);
  await world.update(1,1);for(let i=0;i<4;i++)await world.update(64.5,75);
  const b=world.stream.activeBuildings().find(s=>s.id==='A01');assert.notEqual(a,b);assert.equal(b.oakKitchen.nearest(p).open,true);
  registerContainer(saved,fridge.id,fridge.loot);assert.deepEqual(saved.world.containers[fridge.id],{});
  // Pre-Oak saves need not supply new fixture state. Existing loot IDs remain valid.
  b.oakKitchen.restore(undefined);assert.deepEqual(errors,[]);
 }finally{await world.close();await f.dispose();reset();}
 assert.deepEqual(oak.stats(),{instances:0,contexts:0});
});
