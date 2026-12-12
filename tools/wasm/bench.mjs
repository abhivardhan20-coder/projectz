import {enable} from './node-loader.mjs';
import assert from 'node:assert/strict';
import {acceleration} from '../../game/src/wasm/runtime.mjs';
// Deterministic single-thread workloads. Times include input packing and validation.
import {installCanvasDouble} from '../../tests/fixtures/canvas-double.mjs';
import {makeSiteLibrary} from '../../game/src/world/native-sites.mjs';
import {canOccupy} from '../../game/src/player/navigation.mjs';
import {clearSight,nearbyInfected} from '../../game/src/gameplay/infected-state.mjs';
import {newGame} from '../../game/src/gameplay/survival-state.mjs';
import {stepHens} from '../../game/src/gameplay/hen-state.mjs';
import {makeCivilChunk,terrainHeightfield} from '../../game/src/world/civil-mesh.mjs';
import {createFloodDomain} from '../../game/src/systems/water/flood-domain.mjs';
import {stepPlantSpring} from '../../game/src/systems/vegetation/interactive-vegetation.mjs';
import {Vector3} from '../../game/src/vendor/three.mjs';
import {createFixedTimestep} from '../../game/src/core/fixed-timestep.mjs';
const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),site=lib.instantiate('D01');
const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
const probes=Array.from({length:128},(_,i)=>site.localToWorld([i%16*2-15,.158,Math.floor(i/16)*2-7]));
function workloads(){
 const state=newGame([154,0,125]),v=Array.from({length:4},()=>new Vector3()),clock=createFixedTimestep();
 const flood=createFloodDomain({id:'bench',center:[0,0],terrain:x=>.001*x});
 flood.inject(0,0,2);
 let now=0;
 return {
  occupancy:[512,i=>+canOccupy(world,probes[i%128])],
  sight:[128,i=>+clearSight(world,probes[i%128],probes[(i+2)%128])],
  roster:[512,()=>nearbyInfected(state).length],
  steps:[512,()=>clock.advance(now+=1000/60,()=>{}).steps],
  civil100:[100,i=>makeCivilChunk(i%10,Math.floor(i/10)).normal[1]],
  field32:[100,i=>terrainHeightfield(i%10,Math.floor(i/10)).values[34]],
  flood:[64,()=>{flood.step(1/60,60);return +flood.active;}],
  springs:[8192,()=>{stepPlantSpring('woodland',1/60,...v);return v[0].x;}],
  hens:[512,()=>{stepHens(state,1/60);return state.world.time;}]
 };
}
function run(){
 const results={};
 for(const [key,[n,fn]] of Object.entries(workloads())){
  let sum=0;const times=[];
  for(let pass=0;pass<15;pass++){
   const start=performance.now();
   for(let i=0;i<n;i++)sum+=fn(i);
   if(pass>=4)times.push((performance.now()-start)*1000/n);
  }
  times.sort((a,b)=>a-b);
  results[key]={us:times[5],p95:times[10],sum};
 }
 return results;
}
try{
 const js=run();
 assert.ok(await enable());
 const wasm=run();
 for(const key of Object.keys(js))assert.equal(js[key].sum,wasm[key].sum,key);
 assert.equal(acceleration.stats().state,'ready');
 console.log(JSON.stringify({node:process.version,colliders:site.collision().length,js,wasm,memory:acceleration.stats()}));
}
finally{site.dispose();lib.dispose();reset();}
