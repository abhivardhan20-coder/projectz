import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reloadFlashlight,toggleFlashlight} from '../game/src/gameplay/survival-state.mjs';

test('a non-viable survivor cannot consume a battery or switch a legacy torch',()=>{
 const state=newGame([64.5,6.43,78.83]);
 Object.assign(state.player,{health:0,flashlight:{on:false,charge:12},inventory:{flashlight:1,battery:1}});
 const before=structuredClone(state);
 assert.equal(reloadFlashlight(state),false);
 assert.equal(toggleFlashlight(state),false);
 assert.deepEqual(state,before);
});
