import test from 'node:test';import assert from 'node:assert/strict';
import {createFramePolicy,worldFrameEnvironment} from '../game/src/host/frame-policy.mjs';
test('active gameplay submits every visible display frame',()=>{
 const policy=createFramePolicy();for(let i=0;i<120;i++)assert.equal(policy.shouldRender(i*1000/120,false),true);
 assert.deepEqual(policy.stats(),{submissions:120,pausedSubmissions:0,skipped:0,pausedIntervalMs:250});
});
test('paused visible frames are capped and resume without a delay',()=>{
 const policy=createFramePolicy();const times=Array.from({length:60},(_,i)=>i*1000/60);const draws=times.filter(now=>policy.shouldRender(now,true));
 assert.equal(draws.length,4);assert.equal(policy.stats().skipped,56);assert.equal(policy.shouldRender(1000,false),true);assert.equal(policy.shouldRender(1001,true),true);
});
test('resize or panel changes invalidate the pause gate; hidden tabs submit no frames',()=>{
 const policy=createFramePolicy();assert.equal(policy.shouldRender(0,true),true);assert.equal(policy.shouldRender(16,true),false);policy.invalidate();assert.equal(policy.shouldRender(17,true),true);
 assert.equal(policy.shouldRender(18,false,true),false);assert.equal(policy.shouldRender(19,true,true),false);assert.equal(policy.shouldRender(20,true,false),true);policy.reset();assert.equal(policy.stats().submissions,0);assert.equal(policy.shouldRender(21,true),true);
 assert.throws(()=>createFramePolicy({pausedIntervalMs:0}),/interval/);
});
test('world presentation receives current camera, quality and daylight with or without optional weather',()=>{
 const state={player:{position:[3,4,5]},world:{power:false,time:123,containers:{}}},camera={position:{x:3,y:5.62,z:5}};
 const old={rain:.3,wind:[1,2],daylight:1,quality:'high',camera:null,actorPosition:[0,0,0]};
 const frame=worldFrameEnvironment(old,state,camera,'low',560,0);assert.equal(frame.camera,camera);assert.equal(frame.quality,'low');assert.equal(frame.daylight,0);assert.equal(frame.rain,.3);assert.deepEqual(frame.wind,[1,2]);assert.equal(frame.actorPosition,state.player.position);assert.equal(frame.containers,state.world.containers);assert.equal(frame.power,false);assert.equal(frame.worldTime,123);assert.equal(frame.viewportHeight,560);assert.equal(old.daylight,1);
 const disabled=worldFrameEnvironment({rain:0,wind:[0,0]},state,camera,'medium',720,.5);assert.equal(disabled.camera,camera);assert.equal(disabled.quality,'medium');assert.equal(disabled.daylight,.5);
});
