import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reloadFlashlight,toggleFlashlight,planMaterialCosts,consumptionAvailability,consume,registerContainer,canTransfer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';

test('a non-viable survivor cannot consume a battery or switch a legacy torch',()=>{
 const state=newGame([64.5,6.43,78.83]);
 Object.assign(state.player,{health:0,flashlight:{on:false,charge:12},inventory:{flashlight:1,battery:1}});
 const before=structuredClone(state);
 assert.equal(reloadFlashlight(state),false);
 assert.equal(toggleFlashlight(state),false);
 assert.deepEqual(state,before);
});

test('material preflight conserves canonical items and rejects unapproved or malformed costs',()=>{
 const s=newGame([64.5,6.43,78.83]);s.player.inventory.wood=3;const before=structuredClone(s);
 assert.deepEqual(planMaterialCosts(s,{wood:2}),{ok:true,inv:{...s.player.inventory,wood:1}});
 assert.equal(planMaterialCosts(s,{wood:4}).reason,'missing-ingredients');
 for(const bad of [{},{wood:0},{wood:.5},{wood:Infinity},{unknown:1},[]])assert.equal(planMaterialCosts(s,bad).reason,'invalid-material-cost');
 assert.deepEqual(s,before);
});

test('authored residential room evidence survives visual roof and floor toggles',async()=>{
 const {authoredHouseShelterAt}=await import('../game/src/world/authored-shelter.mjs');
 const {makeSiteLibrary}=await import('../game/src/world/native-sites.mjs');
 const lib=makeSiteLibrary({textureSize:32,utilityQuality:'mobile'}),site=lib.instantiate('A01');
 try{
  const model=site.group.userData.houseModel,room=model.recipe.rooms.find(r=>r.id==='F0_LIVING'),[l,r,n,f]=room.bounds;
  const at=site.localToWorld([(l+r)/2,model.config.foundationHeight,(n+f)/2]);
  const expected={siteId:'A01',roomId:room.id,floor:0};
  assert.deepEqual(authoredHouseShelterAt(site,at),expected);
  model.roofVisible=false;model.activeFloor=-1;
  assert.deepEqual(authoredHouseShelterAt(site,at),expected);
  assert.equal(authoredHouseShelterAt(site,[at[0],at[1]+7,at[2]]),null);
  assert.equal(authoredHouseShelterAt(site,site.localToWorld([0,.3,9])),null);
 }finally{site.dispose();lib.dispose();}
});

test('G01 candidate farm plots map exactly to existing authored bed and row transforms',async()=>{
 const {G01_CULTIVATED_BEDS,createFarm}=await import('../game/src/world/district-extensions.mjs');
 const {installCanvasDouble}=await import('./fixtures/canvas-double.mjs');
 const reset=installCanvasDouble();let farm;
 try{farm=await createFarm();
  const rows=G01_CULTIVATED_BEDS.flatMap(b=>b.rows);
  assert.equal(new Set(rows.map(r=>r.id)).size,15);
  assert.equal(farm.group.children.filter(o=>o.name==='garden bed').length,5);
  assert.deepEqual(farm.group.children.filter(o=>o.name==='garden furrow').map(o=>o.position.x),rows.map(r=>r.x));
  assert.equal(farm.group.getObjectByName('Cultivated crop leaves').count,525);
 }finally{farm?.dispose();reset();}
});

test('consumption preview is read-only and a missing or malformed serving grants no meal effect',()=>{
 const s=newGame([64.5,6.43,78.83]);s.player.hunger=40;
 const snapshot=structuredClone(s);assert.equal(consumptionAvailability(s,'beans').ok,true);assert.deepEqual(s,snapshot);
 assert.equal(consume(s,'beans'),true);assert.equal(s.player.hunger,66);
 assert.equal(consume(s,'beans'),false);assert.equal(s.player.hunger,66);
 s.player.inventory.beans=.5;assert.equal(consume(s,'beans'),false);assert.equal(s.player.hunger,66);
});

test('storage preflight agrees with the transactional capacity rules without changing stock',()=>{
 const s=newGame([64.5,6.43,78.83]);registerContainer(s,'E01:SHELF_1',{wood:3});s.player.inventory.wood=1;
 const prior=structuredClone(s);
 assert.equal(canTransfer(s,'E01:SHELF_1','wood',1,'put'),false);
 assert.equal(canTransfer(s,'E01:SHELF_1','wood',1),true);assert.deepEqual(s,prior);
 assert.equal(transfer(s,'E01:SHELF_1','wood',1),true);
 const restored=validateSave(s);
 assert.equal(restored.world.containers['E01:SHELF_1'].wood,2);assert.equal(restored.player.inventory.wood,2);
});

test('existing powered bench charging stops when the survivor is no longer viable',async()=>{
 const {seedLight,takeLight,chargeLight,tickPortableLights}=await import('../game/src/gameplay/portable-light-state.mjs');
 const {canUsePoweredBench,chargedPercent}=await import('../game/src/gameplay/charging-policy.mjs');
 const state=newGame([64.5,6.43,78.83]),id='light:E01:work';seedLight(state,id);assert.equal(takeLight(state,id,0),true);
 assert.equal(chargeLight(state,id,true),true);tickPortableLights(state,2,true);
 assert.equal(state.world.portableLights[id].visual.charge,52);
 state.player.health=0;assert.equal(canUsePoweredBench(state,true),false);tickPortableLights(state,2,true);
 assert.equal(state.world.portableLights[id].visual.charge,52);assert.equal(state.world.portableLights[id].visual.charging,false);
 assert.equal(chargedPercent(99,2),100);assert.equal(chargedPercent(52,-1),52);
});

test('actual Hillview estuary contact and canonical carried water are distinct authorities',async()=>{
 const {createWaterSystem}=await import('../game/src/systems/water/water-system.mjs');
 const water=createWaterSystem(),s=newGame([280,0,75]);s.player.thirst=40;
 try{
  const old=structuredClone(s);
  const wet=water.sample(280,75),dry=water.sample(260,75);
  assert.equal(wet.bodyId,'I:estuary');assert.equal(wet.wet,true);assert.equal(dry.wet,false);assert.deepEqual(s,old);
  assert.equal(consume(s,'water'),true);assert.equal(s.player.thirst,68);assert.equal(consumptionAvailability(s,'water').ok,false);
  water.sample(280,75);assert.equal(validateSave(s).player.inventory.water,undefined);
 }finally{water.dispose();}
});

test('failed workshop mechanics do not allocate a record or mutate existing equipment',async()=>{
 const {equipWorkshop,setWorkshopControl}=await import('../game/src/gameplay/workshop-state.mjs');
 const s=newGame([64.5,6.43,78.83]);s.player.inventory.tool_drill=1;const before=structuredClone(s);
 for(const [key,control,value] of [['tool_drill','trigger',1],['E01:toolbox','unknown',1],['tool_drill','charge',100]])assert.equal(setWorkshopControl(s,key,control,value).ok,false);
 assert.deepEqual(s,before);
 s.player.health=0;assert.equal(equipWorkshop(s,'tool_drill'),false);
 assert.equal(setWorkshopControl(s,'E01:toolbox','lid',50).ok,false);assert.equal(s.world.workshopControls,undefined);
});

test('unapproved unlocks and repeated action previews never grant progression or resources',async()=>{
 const {craftAvailability,craft}=await import('../game/src/gameplay/survival-state.mjs');
 const s=newGame([64.5,6.43,78.83]),original=structuredClone(s);
 for(let n=0;n<12;n++){
  assert.equal(craftAvailability(s,'cooking-unlock').reason,'unknown-recipe');
  assert.equal(craft(s,'cooking-unlock'),false);
  assert.equal(craftAvailability(s,'bandage').reason,'missing-ingredients');
 }
 assert.deepEqual(s,original);assert.deepEqual(validateSave(s),original);
});

test('v1 snapshots conserve workshop stock, food, and device charge together across varied operations',async()=>{
 const {tickSurvival}=await import('../game/src/gameplay/survival-state.mjs');
 const {seedLight,takeLight,chargeLight,tickPortableLights}=await import('../game/src/gameplay/portable-light-state.mjs');
 let s=newGame([64.5,6.43,78.83]),seed=281;
 const stock='E01:SHELF_1',id='light:E01:work';registerContainer(s,stock,{wood:3});
 seedLight(s,id);assert.equal(takeLight(s,id,0),true);assert.equal(chargeLight(s,id,true),true);tickPortableLights(s,2,true);assert.equal(s.world.portableLights[id].visual.charge,52);
 assert.equal(consume(s,'water'),true);s.world.power=false;tickPortableLights(s,10,true);
 for(let i=0;i<90;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=seed%2+1,direction=(seed&8)?'put':'take';
  const allowed=canTransfer(s,stock,'wood',n,direction);
  assert.equal(transfer(s,stock,'wood',n,direction),allowed);
  assert.equal((s.player.inventory.wood??0)+(s.world.containers[stock].wood??0),3);
  tickSurvival(s,1/60,{resting:true});
  if(i%5===0)s=validateSave(JSON.parse(JSON.stringify(s)));
 }
 assert.equal(s.world.portableLights[id].visual.charge,52);
 assert.equal(s.world.portableLights[id].visual.charging,false);
 assert.equal(s.player.inventory.water,undefined);assert.equal(s.world.power,false);
});
