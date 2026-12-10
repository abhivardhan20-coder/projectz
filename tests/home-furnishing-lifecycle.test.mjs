import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createFurnishingScope} from '../game/src/world/furnishing-ownership.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const sofa='LR_Sofa_3Seat_LOD0';
function makeSite(){const group=new T.Group();group.userData.houseModel={recipe:{rooms:[{id:'F0_LIVING',label:'Living',floor:0,bounds:[0,8,0,8]}],surfaces:[{id:'F0',y:.3}]},interactions:new Map()};let disposed=0;return {id:'A01',group,collision:()=>[],dispose(){disposed++;group.clear();},get disposed(){return disposed;}};}
function nativeSofa({failDispose=false}={}){const geometry=new T.BoxGeometry(1.8,.8,.8),material=new T.MeshBasicMaterial(),root=new T.Mesh(geometry,material);let disposals=0;return {root,get disposals(){return disposals;},dispose(){disposals++;geometry.dispose();material.dispose();if(failDispose)throw Error('injected native disposal failure');}};}
test('furnishing scope releases detached candidates once and rolls back all remaining leases after failure',()=>{
 const scope=createFurnishingScope(),events=[];const root={removeFromParent(){events.push('detach');}};
 const skip=scope.own(root,()=>events.push('skip'));skip();skip();
 scope.own(root,()=>events.push('first'));scope.own(root,()=>{events.push('last');throw Error('injected failure');});
 assert.throws(()=>scope.close(),AggregateError);scope.close();assert.deepEqual(events,['detach','skip','detach','last','detach','first']);
});
test('placement failure after attaching a native root rolls back ownership and allows retry',async()=>{
 const reset=installCanvasDouble(),site=makeSite(),asset=nativeSofa(),f=createHomeFurnisher({entries:new Map([[sofa,{}]]),acquire:async()=>asset});const add=site.group.add.bind(site.group);
 site.group.add=o=>{add(o);throw Error('injected placement failure');};
 try{await assert.rejects(f.furnish(site),/injected placement failure/);assert.equal(asset.disposals,1);assert.equal(site.group.children.length,0);assert.deepEqual(f.stats(),{sites:0,objects:0});assert.deepEqual(site.collision(),[]);assert.equal(site.furnishings,undefined);}
 finally{await f.dispose();reset();}
});
test('concurrent furnishing of the same site cannot acquire duplicate models',async()=>{
 const reset=installCanvasDouble(),site=makeSite(),asset=nativeSofa(),gate=deferred();let calls=0;
 const f=createHomeFurnisher({entries:new Map([[sofa,{}]]),acquire:()=>{calls++;return gate.promise;}});
 site.group.add=()=>{throw Error('injected placement failure');};
 try{const first=assert.rejects(f.furnish(site),/injected placement failure/);await assert.rejects(f.furnish(site),/Duplicate furnishings/);assert.equal(calls,1);gate.resolve(asset);await first;assert.equal(asset.disposals,1);assert.equal(f.stats().sites,0);}
 finally{await f.dispose();reset();}
});
test('failed furniture disposal still retires remaining fixtures and the native house shell',async()=>{
 const reset=installCanvasDouble(),site=makeSite(),asset=nativeSofa({failDispose:true}),f=createHomeFurnisher({entries:new Map([[sofa,{}]]),acquire:async()=>asset});
 try{const result=await f.furnish(site);assert.ok(result.placed.some(p=>p.asset===sofa));assert.ok(result.placed.length>1);assert.throws(()=>site.dispose(),AggregateError);site.dispose();assert.equal(asset.disposals,1);assert.equal(site.disposed,1);assert.equal(site.group.children.length,0);assert.equal(f.stats().sites,0);}
 finally{await f.dispose();reset();}
});
