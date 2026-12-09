/* Deterministic regional wildlife behavior. No geometry, rendering or network dependency.
 * R04 crocodiles occupy the eastern estuary only. State is saved in world.actors.
 * The attack has an explicit warning phase and one hit window per attempt. */
import {shorelineAt,heightAt} from '../world/civil-mesh.mjs';
import {damage} from './survival-state.mjs';
export const habitats=Object.freeze([64,150,244].map((z,i)=>Object.freeze({id:'I:crocodile:'+i,z})));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const validNumber=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
export const actorModes=Object.freeze(['rest','patrol','alert','approach','bite','retreat']);
export function validateCrocodile(a,h){
 return !!a&&a.version===1&&validNumber(a.x,270,297)&&validNumber(a.z,h.z-24,h.z+24)&&validNumber(a.heading,-Math.PI,Math.PI)&&validNumber(a.phase,0,1e7)&&actorModes.includes(a.mode)&&validNumber(a.elapsed,0,1e6)&&validNumber(a.cooldown,0,20)&&typeof a.hit==='boolean';
}
export function ensureCrocodile(state,h){
 const a=state.world.actors[h.id];
 if(validateCrocodile(a,h))return a;
 return state.world.actors[h.id]={version:1,x:shorelineAt(h.z)+3.8,z:h.z,heading:Math.PI/2,phase:.6+h.z*.03,mode:'rest',elapsed:0,cooldown:0,hit:false};
}
export function isHabitat(x,z,h){
 return Number.isFinite(x+z)&&z>=h.z-24&&z<=h.z+24&&x>=Math.max(270,shorelineAt(z)-1.25)&&x<=297;
}
export function crocodileHeight(a,water){
 const q=water.sample(a.x,a.z),ground=heightAt(a.x,a.z);
 return q.wet&&q.depth>.42?Math.max(ground,q.meanSurface-.32):ground;
}
function setMode(a,mode){if(a.mode!==mode){a.mode=mode;a.elapsed=0;a.hit=false;}}
function follow(a,h,target,speed,dt){
 const dx=target[0]-a.x,dz=target[1]-a.z,dist=Math.hypot(dx,dz);if(dist<.02)return;
 const angle=Math.atan2(-dz,dx);a.heading=wrap(a.heading+clamp(wrap(angle-a.heading),-2.4*dt,2.4*dt));
 const step=Math.min(dist,speed*dt),z=clamp(a.z+dz/dist*step,h.z-24,h.z+24),x=clamp(a.x+dx/dist*step,Math.max(270,shorelineAt(z)-1.25),297);
 a.x=x;a.z=z;
}
export function advanceCrocodile(state,h,water,dt,{active=true,playerNoise=0}={}){
 if(!active||!water||!Number.isFinite(dt)||dt<=0||dt>.25)return null;
 const a=ensureCrocodile(state,h),p=state.player.position;
 a.phase=(a.phase+dt)%1e6;a.elapsed+=dt;a.cooldown=Math.max(0,a.cooldown-dt);
 const dist=Math.hypot(p[0]-a.x,p[2]-a.z),reachable=isHabitat(p[0],p[2],h)&&Math.abs(p[1]-crocodileHeight(a,water))<2.0&&state.player.health>0;
 const wet=water.sample(a.x,a.z).depth>.42;
 const detect=reachable&&dist<(playerNoise>.8?13:9.5);
 if(a.mode==='bite'){
  // Attack damage is a single, delayed event, not a continuous proximity penalty.
  if(!a.hit&&a.elapsed>=.85){
   a.hit=true;
   const nx=a.x+Math.cos(a.heading)*1.65,nz=a.z-Math.sin(a.heading)*1.65;
   if(reachable&&Math.hypot(p[0]-nx,p[2]-nz)<=1.35){damage(state,18,14);water.impulse?.(a.x,a.z,{radius:.55,strength:.35});}
  }
  if(a.elapsed>=1.5){setMode(a,'retreat');a.cooldown=3.0;}
 }else if(a.mode==='retreat'){
  follow(a,h,[shorelineAt(h.z)+5,h.z],wet?.85:.55,dt);if(a.elapsed>=2.1)setMode(a,'rest');
 }else if(a.mode==='alert'){
  const angle=Math.atan2(-(p[2]-a.z),p[0]-a.x);a.heading=wrap(a.heading+clamp(wrap(angle-a.heading),-3*dt,3*dt));
  if(!detect)setMode(a,'patrol');else if(a.elapsed>=1.25)setMode(a,'approach');
 }else if(a.mode==='approach'){
  if(!detect||dist>15)setMode(a,'retreat');
  else{
   const angle=Math.atan2(-(p[2]-a.z),p[0]-a.x);if(dist<=2.55&&Math.abs(wrap(angle-a.heading))<.58&&a.cooldown===0)setMode(a,'bite');
   else follow(a,h,[p[0],p[2]],wet?1.85:1.25,dt);
  }
 }else if(detect&&a.cooldown===0)setMode(a,'alert');
 else if(a.mode==='rest'){
  if(a.elapsed>=5.5)setMode(a,'patrol');
 }else if(a.mode==='patrol'){
  const z=h.z+Math.sin(a.phase*.095)*16,x=shorelineAt(z)+3.6+Math.sin(a.phase*.17)*2.3;
  follow(a,h,[x,z],wet?.7:.48,dt);if(a.elapsed>=19)setMode(a,'rest');
 }
 return a;
}
export function crocodilePose(a,wet){
 const clip=a.mode==='bite'?12:a.mode==='alert'?2:['patrol','approach','retreat'].includes(a.mode)?wet?8:6:a.mode==='rest'?1:0;
 const duration=[6,4,2.7,5.8,2.5,5,1.65,.92,2.4,2.15,3.6,1.1,1.5][clip];
 return {clip,time:clip===12?Math.min(duration,a.elapsed):a.phase%duration};
}
