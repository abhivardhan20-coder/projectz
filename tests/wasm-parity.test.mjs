import test from 'node:test';
import assert from 'node:assert/strict';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {canOccupy,movePlayer} from '../game/src/player/navigation.mjs';
import {clearSight,stepInfected,infectedSites} from '../game/src/gameplay/infected-state.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {heightAt,makeCivilChunk,terrainHeightfield} from '../game/src/world/civil-mesh.mjs';
import {createFloodDomain} from '../game/src/systems/water/flood-domain.mjs';
import {acceleration as engine} from '../game/src/wasm/runtime.mjs';
import {enable,all,load} from '../tools/wasm/node-loader.mjs';

test.afterEach(()=>engine.dispose());

test('all 100 civil meshes and heightfields match bit for bit including boundaries',async()=>{
 const sample=()=>Array.from({length:100},(_,k)=>{
  const x=k%10,z=Math.floor(k/10);
  return [makeCivilChunk(x,z),terrainHeightfield(x,z),terrainHeightfield(x,z,1)];
 });
 const js=sample(),largest=terrainHeightfield(9,9,256);
 assert.ok(await enable());const before=engine.stats().calls;
 assert.deepEqual(sample(),js);assert.equal(engine.stats().calls-before,300);
 assert.deepEqual(terrainHeightfield(9,9,256),largest);
 assert.equal(engine.stats().state,'ready');
});

test('D01 candidate and exhaustive occupancy, sight, moving doors and evictions',async()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),site=lib.instantiate('D01');
 let ready=true;
 const world=active=>({stream:{activeBuildings:()=>[active],canEnterCell:()=>ready}});
 const full=world({...site,group:null}),indexed=world(site),g=site.group;
 const sample=w=>Array.from({length:192},(_,i)=>{
  const p=site.localToWorld([i%16*2-15,.158,Math.floor(i/16)*2-11]);
  return [canOccupy(w,p,{radius:i%2?.39:.23}),clearSight(w,p,[p[0]+3,p[1],p[2]+2])];
 });
 try{
  for(const phase of [0,.15,2]){
   if(phase===.15){
    assert.ok(g.setDoorState('MAIN_ENTRY','open'));
    assert.ok(g.retail.controls.find(c=>c.owner==='REF_01'&&c.key==='LEFT_DOOR').write(true));
   }
   if(phase)g.animate(phase);
   engine.dispose();const expected=sample(full);
   assert.ok(await enable());const before=engine.stats().calls;
   assert.deepEqual(sample(indexed),expected);
   assert.ok(engine.stats().calls>before);
   ready=false;assert.equal(canOccupy(indexed,site.localToWorld([0,.158,0])),false);ready=true;
  }
 }finally{site.dispose();lib.dispose();reset();}
});

test('fixed decision replay including Continue, strike damage and a mid-query trap',async()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z);
 const box={center:[site.x+4,y,site.z],size:[1,3,1],yaw:.41};
 const building={bounds:{min:{x:0,z:0},max:{x:300,z:300}},worldToLocal:p=>p,
  collision:()=>[box,{...box,walkable:true}],navigation:()=>({surfaces:[]})};
 const world={stream:{activeBuildings:()=>[building],canEnterCell:()=>true}};
 function replay(){
  let state=newGame([site.x,y,site.z+1]);const frames=[];
  for(let i=0;i<80;i++){
   state.player.position=movePlayer(world,state.player.position,i%2?.005:-.005,0);
   stepInfected(state,world,site,.1,{noise:.7});
   if(i===35)state=validateSave(JSON.parse(JSON.stringify(state)));
   frames.push(JSON.stringify(state));
  }
  assert.ok(state.player.health<100);
  return frames;
 }
 const expected=replay();
 await enable();assert.deepEqual(replay(),expected);
 await engine.start([]);assert.deepEqual(replay(),expected);
 await engine.start(all,{load:async()=>{throw Error('missing');}});assert.deepEqual(replay(),expected);
 await engine.start(all,{load:async signal=>{
  const api=await load(signal);let n=0;
  return {...api,execute(...args){if(++n===13)throw new WebAssembly.RuntimeError('trap');return api.execute(...args);}};
 }});
 assert.deepEqual(replay(),expected);assert.equal(engine.stats().state,'degraded');
});

test('rain, infiltration, drains, foundations, sediment and save restoration are exact',async()=>{
 const simulate=()=>{
  const d=createFloodDomain({id:'test',center:[0,0],terrain:x=>.001*x,foundation:x=>x>10,
   pervious:(x,z)=>z<0,drains:[[1,1]]});
  d.inject(0,0,4);
  for(let k=0;k<48;k++){
   d.step(1/60,k*5);
   if(k===16)d.restore(d.serialize());
   if(k===32)d.injectSediment(0,0,.3);
  }
  return [d.serialize(),d.metrics()];
 };
 const expected=simulate();await enable();const before=engine.stats().calls;
 assert.deepEqual(simulate(),expected);assert.equal(engine.stats().calls-before,33);
});
