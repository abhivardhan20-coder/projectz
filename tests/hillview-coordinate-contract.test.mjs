import test from 'node:test';
import assert from 'node:assert/strict';
import {logicalToWorld,worldToLogical,cellAt,ownerOf,sites,scale} from '../game/src/world/layout.mjs';
import {nearbyCells} from '../game/src/world/world-stream.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('corner vertices, half-open cell edges and height round trip are distinct contracts',()=>{
 for(const [x,z] of [[0,0],[100,0],[0,100],[100,100],[21.5,25],[99.5,99.5]]){
  const p=logicalToWorld(x,z,6.25);assert.deepEqual(p,[x*3,6.25,z*3]);assert.deepEqual(worldToLogical(...p),[x,z,6.25]);
 }
 assert.equal(cellAt(100,30),null);assert.equal(cellAt(30,100),null);assert.equal(cellAt(-1e-7,0),null);
 assert.equal(cellAt(9.999999,9.999999),'0:0');assert.equal(cellAt(10,10),'1:1');assert.equal(cellAt(99.999,99.999),'9:9');
 assert.deepEqual(nearbyCells(30,30,0),['1:1']);assert.throws(()=>nearbyCells(300,300,0),/outside/);
 assert.throws(()=>logicalToWorld(NaN,0),/Nonfinite/);assert.throws(()=>worldToLogical(0,0,Infinity),/Nonfinite/);
 for(const s of sites)assert.equal(nearbyCells(s.center[0]*scale,s.center[1]*scale,0)[0],ownerOf(s.id));
});
test('native facing transforms round-trip a rotated apartment and opposed house without changing scale',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});
 try{for(const id of ['A04','B01','B02']){
  const a=lib.instantiate(id);try{
   const local=[1.25,.3,-2.7],p=a.localToWorld(local),back=a.worldToLocal(p);
   assert.ok(back.every((v,i)=>Math.abs(v-local[i])<1e-8));
   const q=a.localToWorld([2.25,.3,-2.7]);assert.ok(Math.abs(Math.hypot(q[0]-p[0],q[2]-p[2])-1)<1e-8);
  }finally{a.dispose();}
 }}finally{lib.dispose();reset();}
});
