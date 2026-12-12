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

/* Native WebGL2 submission backpressure. Poll fences without waiting on the
 * driver. Simulation is independent; a busy GPU skips presentation only.
 * A sync API fault on a live context falls back to conservative pacing,
 * not a false context-loss incident. */
export function createGpuSubmissionGate(gl,{limit=2,fallbackInterval=1000/30}={}){
 if(!Number.isInteger(limit)||limit<1||limit>4||!Number.isFinite(fallbackInterval)||fallbackInterval<=0)throw Error('Invalid GPU queue budget');
 const pending=[];let peak=0,completed=0,blocked=0,consecutive=0,lastSubmit=-Infinity,fallback=null;
 function reset(){for(const f of pending)try{gl.deleteSync(f);}catch{}pending.length=0;consecutive=0;lastSubmit=-Infinity;}
 function degrade(reason){reset();fallback=reason;}
 function ready(now){
  if(gl.isContextLost())return false;
  if(fallback){const ok=now-lastSubmit>=fallbackInterval;if(!ok){blocked++;consecutive++;}else consecutive=0;return ok;}
  try{
   while(pending.length){
    const status=gl.clientWaitSync(pending[0],0,0);
    if(status===gl.TIMEOUT_EXPIRED)break;
    if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED){degrade('GPU fence poll unavailable');return false;}
    gl.deleteSync(pending.shift());completed++;
   }
  }catch(error){degrade('GPU fence poll failed: '+String(error?.message??error));return false;}
  const ok=pending.length<limit;
  if(ok)consecutive=0;else{blocked++;consecutive++;}
  return ok;
 }
 function submitted(now){
  if(gl.isContextLost()){reset();return false;}
  lastSubmit=now;
  if(fallback)return true;
  // All runtime frame submissions pass through ready(). The first verified
  // frame and explicit QA captures are outside normal gameplay pacing.
  if(pending.length>=limit)throw Error('GPU submission limit exceeded');
  try{
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!fence){degrade('GPU fence allocation unavailable');lastSubmit=now;return true;}
   pending.push(fence);peak=Math.max(peak,pending.length);gl.flush();
  }catch(error){degrade('GPU fence creation failed: '+String(error?.message??error));lastSubmit=now;}
  return true;
 }
 return {ready,submitted,reset,get consecutiveBlocked(){return consecutive;},stats:()=>({pending:pending.length,limit,peak,completed,blocked,fallback})};
}
