/* Deterministic regional wildlife behavior. No geometry, rendering or network dependency.
 * R04 crocodiles occupy the eastern estuary only. State is saved in world.actors.
 * The attack has an explicit warning phase and one hit window per attempt. */
import {shorelineAt,heightAt,surfaceAt} from '../world/civil-mesh.mjs';
import {damage} from './player-vitals.mjs';
export const habitats=Object.freeze([64,150,244].map((z,i)=>Object.freeze({id:'I:crocodile:'+i,z})));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const validNumber=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
export const actorModes=Object.freeze(['rest','patrol','alert','approach','bite','retreat']);
export function validateCrocodile(a,h){
 return !!a&&a.version===1&&isHabitat(a.x,a.z,h)&&validNumber(a.z,h.z-24,h.z+24)&&validNumber(a.heading,-Math.PI,Math.PI)&&validNumber(a.phase,0,1e7)&&actorModes.includes(a.mode)&&validNumber(a.elapsed,0,1e6)&&validNumber(a.cooldown,0,20)&&typeof a.hit==='boolean';
}
export function readCrocodile(state,h){
 const ledger=state.world.actors;if(!Object.hasOwn(ledger,h.id))return null;
 const a=ledger[h.id];return validateCrocodile(a,h)?a:null;
}
export function ensureCrocodile(state,h){
 if(Object.hasOwn(state.world.actors,h.id)){
  const a=readCrocodile(state,h);
  if(!a)throw Error('Invalid estuary actor '+h.id);
  return a;
 }
 return state.world.actors[h.id]={version:1,x:shorelineAt(h.z)+3.8,z:h.z,heading:Math.PI/2,phase:.6+h.z*.03,mode:'rest',elapsed:0,cooldown:0,hit:false};
}
export function isHabitat(x,z,h){
 return Number.isFinite(x+z)&&z>=h.z-24&&z<=h.z+24&&x>=Math.max(270,shorelineAt(z)-3.0)&&x<=297;
}
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function crocodileWater(x,z,water){
 const q=water.sample(x,z),ground=heightAt(x,z),depth=q.wet&&q.bodyId==='I:estuary'?q.depth:0,swim=smooth(.27,.57,depth);
 return {ground,depth,swim,y:Math.max(ground,ground*(1-swim)+(q.meanSurface-.32)*swim)};
}
export function crocodileHeight(a,water){return crocodileWater(a.x,a.z,water).y;}
export function crocodileSupport(a,water){
 const c=crocodileWater(a.x,a.z,water),co=Math.cos(a.heading),si=Math.sin(a.heading),f=crocodileWater(a.x+co*1.5,a.z-si*1.5,water),r=crocodileWater(a.x-co*1.9,a.z+si*1.9,water);
 const pitch=clamp(Math.atan2(f.y-r.y,3.4),-.22,.22);
 // Keep the long body above both bank samples; the source's foot and
 // tail motions remain intact. Water-supported bodies stay near horizontal.
 const bank=1-c.swim,y=Math.max(c.y,f.y-Math.sin(pitch)*1.5,r.y+Math.sin(pitch)*1.9);
 return {y:c.y+(y-c.y)*bank,pitch:pitch*bank,swim:c.swim,depth:c.depth};
}
export function canTraverseCrocodile(x,z,heading,h,water){
 if(!isHabitat(x,z,h))return false;
 const co=Math.cos(heading),si=Math.sin(heading),pts=[[-2.65,0],[-1.4,0],[0,0],[1.75,0],[0,.57],[0,-.57]],samples=[];
 for(const [u,v] of pts){const px=x+co*u+si*v,pz=z-si*u+co*v;
  if(px<270||px>299.8||pz<h.z-27||pz>h.z+27||px<shorelineAt(pz)-5.7||['asphalt','sidewalk','verge'].includes(surfaceAt(px,pz)))return false;
  const q=crocodileWater(px,pz,water);if(!Number.isFinite(q.y))return false;samples.push(q);
 }
 // Reject steep unsupported transitions, not ordinary sloping mud.
 return Math.abs(samples[0].y-samples[3].y)/4.4<=.32&&Math.abs(samples[4].y-samples[5].y)/1.14<=.32;
}
function setMode(a,mode){if(a.mode!==mode){a.mode=mode;a.elapsed=0;a.hit=false;}}
function follow(a,h,target,speed,dt,water){
 const dx=target[0]-a.x,dz=target[1]-a.z,dist=Math.hypot(dx,dz);if(dist<.02)return false;
 const angle=Math.atan2(-dz,dx),heading=wrap(a.heading+clamp(wrap(angle-a.heading),-2.4*dt,2.4*dt));
 const step=Math.min(dist,speed*dt)*Math.max(0,Math.cos(wrap(angle-heading))),z=clamp(a.z-Math.sin(heading)*step,h.z-24,h.z+24),x=clamp(a.x+Math.cos(heading)*step,Math.max(270,shorelineAt(z)-3),297);
 if(canTraverseCrocodile(x,z,heading,h,water)){a.heading=heading;a.x=x;a.z=z;return true;}
 if(canTraverseCrocodile(a.x,a.z,heading,h,water))a.heading=heading;
 return false;
}
export function advanceCrocodile(state,h,water,dt,{active=true,playerNoise=0}={}){
 if(!active||!water||!Number.isFinite(dt)||dt<=0||dt>.25)return null;
 const a=ensureCrocodile(state,h),p=state.player.position;
 a.phase=(a.phase+dt)%1e6;a.elapsed+=dt;a.cooldown=Math.max(0,a.cooldown-dt);
 const dist=Math.hypot(p[0]-a.x,p[2]-a.z),reachable=isHabitat(p[0],p[2],h)&&Math.abs(p[1]-crocodileHeight(a,water))<2.0&&state.player.health>0;
 const wet=crocodileWater(a.x,a.z,water).swim>.5;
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
  follow(a,h,[shorelineAt(h.z)+5,h.z],wet?.85:.55,dt,water);if(a.elapsed>=2.1)setMode(a,'rest');
 }else if(a.mode==='alert'){
  const angle=Math.atan2(-(p[2]-a.z),p[0]-a.x);a.heading=wrap(a.heading+clamp(wrap(angle-a.heading),-3*dt,3*dt));
  if(!detect)setMode(a,'patrol');else if(a.elapsed>=1.25)setMode(a,'approach');
 }else if(a.mode==='approach'){
  if(!detect||dist>15)setMode(a,'retreat');
  else{
   const angle=Math.atan2(-(p[2]-a.z),p[0]-a.x);if(dist<=2.55&&Math.abs(wrap(angle-a.heading))<.58&&a.cooldown===0)setMode(a,'bite');
   else follow(a,h,[p[0],p[2]],wet?1.85:1.25,dt,water);
  }
 }else if(detect&&a.cooldown===0)setMode(a,'alert');
 else if(a.mode==='rest'){
  if(a.elapsed>=5.5)setMode(a,'patrol');
 }else if(a.mode==='patrol'){
  const z=h.z+Math.sin(a.phase*.095)*16,x=shorelineAt(z)+3.0+Math.sin(a.phase*.17)*5.1;
  follow(a,h,[x,z],wet?.7:.48,dt,water);if(a.elapsed>=19)setMode(a,'rest');
 }
 return a;
}
export function crocodilePose(a,wet){
 const clip=a.mode==='bite'?12:a.mode==='alert'?2:['patrol','approach','retreat'].includes(a.mode)?wet?8:6:a.mode==='rest'?1:0;
 const duration=[6,4,2.7,5.8,2.5,5,1.65,.92,2.4,2.15,3.6,1.1,1.5][clip];
 return {clip,time:clip===12?Math.min(duration,a.elapsed):a.phase%duration};
}

export function validateCrocodileLedger(s){for(const [id,a] of Object.entries(s.world.actors)){if(!id.startsWith('I:crocodile:'))continue;const h=habitats.find(h=>h.id===id);if(!h||!validateCrocodile(a,h))throw Error('Invalid estuary actor '+id);}}
