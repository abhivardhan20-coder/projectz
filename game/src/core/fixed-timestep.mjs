/* One monotonic clock for the host. Input sampling, drawing and persistence
 * remain callers; there is no timer or requestAnimationFrame here. */
export function createFixedTimestep({hz=60,maxSteps=6}={}){
 if(!Number.isFinite(hz)||hz<=0||!Number.isSafeInteger(maxSteps)||maxSteps<1)throw Error('Invalid fixed-step policy');
 const step=1/hz,limit=step*maxSteps;
 let previous=null,remainder=0,dropped=0;
 function reset(now=null){previous=Number.isFinite(now)?now:null;remainder=0;}
 function advance(now,update,eligible=()=>true){
  if(!Number.isFinite(now)||previous!==null&&now<previous)return {elapsed:0,steps:0};
  const raw=previous===null?0:(now-previous)/1000;previous=now;
  const elapsed=Math.min(limit,raw);dropped+=raw-elapsed;remainder+=elapsed;
  let steps=0;
  for(;steps<maxSteps&&remainder>=step-1e-9&&eligible();steps++){
   update(step);remainder=Math.max(0,remainder-step);
  }
  return {elapsed,steps};
 }
 return {step,reset,advance,get remainder(){return remainder;},get droppedSeconds(){return dropped;}};
}
