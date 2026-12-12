import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRuntime,loadKernels} from '../game/src/wasm/runtime.mjs';

const bytes=await readFile(new URL('../game/src/wasm/hillview_bg.wasm',import.meta.url));
const load=(body=bytes,status=200,mime='application/wasm')=>signal=>loadKernels(signal,
 async()=>new Response(body,{status,headers:{'Content-Type':mime}}));
const ops=['collision'];
const query=r=>r.batch(1,14,1,a=>a.set([0,0,0,.2,1,0,0,0,0,1,1,1,1,0]),(a,i)=>a[i]);

test('unsupported, missing, truncated, corrupt, excessive, ABI and timeout fall back then retry',async()=>{
 const r=createRuntime(),bad=Buffer.from(bytes);bad[100]^=1;
 assert.equal(await r.start(ops,{supported:false}),false);assert.equal(r.stats().state,'unavailable');
 for(const loader of [load(bytes,404),load(bytes.slice(1)),load(bad),load(Buffer.alloc(16385)),
  async()=>({abi:()=>42}),()=>new Promise(()=>{})]){
  assert.equal(await r.start(ops,{load:loader,timeout:100}),false);
  assert.equal(r.stats().state,'degraded');assert.equal(query(r),null);
 }
 assert.ok(await r.start(ops,{load:load(bytes,200,'application/octet-stream')}));
 assert.equal(query(r),1);r.dispose();assert.equal(r.stats().bytes,0);
});
test('supersession, growth, bounded scratch and repeated disposal',async()=>{
 const r=createRuntime();let resolve;
 const pending=r.start(ops,{load:()=>new Promise(done=>{resolve=done;})});
 const api=await load()(new AbortController().signal);
 await r.start(ops,{load:async()=>api});resolve(null);
 assert.equal(await pending,false);assert.equal(query(r),1);
 api.memory.grow(1);assert.equal(query(r),1);assert.equal(r.stats().allocations,2);
 assert.throws(()=>api.memory.grow(65),RangeError);
 assert.equal(r.batch(1,100000,1),null);assert.equal(r.batch(1,-2,1),null);
 for(const value of [Infinity,NaN,1e300]){
  assert.equal(r.batch(1,14,1,a=>{a[0]=value;},()=>1),null);
 }
 for(let i=0;i<50;i++){
  assert.ok(await r.start(ops,{load:load()}));assert.equal(query(r),1);
  r.dispose();assert.equal(query(r),null);assert.equal(r.stats().bytes,0);
 }
});
test('traps and damaged outputs never reach commit',async()=>{
 const r=createRuntime(),api=await load()(new AbortController().signal);
 for(const execute of [()=>{throw new WebAssembly.RuntimeError('trap');},()=>2,
  ()=>{new Float64Array(api.memory.buffer,api.address())[14]=NaN;return 1;}]){
  await r.start(ops,{load:async()=>({...api,execute})});
  assert.equal(query(r),null);assert.equal(r.stats().state,'degraded');
 }
 assert.equal(r.stats().calls,0);
});
