/* Render-only interpolation and texture sampling policy. No simulation writes. */
import * as T from '../vendor/three.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
export const mixAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function createCameraPresentation(){
 const previous=[0,0,0];let eye=null,ready=false;
 function beforeStep([x,y,z]){previous[0]=x;previous[1]=y;previous[2]=z;}
 function reset(position,eyeHeight=1.62){beforeStep(position);eye=position[1]+eyeHeight;ready=true;}
 function sample(position,eyeHeight,fraction,dt,reducedMotion=false){
  const [x,y,z]=position;
  if(!ready||Math.hypot(x-previous[0],y-previous[1],z-previous[2])>2)reset(position,eyeHeight);
  const t=clamp(fraction,0,1),target=mix(previous[1],y,t)+eyeHeight;
  // Short vertical-only damping for curbs, stairs and crouch. Horizontal
  // position is interpolated exactly; mouse orientation is never delayed.
  if(reducedMotion||Math.abs(target-eye)>1.3)eye=target;else eye=mix(eye,target,1-Math.exp(-22*clamp(dt,0,.1)));
  return [mix(previous[0],x,t),eye,mix(previous[2],z,t)];
 }
 return {reset,beforeStep,sample};
}
export function createSamplingPolicy(renderer,{rebind=false}={}){
 const gl=renderer.getContext?.(),aa=!!gl?.getContextAttributes?.()?.antialias;
 const samples=gl?.getParameter?.(gl.SAMPLES)??0,coverage=aa&&samples>0;
 const hardwareMax=Math.max(1,renderer.capabilities?.getMaxAnisotropy?.()??1),max=Math.min(8,hardwareMax);
 const materials=new WeakSet(),textures=new WeakSet();let filtered=0,cutouts=0;
 const mip=new Set([T.NearestMipmapNearestFilter,T.NearestMipmapLinearFilter,T.LinearMipmapNearestFilter,T.LinearMipmapLinearFilter]);
 function tune(root){
  root.traverse(o=>{
   if(!o.isMesh)return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!mat||materials.has(mat))continue;materials.add(mat);
    if(mat.alphaTest>0&&!mat.transparent){if(coverage){if(!mat.alphaToCoverage){mat.alphaToCoverage=true;mat.needsUpdate=true;}cutouts++;}else if(rebind&&mat.alphaToCoverage){mat.alphaToCoverage=false;mat.needsUpdate=true;}}
    // Shader-only maps are borrowed from their owning libraries. Avoid
    // userData (serialized on clone) and leave interaction uniforms alone.
    for(const t of [mat.map,mat.normalMap,mat.roughnessMap,mat.aoMap,mat.bumpMap,mat.alphaMap,...(mat.hillviewSamplingMaps??[])]){
     if(!t?.isTexture||textures.has(t))continue;textures.add(t);
     // Do not touch data/interaction textures, nearest-neighbor atlases
     // without mipmaps, or render targets.
     if(!t.generateMipmaps||!mip.has(t.minFilter)||t.isRenderTargetTexture)continue;
     // Pavement covers the screen at grazing angles. Preserve its explicit
     // 16x target on supported contexts, including a fresh renderer after loss.
     const target=t.userData?.hillviewRoadSampling?Math.min(16,hardwareMax):max;
     const anisotropy=rebind?target:Math.min(hardwareMax,Math.max(t.anisotropy,target));
     if(t.minFilter!==T.LinearMipmapLinearFilter||t.magFilter!==T.LinearFilter||t.anisotropy!==anisotropy){t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=anisotropy;t.needsUpdate=true;}filtered++;
    }
   }
  });
 }
 return {tune,stats:()=>({antialias:aa,samples,alphaCoverage:coverage,anisotropy:max,filtered,cutouts})};
}
