/* Deterministic survival clock replay; no browser, loot RNG, fighting or human-playtest claims. */
import {newGame,tickSurvival,recipes} from '../../game/src/gameplay/survival-state.mjs';
import {VITAL_TUNING} from '../../game/src/gameplay/player-vitals.mjs';
const dt=1/60,states=['idle','walk','rest','sprint-when-eligible'];
const report=states.map(mode=>{
 const s=newGame([64.5,6.43,75]),p=s.player,start=s.world.time,marked={};
 let atOneDay=null;
 for(let step=1;step<=6000*60&&p.health>0;step++){
  const moving=mode==='walk'||mode==='sprint-when-eligible';
  tickSurvival(s,dt,{moving,sprinting:mode==='sprint-when-eligible'&&p.stamina>VITAL_TUNING.sprintMinimum,resting:mode==='rest'});
  for(const field of ['hunger','thirst','fatigue','health']){
   const condition=field==='fatigue'?p[field]>=80:p[field]<=20;
   if(condition&&!Object.hasOwn(marked,field))marked[field]=+(step*dt).toFixed(3);
  }
  if(!atOneDay&&s.world.time-start>=86400-1e-5)atOneDay=Object.fromEntries(['health','hunger','thirst','stamina','fatigue'].map(k=>[k,+p[k].toFixed(3)]));
  if(p.health===0)marked.death=+(step*dt).toFixed(3);
 }
 return {mode,atOneDay,qaThresholdsReachedAtSimulationSeconds:marked};
});
console.log(JSON.stringify({method:'60 Hz authoritative ticks on v1 New Game; constant controlled activity; no consumption/loot; QA 20/80 crossings are not tuned game thresholds',recipes,report},null,2));
