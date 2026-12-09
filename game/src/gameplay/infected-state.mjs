/* Lightweight native infected gameplay, independent of model construction.
 * The roads are authored Hillview positions, not a second navigation world. */
import {heightAt,surfaceAt} from '../world/civil-mesh.mjs';
import {canOccupy,movePlayer} from '../player/navigation.mjs';
import {damage} from './survival-state.mjs';
export const infectedSites=Object.freeze([[154,125],[34.5,182],[154,216],[262.5,111],[262.5,220],[154,268],[100,27],[210,27]].map(([x,z],i)=>Object.freeze({id:'infected:'+i,x,z,variant:i%3})));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
export function ensureInfected(state,site){
 const a=state.world.actors[site.id];
 if(a?.version===1&&Array.isArray(a.position)&&a.position.length===3&&a.position.every(Number.isFinite)&&distance(a.position,[site.x,0,site.z])<=25&&Number.isFinite(a.health)&&a.health>=0&&a.health<=100&&Number.isFinite(a.yaw)&&Number.isFinite(a.elapsed)&&a.elapsed>=0&&Number.isFinite(a.phase)&&Number.isFinite(a.cooldown)&&a.cooldown>=0&&typeof a.hit==='boolean'&&['idle','walk','chase','strike','stagger','dead'].includes(a.mode))return a;
 return state.world.actors[site.id]={version:1,position:[site.x,heightAt(site.x,site.z),site.z],yaw:0,health:100,mode:'idle',elapsed:0,phase:site.variant*.41,cooldown:0,hit:false};
}
export function clearSight(world,from,to){
 if(Math.abs(from[1]-to[1])>1.1)return false;
 const d=distance(from,to),steps=Math.max(1,Math.ceil(d/.25));
 for(let i=1;i<steps;i++){const t=i/steps,p=[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t+.72,from[2]+(to[2]-from[2])*t];if(!canOccupy(world,p,{radius:.06,height:.25}))return false;}
 return true;
}
function mode(a,next){if(a.mode!==next){a.mode=next;a.elapsed=0;a.hit=false;}}
function walk(world,a,site,target,speed,dt){
 const p=a.position,dx=target[0]-p[0],dz=target[2]-p[2],d=Math.hypot(dx,dz);
 if(d<.15)return false;
 const desired=Math.atan2(dx,dz);a.yaw=angle(a.yaw+clamp(angle(desired-a.yaw),-4*dt,4*dt));
 const step=Math.min(speed*dt,d),q=movePlayer(world,p,dx/d*step,dz/d*step,{radius:.28,height:1.68});
 if(distance(q,[site.x,0,site.z])>24||surfaceAt(q[0],q[2])==='estuary-bed')return false;
 a.position=q;return distance(p,q)>.002;
}
export function stepInfected(state,world,site,dt,{noise=0}={}){
 if(!Number.isFinite(dt)||dt<=0||dt>.25)return null;
 const a=ensureInfected(state,site),p=state.player.position;
 if(a.health<=0){mode(a,'dead');return a;}
 a.elapsed+=dt;a.phase=(a.phase+dt)%10000;a.cooldown=Math.max(0,a.cooldown-dt);
 const d=distance(a.position,p),seen=d<(noise>1?16:noise>.1?11:7)&&Math.abs(p[1]-a.position[1])<1.1&&distance(p,[site.x,0,site.z])<24&&clearSight(world,a.position,p);
 if(a.mode==='strike'){
  if(!a.hit&&a.elapsed>=.62){a.hit=true;if(d<1.65&&Math.abs(p[1]-a.position[1])<.9&&clearSight(world,a.position,p)&&state.player.health>0)damage(state,12,8);}
  if(a.elapsed>=1.15){a.cooldown=1.25;mode(a,'idle');}
 }else if(a.mode==='stagger'){if(a.elapsed>=.55)mode(a,'idle');}
 else if(seen&&state.player.health>0){
  const targetYaw=Math.atan2(p[0]-a.position[0],p[2]-a.position[2]);a.yaw=angle(a.yaw+clamp(angle(targetYaw-a.yaw),-4*dt,4*dt));
  if(d<1.30&&a.cooldown===0&&Math.abs(angle(targetYaw-a.yaw))<.7)mode(a,'strike');
  else if(d>1.25){mode(a,'chase');walk(world,a,site,p,1.65,dt);}
  else mode(a,'idle');
 }else if(a.mode==='chase'||a.mode==='walk'||a.elapsed>=4){
  mode(a,'walk');const z=site.z+Math.sin(a.phase*.19)*6,x=site.x+Math.cos(a.phase*.19)*.7;
  walk(world,a,site,[x,heightAt(x,z),z],.68,dt);
  if(a.elapsed>=10)mode(a,'idle');
 }
 return a;
}
export function melee(state,world,actors){
 const p=state.player;if(p.health<=0||p.stamina<9||(p.meleeCooldown??0)>0)return {hit:false,reason:'Not ready'};
 const direction=[-Math.sin(p.yaw),-Math.cos(p.yaw)],tool=(p.inventory.tool??0)>0,reach=tool?1.95:1.55;
 let best=null;for(const a of actors){if(a.health<=0)continue;const dx=a.position[0]-p.position[0],dz=a.position[2]-p.position[2],d=Math.hypot(dx,dz);if(d>reach||d<.01||(dx*direction[0]+dz*direction[1])/d<.55||Math.abs(a.position[1]-p[1])>.9||!clearSight(world,p,a.position))continue;if(!best||d<best.d)best={a,d};}
 p.stamina=clamp(p.stamina-9,0,100);p.meleeCooldown=tool?.85:.7;
 if(!best)return {hit:false,reason:'Miss'};
 best.a.health=Math.max(0,best.a.health-(tool?46:26));mode(best.a,best.a.health?'stagger':'dead');best.a.cooldown=1.3;
 return {hit:true,reason:best.a.health?'Infected staggered':'Infected down',health:best.a.health};
}
export function tickMelee(state,dt){const p=state.player;if(p.meleeCooldown!==undefined)p.meleeCooldown=Math.max(0,p.meleeCooldown-dt);}
