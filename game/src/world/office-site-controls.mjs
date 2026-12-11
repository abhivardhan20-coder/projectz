/* Office host adapter. Donor transforms remain authoritative; the existing
 * world owns navigation, town power and the persistent site/loot ledger. */
import * as T from '../vendor/three.mjs';
import {canOccupy,collisionShape} from '../player/navigation.mjs';
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const fraction=v=>Number.isFinite(v)&&v>=0&&v<=1;
const storagePart=m=>/^(drawer|door|sliding|underbed)-/.test(m.id)&&!m.locked&&!m.removed;
const motionGroup=m=>m.group??m.component.group;
const setMotion=(h,id,value)=>h.setOpening?h.setOpening(id,value):h.set(id,value);
const overlap=(a,b)=>a.center.every((v,i)=>Math.abs(v-b.center[i])<(a.size[i]+b.size[i])/2-.015);
function localBox(site,group){
 group.updateWorldMatrix(true,true);
 const world=new T.Box3().setFromObject(group,true),local=new T.Box3();
 if(world.isEmpty())throw Error('Empty office mechanism bounds');
 for(const x of [world.min.x,world.max.x])for(const y of [world.min.y,world.max.y])for(const z of [world.min.z,world.max.z])local.expandByPoint(new T.Vector3(...site.worldToLocal([x,y,z])));
 const center=local.getCenter(new T.Vector3()).toArray(),size=local.getSize(new T.Vector3()).toArray();
 if(!center.every(Number.isFinite)||!size.every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid office mechanism bounds');
 return {center,size};
}
function solidBox(c){
 if(c.walkable||c.blocksMovement===false)return null;
 const s=collisionShape(c);if(!s)return null;
 const [x,y,z]=s.half,co=Math.abs(Math.cos(s.yaw)),si=Math.abs(Math.sin(s.yaw));
 return {center:s.center,size:[2*(x*co+z*si),2*y,2*(x*si+z*co)]};
}
export function createOfficeSiteControls(site,{occupy=canOccupy}={}){
 const furniture=new Map(),devices=new Map();let mains=false;
 function refresh(f){
  f.proxies=[...f.parts.values()].filter(m=>m.opening>1e-7).map(m=>({id:f.id+':'+m.id,officeOwner:f.id,...localBox(site,motionGroup(m))}));
 }
 function addFurniture(id,h,approach,bounds){
  const parts=new Map([...h.moving].filter(([,m])=>storagePart(m)));
  if(!parts.size)return false;
  if(furniture.has(id))throw Error('Duplicate office fixture '+id);
  const f={id,h,parts,approach:[...approach],bounds:[...bounds],proxies:[]};furniture.set(id,f);refresh(f);return true;
 }
 function applyPower(d){const effective=mains?(d.on?'on':'off'):'unpowered';if(d.effective===effective)return;for(const h of d.handles){if(h.setLamp)h.setLamp(d.on,mains);else if(!h.setPower(effective,'office'))throw Error('Invalid furnishing device power');}d.effective=effective;}
 function addDevice(id,handles,approach,{label='workstation'}={}){
  if(!handles.length)return false;if(devices.has(id))throw Error('Duplicate office device '+id);
  const d={id,handles,approach:[...approach],on:false,effective:null,label};devices.set(id,d);applyPower(d);return true;
 }
 function tick(power){if(typeof power!=='boolean'||mains===power)return;mains=power;for(const d of devices.values())applyPower(d);}
 function capture(){return {version:1,furniture:Object.fromEntries([...furniture].map(([id,f])=>[id,{asset:f.h.def.id,mechanisms:Object.fromEntries([...f.parts].map(([k,m])=>[k,m.opening]))}])),devices:Object.fromEntries([...devices].map(([id,d])=>[id,{on:d.on}]))};}
 function restore(s){
  if(s==null)return;
  if(s.version!==1||!record(s.furniture)||!record(s.devices))throw Error('Invalid office site state');
  for(const [id,v] of Object.entries(s.furniture)){const f=furniture.get(id);if(!f||v?.asset!==f.h.def.id||!record(v.mechanisms)||Object.keys(v.mechanisms).length!==f.parts.size||[...f.parts.keys()].some(k=>!fraction(v.mechanisms[k])))throw Error('Invalid office fixture state '+id);}
  for(const [id,v] of Object.entries(s.devices))if(!devices.has(id)||typeof v?.on!=='boolean')throw Error('Invalid office device state '+id);
  for(const [id,v] of Object.entries(s.furniture)){const f=furniture.get(id);for(const [k,n] of Object.entries(v.mechanisms))if(!setMotion(f.h,k,n))throw Error('Office restore rejected '+id+':'+k);refresh(f);}
  for(const [id,v] of Object.entries(s.devices)){const d=devices.get(id);d.on=v.on;applyPower(d);}
 }
 function reachable(f,p,world,max=.95){
  const q=site.localToWorld(f.approach);if(Math.abs(p[1]-q[1])>.38||Math.hypot(...p.map((n,i)=>n-q[i]))>max)return false;
  for(const t of [.25,.5,.75,1])if(!occupy(world,p.map((n,i)=>n+(q[i]-n)*t)))return false;
  return true;
 }
 function toggle(f,m,p,world){
  const previous=m.opening,target=previous>.01?0:1;
  const [x0,x1,z0,z1]=f.bounds;
  function rollback(){setMotion(f.h,m.id,previous);refresh(f);}
  try{
   for(let i=1;i<=12;i++){
    if(!setMotion(f.h,m.id,previous+(target-previous)*i/12)){rollback();return false;}
    refresh(f);
    const proxy=f.proxies.find(c=>c.id===f.id+':'+m.id);
    if(proxy){const [x,,z]=proxy.center,[w,,d]=proxy.size;if(x-w/2<x0-.01||x+w/2>x1+.01||z-d/2<z0-.01||z+d/2>z1+.01){rollback();return false;}
     if(site.collision().some(c=>c.id!==f.id&&c.id!==proxy.id&&(()=>{const b=solidBox(c);return b&&overlap(proxy,b);})())){rollback();return false;}}
    if(!occupy(world,p)){rollback();return false;}
   }
   return true;
  }catch(e){rollback();throw e;}
 }
 function nearest(p,world,view=null){
  let best;const origin=view?.origin??[p[0],p[1]+.9,p[2]],direction=view?.direction;
  const aim=target=>{const delta=target.map((n,i)=>n-origin[i]),length=Math.hypot(...delta);return direction&&length>0?1-delta.reduce((v,n,i)=>v+n*direction[i],0)/length:0;};
  for(const f of furniture.values()){
   if(!reachable(f,p,world))continue;
   const q=site.localToWorld(f.approach),distance=Math.hypot(...p.map((n,i)=>n-q[i]));if(best&&distance>=best.distance)continue;
   const score=m=>{const target=motionGroup(m).getWorldPosition(new T.Vector3()).toArray();return Math.hypot(...target.map((n,i)=>n-origin[i]))+2*aim(target);};
   const m=[...f.parts.values()].sort((a,b)=>score(a)-score(b))[0],open=m.opening>.01;
   best={id:f.id+':'+m.id,distance,aim:aim(motionGroup(m).getWorldPosition(new T.Vector3()).toArray()),open,label:(open?'Close ':'Open ')+m.id.replace('-',' '),toggle:()=>reachable(f,p,world)&&toggle(f,m,p,world)};
  }
  for(const d of devices.values()){
   if(!reachable(d,p,world,1.05))continue;const q=site.localToWorld(d.approach),distance=Math.hypot(...p.map((n,i)=>n-q[i]));const target=d.handles[0].root??d.handles[0].group;const deviceAim=direction&&target?.isObject3D?aim(new T.Box3().setFromObject(target,true).getCenter(new T.Vector3()).toArray()):Infinity;if(best&&(distance>best.distance+1e-6||Math.abs(distance-best.distance)<=1e-6&&deviceAim>=best.aim))continue;
   best={id:d.id,distance,aim:deviceAim,open:d.on,label:mains?((d.on?'Switch off ':'Switch on ')+d.label):(d.label[0].toUpperCase()+d.label.slice(1)+' unpowered'),toggle(){if(!mains||!reachable(d,p,world,1.05))return false;d.on=!d.on;applyPower(d);return true;}};
  }
  return best;
 }
 return {addFurniture,addDevice,tick,capture,restore,nearest,hasStorage:id=>furniture.has(id),canSearch(id,p,world){const f=furniture.get(id);return !!f&&[...f.parts.values()].some(m=>m.opening>.5)&&reachable(f,p,world,1.25);},collision:()=>[...furniture.values()].flatMap(f=>f.proxies)};
}
export function nearestOfficeControl(world,p,view){let best;for(const site of world.stream.activeBuildings()){for(const service of [site.officeControls,site.bedroomControls]){const c=service?.nearest(p,world,view);if(c&&(!best||c.distance<best.distance))best=c;}}return best;}
