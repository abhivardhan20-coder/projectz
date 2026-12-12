import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrainJobs} from '../game/src/wasm/terrain-jobs.mjs';

test('single flight, late replies, eviction, replacement, termination and retries',async()=>{
 const job={i:1,j:2,resolution:1,tick:100,generation:1,revision:2};
 let worker,live=0;
 const jobs=createTerrainJobs({current:s=>s.revision===job.revision&&s.generation===job.generation,
  timeout:30,spawn:()=>{
   live++;return worker={terminate(){live--;},postMessage(data){this.sent=data;}};
  }});
 const reply=w=>w.onmessage({data:{...w.sent,values:new Float32Array(4)}});
 assert.equal(await jobs.request({...job,resolution:257}),null);
 const a=jobs.request(job),first=worker;
 assert.equal(await jobs.request(job),null);
 job.revision++;reply(first);assert.equal(await a,null);
 const b=jobs.request(job);reply(first);worker.onerror();assert.equal(await b,null);
 const c=jobs.request(job);job.generation++;reply(worker);assert.equal(await c,null);
 assert.equal(await jobs.request(job),null);assert.equal(live,0);
 const d=jobs.request(job);worker.onmessage({data:{id:0}});reply(worker);
 assert.equal((await d).values.length,4);
 const e=jobs.request(job);jobs.cancel();assert.equal(await e,null);
 const f=jobs.request(job);jobs.close();reply(worker);assert.equal(await f,null);
 assert.equal(await jobs.request(job),null);assert.equal(live,0);
});
