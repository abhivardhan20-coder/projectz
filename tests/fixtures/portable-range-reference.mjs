/* Frozen pre-optimization occlusion reference from main 98b3371.
 * Tests and reproducible component benchmarks only. */
import * as T from '../../game/src/vendor/three.mjs';
import {collisionShape} from '../../game/src/player/navigation.mjs';
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
function toOriented(v,c){const x=v[0]-c.center[0],z=v[2]-c.center[2],co=Math.cos(c.yaw),si=Math.sin(c.yaw);return new T.Vector3(co*x-si*z,v[1]-c.center[1],si*x+co*z);}
function rayBox(origin,dir,c,limit){
 const a=toOriented(origin,c),co=Math.cos(c.yaw),si=Math.sin(c.yaw),b=new T.Vector3(co*dir[0]-si*dir[2],dir[1],si*dir[0]+co*dir[2]);
 let lo=0,hi=limit;
 for(let i=0;i<3;i++){const x=a.getComponent(i),d=b.getComponent(i),h=c.half[i];
  if(Math.abs(d)<1e-9){if(Math.abs(x)>h)return limit;continue;}
  let p=(-h-x)/d,q=(h-x)/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(hi<lo)return limit;
 }
 return lo;
}
/* Collision-aware conservative cone/radial clipping. Stops the entire light
 * at the nearest sampled blocker; deliberately errs toward less illumination.
 * This is not a replacement for per-pixel shadow maps. */
export function clipPortableRange(world,position,forward,range,angle){
 if(!world||range<=0)return 0;let limit=range;const origin=position.toArray(),rays=[];
 if(forward){
  const f=forward.clone().normalize(),u=new T.Vector3().crossVectors(f,Math.abs(f.y)>.95?right:up).normalize(),v=new T.Vector3().crossVectors(f,u).normalize(),a=Math.tan(T.MathUtils.degToRad(Math.min(150,angle)/2));
  rays.push(f);for(let i=0;i<8;i++){const t=i*Math.PI/4;rays.push(f.clone().addScaledVector(u,a*Math.cos(t)).addScaledVector(v,a*Math.sin(t)).normalize());}
 }
 for(const site of world.stream.activeBuildings()){
  if(site.bounds.distanceToPoint(position)>range)continue;
  const local=site.worldToLocal(origin),dirs=rays.map(d=>{const p=site.worldToLocal(position.clone().add(d).toArray());return p.map((n,i)=>n-local[i]);});
  for(const raw of site.collision()){
   if(!raw||raw.blocksMovement===false)continue;const c=collisionShape(raw);if(!c||!c.half.every(n=>Number.isFinite(n)&&n>0))continue;
   const q=toOriented(local,c),near=Math.hypot(...c.half.map((h,i)=>Math.max(0,Math.abs(q.getComponent(i))-h)));
   if(near>=limit)continue;
   if(!forward){limit=Math.min(limit,near);continue;}
   for(const d of dirs){const hit=rayBox(local,d,c,limit);if(hit<limit)limit=hit;}
  }
 }
 return Math.max(0,limit<range?limit-.015:range);
}
