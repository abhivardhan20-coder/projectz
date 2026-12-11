import test from 'node:test';import assert from 'node:assert/strict';
import {loadOwnedNativePayload} from '../game/src/assets/native/native-payload.mjs';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const bitmap=()=>({closed:0,close(){this.closed++;}});
const meta={geometryBuffer:'geometry.bin',images:[{file:'a.png'},{file:'b.png'}]},bytes=new ArrayBuffer(4);
const get=async file=>file===meta.geometryBuffer?{arrayBuffer:async()=>bytes}:{blob:async()=>file};
function factory(){let active=0,retired=false;return {meta,instantiate(){assert.equal(retired,false);active++;let done=false;return {dispose(){if(!done){done=true;active--;}}};},get active(){return active;},dispose(){if(active)return false;retired=true;return true;}};}
test('decoded bitmaps survive active leases and close exactly once on template retirement',async()=>{
 const a=bitmap(),b=bitmap(),template=await loadOwnedNativePayload(meta,{get,decodeImage:async file=>file==='a.png'?a:b,build(m,bin,{images}){assert.equal(m,meta);assert.equal(bin,bytes);assert.deepEqual(images,[a,b]);return factory();}});
 const x=template.instantiate(),y=template.instantiate();assert.equal(template.active,2);assert.equal(template.dispose(),false);assert.equal(a.closed+b.closed,0);
 x.dispose();y.dispose();assert.equal(template.active,0);assert.equal(template.dispose(),true);assert.equal(template.dispose(),true);assert.equal(a.closed,1);assert.equal(b.closed,1);
});
test('decode failure waits for and releases later successful siblings',async()=>{
 const gate=deferred(),entered=deferred(),late=bitmap(),error=Error('decode failed');let settled=false;
 const pending=loadOwnedNativePayload(meta,{get,decodeImage:async file=>{if(file==='a.png'){entered.resolve();throw error;}return gate.promise;},build(){assert.fail('Must not construct after decode failure');}});
 const failure=assert.rejects(pending,e=>e===error).then(()=>settled=true);await entered.promise;await Promise.resolve();assert.equal(settled,false);gate.resolve(late);await failure;assert.equal(late.closed,1);
});
test('failed geometry download retires all decoded images without building',async()=>{
 const a=bitmap(),b=bitmap(),error=Error('missing geometry');await assert.rejects(loadOwnedNativePayload(meta,{get:async file=>{if(file==='geometry.bin')throw error;return get(file);},decodeImage:async f=>f==='a.png'?a:b,build(){assert.fail('Must not build');}}),e=>e===error);assert.equal(a.closed,1);assert.equal(b.closed,1);
});
test('native construction failure closes all decoded images, including shared decoder results only once',async()=>{
 const a=bitmap(),error=Error('invalid native descriptor');await assert.rejects(loadOwnedNativePayload(meta,{get,decodeImage:async()=>a,build(){throw error;}}),e=>e===error);assert.equal(a.closed,1);
});
test('all cleanup is attempted and both original and rollback errors are reported',async()=>{
 const a={close(){throw Error('close failed');}},b=bitmap(),error=Error('build failed');await assert.rejects(loadOwnedNativePayload(meta,{get,decodeImage:async f=>f==='a.png'?a:b,build(){throw error;}}),e=>e instanceof AggregateError&&e.errors[0]===error&&e.errors[1].errors[0].message==='close failed');assert.equal(b.closed,1);
});
test('failed bitmap disposal retries only the failed bitmap and never repeats successful closure',async()=>{
 let calls=0;const a={close(){if(++calls===1)throw Error('transient disposal error');}},b=bitmap();
 const template=await loadOwnedNativePayload(meta,{get,decodeImage:async file=>file==='a.png'?a:b,build:factory});
 assert.throws(()=>template.dispose(),/image disposal failed/);assert.equal(b.closed,1);
 assert.equal(template.dispose(),true);assert.equal(calls,2);assert.equal(b.closed,1);
});
