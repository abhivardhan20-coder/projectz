/* One WebGL2 context at a time. New canvases isolate failed context attempts. */
export const contextProfiles=Object.freeze([
 Object.freeze({powerPreference:'high-performance',antialias:true}),
 Object.freeze({powerPreference:'high-performance',antialias:false}),
 Object.freeze({powerPreference:'low-power',antialias:true}),
 Object.freeze({powerPreference:'low-power',antialias:false}),
 Object.freeze({powerPreference:'default',antialias:false})
]);
const release=gl=>{try{gl?.getExtension?.('WEBGL_lose_context')?.loseContext();}catch{}};
export function selectGameRenderer(original,{makeWebGL,lowMemory=false,validate=()=>{},createCanvas=()=>original.cloneNode(false)}={}){
 const attempts=[];
 // A cloned canvas retains the old drawing buffer dimensions. Never create
 // a second context with a large inherited framebuffer. On recovery and
 // large viewports, prefer non-multisampled contexts.
 const profiles=lowMemory?contextProfiles.filter(p=>!p.antialias):contextProfiles;
 const fresh=()=>{const canvas=createCanvas();canvas.width=canvas.height=1;return canvas;};
 for(const profile of profiles){
  const canvas=fresh();let gl=null;
  try{
   gl=canvas.getContext('webgl2',{alpha:false,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false,...profile});
   if(!gl||gl.isContextLost?.())throw Error('WebGL2 context unavailable');
   const renderer=makeWebGL({canvas,context:gl,alpha:false,...profile});
   try{validate(renderer);}catch(error){renderer.dispose?.();throw error;}
   return {canvas,renderer,mode:'webgl2',attempts};
  }catch(error){attempts.push({profile:profile.powerPreference,message:String(error?.message??error)});release(gl);}
 }
 const error=Error('3D graphics unavailable. Native 1080p WebGL2 is required. Enable browser graphics acceleration or retry 3D graphics. Your saved game is unchanged.');error.attempts=attempts;throw error;
}

// Three.js owns restoration of its GPU resources on the original canvas.
// Ignore events from retired canvases; preventDefault permits browser recovery.
export function watchWebGLRecovery(canvas,{isCurrent,onLost,onRestored}){
 const lost=event=>{if(!isCurrent()||event.target!==canvas)return;event.preventDefault();onLost(event.statusMessage??'');};
 const restored=event=>{if(isCurrent()&&event.target===canvas)onRestored();};
 canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
 return ()=>{canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);};
}

/* A live framebuffer fault has no browser restore event. Repair immediately.
 * A real loss gets a native restoration window before one replacement.
 * Cooldown prevents a GPU-reset allocation loop. */
export function createGraphicsRecoveryPolicy({now=()=>performance.now(),restoreWait=15000,replacementCooldown=60000}={}){
 if(!Number.isFinite(restoreWait)||restoreWait<0||!Number.isFinite(replacementCooldown)||replacementCooldown<restoreWait)throw Error('Invalid graphics recovery bounds');
 let incident=null,nextReplacement=-Infinity,incidents=0,repairs=0,replacements=0,last=null;
 function begin(kind,lost=false,reason=''){
  if(incident)return false;
  const at=now();incident={kind,lossAt:lost?at:null,wasLost:lost,observedLost:lost,repairTried:false,replacementTried:false};incidents++;last={kind,outcome:'pending',...(reason?{reason:String(reason).slice(0,300)}:{})};return true;
 }
 function take({lost,blocked=false}={}){
  if(!incident||blocked)return null;
  const at=now();
  if(lost&&!incident.observedLost){incident.lossAt=at;incident.wasLost=true;incident.repairTried=false;}
  incident.observedLost=!!lost;
  if(!lost&&!incident.repairTried){incident.repairTried=true;repairs++;return 'repair';}
  if(!incident.replacementTried&&at>=nextReplacement&&(!lost||at-incident.lossAt>=restoreWait)){
   incident.replacementTried=true;replacements++;nextReplacement=at+replacementCooldown;return 'replace';
  }
  return null;
 }
 function waiting(lost){return !!(incident&&lost&&!incident.replacementTried&&now()<incident.lossAt+restoreWait);}
 function exhausted(lost){return !!(incident&&incident.replacementTried);}
 function cooldownRemaining(){return Math.max(0,nextReplacement-now());}
 function recordFailure(action,error){if(!incident||!last)return;last.failure={action,message:String(error?.message??error).slice(0,300),...(Array.isArray(error?.attempts)?{attempts:error.attempts.map(a=>({profile:String(a.profile),message:String(a.message).slice(0,180)}))}:{})};}
 function failureMessage(){const failure=last?.failure;return failure?'Reason: '+failure.message+(failure.attempts?.length?' ('+failure.attempts.map(a=>a.profile+': '+a.message).join('; ')+')':'')+'.':'';}
 function complete(action){if(incident)last={...last,outcome:action};incident=null;}
 function clear(){incident=null;}
 return {begin,take,waiting,exhausted,cooldownRemaining,recordFailure,failureMessage,complete,clear,get wasLost(){return incident?.wasLost??false;},stats:()=>({incidents,repairs,replacements,last:last?structuredClone(last):null})};
}
