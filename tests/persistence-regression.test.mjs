import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';

test('a valid current save is cloned and does not share input object references',()=>{
 const original=newGame([63,6,75]);const snapshot=validateSave(original);
 snapshot.player.inventory.water=0;assert.equal(original.player.inventory.water,1);
 assert.notEqual(snapshot.world,original.world);
});
