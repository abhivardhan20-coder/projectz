import test from 'node:test';import assert from 'node:assert/strict';
import {createPlayerInput,isTextInput} from '../game/src/player/player-input.mjs';
test('keyup releases its original action even after a rebind',()=>{
 const k=createPlayerInput();assert.ok(k.press('KeyZ','KeyW'));assert.equal(k.press('KeyZ','KeyS'),false);
 assert.deepEqual(k.axes(),{forward:1,side:0,length:1});assert.equal(k.release('KeyZ'),true);assert.equal(k.has('KeyW'),false);
});
test('multiple physical keys sharing an action keep ownership until both go up',()=>{
 const k=createPlayerInput();k.press('KeyZ','KeyW');k.press('KeyW','KeyW');k.release('KeyZ');assert.equal(k.has('KeyW'),true);k.release('KeyW');assert.equal(k.has('KeyW'),false);
});
test('normalized diagonal axes and clear remove all active movement',()=>{
 const k=createPlayerInput();k.press('KeyW','KeyW');k.press('KeyD','KeyD');k.press('ShiftLeft','ShiftLeft');
 const a=k.axes();assert.equal(a.length,Math.SQRT2);assert.ok(Math.abs(Math.hypot(a.forward/a.length,a.side/a.length)-1)<1e-12);
 k.clear();assert.equal(k.axes().length,0);assert.equal(k.has('ShiftLeft'),false);assert.equal(k.release('KeyW'),false);
});
test('editable targets are distinguished from ordinary gameplay targets',()=>{
 assert.equal(isTextInput({isContentEditable:true}),true);
 assert.equal(isTextInput({closest:s=>s.includes('input')?{}:null}),true);assert.equal(isTextInput({closest:()=>null}),false);
});
