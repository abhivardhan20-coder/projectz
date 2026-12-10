import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {ASSET_DEFINITIONS,preservedFood,survivalEquipment,sourceModules,createProjectZAssetKit} from '../game/src/assets/equipment/food-equipment.mjs';
import {FOOD_VISUALS,FOOD_EQUIPMENT_ALIASES,definitionOwnership,initialHomeStock} from '../game/src/gameplay/food-equipment-r03.mjs';
import {newGame,registerContainer,transfer,consume,validateSave,items} from '../game/src/gameplay/survival-state.mjs';
import {createInteriorDetail,planMarketStock} from '../game/src/world/interior-detail.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createFarm,createClinic} from '../game/src/world/district-extensions.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

const step=async(d,a,state,n=20)=>{for(let i=0;i<n;i++){d.tick([a],{actorPosition:a.entry.position,containers:state.world.containers});await d.whenIdle();}};
const ledger=a=>{const s=newGame(a.entry.position);for(const f of a.furnishings)if(Object.keys(f.loot).length)registerContainer(s,f.id,f.loot);return s;};
const allMeshes=o=>{const a=[];o.traverse(v=>{if(v.isMesh)a.push(v);});return a;};
test('R03 complete catalog, metric native geometry, existing aliases and source closure/quantity states',()=>{
 const reset=installCanvasDouble(),kit=createProjectZAssetKit(T,{food:{glassQuality:'standard',inventoryAdapter:{commit:()=>false}},equipment:{preview:false,maxTemplates:4}});
 try{
  const ownership=definitionOwnership(ASSET_DEFINITIONS);assert.equal(ownership.length,48);assert.equal(ownership.filter(x=>x.kind==='food').length,12);assert.equal(ownership.filter(x=>x.kind==='equipment').length,20);assert.equal(ownership.filter(x=>x.kind==='component').length,15);assert.equal(ownership.filter(x=>x.kind==='replaceable-part').length,1);
  assert.equal(new Set(ownership.map(x=>x.id)).size,48);for(const item of Object.values(FOOD_EQUIPMENT_ALIASES))assert.ok(items[item]);
  assert.equal(FOOD_EQUIPMENT_ALIASES.SURV_Battery_D,undefined);assert.equal(FOOD_EQUIPMENT_ALIASES.SURV_WorkGloves,undefined);
  let verified=0;
  for(const d of ASSET_DEFINITIONS)for(const lod of [0,1,2]){
   const h=kit.create(d.id,{instanceId:d.id+':'+lod,lod,seed:217});const b=new T.Box3().setFromObject(h.root,true),size=b.getSize(new T.Vector3());assert.ok(size.toArray().every(n=>n>0&&Number.isFinite(n)),d.id);assert.ok(allMeshes(h.root).length>0,d.id);
   if(d.id.startsWith('SURV_'))assert.throws(()=>h.command({type:'configure',value:'stored'}),/Authoritative host state/);
   h.release();verified++;
  }
  const fs=sourceModules.food.state;
  for(const d of preservedFood.definitions){
   const h=kit.food.create(d.id,{instanceId:'closure:'+d.id,lod:1});const original=h.components.closure_pivot.matrix.clone();
   let s=fs.initialState(d);if(d.family==='clamp')s=fs.reduceState(d,s,{type:'unlock'}).state;s=fs.reduceState(d,s,{type:'open'}).state;h.restore(s);h.root.updateMatrixWorld(true);
   assert.equal(h.state.sealIntegrity,'broken');assert.equal(h.state.closurePose,'open');assert.notDeepEqual(h.components.closure_pivot.matrix.elements,original.elements,d.id);
   assert.throws(()=>h.command({type:'extract',amount:.5}),/Transfer rejected/);
   h.restore(fs.reduceState(d,s,{type:'extract',amount:.5}).state);assert.equal(h.state.quantity.value,.5);
   h.setLOD(2);assert.equal(h.state.quantity.value,.5);h.release();
  }
  assert.equal(kit.food.stats().instances,0);assert.equal(kit.equipment.stats().active,0);
  console.log('R03 verified metric model/LOD combinations',verified);
 }finally{kit.dispose();reset();}
});
test('D01 full-size R03 slot replacements keep physical identity, quantity, native LOD and no duplicate visual owner',async()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),errors=[],d=createInteriorDetail(null,{onError:(...e)=>errors.push(e)});let a;
 try{a=lib.instantiate('D01');const before=structuredClone(a.furnishings),plan=planMarketStock(a.group,preservedFood.definitions,Infinity);
  assert.equal(plan.length,927);assert.equal(new Set(plan.map(r=>r.native.slot.id)).size,927);assert.ok(plan.every(r=>r.ratio===1&&!r.native.slot.refrigerationRequired&&Number.isFinite(r.p.ry)));
  for(const r of plan)assert.ok(preservedFood.byId[r.asset].dimensions.every((v,i)=>v<=r.native.slot.dimensions[i]+.0001));
  const state=ledger(a);d.register(a);await step(d,a,state,3);assert.deepEqual(errors,[]);assert.deepEqual(a.furnishings,before);assert.equal(d.stats().marketSlots,927);
  const r=plan.find(r=>r.native.record.shelving),rec=r.native.record,local=rec.asset.position.toArray();a.group.retail.view(local,'high',1000);
  const budget=d.stats().foodTextureBudget,expected=plan.filter(r=>r.native.slot.occupied&&r.native.record.asset.currentLOD!==2).length;assert.equal(budget.activeSlots,expected);assert.ok(budget.sharedTextures<=3);assert.ok(budget.estimatedRGBA8Bytes<4*1024*1024);
  const m=new T.Matrix4();for(const p of plan){if(!p.native.mesh||p.native.record.asset.currentLOD===2)continue;p.native.mesh.getMatrixAt(p.native.index,m);assert.equal(m.elements[0],0,p.native.slot.id);}
  const container=state.world.containers[r.id],count=container[r.item],old=state.player.inventory[r.item]??0;assert.ok(transfer(state,r.id,r.item,1));d.syncStock(state.world.containers);assert.equal(container[r.item],count-1);assert.equal(state.player.inventory[r.item],old+1);assert.ok(transfer(state,r.id,r.item,1,'put'));d.syncStock(state.world.containers);assert.equal(container[r.item],count);
  const saved=validateSave(JSON.parse(JSON.stringify(state)));assert.equal(saved.world.containers[r.id][r.item],count);
  a.group.retail.view([100,0,100],'low',2000);assert.equal(d.stats().foodTextureBudget.activeSlots,plan.filter(r=>!r.native.record.shelving&&r.native.slot.occupied&&r.native.record.asset.currentLOD!==2).length);
  d.remove(a.id);assert.ok(a.group.retail.rows.every(r=>r.nativeReplacement===undefined));assert.equal(d.stats().marketSlots,0);console.log('D01 exact replacements',plan.length,'native texture estimate',budget);
 }finally{await d.close();a?.dispose();lib.dispose();reset();}
});
test('seven house pantries, apartment resident floors and service placements use host-owned or explicitly cosmetic stock',async()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),h=createHomeFurnisher(null,{useConverted:false,useWave:false}),errs=[],d=createInteriorDetail(null,{onError:(...e)=>errs.push(e.map(String))}),seen=new Set(),counts={};
 try{
  for(const id of ['A01','A02','A03','A04','A05','A06','G01-HOUSE','B01','B02','E01','G01']){
   const a=id==='G01'?await createFarm(null):lib.instantiate(id);try{if(a.group.userData.houseModel)await h.furnish(a);if(a.group.floorStats)a.group.setFloorView(0,true);const s=ledger(a);d.register(a);await step(d,a,s,24);
    let rows=d.stats().foodEquipmentPlacements;counts[id]=rows.length;assert.ok(rows.length>0,id);for(const r of rows){seen.add(r.asset);assert.ok(r.position.every(Number.isFinite));assert.ok(r.support&&r.room);if(r.item)assert.ok(items[r.item]);}
    if(a.group.userData.houseModel){const p=a.furnishings.find(f=>f.id.endsWith(':pantry')),f=a.furnishings.find(f=>f.id.endsWith(':fridge'));assert.equal(f.loot.beans,undefined);const old=s.world.containers[p.id].beans;assert.equal(rows.filter(r=>r.support===p.id&&r.item==='beans').length,old);assert.ok(transfer(s,p.id,'beans',1));d.syncStock(s.world.containers);assert.equal(d.stats().foodEquipmentPlacements.filter(r=>r.support===p.id&&r.item==='beans'&&r.visible).length,old-1);}
    if(a.group.floorStats){a.group.setFloorView(1,true);await step(d,a,s,8);rows=d.stats().foodEquipmentPlacements;assert.ok(rows.length>0);assert.ok(rows.every(r=>r.room.startsWith('F01_')));a.group.setFloorView(0,false);await step(d,a,s,3);assert.equal(d.stats().foodEquipmentPlacements.length,0);}
   }finally{d.remove(id);assert.equal(d.stats().foodTextureBudget.smallTemplates,0);a.dispose();}
  }
  assert.deepEqual(errs,[]);assert.ok([...Object.values(FOOD_VISUALS)].every(id=>seen.has(id)));assert.ok(seen.has('SURV_WorkGloves'));console.log('R03 placements',counts,'seen',Array.from(seen).sort());
 }finally{await d.close();h.dispose();lib.dispose();reset();}
});
test('whole-item consume feedback derives open and empty native geometry from actual successful host action',async()=>{
 const reset=installCanvasDouble(),d=createInteriorDetail(null),camera=new T.PerspectiveCamera(),s=newGame([1,1,1]);
 try{const before=s.player.inventory.beans;assert.equal(consume(s,'beans'),true);assert.equal(s.player.inventory.beans,undefined);assert.equal(before,1);assert.equal(await d.showConsumed('beans',camera),true);assert.deepEqual(d.stats().consumedFeedback,{asset:'PRES_CannedBeans',pose:'open',quantity:1});d.tickConsumed(.6);assert.equal(d.stats().consumedFeedback.quantity,0);assert.equal(consume(s,'beans'),false);d.tickConsumed(1);assert.equal(d.stats().consumedFeedback,null);assert.equal(camera.children.length,0);assert.equal(validateSave(s).player.inventory.beans,undefined);
 }finally{await d.close();reset();}
});
