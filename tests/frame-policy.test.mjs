import test from 'node:test';import assert from 'node:assert/strict';
import {createFramePolicy,worldFrameEnvironment,createGpuSubmissionGate} from '../game/src/host/frame-policy.mjs';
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

function gpuFixture(){
 const pending=new Set(),deleted=[],calls=[];let lost=false,fail=false,flushes=0;
 const gl={SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,ALREADY_SIGNALED:3,CONDITION_SATISFIED:4,WAIT_FAILED:5,
 isContextLost:()=>lost,fenceSync(kind,flags){assert.equal(kind,1);assert.equal(flags,0);const f={done:false};pending.add(f);return f;},
 clientWaitSync(f,flags,timeout){calls.push([flags,timeout]);return fail?5:f.done?3:2;},deleteSync(f){pending.delete(f);deleted.push(f);},flush(){flushes++;}};
 return {gl,pending,deleted,calls,setLost(v){lost=v;},setFail(v){fail=v;},get flushes(){return flushes;}};
}
test('busy GPU queue never exceeds two frames and polls without blocking simulation',()=>{
 const f=gpuFixture(),gate=createGpuSubmissionGate(f.gl);
 let simulation=0,frames=0;
 for(let i=0;i<10;i++){simulation++;if(gate.ready(i*16)){gate.submitted(i*16);frames++;}}
 assert.equal(simulation,10);assert.equal(frames,2);assert.equal(f.flushes,2);assert.equal(gate.stats().peak,2);assert.equal(gate.stats().blocked,8);
 assert.ok(f.calls.every(([flags,timeout])=>flags===0&&timeout===0));
 [...f.pending][0].done=true;assert.equal(gate.ready(200),true);gate.submitted(200);assert.equal(gate.stats().pending,2);
 gate.reset();assert.equal(f.pending.size,0);assert.equal(gate.stats().pending,0);assert.equal(f.deleted.length,3);
});
test('sync failure on live WebGL2 degrades pacing rather than pretending the context is lost',()=>{
 const f=gpuFixture(),gate=createGpuSubmissionGate(f.gl);gate.submitted(0);f.setFail(true);
 assert.equal(gate.ready(16),false);assert.equal(gate.stats().fallback,'GPU fence poll unavailable');
 assert.equal(f.pending.size,0);assert.equal(f.gl.isContextLost(),false);
 assert.equal(gate.ready(50),true);gate.submitted(50);assert.equal(gate.ready(60),false);assert.equal(gate.ready(90),true);
 f.setLost(true);assert.equal(gate.ready(100),false);assert.equal(gate.submitted(100),false);
});
