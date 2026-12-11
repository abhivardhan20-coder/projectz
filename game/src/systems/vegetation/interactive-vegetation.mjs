import * as T from '../../vendor/three.mjs';
import {TrailField,woodlandShader,pineShader,springCoefficients} from './laboratory-kernels.mjs';
import {createBambooLeaves} from './bamboo-leaves.mjs';

const STEP=1/60, MAX_STEPS=6, FALLBACK_WIND=[.32,.18];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const keyMap=Object.freeze({'woodland-r03':'woodland','conifer-r02':'pine','bamboo-r01':'bamboo'});

// Adapt donor coefficients to a fixed step and reuse its scratch vector.
export function stepPlantSpring(kind,dt,push,velocity,target,acceleration){
 const [stiffness,damping]=springCoefficients[kind];
 if(kind==='bamboo')acceleration.copy(push).multiplyScalar(stiffness).addScaledVector(velocity,damping);
 else acceleration.copy(target).sub(push).multiplyScalar(stiffness).addScaledVector(velocity,damping);
 velocity.addScaledVector(acceleration,dt);push.addScaledVector(velocity,dt);
}
function setTreeShader(material,uniforms,shader,kind){
 material.onBeforeCompile = s => {
  Object.assign(s.uniforms,uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+shader)
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed='+ (kind==='pine'?'pineMove':'bendTree') +'(transformed);');
 };
 material.customProgramCacheKey=()=> 'hillview-interactive-'+kind+'-v1';
}
function installTreeShader(asset,kind,hit,push){
 const u={uWind:{value:new T.Vector3(1,0,0)},uPush:{value:push},uHit:{value:hit},uGust:{value:0},
  uHeight:{value:Math.max(1,asset.handle.structure?.height??asset.handle.graph?.height??11.6)}};
 if(kind==='pine'){u.uClock={value:0};u.uPower={value:.35};}
 else{u.uTime={value:0};u.uStrength={value:.35};u.uStiffness={value:clamp(asset.handle.structure?.flex??.8,.55,1.25)};}
 // R02 already has a flex attribute. Recover a stable needle phase from its local vertex,
 // rather than mutate or duplicate the shared geometry for a second attribute.
 const shader=kind==='pine'?pineShader
  .replace('uniform float uClock,uPower,uGust;','uniform float uClock,uPower,uGust,uHeight;')
  .replace('attribute float aFlex,aPhase;','attribute float flex;')
  .replace('p.y/11.6','p.y/uHeight')
  .replace('float r=length(p.xz);','float aPhase=fract(dot(p,vec3(.22,.31,.18)));')
  .replace('aFlex*','flex*'):woodlandShader;
 const owned=[];
 asset.group.traverse(o=>{
  if(!o.isMesh||!o.geometry.hasAttribute(kind==='pine'?'flex':'aFlex'))return;
  for(const slot of ['material','customDepthMaterial']){
   const old=o[slot];if(!old)continue;
   // Pine leases share controlled originals. Clone only live instance materials;
   // maps and geometry remain shared and are released by the native asset lease.
   if(kind==='pine'){o[slot]=old.clone();owned.push(o[slot]);}
   setTreeShader(o[slot],u,shader,kind);
  }
 });
 return {u,dispose(){for(const m of owned)m.dispose();}};
}
export function createVegetationMotion(asset,key){
 const kind=keyMap[key];if(!kind)return null;
 const hit=new T.Vector3(0,1.1,0),push=new T.Vector3(),velocity=new T.Vector3(),target=new T.Vector3(),acceleration=new T.Vector3();
 const local=new T.Vector3(),direction=new T.Vector3();
 const tree=kind==='bamboo'?null:installTreeShader(asset,kind,hit,push);
 const roots=kind==='bamboo'?asset.blocks.filter(b=>b.base):[];let wasNear=false,near=false,lastGust=0;
 function update(dt,time,weather,actor,actorVelocity){
  const {group,handle}=asset;
  const angle=weather.angle+group.rotation.y;
  const speed=actorVelocity?Math.hypot(actorVelocity[0],actorVelocity[2]):0;
  const radius=kind==='bamboo'?1.25:kind==='pine'?1.5:1.7;
  const centerRadius=kind==='bamboo'?6:radius;
  target.set(0,0,0);near=false;
  if(actor&&Math.hypot(actor[0]-group.position.x,actor[2]-group.position.z)<centerRadius&&
    Math.abs(actor[1]-group.position.y)<2.8){
   local.set(actor[0],actor[1]+1.05,actor[2]);group.worldToLocal(local);
   let bx=0,bz=0;
   if(roots.length){
    let best=Infinity;for(const b of roots){
     const d=Math.hypot(b.base[0]-local.x,b.base[2]-local.z);
     if(d<best){best=d;bx=b.base[0];bz=b.base[2];}
    }
   }
   const dist=Math.hypot(bx-local.x,bz-local.z);
   near=dist<radius;
   if(near){
    hit.copy(local);
    direction.set(bx-local.x,0,bz-local.z);
    if(direction.lengthSq()<1e-6)direction.set(1,0,0);
    const scale=(1-dist/radius)*clamp(.21+speed*.32,0,1.25);
    if(kind==='bamboo'){
     if(!wasNear)velocity.addScaledVector(direction.normalize(),scale*3.3);
     else if(speed>.08)velocity.addScaledVector(direction.normalize(),scale*dt*5);
     if(velocity.lengthSq()>25)velocity.setLength(5);
    }else target.copy(direction).normalize().multiplyScalar(scale*Math.min(1.65,.65+local.y*.5));
   }
  }
  wasNear=near;
  stepPlantSpring(kind,dt,push,velocity,target,acceleration);
  if(kind==='bamboo'){
   handle.setWind(weather.speed,angle);
   if(weather.gust>.45&&lastGust<=.45)handle.gust();
   lastGust=weather.gust;asset.update(dt);
   handle.interact(hit,push);
  }else{
   const u=tree.u;u.uWind.value.set(Math.cos(angle),0,Math.sin(angle));u.uGust.value=weather.gust;
   if(kind==='pine'){u.uClock.value=time;u.uPower.value=weather.speed;}
   else{u.uTime.value=time;u.uStrength.value=weather.speed;}
  }
 }
 return {kind,asset,update,dispose(){tree?.dispose();},get active(){return near||push.lengthSq()+velocity.lengthSq()>1e-4;},
   sample:()=>({push:push.toArray(),velocity:velocity.toArray(),near})};
}
const finiteXZ=a=>a&&(Array.isArray(a)||ArrayBuffer.isView(a))&&Number.isFinite(a[0])&&Number.isFinite(a[2]);
const inside=(p,x,z)=> p.x===undefined?Math.hypot(p[0]-x,p[2]-z):Math.hypot(p.x-x,p.z-z);
export function createInteractiveVegetation({extent=300,size=384,terrainHeight=null}={}){
 const trail=new TrailField(size,extent),leaves=terrainHeight?createBambooLeaves(terrainHeight):null;
 let accumulated=0, time=0, lastActor=null, lastStamp=null, inheritedVelocity=[0,0,0], effectCount=0, activeSet=[];
 const weather={speed:.36,angle:.51,gust:0,rain:0};
 function advance(dt,environment,cells,library){
  if(!(dt>0)||!Number.isFinite(dt))return;
  const actor=finiteXZ(environment?.actorPosition)&&Number.isFinite(environment.actorPosition[1])?environment.actorPosition:null;
  const actors=Array.isArray(environment?.actors)?environment.actors.slice(0,3).filter(a=>finiteXZ(a?.position)&&finiteXZ(a?.velocity)):[];
  const rawWind=environment?.wind, wx=Number.isFinite(rawWind?.[0])?rawWind[0]:FALLBACK_WIND[0],
   wz=Number.isFinite(rawWind?.[1])?rawWind[1]:FALLBACK_WIND[1];
  weather.angle=Math.atan2(wz,wx);weather.speed=clamp(Math.hypot(wx,wz),0,2);
  weather.rain=Number.isFinite(environment?.rain)?clamp(environment.rain,0,1):0;
  weather.gust=Number.isFinite(environment?.gust)?clamp(environment.gust,0,1.5):weather.rain*.28;
  activeSet=cells;
  accumulated+=Math.min(dt,STEP*MAX_STEPS);
  if(actor&&lastActor){
   inheritedVelocity[0]=(actor[0]-lastActor[0])/Math.max(STEP,dt);
   inheritedVelocity[2]=(actor[2]-lastActor[2])/Math.max(STEP,dt);
  }
  if(actor)lastActor=[...actor];else{lastActor=null;lastStamp=null;inheritedVelocity=[0,0,0];}
  const v=finiteXZ(environment?.actorVelocity)?environment.actorVelocity:inheritedVelocity;
  let steps=0;
  while(accumulated+1e-9>=STEP&&steps<MAX_STEPS){
   accumulated-=STEP;time+=STEP;steps++;
   const speed=Math.hypot(v[0],v[2]);
   if(actor){
    const good=speed>.12&&speed<30&&!(environment?.waterDepth>.18);
    const dx=actor[0]-(lastStamp?.[0]??actor[0]),dz=actor[2]-(lastStamp?.[2]??actor[2]),dist=Math.hypot(dx,dz);
    if(good&&(!lastStamp||dist>.27)){
     // Limit interpolated stamps to one normal game step. Teleports never leave long trails.
     const n=dist<1.9?Math.max(1,Math.ceil(dist/.38)):1;
     for(let i=1;i<=n;i++){const q=(n-i)/n;trail.stamp(actor[0]-dx*q-extent*.5,actor[2]-dz*q-extent*.5,
      v[0]/speed,v[2]/speed,.92+clamp(speed*.025,0,.23),clamp(.58+speed*.08,.58,1));}
     lastStamp=[actor[0],actor[2]];
    }
   }
   for(const a of actors){
    const speed=Math.hypot(a.velocity[0],a.velocity[2]);
    if(speed>.1&&!(a.waterDepth>.18))trail.stamp(a.position[0]-extent*.5,a.position[2]-extent*.5,
     a.velocity[0]/speed,a.velocity[2]/speed,.82,.62);
   }
   effectCount=0;let nearBamboo=null,bambooDistance=17;
   for(const c of activeSet){
    for(const m of c.motion??[]){
     m.update(STEP,time,weather,actor,v);
     if(m.active)effectCount++;
     if(leaves&&actor&&m.kind==='bamboo'){
      const p=m.asset.group.position,d=Math.hypot(actor[0]-p.x,actor[2]-p.z);
      if(d<bambooDistance){bambooDistance=d;nearBamboo=m;}
     }
    }
   }
   if(environment?.quality!=='low'||leaves?.count)leaves?.tick(STEP,time,weather,environment?.quality==='low'?null:nearBamboo);
  }
  // Only upload the trail texture once per caller frame, even after bounded catch-up.
  if(steps)trail.update(steps*STEP,2+weather.rain*.4);
  library?.advanceGrass?.(time,weather.speed,weather.angle,weather.gust);
  const camera=environment?.camera?.position??actor;
  if(camera)for(const c of activeSet){
   if(!c.batch)continue;
   const d=inside(camera,c.batch.x,c.batch.z), mesh=c.batch.asset.group;
   const quality=environment?.quality;
   if(c.batch.asset.setView){c.batch.asset.setView(d,quality);continue;}
   const max=quality==='low'?25:quality==='high'?62:quality==='ultra'?78:48;
   if(d>max+3)mesh.visible=false;
   else if(d<max-3)mesh.visible=true;
   const count=c.batch.count;
   const dense=quality==='low'?.68:1;
   const t1=max*.37,t2=max*.66;
   let lod=c.batch.lod??(d>t2?2:d>t1?1:0);
   if(lod===0&&d>t1+2)lod=1;
   if(lod===1&&d>t2+2)lod=2;
   if(lod===2&&d<t2-2)lod=1;
   if(lod===1&&d<t1-2)lod=0;
   c.batch.lod=lod;
   mesh.count=Math.max(1,Math.min(quality==='low'?64:count,Math.ceil(count*dense*[1,.62,.35][lod])));
  }
 }
 return {trail,advance,close(){lastActor=null;lastStamp=null;activeSet=[];leaves?.dispose();trail.dispose();},
  stats:()=>({time,activeTrails:trail.active.size,activeEffects:effectCount,bambooLeaves:leaves?.count??0})};
}
