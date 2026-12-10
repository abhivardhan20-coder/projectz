import test from 'node:test';import assert from 'node:assert/strict';
import {createSaveStore} from '../game/src/persistence/save-store.mjs';
import {newGame} from '../game/src/gameplay/survival-state.mjs';
function fakeIndexedDB(){
 const requests=[],databases=[];let saved,failOpen=null,failWrite=false;
 const indexedDB={open(){if(failOpen){const e=failOpen;failOpen=null;throw e;}const request={};requests.push(request);return request;}};
 function succeed(request){
  const db={closed:0,transactions:0,objectStoreNames:{contains:()=>true},close(){this.closed++;},transaction(_name,mode){assert.equal(this.closed,0);this.transactions++;const tx={error:null,abort(){queueMicrotask(()=>this.onabort?.());}};
   const issue=(operation,value)=>{const req={};queueMicrotask(()=>{if(mode==='readwrite'&&failWrite){failWrite=false;tx.error=Error('injected commit failure');tx.onabort?.();return;}
    if(operation==='put')saved=structuredClone(value);else if(operation==='delete')saved=undefined;else req.result=structuredClone(saved);req.onsuccess?.();tx.oncomplete?.();});return req;};
   tx.objectStore=()=>({put:v=>issue('put',v),get:()=>issue('get'),delete:()=>issue('delete')});return tx;}};
  databases.push(db);request.result=db;request.onsuccess();return db;
 }
 return {indexedDB,requests,databases,succeed,throwNextOpen(error){failOpen=error;},abortNextWrite(){failWrite=true;}};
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
