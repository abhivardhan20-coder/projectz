import assert from 'node:assert/strict';
import test from 'node:test';
import {craft,craftAvailability,newGame,recipes,validateSave} from '../game/src/gameplay/survival-state.mjs';
test('both existing recipes transform independently expected inputs once',()=>{
 for(const {id,inventory,after} of [
  {id:'bandage',inventory:{cloth:2},after:{bandage:1}},
  {id:'tool',inventory:{scrap:3,wood:1},after:{tool:1}},
 ]){
  const s=newGame([64,6,74]);s.player.inventory={...inventory};
  const before=structuredClone(s);
  assert.deepEqual(craftAvailability(s,id),{ok:true});
  assert.deepEqual(s,before);
  assert.equal(craft(s,id),true);
  assert.deepEqual(s.player.inventory,after);
  assert.equal(craft(s,id),false);
  assert.deepEqual(validateSave(s).player.inventory,after);
  assert.ok(Object.isFrozen(recipes[id].inputs)&&Object.isFrozen(recipes[id].outputs));
 }
});
test('craft eligibility reports failure reason without committing or reserving input',()=>{
 const s=newGame([64,6,74]);s.player.inventory={cloth:1};
 for(const [id,setup,reason] of [
  ['bandage',()=>{},'missing-ingredients'],
  ['forged',()=>{},'unknown-recipe'],
  ['bandage',()=>{s.player.inventory={cloth:2,bandage:10000};},'output-stack-limit'],
  ['bandage',()=>{s.player.inventory={cloth:2};s.player.capacity=.01;},'carrying-limit'],
  ['bandage',()=>{s.player.health=0;},'player-unavailable'],
 ]){
  setup();const before=structuredClone(s);assert.equal(craftAvailability(s,id).reason,reason);assert.equal(craft(s,id),false);assert.deepEqual(s,before);
 }
});
