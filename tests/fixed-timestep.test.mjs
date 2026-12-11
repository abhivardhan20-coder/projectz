import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixedTimestep} from '../game/src/core/fixed-timestep.mjs';
import {newGame,tickSurvival} from '../game/src/gameplay/survival-state.mjs';
test('different frame patterns give identical authoritative steps and survival state',()=>{
 const play=frames=>{const clock=createFixedTimestep(),state=newGame([64,6,74]);let ticks=0;clock.reset(0);
 for(const frame of frames)clock.advance(frame,dt=>{ticks++;tickSurvival(state,dt,{moving:true,sprinting:ticks<=30});});
 assert.equal(clock.droppedSeconds,0);return {state,ticks};};
 const a=play(Array.from({length:30},(_,i)=>(i+1)*1000/30)),b=play(Array.from({length:144},(_,i)=>(i+1)*1000/144));
 assert.equal(a.ticks,60);assert.deepEqual(a,b);
});
test('late frames cap catch-up, measure dropped time and do not import paused time',()=>{
 const c=createFixedTimestep();let steps=0;c.reset(0);
 assert.deepEqual(c.advance(10000,()=>steps++),{elapsed:.1,steps:6});
 assert.equal(c.droppedSeconds,9.9);
 c.reset(60000);assert.equal(c.advance(60000,()=>steps++).steps,0);
 assert.equal(c.advance(60020,()=>steps++).steps,1);assert.equal(steps,7);
});
test('out-of-order timestamps cannot double-credit elapsed simulation time',()=>{
 const c=createFixedTimestep();let n=0;c.reset(100);c.advance(110,()=>n++);
 assert.deepEqual(c.advance(90,()=>n++),{elapsed:0,steps:0});
 c.advance(120,()=>n++);assert.equal(n,1);
});
