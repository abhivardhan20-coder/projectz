import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test('concurrent wave shutdown waits for pending module import and prevents late construction',async()=>{
 const gate=deferred();let builds=0;const lib=createWaveLibrary({loadModule:()=>gate.promise});
 const pending=assert.rejects(lib.create('woodland-r03','tree'),/closed/);
 const closing=lib.close();assert.equal(lib.close(),closing);let finished=false;closing.then(()=>finished=true);await Promise.resolve();assert.equal(finished,false);
 gate.resolve({models:[{id:'tree'}],createBlueprintWoodlandTree(){builds++;}});await pending;await closing;assert.equal(builds,0);
});
test('failed module loads can be retried and successful imports are shared',async()=>{
 let calls=0,released=0;const module={models:[{id:'tree'}],createBlueprintWoodlandTree(){return {group:new T.Group(),dispose(){released++;}};}};
 const lib=createWaveLibrary({loadModule:async()=>{if(++calls===1)throw Error('temporary failure');return module;}});
 await assert.rejects(lib.create('woodland-r03','tree'),/temporary failure/);
 const [a,b]=await Promise.all([lib.create('woodland-r03','tree'),lib.create('woodland-r03','tree')]);assert.equal(calls,2);assert.notEqual(a.group,b.group);await lib.close();assert.equal(released,2);
});
test('wave shutdown attempts every instance and pool disposer after failures',async()=>{
 const events=[];let serial=0;class Pool{create(){const id=++serial;return {group:new T.Group(),dispose(){events.push(id);if(id===1)throw Error('instance failure');}};}dispose(){events.push('pool');}}
 const lib=createWaveLibrary({loadModule:async()=>({models:[{id:'plant'}],Runtime:{PlantLibrary:Pool}})});
 await lib.create('shrubs-r02','plant');await lib.create('shrubs-r02','plant');const close=lib.close();assert.equal(lib.close(),close);await assert.rejects(close,AggregateError);assert.deepEqual(events,[1,2,'pool']);
});
