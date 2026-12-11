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
 const lost=event=>{if(!isCurrent()||event.target!==canvas)return;event.preventDefault();onLost();};
 const restored=event=>{if(isCurrent()&&event.target===canvas)onRestored();};
 canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
 return ()=>{canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);};
}
