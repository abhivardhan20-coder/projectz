/* Deterministic test of the current resource floor, not an ordinary playthrough. */
import {newGame,consume,tickSurvival,validateSave} from '../../game/src/gameplay/survival-state.mjs';
const DAY=86400, dt=1/60, rows=[];
for(const mode of ['idle','rest']){
 let state=newGame([64.5,6.43,78.83]);
 const start=state.world.time,used=[],snapshots=[];
 let checkpoint=1,steps=0;
 while(state.player.health>0&&state.world.time-start<7*DAY){
  const p=state.player;
  for(const [v,item] of [['thirst','water'],['hunger','beans']])if(p[v]<=50&&consume(state,item))used.push({item,day:+((state.world.time-start)/DAY).toFixed(4)});
  tickSurvival(state,dt,{resting:mode==='rest'});steps++;
  if(state.world.time-start>=DAY*checkpoint-1e-5){
   state=validateSave(state);
   snapshots.push({day:checkpoint,health:+state.player.health.toFixed(3),items:state.player.inventory});checkpoint++;
  }
 }
 rows.push({mode,steps,days:+((state.world.time-start)/DAY).toFixed(4),health:state.player.health,used,snapshots});
}
console.log(JSON.stringify({method:'60 Hz canonical New Game; only starter inventory; use existing servings at 50; saves isolated; no environmental threats, loot or replenishment',targetDays:7,rows},null,2));
