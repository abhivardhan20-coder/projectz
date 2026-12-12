import test from 'node:test';import assert from 'node:assert/strict';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
const registry={version:1,units:'metres',assets:['a','b','c'].map(id=>({id,manifest:id+'.json',dimensions:[1,1,1],rights:'cleared-for-public-release',source:'fixture',family:id,variant:'default',lod:0}))};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function template({failRetire=0,failCreate=false,failRelease=false}={}){
 let active=0,retirements=0,closed=false;
 return {get active(){return active;},get retirements(){return retirements;},instantiate(){if(closed)throw Error('retired template');if(failCreate)throw Error('instantiate failed');active++;let live=true;return {dispose(){if(!live)return;live=false;active--;if(failRelease)throw Error('instance disposal failed');}};},dispose(){if(active)return false;if(closed)return true;retirements++;if(failRetire-->0)throw Error('template disposal failed');closed=true;return true;}};
}
test('concurrent acquires share one load and retain resources until the last lease',async()=>{
 const gate=deferred(),t=template();let loads=0;const lib=createNativeLibrary(registry,{cacheLimit:0,load:async()=>{loads++;return gate.promise;}});
 const a=lib.acquire('a'),b=lib.acquire('a');gate.resolve(t);const [x,y]=await Promise.all([a,b]);assert.equal(loads,1);assert.equal(t.active,2);x.dispose();x.dispose();assert.equal(t.retirements,0);y.dispose();assert.equal(t.retirements,1);assert.deepEqual(lib.stats(),{templates:0,active:0,pending:0});await lib.close();
});
test('close drains unfinished acquires before returning the number of issued leases',async()=>{
 const gate=deferred(),late=template(),issued=template();const lib=createNativeLibrary(registry,{load:url=>url.endsWith('a.json')?issued:gate.promise});
 const lease=await lib.acquire('a'),pending=lib.acquire('b'),other=lib.acquire('b');const rejected=Promise.all([assert.rejects(pending,/closed/),assert.rejects(other,/closed/)]);
 const closing=lib.close(),alsoClosing=lib.close();gate.resolve(late);assert.equal(await closing,1);assert.equal(await alsoClosing,1);await rejected;
 assert.equal(late.retirements,1);assert.equal(late.active,0);assert.deepEqual(lib.stats(),{templates:1,active:1,pending:0});assert.equal(issued.retirements,0);await assert.rejects(lib.acquire('c'),/closed/);
 lease.dispose();assert.equal(issued.retirements,1);assert.equal(await lib.close(),0);
});
test('one failing template does not block other retirement; a retry clears the quarantined entry',async()=>{
 const a=template({failRetire:1}),b=template(),lib=createNativeLibrary(registry,{load:url=>url.endsWith('a.json')?a:b});
 (await lib.acquire('a')).dispose();(await lib.acquire('b')).dispose();assert.throws(()=>lib.trim(0),e=>e instanceof AggregateError&&e.errors[0].message==='template disposal failed');
 assert.equal(b.retirements,1);assert.equal(lib.stats().templates,1);await assert.rejects(lib.acquire('a'),/retirement incomplete/);lib.trim();assert.equal(a.retirements,2);assert.equal(lib.stats().templates,0);assert.equal(await lib.close(),0);
});
test('instance disposal failures release the cache reference and do not skip template cleanup',async()=>{
 const t=template({failRelease:true}),lib=createNativeLibrary(registry,{cacheLimit:0,load:()=>t});const a=await lib.acquire('a');assert.throws(()=>a.dispose(),/instance disposal failed/);a.dispose();assert.equal(t.retirements,1);assert.deepEqual(lib.stats(),{templates:0,active:0,pending:0});assert.equal(await lib.close(),0);
});
test('load and instantiate failures do not poison retries or leak cache references',async()=>{
 const bad=template({failCreate:true}),good=template();let loads=0;const lib=createNativeLibrary(registry,{cacheLimit:0,load:()=>{loads++;if(loads===1)throw Error('load failed');return loads===2?bad:good;}});
 await assert.rejects(lib.acquire('a'),/load failed/);await assert.rejects(lib.acquire('a'),/instantiate failed/);assert.equal(bad.retirements,1);assert.equal(lib.stats().templates,0);const a=await lib.acquire('a');a.dispose();assert.equal(good.retirements,1);assert.equal(await lib.close(),0);
});
test('idle LRU eviction retains the newest template and validates cache limits',async()=>{
 const resources=new Map(),lib=createNativeLibrary(registry,{cacheLimit:1,load:url=>{const t=template();resources.set(url,t);return t;}});
 const a=await lib.acquire('a'),b=await lib.acquire('b');a.dispose();b.dispose();assert.equal(resources.get('/assets/native/a.json').retirements,1);assert.equal(resources.get('/assets/native/b.json').retirements,0);assert.equal(lib.stats().templates,1);
 assert.throws(()=>lib.trim(-1),/limit/);assert.throws(()=>createNativeLibrary(registry,{cacheLimit:NaN}),/limit/);await lib.close();assert.equal(resources.get('/assets/native/b.json').retirements,1);
});
test('closing the library cancels cooperative transport and drains its acquire promise',async()=>{
 const ready=deferred();let signal;
 const lib=createNativeLibrary(registry,{load:(_url,options)=>{signal=options.signal;ready.resolve();return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));}});
 const acquire=lib.acquire('a'),rejection=assert.rejects(acquire,{name:'AbortError'});await ready.promise;
 assert.equal(await lib.close(),0);await rejection;assert.equal(signal.aborted,true);assert.deepEqual(lib.stats(),{templates:0,active:0,pending:0});
});

test('native choice preserves lower-LOD ties and rechecks changing rights',async()=>{
 const assets=[2,0,1].map(lod=>({...registry.assets[0],id:'part'+lod,family:'part',lod}));
 let denied='part1';const lib=createNativeLibrary({...registry,assets},{allow:s=>s.id!==denied});
 assert.equal(lib.choose('part',1),'part0');denied='part0';assert.equal(lib.choose('part',0),'part1');
 assert.equal(lib.choose('part',NaN),'part1');assert.equal(lib.choose('missing'),null);await lib.close();
});
test('registry units are emitted only after each record passes validation',()=>{
 const seen=[],bad=structuredClone(registry);bad.assets[2].id='a';
 assert.throws(()=>createNativeLibrary(bad,{onValidated:(...e)=>seen.push(e)}),/Duplicate/);
 assert.deepEqual(seen,[[1,3,'a'],[2,3,'b']]);
});
