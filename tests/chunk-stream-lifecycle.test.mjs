import test from 'node:test';import assert from 'node:assert/strict';import {ChunkStream} from '../game/src/core/chunk-stream.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test('shutdown waits for aborted in-flight load and its asynchronous disposal',async()=>{
 const loading=deferred(),retired=deferred(),retiring=deferred(),released=[];let signal;
 const stream=new ChunkStream({load:async(id,s)=>{signal=s;await loading.promise;return {id};},unload:async(id,v)=>{assert.equal(v.id,id);retiring.resolve();await retired.promise;released.push(id);}});
 const update=stream.update(['a']);const close=stream.close();assert.equal(stream.close(),close);assert.equal(signal.aborted,true);let finished=false;void close.then(()=>finished=true);
 loading.resolve();await retiring.promise;assert.equal(finished,false);retired.resolve();await Promise.all([update,close]);assert.deepEqual(released,['a']);assert.deepEqual(stream.snapshot(),{active:[],cached:[],pending:[]});await assert.rejects(stream.update(['a']),/closed/);
});
test('rapid requests share a global pending budget and retire stale results before retry',async()=>{
 const gate=deferred(),loaded=[],released=[];const stream=new ChunkStream({maxNew:1,cacheLimit:0,load:async(id)=>{loaded.push(id);if(id==='a')await gate.promise;return {id};},unload:async(id)=>{released.push(id);}});
 const first=stream.update(['a']);await stream.update(['b']);await stream.update(['c']);assert.deepEqual(loaded,['a']);gate.resolve();await first;assert.deepEqual(released,['a']);assert.deepEqual((await stream.update(['c'])).active,['c']);assert.deepEqual(loaded,['a','c']);await stream.close();assert.deepEqual(released,['a','c']);
});
test('an evicting ID cannot be reconstructed until its old resource finishes disposal',async()=>{
 const gate=deferred(),started=deferred(),loaded=[],released=[];const stream=new ChunkStream({maxNew:1,cacheLimit:0,load:async(id)=>{loaded.push(id);return {id};},unload:async(id)=>{if(id==='a'){started.resolve();await gate.promise;}released.push(id);}});
 await stream.update(['a']);const evict=stream.update([]);await started.promise;await stream.update(['a']);assert.deepEqual(loaded,['a']);gate.resolve();await evict;assert.deepEqual(released,['a']);await stream.update(['a']);assert.deepEqual(loaded,['a','a']);await stream.close();
});
test('shutdown attempts all disposals even when one fails',async()=>{
 const released=[];const stream=new ChunkStream({load:async(id)=>({id}),unload:async(id)=>{released.push(id);if(id==='a')throw Error('test disposal failure');}});await stream.update(['a','b']);await assert.rejects(stream.close(),e=>e instanceof AggregateError&&e.errors.some(x=>x.message==='test disposal failure'));assert.deepEqual(released.sort(),['a','b']);assert.deepEqual(stream.snapshot(),{active:[],cached:[],pending:[]});
});
test('scheduler counts unique admitted units after completion only, excluding retries and failures',async()=>{
 let release;const gate=new Promise(r=>release=r),events=[];
 const stream=new ChunkStream({maxNew:3,load:async id=>{if(id==='a')await gate;if(id==='b')throw Error('failed');return id;},unload:async()=>{}});
 const work=stream.update(['a','a','b','c'],(...e)=>events.push(e));
 await new Promise(r=>setImmediate(r));assert.deepEqual(events,[[0,3],[1,3,'c']]);
 release();await work;assert.deepEqual(events.at(-1),[2,3,'a']);
 await stream.update(['a','b','c'],(...e)=>events.push(e));assert.deepEqual(events.slice(3),[[0,1]]);
 await stream.close();
});
