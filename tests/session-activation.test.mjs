import test from 'node:test';import assert from 'node:assert/strict';
import {createSessionActivation} from '../game/src/host/session-activation.mjs';
test('import rejection and constructor failure retry with a bound and no duplicate pending request',async()=>{
 let time=0,calls=0,constructs=0;const errors=[];
 const a=createSessionActivation({now:()=>time,isCurrent:()=>true,load:async()=>{if(++calls===1)throw Error('import');return {};},activate:()=>{if(++constructs===1)throw Error('constructor');return {ready:true};},onError:e=>errors.push(e.message)});
 const first=a.request();assert.equal(first,a.request());assert.equal(await first,null);assert.equal(a.pending,null);
 assert.equal(await a.request(),null);assert.equal(calls,1);time+=1000;assert.equal(await a.request(),null);time+=1000;
 assert.deepEqual(await a.request(),{ready:true});assert.equal(await a.request(),await a.request());assert.deepEqual(errors,['import','constructor']);assert.equal(calls,3);
});
test('stale import completion and rejection cannot construct or report into a replacement session',async()=>{
 let resolve,reject,current=true;const old=new Promise(r=>resolve=r),bad=new Promise((_,r)=>reject=r);let created=0,reported=0;
 const make=load=>createSessionActivation({load,activate:()=>{created++;return {};},isCurrent:()=>current,onError:()=>reported++});
 const a=make(()=>old),b=make(()=>bad),p=a.request(),q=b.request();current=false;resolve({});reject(Error('late'));await Promise.all([p,q]);assert.equal(created,0);assert.equal(reported,0);
});
test('permanent failure stops after three attempts, without unbounded per-frame imports',async()=>{
 let calls=0,time=0;const a=createSessionActivation({load:async()=>{calls++;throw Error('offline');},activate:()=>{throw Error('unexpected');},isCurrent:()=>true,now:()=>time});
 for(let i=0;i<100;i++){time+=1000;await a.request();}assert.equal(calls,3);assert.equal(a.exhausted,true);assert.equal(a.error.message,'offline');
});
