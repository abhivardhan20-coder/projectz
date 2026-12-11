/* Render-only interpolation and texture sampling policy. No simulation writes. */
import * as T from '../vendor/three.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
export const mixAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function createCameraPresentation(){
 let previous=null,eye=null,ready=false;
 function reset(position,eyeHeight=1.62){previous=[...position];eye=position[1]+eyeHeight;ready=true;}
 function beforeStep(position){previous=[...position];}
 function sample(position,eyeHeight,fraction,dt,reducedMotion=false){
  if(!ready||!previous||Math.hypot(...position.map((v,i)=>v-previous[i]))>2)reset(position,eyeHeight);
  const t=clamp(fraction,0,1),p=position.map((v,i)=>mix(previous[i],v,t)),target=p[1]+eyeHeight;
  // Short vertical-only damping for curbs, stairs and crouch. Horizontal
  // position is interpolated exactly; mouse orientation is never delayed.
  if(reducedMotion||Math.abs(target-eye)>1.3)eye=target;else eye=mix(eye,target,1-Math.exp(-22*clamp(dt,0,.1)));
  return [p[0],eye,p[2]];
 }
 return {reset,beforeStep,sample};
}
export function createSamplingPolicy(renderer){
 const gl=renderer.getContext?.(),aa=!!gl?.getContextAttributes?.()?.antialias;
 const samples=gl?.getParameter?.(gl.SAMPLES)??0,coverage=aa&&samples>0;
 const max=Math.max(1,Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()??1));
 const materials=new WeakSet(),textures=new WeakSet();let filtered=0,cutouts=0;
 const mip=new Set([T.NearestMipmapNearestFilter,T.NearestMipmapLinearFilter,T.LinearMipmapNearestFilter,T.LinearMipmapLinearFilter]);
 function tune(root){
  root.traverse(o=>{
   if(!o.isMesh)return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!mat||materials.has(mat))continue;materials.add(mat);
    if(coverage&&mat.alphaTest>0&&!mat.transparent){if(!mat.alphaToCoverage){mat.alphaToCoverage=true;mat.needsUpdate=true;}cutouts++;}
    for(const key of ['map','normalMap','roughnessMap','aoMap','bumpMap','alphaMap']){
     const t=mat[key];if(!t?.isTexture||textures.has(t))continue;textures.add(t);
     // Do not touch data/interaction textures, nearest-neighbor atlases
     // without mipmaps, or render targets.
     if(!t.generateMipmaps||!mip.has(t.minFilter)||t.isRenderTargetTexture)continue;
     const anisotropy=Math.max(t.anisotropy, max);
     if(t.minFilter!==T.LinearMipmapLinearFilter||t.magFilter!==T.LinearFilter||t.anisotropy!==anisotropy){t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=anisotropy;t.needsUpdate=true;}filtered++;
    }
   }
  });
 }
 return {tune,stats:()=>({antialias:aa,samples,alphaCoverage:coverage,anisotropy:max,filtered,cutouts})};
}
