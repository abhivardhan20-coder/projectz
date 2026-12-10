/* Yield to the browser without leaving evicted cells waiting on a suspended
 * animation frame. False means the owning operation was cancelled. */
export function createHostYield({requestFrame=globalThis.requestAnimationFrame?.bind(globalThis),cancelFrame=globalThis.cancelAnimationFrame?.bind(globalThis),setTimer=globalThis.setTimeout.bind(globalThis),clearTimer=globalThis.clearTimeout.bind(globalThis)}={}){
 return function wait(signal,{afterPaint=false}={}){
  if(signal?.aborted)return Promise.resolve(false);
  return new Promise((resolve,reject)=>{
   let frame=null,timer=null,done=false;
   function finish(result,error){if(done)return;done=true;signal?.removeEventListener('abort',abort);if(frame!==null)cancelFrame?.(frame);if(timer!==null)clearTimer(timer);if(error)reject(error);else resolve(result);}
   function abort(){finish(false);}
   function schedule(){if(done)return;try{timer=setTimer(()=>{timer=null;finish(true);},0);}catch(error){finish(false,error);}}
   signal?.addEventListener('abort',abort,{once:true});
   if(afterPaint&&requestFrame){try{frame=requestFrame(()=>{frame=null;schedule();});}catch(error){finish(false,error);}}
   else schedule();
  });
 };
}
