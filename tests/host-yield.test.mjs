import test from 'node:test';import assert from 'node:assert/strict';
import {createHostYield} from '../game/src/core/host-yield.mjs';
function scheduler(){
 let serial=0;const frames=new Map(),timers=new Map(),cancelled=[];
 const add=map=>fn=>{const id=serial++;map.set(id,fn);return id;};
 const cancel=map=>id=>{cancelled.push(id);map.delete(id);};
 const flush=map=>{const jobs=[...map.values()];map.clear();for(const fn of jobs)fn();};
 const options={requestFrame:add(frames),cancelFrame:cancel(frames),setTimer:add(timers),clearTimer:cancel(timers)};
 return {frames,timers,cancelled,options,paint:()=>flush(frames),advance:()=>flush(timers)};
}
test('visible frame yields wait until after paint and then a host task',async()=>{
 const s=scheduler(),wait=createHostYield(s.options),c=new AbortController();let resolved=false;
 const job=wait(c.signal,{afterPaint:true}).then(v=>{resolved=true;return v;});assert.equal(s.frames.size,1);assert.equal(s.timers.size,0);
 s.paint();await Promise.resolve();assert.equal(resolved,false);assert.equal(s.timers.size,1);s.advance();assert.equal(await job,true);assert.equal(s.frames.size+s.timers.size,0);
});
test('eviction cancels a suspended frame and ignores a late callback',async()=>{
 const s=scheduler(),wait=createHostYield(s.options),c=new AbortController(),job=wait(c.signal,{afterPaint:true});const late=[...s.frames.values()][0];
 c.abort();assert.equal(await job,false);assert.deepEqual(s.cancelled,[0]);assert.equal(s.frames.size,0);late();assert.equal(s.timers.size,0);
});
test('shutdown cancels the post-paint task before asset work starts',async()=>{
 const s=scheduler(),wait=createHostYield(s.options),c=new AbortController(),job=wait(c.signal,{afterPaint:true});s.paint();const late=[...s.timers.values()][0];
 c.abort();assert.equal(await job,false);assert.deepEqual(s.cancelled,[1]);late();assert.equal(s.frames.size+s.timers.size,0);
});
test('normal task yields and no-frame fallback work without a browser',async()=>{
 const s=scheduler(),wait=createHostYield({...s.options,requestFrame:null}),c=new AbortController();const job=wait(c.signal,{afterPaint:true});assert.equal(s.frames.size,0);assert.equal(s.timers.size,1);s.advance();assert.equal(await job,true);
 const next=wait(c.signal);c.abort();assert.equal(await next,false);assert.equal(s.timers.size,0);assert.equal(await wait(c.signal),false);
});
test('scheduler errors reject instead of leaving a wait permanently pending',async()=>{
 const s=scheduler(),c=new AbortController(),err=Error('scheduler unavailable'),wait=createHostYield({...s.options,requestFrame(){throw err;}});await assert.rejects(wait(c.signal,{afterPaint:true}),e=>e===err);c.abort();assert.equal(s.timers.size+s.frames.size,0);
 const later=createHostYield({...s.options,setTimer(){throw err;}});const job=later(undefined,{afterPaint:true});s.paint();await assert.rejects(job,e=>e===err);
});
