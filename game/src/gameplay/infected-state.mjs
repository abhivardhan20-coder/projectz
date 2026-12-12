import {hasRepairTool} from './workshop-state.mjs';
/* Lightweight native infected gameplay, independent of model construction.
 * The roads are authored Hillview positions, not a second navigation world. */
import {heightAt,surfaceAt} from '../world/civil-mesh.mjs';
import {movePlayer,collisionShape,boxBatch} from '../player/navigation.mjs';
import {cellAt,scale,roads,roadNodes} from '../world/layout.mjs';
import {damage} from './player-vitals.mjs';
// Stable ID order and legacy saved anchors. Spawn axes come from the same
// layout as the rendered and physical roads, not a second placement dataset.
const legacyAnchors=[[154,125],[34.5,182],[154,216],[262.5,111],[262.5,220],[154,268],[100,27],[210,27],
 [85,100.5],[116,100.5],[34.5,75],[154,73],[154,156],[115,159],[202,159],[227,159],[84,247.5],[201,247.5],[248,247.5],[34.5,222],[262.5,60],[52,27],[123,27],[240,27]];
export const infectedSites=Object.freeze(legacyAnchors.map(([lx,lz],i)=>{
 const x=lx===154?roadNodes.MID[0]*scale:lx===34.5?roadNodes.WM[0]*scale:lx===262.5?roadNodes.EM[0]*scale:lx;
 const z=lz===27?roadNodes.NT[1]*scale:lz===159?roadNodes.MID[1]*scale:lz===247.5?roadNodes.ST[1]*scale:lz===100.5?roadNodes.WR[1]*scale:lz;
 return Object.freeze({id:'infected:'+i,x,z,variant:i<8?i%3:i%6});
}));
const roadAxes=roads.map(({from,to})=>{
 const [x,z]=from.map(v=>v*scale),[X,Z]=to.map(v=>v*scale),dx=X-x,dz=Z-z,l=Math.hypot(dx,dz);
 return {x,z,ux:dx/l,uz:dz/l,l};
});
function nearestPatrolRoad(site){
 let best,min=Infinity;
 for(const r of roadAxes){
  const t=Math.max(0,Math.min(r.l,(site.x-r.x)*r.ux+(site.z-r.z)*r.uz));
  const d=Math.hypot(site.x-r.x-t*r.ux,site.z-r.z-t*r.uz);
  if(d<min){min=d;best={...r,t};}
 }
 return best;
}
const canonicalPatrolRoads=new Map(infectedSites.map(site=>[site,nearestPatrolRoad(site)]));
export function patrolTarget(site,phase){
 const r=canonicalPatrolRoads.get(site)??nearestPatrolRoad(site);
 const along=Math.max(1,Math.min(r.l-1,r.t+Math.sin(phase*.19+site.variant*.7)*6)),side=Math.cos(phase*.23+site.variant)*.65;
 const x=r.x+along*r.ux-side*r.uz,z=r.z+along*r.uz+side*r.ux;
 return [x,heightAt(x,z),z];
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
function legacyAnchorDistance(position,site){
 const legacy=legacyAnchors[Number(site.id?.split(':')[1])];
 return legacy?Math.hypot(position[0]-legacy[0],position[2]-legacy[1]):Infinity;
}
const transitions=Object.freeze({
 idle:Object.freeze(['walk','chase','investigate','search','strike','stagger','dead']),
 walk:Object.freeze(['idle','chase','investigate','search','strike','stagger','dead']),
 chase:Object.freeze(['idle','walk','investigate','search','strike','stagger','dead']),
 investigate:Object.freeze(['idle','walk','chase','search','strike','stagger','dead']),
 search:Object.freeze(['idle','walk','chase','investigate','strike','stagger','dead']),
 strike:Object.freeze(['idle','stagger','dead']),
 stagger:Object.freeze(['idle','dead']),
 dead:Object.freeze([])
});
export const infectedTransitionAllowed=(from,to)=>Object.hasOwn(transitions,from)&&(from===to||transitions[from].includes(to));
export const infectedDefeated=a=>a.health<=0||a.mode==='dead';
const memoryTime=Object.freeze({sight:4,noise:2});
function validMemory(value,site){
 if(value===undefined)return true;
 return !!(value&&Object.hasOwn(memoryTime,value.kind)
  &&Number.isFinite(value.remaining)&&value.remaining>0&&value.remaining<=memoryTime[value.kind]
  &&Array.isArray(value.position)&&value.position.length===3&&value.position.every(Number.isFinite)
  &&distance(value.position,[site.x,0,site.z])<=24);
}
export function validInfected(a,site){return !!(a?.version===1&&Array.isArray(a.position)&&a.position.length===3&&a.position.every(Number.isFinite)&&(distance(a.position,[site.x,0,site.z])<=25||legacyAnchorDistance(a.position,site)<=25)&&Number.isFinite(a.health)&&a.health>=0&&a.health<=100&&Number.isFinite(a.yaw)&&Number.isFinite(a.elapsed)&&a.elapsed>=0&&Number.isFinite(a.phase)&&Number.isFinite(a.cooldown)&&a.cooldown>=0&&typeof a.hit==='boolean'&&Object.hasOwn(transitions,a.mode)&&validMemory(a.memory,site));}
export function validateInfectedLedger(state){
 for(const [id,a] of Object.entries(state.world.actors)){
  if(!id.startsWith('infected:'))continue;
  const site=infectedSites.find(s=>s.id===id);
  if(!site||!validInfected(a,site))throw Error('Invalid infected actor '+id);
 }
}
export function ensureInfected(state,site){
 const a=state.world.actors[site.id];
 if(validInfected(a,site))return a;
 if(Object.hasOwn(state.world.actors,site.id))throw Error('Invalid infected actor '+site.id);
 return state.world.actors[site.id]={version:1,position:[site.x,heightAt(site.x,site.z),site.z],yaw:0,health:100,mode:'idle',elapsed:0,phase:site.variant*.41,cooldown:0,hit:false};
}
export const infectedLocalBudget=Object.freeze({mountWithin:23,retireAt:31,maxLocal:4,stepSeconds:.1});
export function nearbyInfected(state,{limit=infectedLocalBudget.maxLocal}={}){
 const position=state.player.position,near=[];
 for(const site of infectedSites){
  const actor=ensureInfected(state,site),d=distance(position,actor.position);
  if(d<infectedLocalBudget.retireAt)near.push({site,actor,d});
 }
 near.sort((a,b)=>a.d-b.d||a.site.id.localeCompare(b.site.id,'en'));
 return near.slice(0,limit);
}
// Segment against an authored oriented box in the site's local space.
// A continuous slab test prevents thin doors or walls slipping between sample points.
function intersectsBox(from,to,shape){
 const [cx,cy,cz]=shape.center,[hx,hy,hz]=shape.half,co=Math.cos(shape.yaw),si=Math.sin(shape.yaw);
 const convert=p=>{const x=p[0]-cx,z=p[2]-cz;return [co*x-si*z,p[1]-cy,si*x+co*z];};
 const a=convert(from),b=convert(to),half=[hx+.035,hy+.035,hz+.035];let lo=0,hi=1;
 for(let i=0;i<3;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(Math.abs(a[i])>half[i])return false;continue;}let u=(-half[i]-a[i])/d,v=(half[i]-a[i])/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return false;}
 return hi>1e-5&&lo<1-1e-5;
}
export function clearSight(world,from,to){
 if(!Array.isArray(from)||!Array.isArray(to)||from.length!==3||to.length!==3||!from.every(Number.isFinite)||!to.every(Number.isFinite))return false;
 if(Math.abs(from[1]-to[1])>1.1)return false;
 const a=[from[0],from[1]+.85,from[2]],b=[to[0],to[1]+.85,to[2]],d=distance(from,to);
 for(const site of world.stream.activeBuildings()){
  const box=site.bounds;if(!box||Math.max(a[0],b[0])<box.min.x-.1||Math.min(a[0],b[0])>box.max.x+.1||Math.max(a[2],b[2])<box.min.z-.1||Math.min(a[2],b[2])>box.max.z+.1)continue;
  const p=site.worldToLocal(a),q=site.worldToLocal(b);
  const candidates=site.collision(),hit=boxBatch(candidates,p,q);
  if(hit===true)return false;
  if(hit===false)continue;
  for(const c of candidates){if(c.walkable||c.blocksMovement===false)continue;const shape=collisionShape(c);if(shape&&intersectsBox(p,q,shape))return false;}
 }
 // Environmental obstacles are not in building collision arrays. Sample them
 // with a short interval, and never see through terrain cells that are not ready.
 const steps=Math.max(1,Math.ceil(d/.10));
 for(let i=0;i<=steps;i++){const t=i/steps,p=a.map((v,j)=>v+(b[j]-v)*t),id=cellAt(p[0]/scale,p[2]/scale);if(!id||!world.stream.canEnterCell(id))return false;if(world.obstructs?.(p,{radius:.06,height:.12,from:null}))return false;}
 return true;
}
export function infectedMovementNoise(before,after,{crouched=false,sprinting=false}={}){
 if(crouched||![before,after].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||distance(before,after)<=1e-5)return null;
 return {kind:'locomotion',position:after.slice(),intensity:sprinting?1.2:.6};
}
// Provisional gameplay bands retain the existing 7/11/16 metre limits.
// Cross-floor, out-of-habitat and blocked signals do not produce target coordinates.
export function perceiveInfected(world,actor,site,position,noise=0){
 const none={seen:false,heard:false,position:null};
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return none;
 const within=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[1]-actor.position[1])<1.1&&distance(p,[site.x,0,site.z])<24;
 const d=distance(actor.position,position),dx=position[0]-actor.position[0],dz=position[2]-actor.position[2];
 const forward=dx*Math.sin(actor.yaw)+dz*Math.cos(actor.yaw);
 const candidate=within(position)&&d<7&&(d<.01||forward>=0);
 const event=typeof noise==='number'?{position,intensity:noise}:noise?.kind==='locomotion'?noise:null;
 const intensity=event?.intensity,origin=event?.position;
 const audible=Number.isFinite(intensity)&&intensity>.1&&within(origin)&&distance(actor.position,origin)<(intensity>1?16:11);
 const seen=candidate&&clearSight(world,actor.position,position);
 const heard=audible&&(candidate&&origin.every((v,i)=>v===position[i])?seen:clearSight(world,actor.position,origin));
 return seen||heard?{seen,heard,position:(seen?position:origin).slice()}:none;
}
export const INFECTED_STRIKE_TIMING=Object.freeze({impact:.62,end:1.15,recovery:1.25});
function mode(a,next){if(a.mode!==next&&infectedTransitionAllowed(a.mode,next)){a.mode=next;a.elapsed=0;a.hit=false;}}
const infectedCollider=Object.freeze({radius:.28,height:1.68});
export function resolveInfectedAdvance(world,position,site,target,maxStep){
 const d=distance(position,target);
 if(!Number.isFinite(maxStep)||maxStep<=0||maxStep>.5||!Number.isFinite(d)||d<.15||Math.abs(position[1]-target[1])>1.1)return position;
 const x=target[0]-position[0],z=target[2]-position[2],step=Math.min(maxStep,d);
 // First the normal shared movement/slide; only if it can't advance, test
 // two conservative local offsets. No new graph, teleports, or stale paths.
 const side=site.variant%2?1:-1;
 for(const offset of [0,side*Math.PI/4,-side*Math.PI/4]){
  const co=Math.cos(offset),si=Math.sin(offset);
  const q=movePlayer(world,position,(co*x-si*z)/d*step,(si*x+co*z)/d*step,infectedCollider);
  if(distance(q,[site.x,0,site.z])<=24&&surfaceAt(q[0],q[2])!=='estuary-bed'&&distance(q,target)<d-.002)return q;
 }
 return position;
}
function walk(world,a,site,target,speed,dt){
 const p=a.position,dx=target[0]-p[0],dz=target[2]-p[2];
 if(Math.hypot(dx,dz)<.15)return false;
 const q=resolveInfectedAdvance(world,p,site,target,speed*dt);
 if(q===p)return false;
 const desired=Math.atan2(q[0]-p[0],q[2]-p[2]);a.yaw=angle(a.yaw+clamp(angle(desired-a.yaw),-4*dt,4*dt));
 a.position=q;return true;
}
export function stepInfected(state,world,site,dt,{noise=0,canStrike=true}={}){
 if(!Number.isFinite(dt)||dt<=0||dt>.25)return null;
 const a=ensureInfected(state,site),p=state.player.position;
 if(infectedDefeated(a)){mode(a,'dead');delete a.memory;return a;}
 const previousElapsed=a.elapsed;
 a.elapsed+=dt;a.phase=(a.phase+dt)%10000;a.cooldown=Math.max(0,a.cooldown-dt);
 if(a.memory){a.memory.remaining-=dt;if(a.memory.remaining<=1e-9)delete a.memory;}
 const d=distance(a.position,p),perception=state.player.health>0?perceiveInfected(world,a,site,p,noise):null,seen=perception?.seen;
 if(seen||(perception?.heard&&a.memory?.kind!=='sight')){
  const kind=seen?'sight':'noise';a.memory={kind,position:perception.position,remaining:memoryTime[kind]};
 }
 if(a.mode==='strike'){
  if(!a.hit&&a.elapsed>=INFECTED_STRIKE_TIMING.impact){
   a.hit=true;
   // A saved action already past its active edge may finish recovery but cannot
   // land a late hit. Ordinary ticks commit only on the authoritative crossing.
   if(canStrike&&previousElapsed<INFECTED_STRIKE_TIMING.impact&&d<1.65&&Math.abs(p[1]-a.position[1])<.9&&(perception?.seen||clearSight(world,a.position,p))&&state.player.health>0)damage(state,12,8);
  }
  if(a.elapsed>=INFECTED_STRIKE_TIMING.end){a.cooldown=INFECTED_STRIKE_TIMING.recovery;mode(a,'idle');}
 }else if(a.mode==='stagger'){if(a.elapsed>=.55)mode(a,'idle');}
 else if(seen){
  const target=perception.position,targetYaw=Math.atan2(target[0]-a.position[0],target[2]-a.position[2]);a.yaw=angle(a.yaw+clamp(angle(targetYaw-a.yaw),-4*dt,4*dt));
  if(canStrike&&d<1.30&&a.cooldown===0&&Math.abs(angle(targetYaw-a.yaw))<.7)mode(a,'strike');
  else if(d>1.25){mode(a,'chase');walk(world,a,site,target,1.65,dt);}
  else mode(a,'idle');
 }else if(a.memory){
  const goal=a.memory.position;
  if(distance(a.position,goal)>=.35&&walk(world,a,site,goal,1.05,dt))mode(a,'investigate');
  else{mode(a,'search');a.yaw=angle(a.yaw+(site.variant%2?1:-1)*dt);}
 }else if(['chase','walk','investigate','search'].includes(a.mode)||a.elapsed>=4){
  mode(a,'walk');const target=patrolTarget(site,a.phase);
  walk(world,a,site,target,.59+site.variant*.045,dt);
  if(a.elapsed>=10)mode(a,'idle');
 }
 return a;
}
// Single transient input slot. The host owns cancellation and consumption.
export function createMeleeIntent(){
 let pending=false;
 return {
  request(){if(pending)return false;pending=true;return true;},
  take(){const accepted=pending;pending=false;return accepted;},
  clear(){pending=false;}
 };
}
export function melee(state,world,actors){
 const p=state.player;if(p.health<=0||p.stamina<9||(p.meleeCooldown??0)>0)return {hit:false,reason:'Not ready'};
 const direction=[-Math.sin(p.yaw),-Math.cos(p.yaw)],tool=hasRepairTool(p.inventory),reach=tool?1.95:1.55;
 let best=null;for(const a of actors){if(infectedDefeated(a))continue;const dx=a.position[0]-p.position[0],dz=a.position[2]-p.position[2],d=Math.hypot(dx,dz);if(d>reach||d<.01||(dx*direction[0]+dz*direction[1])/d<.55||Math.abs(a.position[1]-p.position[1])>.9||!clearSight(world,p.position,a.position))continue;if(!best||d<best.d)best={a,d};}
 p.stamina=clamp(p.stamina-9,0,100);p.meleeCooldown=tool?.85:.7;
 if(!best)return {hit:false,reason:'Miss'};
 best.a.health=Math.max(0,best.a.health-(tool?46:26));mode(best.a,best.a.health?'stagger':'dead');best.a.cooldown=1.3;if(!best.a.health)delete best.a.memory;
 return {hit:true,reason:best.a.health?'Infected staggered':'Infected down',health:best.a.health};
}
export function tickMelee(state,dt){const p=state.player;if(p.meleeCooldown!==undefined)p.meleeCooldown=Math.max(0,p.meleeCooldown-dt);}
