/* Presentation budget only: never skip simulation because a frame is capped. */
export function createFramePolicy({pausedIntervalMs=250}={}){
 if(!Number.isFinite(pausedIntervalMs)||pausedIntervalMs<=0)throw Error('Invalid paused render interval');
 let nextPaused=-Infinity,submissions=0,pausedSubmissions=0,skipped=0;
 function invalidate(){nextPaused=-Infinity;}
 function reset(){invalidate();submissions=pausedSubmissions=skipped=0;}
 function shouldRender(now,paused,hidden=false){
  if(hidden){invalidate();skipped++;return false;}
  if(!paused){invalidate();submissions++;return true;}
  if(now<nextPaused){skipped++;return false;}
  nextPaused=now+pausedIntervalMs;submissions++;pausedSubmissions++;return true;
 }
 return {shouldRender,invalidate,reset,stats:()=>({submissions,pausedSubmissions,skipped,pausedIntervalMs})};
}
/* Every world presentation tick must see the current camera, adaptive quality
 * and daylight, even when optional environmental simulation is disabled. */
export function worldFrameEnvironment(weather,state,camera,detail,viewportHeight,daylight){
 return {...weather,camera,quality:detail,viewportHeight,daylight,power:state.world.power,worldTime:state.world.time,containers:state.world.containers,actorPosition:state.player.position};
}
