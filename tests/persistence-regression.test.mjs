import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';

test('a valid current save is cloned and does not share input object references',()=>{
 const original=newGame([63,6,75]);const snapshot=validateSave(original);
 snapshot.player.inventory.water=0;assert.equal(original.player.inventory.water,1);
 assert.notEqual(snapshot.world,original.world);
});

test('save schema rejects a world clock above safe time precision and accepts fractional simulation seconds',()=>{
 const state=newGame([63,6,75]);
 state.world.time=36000.375;assert.equal(validateSave(state).world.time,36000.375);
 state.world.time=Number.MAX_SAFE_INTEGER*2;assert.throws(()=>validateSave(state),/Invalid world state/);
});

test('player and portable equipment state round trip without a duplicate carried item',async()=>{
 const {seedLight,takeLight,mountLight}=await import('../game/src/gameplay/portable-light-state.mjs');
 const state=newGame([63,6.5,75]),id='light:A02:pocket';
 state.player.yaw=.75;state.player.stamina=49;state.player.bleeding=3;
 seedLight(state,id);assert.ok(takeLight(state,id,0));assert.ok(mountLight(state,id,'hand'));
 const restored=validateSave(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(restored,state);assert.equal(restored.player.inventory.flashlight,undefined);
 assert.equal(restored.world.portableLights[id].mount,'hand');
 assert.equal(restored.world.portableLights[id].visual.charge,55);
});

test('depleted site containers stay empty through repeated snapshots and re-registration',async()=>{
 const {registerContainer,transfer}=await import('../game/src/gameplay/survival-state.mjs');
 let state=newGame([63,6,75]);const id='D01:stock:AISLE_01_ENDCAP_FRONT';
 registerContainer(state,id,{soda:1});assert.ok(transfer(state,id,'soda',1));
 for(let i=0;i<5;i++){
  registerContainer(state,id,{soda:1});state=validateSave(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(state.world.containers[id],{});assert.equal(state.player.inventory.soda,1);
 }
});

test('time and a defeated infected persist together without reinitialization',async()=>{
 const {infectedSites,ensureInfected}=await import('../game/src/gameplay/infected-state.mjs');
 const {weatherAt}=await import('../game/src/systems/environment/weather.mjs');
 const state=newGame([148.8,4,125]),site=infectedSites[0];
 state.world.time=93201.75;Object.assign(ensureInfected(state,site),{mode:'dead',health:0});
 const again=validateSave(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(weatherAt(again.world.time,'auto'),weatherAt(state.world.time,'auto'));
 assert.deepEqual(ensureInfected(again,site),state.world.actors[site.id]);
});

test('an active authorized drill charge can be checkpointed without changing live battery state',async()=>{
 const {controlsFor}=await import('../game/src/gameplay/workshop-state.mjs');
 const s=newGame([63,6,75]);s.player.inventory.tool_drill=1;const drill=controlsFor(s,'tool_drill');
 drill.battery=0;drill.trigger=0;drill.charge=71;s.world.workshopCharging=true;
 const restored=validateSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.world.workshopCharging,true);
 assert.equal(restored.world.workshopControls.tool_drill.charge,71);
 assert.equal(s.world.workshopCharging,true);
});

test('legacy minimum v1 stays valid and unknown formats are not rewritten on validation',()=>{
 const old=newGame([63,6,75]);const untouched=structuredClone(old);
 assert.deepEqual(validateSave(old),untouched);
 for(const version of [0,2,99]){
  const unfamiliar={...old,version};assert.throws(()=>validateSave(unfamiliar),/Invalid save/);
  assert.equal(unfamiliar.version,version);
 }
 assert.deepEqual(old,untouched);
});

test('save failure presentation distinguishes conflicts, storage limits and permission without echoing internals',async()=>{
 const {saveFailureMessage}=await import('../game/src/host/field-presentation.mjs');
 assert.match(saveFailureMessage({name:'SaveConflictError'}),/another tab/);
 assert.match(saveFailureMessage({name:'QuotaExceededError'}),/storage is full/);
 assert.match(saveFailureMessage({name:'SecurityError'}),/storage is unavailable/);
 assert.doesNotMatch(saveFailureMessage({message:'internal implementation'}),/internal/);
});
