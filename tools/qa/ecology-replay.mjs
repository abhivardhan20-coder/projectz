/* A controlled simulation-only replay; this is not a rendered or human gameplay session. */
import assert from 'node:assert/strict';
import {newGame,validateSave} from '../../game/src/gameplay/survival-state.mjs';
import {HEN_IDS,HEN_GROUND,stepHens} from '../../game/src/gameplay/hen-state.mjs';
import {habitats,advanceCrocodile} from '../../game/src/gameplay/estuary-wildlife.mjs';
import {createWaterSystem} from '../../game/src/systems/water/water-system.mjs';
import {worldTimeAt,weatherAt} from '../../game/src/systems/environment/weather.mjs';
const state=newGame([235,4,150]),dt=.1,worldStep=4.8,initial=state.world.time,water=createWaterSystem({quality:'low'});
const snapshots=[];
const sample=(_id,a,m)=>({start:[a.x,.19,a.z],end:[a.x,HEN_GROUND+m.groundOffset,a.z]});
try{
 for(let i=1;i<=36000;i++){
  // Explicit harness input clock; no actual gameplay actions or rendered visits.
  state.world.time=initial+i*worldStep;
  stepHens(state,dt,{sample});
  for(const h of habitats)advanceCrocodile(state,h,water,dt);
  if(i%9000===0){
   const snap=validateSave(state);
   const clock=worldTimeAt(snap.world.time);
   const w=weatherAt(clock.seconds);
   const modeIds=Object.entries(snap.world.actors).map(([id,v])=>[id,v.mode]);
   assert.equal(modeIds.length,HEN_IDS.length+habitats.length);
   snapshots.push({step:i,time:clock,weather:{rain:w.rain,windSpeed:w.windSpeed},modes:Object.fromEntries(modeIds),eggEvents:Object.values(snap.world.henEvents).filter(e=>e.kind==='egg').length});
  }
 }
 assert.equal(new Set(snapshots.flatMap(s=>Object.keys(s.modes))).size,8);
 console.log(JSON.stringify({scope:'controlled unrendered local replay, not unloaded progression or a live Hillview tour',steps:36000,stepSeconds:dt,harnessGameSecondsPerStep:worldStep,snapshots},null,2));
}finally{water.dispose();}
