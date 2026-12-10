import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createHostYield} from '../game/src/core/host-yield.mjs';
import {createTerrainDressing,dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const makeTile=()=>({id:'0:3',group:new T.Group()});
function suspendedFrames(){
 const ready=deferred(),frames=new Map();let serial=0;
 const yieldTask=createHostYield({requestFrame(fn){const id=serial++;frames.set(id,fn);ready.resolve();return id;},cancelFrame:id=>frames.delete(id)});
 return {ready:ready.promise,frames,yieldTask};
}
test('terrain eviction retires a pending paint without building an abandoned cell', {timeout:5000}, async()=>{
 const s=suspendedFrames(),tile=makeTile();let builds=0,closes=0;
 const dressing=createTerrainDressing({interactive:false,library:{async create(){builds++;throw Error('Unexpected asset build');},async close(){closes++;}},yieldTask:s.yieldTask,paintBetweenAssets:true});
 try{
  assert.ok(dressingPlan(tile.id).length>0);dressing.register(tile);dressing.tick([tile],.016);await s.ready;
  const late=[...s.frames.values()][0],idle=dressing.whenIdle();dressing.remove(tile.id);await idle;assert.equal(s.frames.size,0);late();assert.equal(builds,0);assert.equal(dressing.count(),0);
 }finally{await dressing.close();}
 assert.equal(closes,1);assert.equal(tile.group.children.length,0);
});
test('terrain shutdown completes even if a browser frame is suspended indefinitely', {timeout:5000}, async()=>{
 const s=suspendedFrames(),tile=makeTile();let closes=0;
 const dressing=createTerrainDressing({interactive:false,library:{async create(){throw Error('Unexpected asset build');},async close(){closes++;}},yieldTask:s.yieldTask,paintBetweenAssets:true});
 dressing.register(tile);dressing.tick([tile],.016);await s.ready;const closing=dressing.close();assert.equal(dressing.close(),closing);await closing;assert.equal(s.frames.size,0);assert.equal(closes,1);assert.equal(dressing.count(),0);
});
test('shutdown waits for an already-running native factory and disposes its late result', {timeout:5000}, async()=>{
 const entered=deferred(),result=deferred(),tile=makeTile(),events=[],group=new T.Group();
 const dressing=createTerrainDressing({interactive:false,paintBetweenAssets:false,library:{async create(){entered.resolve();return result.promise;},async close(){events.push('close');}}});
 dressing.register(tile);dressing.tick([tile],.016);await entered.promise;
 const closing=dressing.close();let finished=false;void closing.then(()=>finished=true);await Promise.resolve();assert.equal(finished,false);
 result.resolve({group,blocks:[],dispose(){events.push('dispose');group.removeFromParent();}});await closing;
 assert.deepEqual(events,['dispose','close']);assert.equal(tile.group.children.length,0);assert.equal(dressing.count(),0);
});
