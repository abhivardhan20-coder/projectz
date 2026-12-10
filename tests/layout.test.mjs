import test from 'node:test';import assert from 'node:assert/strict';import * as W from '../game/src/world/layout.mjs';import {ChunkStream} from '../game/src/core/chunk-stream.mjs';
test('reconciled visual layout has nine districts, fourteen sites and connected roads',()=>{const v=W.validateLayout();assert.deepEqual(v.errors,[]);assert.equal(v.districts,9);assert.equal(v.sites,14);assert.deepEqual(v.worldMetres,[300,300]);assert.equal(W.sites.filter(s=>s.id.startsWith('A')).length,6);assert.equal(W.sites.find(s=>s.id==='B02').storeys,4);assert.equal(W.roads.length,17);assert.equal(W.roadSection.total,12.5);});
test('coordinate transforms and deterministic ownership',()=>{assert.deepEqual(W.logicalToWorld(0,0,0),[0,0,0]);assert.deepEqual(W.logicalToWorld(100,100,8),[300,8,300]);assert.deepEqual(W.worldToLogical(...W.logicalToWorld(21,25,3)),[21,25,3]);assert.equal(W.cellAt(100,2),null);assert.equal(W.cellAt(0,0),'0:0');for(const s of W.sites){assert.ok(W.queryCell(W.ownerOf(s.id)).includes(s));assert.ok(W.cellsFor(s.bounds).length>0);}assert.equal(W.fitSite('A01',[100,3,100]).fits,false);assert.equal(W.fitSite('B01',[32,12,16]).fits,true);});
test('shared flat foundations and west-to-east elevation',()=>{for(const s of W.sites){const [a,b,c,d]=s.bounds;for(const [x,z] of [[a,b],[a,d],[c,b],[c,d]])assert.equal(W.grade(x,z),W.grade(...s.center));}assert.equal(W.grade(0,0),8);assert.equal(W.grade(99,0),0);});
test('bounded chunk construction, cache reuse, eviction, and no duplicate loads',async()=>{const loaded=[],unloaded=[];const stream=new ChunkStream({maxNew:1,cacheLimit:1,load:async id=>{loaded.push(id);return {id}},unload:async id=>unloaded.push(id)});assert.deepEqual((await stream.update(['a','b'])).active,['a']);assert.deepEqual((await stream.update(['a','b'])).active,['a','b']);await stream.update(['b']);await stream.update(['a']);assert.deepEqual(loaded,['a','b']);await stream.update(['c']);assert.equal(unloaded.length,1);await stream.close();assert.equal(unloaded.length,3);});

test('the indexed parcel roster matches the original overlap query for every cell',()=>{
 for(let z=0;z<W.size;z+=W.chunkSize)for(let x=0;x<W.size;x+=W.chunkSize){
  const id=W.cellAt(x,z),want=W.sites.filter(s=>W.cellsFor(s.bounds).includes(id)),got=W.queryCell(id);
  assert.deepEqual(got,want,id);assert.equal(W.queryCell(id),got);
  assert.ok(Object.isFrozen(got));assert.ok(got.every(s=>Object.isFrozen(s.bounds)));
 }
 assert.deepEqual(W.queryCell('9:10'),[]);assert.deepEqual(W.queryCell(null),[]);
 assert.throws(()=>W.queryCell(W.ownerOf('A01')).pop(),TypeError);
});
