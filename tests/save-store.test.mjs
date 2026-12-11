import test from 'node:test';import assert from 'node:assert/strict';
import {createSaveStore} from '../game/src/persistence/save-store.mjs';
import {newGame} from '../game/src/gameplay/survival-state.mjs';
function fakeIndexedDB(){
 const requests=[],databases=[];let saved=new Map(),failOpen=null,failWrite=false,queue=Promise.resolve();
 const indexedDB={open(){if(failOpen){const e=failOpen;failOpen=null;throw e;}const request={};requests.push(request);return request;}};
 function succeed(request){
  const db={closed:0,transactions:0,objectStoreNames:{contains:()=>true},close(){this.closed++;},transaction(_name,mode){
   assert.equal(this.closed,0);this.transactions++;
   let staged,active=false,ended=false,pending=0,finish;const tasks=[];
   const done=new Promise(r=>finish=r),tx={error:null,abort(){if(ended)return;ended=true;queueMicrotask(()=>{tx.onabort?.();finish();});}};
   function complete(){if(!ended&&active&&!pending){ended=true;if(mode==='readwrite')saved=staged;tx.oncomplete?.();finish();}}
   function execute(fn){if(ended)return;pending++;queueMicrotask(()=>{if(ended)return;fn();pending--;complete();});}
   function issue(op,key,value){const req={};const run=()=>execute(()=>{
    if(op==='put'&&failWrite){failWrite=false;tx.error=Error('injected commit failure');tx.abort();return;}
    if(op==='put')staged.set(key,structuredClone(value));else if(op==='delete')staged.delete(key);else req.result=structuredClone(staged.get(key));req.onsuccess?.();
   });if(active)run();else tasks.push(run);return req;}
   tx.objectStore=()=>({put:(v,k)=>issue('put',k,v),get:k=>issue('get',k),delete:k=>issue('delete',k)});
   queue=queue.then(()=>{staged=new Map(saved);active=true;tasks.forEach(fn=>fn());complete();return done;});return tx;
  }};
  databases.push(db);request.result=db;request.onsuccess();return db;
 }
 return {indexedDB,requests,databases,succeed,throwNextOpen(error){failOpen=error;},abortNextWrite(){failWrite=true;},seed(key,v){saved.set(key,structuredClone(v));},raw(key){return structuredClone(saved.get(key));}};
}
test('blocked IndexedDB opens reject and late successful connections are closed without disturbing retry',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB});const first=store.load(),request=f.requests[0];request.onblocked();await assert.rejects(first,/blocked/);
 const second=store.load(),active=f.succeed(f.requests[1]);assert.equal(await second,null);const abandoned=f.succeed(request);assert.equal(abandoned.closed,1);assert.equal(active.closed,0);assert.equal(await store.load(),null);assert.equal(f.requests.length,2);await store.close();assert.equal(active.closed,1);
});
test('synchronous IndexedDB open failure does not poison later attempts',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB});f.throwNextOpen(Error('injected open failure'));await assert.rejects(store.load(),/injected open failure/);const load=store.load();f.succeed(f.requests[0]);assert.equal(await load,null);await store.close();
});
test('versionchange releases old connection, and a late close notification cannot clear a new one',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB});const first=store.load(),old=f.succeed(f.requests[0]);await first;old.onversionchange();assert.equal(old.closed,1);const next=store.load(),active=f.succeed(f.requests[1]);await next;old.onclose();await store.load();assert.equal(f.requests.length,2);await store.close();assert.equal(active.closed,1);
});
test('closing during database open rejects that operation and disposes late connection',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB});const first=store.load();await store.close();await assert.rejects(first,/closed during database open/);const second=store.load(),active=f.succeed(f.requests[1]);await second;assert.equal(f.succeed(f.requests[0]).closed,1);assert.equal(active.closed,0);await store.close();
});
test('save resolves only on transaction commit; failed writes preserve last good save',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),original=newGame([30,0,30]);const write=store.save(original);f.succeed(f.requests[0]);assert.equal(await write,true);
 const edited=structuredClone(original);edited.player.health=42;f.abortNextWrite();await assert.rejects(store.save(edited),/injected commit failure/);assert.deepEqual(await store.load(),original);await store.save(edited);assert.deepEqual(await store.load(),edited);await store.clear();assert.equal(await store.load(),null);await store.close();
});

test('legacy current migrates without changing v1 shape; corrupt current restores last known good without rewriting it',async()=>{
 const f=fakeIndexedDB(),first=newGame([30,0,30]);f.seed('current',first);const store=createSaveStore({indexedDB:f.indexedDB}),load=store.load();f.succeed(f.requests[0]);assert.deepEqual(await load,first);
 const next=structuredClone(first);next.player.health=75;await store.save(next);assert.deepEqual(f.raw('current'),next);assert.deepEqual(f.raw('previous'),first);assert.equal(f.raw('revision'),1);
 f.seed('current',{version:1,player:{}});assert.deepEqual(await store.load(),first);assert.equal(store.recovered,true);assert.deepEqual(f.raw('current'),{version:1,player:{}});
 await store.save(first);assert.deepEqual(f.raw('previous'),first);assert.equal(store.recovered,false);
});
test('concurrent tabs, legacy writes and unobserved replacement fail closed',async()=>{
 const f=fakeIndexedDB(),a=createSaveStore({indexedDB:f.indexedDB}),b=createSaveStore({indexedDB:f.indexedDB}),first=newGame([30,0,30]);
 const initial=a.save(first);f.succeed(f.requests[0]);await initial;
 const unread=b.save(first);f.succeed(f.requests[1]);await assert.rejects(unread,{name:'SaveConflictError'});
 await b.load();const next=structuredClone(first);next.player.health=80;await a.save(next);await assert.rejects(b.save(first),{name:'SaveConflictError'});assert.deepEqual(f.raw('current'),next);
 await b.load();f.seed('current',first);await assert.rejects(b.save(next),{name:'SaveConflictError'});assert.deepEqual(f.raw('current'),first);
});
test('malformed only save remains available for explicit inspection; failed save keeps both snapshots',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),first=newGame([30,0,30]);f.seed('current',{version:99});
 const load=store.load();f.succeed(f.requests[0]);await assert.rejects(load,/No valid/);assert.deepEqual(f.raw('current'),{version:99});
 assert.equal((await store.inspect()).exists,true);await store.save(first);
 const next=structuredClone(first);next.player.health=55;await store.save(next);
 f.abortNextWrite();await assert.rejects(store.save(first),/commit failure/);assert.deepEqual(f.raw('current'),next);assert.deepEqual(f.raw('previous'),first);assert.equal(f.raw('revision'),2);
});

test('new session recheck preserves the original observation and rejects an intervening tab write',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),first=newGame([30,0,30]);
 f.seed('current',first);f.seed('revision',2);
 const inspected=store.inspect();f.succeed(f.requests[0]);assert.equal((await inspected).exists,true);
 await store.assertUnchanged();assert.equal(f.raw('revision'),2);assert.deepEqual(f.raw('current'),first);
 const other=structuredClone(first);other.player.health=80;f.seed('current',other);f.seed('revision',3);
 await assert.rejects(store.assertUnchanged(),{name:'SaveConflictError'});
 await assert.rejects(store.save(first),{name:'SaveConflictError'});
 assert.deepEqual(f.raw('current'),other);assert.equal(f.raw('revision'),3);
});
test('uninspected session and newly inserted legacy records fail closed',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),first=newGame([30,0,30]);
 await assert.rejects(store.assertUnchanged(),/Save must be inspected/);
 const inspected=store.inspect();f.succeed(f.requests[0]);assert.equal((await inspected).exists,false);
 await store.assertUnchanged();
 f.seed('current',first);await assert.rejects(store.assertUnchanged(),{name:'SaveConflictError'});assert.deepEqual(f.raw('current'),first);
});

test('raw legacy mutations with equal sparse keys but different array shape are distinct revisions',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB});
 f.seed('current',{invalidLegacy:new Array(1)});f.seed('previous',newGame([30,0,30]));f.seed('revision',2);
 const inspected=store.inspect();f.succeed(f.requests[0]);assert.equal((await inspected).recovered,true);
 f.seed('current',{invalidLegacy:new Array(2)});
 await assert.rejects(store.assertUnchanged(),{name:'SaveConflictError'});
 assert.equal(f.raw('revision'),2);
});

test('an exhausted but valid revision stays readable and cannot be overwritten',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),s=newGame([30,0,30]);
 f.seed('current',s);f.seed('revision',Number.MAX_SAFE_INTEGER);
 const task=store.inspect();f.succeed(f.requests[0]);assert.deepEqual((await task).state,s);
 await store.assertUnchanged();
 await assert.rejects(store.save(s),/revision exhausted/);
 assert.deepEqual(f.raw('current'),s);assert.equal(f.raw('revision'),Number.MAX_SAFE_INTEGER);
});

test('empty slot tombstone still requires a current observation before writes',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),state=newGame([30,0,30]);
 f.seed('revision',7);
 await assert.rejects(store.clear(),/inspected before clearing/);
 const write=store.save(state);f.succeed(f.requests[0]);await assert.rejects(write,{name:'SaveConflictError'});
 assert.equal(f.raw('revision'),7);assert.equal(f.raw('current'),undefined);
 await store.inspect();assert.equal(await store.save(state),true);
 assert.equal(f.raw('revision'),8);
});

test('corrupt backup does not prevent a valid current save or get silently rewritten on read',async()=>{
 const f=fakeIndexedDB(),store=createSaveStore({indexedDB:f.indexedDB}),state=newGame([30,0,30]),bad={version:99};
 f.seed('current',state);f.seed('previous',bad);f.seed('revision',6);
 const reading=store.inspect();f.succeed(f.requests[0]);const result=await reading;
 assert.deepEqual(result.state,state);assert.equal(result.recovered,false);
 assert.deepEqual(f.raw('previous'),bad);assert.equal(f.raw('revision'),6);
});
