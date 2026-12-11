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
