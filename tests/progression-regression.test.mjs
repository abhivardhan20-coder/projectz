import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reloadFlashlight,toggleFlashlight,planMaterialCosts} from '../game/src/gameplay/survival-state.mjs';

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
