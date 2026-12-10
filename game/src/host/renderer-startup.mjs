/* One WebGL2 context at a time. New canvases isolate failed context attempts. */
export const contextProfiles=Object.freeze([
 Object.freeze({powerPreference:'high-performance',antialias:true}),
 Object.freeze({powerPreference:'high-performance',antialias:false}),
 Object.freeze({powerPreference:'low-power',antialias:true}),
 Object.freeze({powerPreference:'low-power',antialias:false}),
 Object.freeze({powerPreference:'default',antialias:false})
]);
const release=gl=>{try{gl?.getExtension?.('WEBGL_lose_context')?.loseContext();}catch{}};
export function selectGameRenderer(original,{makeWebGL,makeCompatibility,forceCompatibility=false,createCanvas=()=>original.cloneNode(false)}={}){
 const attempts=[];
 if(!forceCompatibility)for(const profile of contextProfiles){
  const canvas=createCanvas();let gl=null;
  try{
   gl=canvas.getContext('webgl2',{alpha:false,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false,...profile});
   if(!gl||gl.isContextLost?.())throw Error('WebGL2 context unavailable');
   const renderer=makeWebGL({canvas,context:gl,alpha:false,...profile});
   return {canvas,renderer,mode:'webgl2',attempts};
  }catch(error){attempts.push({profile:profile.powerPreference,message:String(error?.message??error)});release(gl);}
 }
 const canvas=createCanvas();
 try{
  const renderer=makeCompatibility(canvas);
  return {canvas,renderer,mode:'compatibility-2d',attempts};
 }catch(error){
  throw Error('Graphics unavailable: this browser could not initialize WebGL2 or Canvas 2D. Enable graphics acceleration in your browser settings, restart the browser, or try another browser. ('+String(error?.message??error)+')');
 }
}
