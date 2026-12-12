import {acceleration} from '../wasm/runtime.mjs';
/* Movement against the authored collision descriptors. Positions are metres, +Y up. */
import {heightAt} from '../world/civil-mesh.mjs';
import {cellAt,scale,size} from '../world/layout.mjs';
const inside=(x,z,b,pad=0)=>x>=b.min.x-pad&&x<=b.max.x+pad&&z>=b.min.z-pad&&z<=b.max.z+pad;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Rotation/world transforms round exact contact by a few ULPs. Do not turn
// touching faces into overlapping collision volumes; this is 0.1 micrometre.
const CONTACT_EPS=1e-7,SWEEP_STEP=.12,MAX_SWEEP_DISTANCE=Math.SQRT2*size*scale;
// Walkable surfaces are authored static geometry; do not rebuild the full retail nav graph for each movement substep.
const floorCache=new WeakMap();
function walkableSurfaces(site){if(!floorCache.has(site))floorCache.set(site,site.navigation()?.surfaces??[]);return floorCache.get(site);}
export function collisionShape(c){if(c.center&&c.size)return {center:c.center,half:c.size.map(n=>n/2),yaw:c.yaw??0};if(c.center&&c.halfSize){const q=c.quaternion??[0,0,0,1];return {center:c.center,half:c.halfSize,yaw:Math.atan2(2*(q[3]*q[1]+q[0]*q[2]),1-2*(q[1]**2+q[2]**2))};}if([c.x,c.y,c.z,c.w,c.h,c.d].every(Number.isFinite))return {center:[c.x,c.y,c.z],half:[c.w/2,c.h/2,c.d/2],yaw:c.ry??0};return null;}
// Never retain a site snapshot. Doors, loaded cells and fixtures may change
// between any two probes, even when both belong to one fixed step.
export function boxBatch(rows,from,to,radius,height){
 const op=to?2:1;
 if(!acceleration.enabled(op)||!Array.isArray(rows)||rows.length<2||rows.length>4096)return null;
 return acceleration.batch(op,6+8*rows.length,1,data=>{
  data.set(from);
  if(to)data.set(to,3);
  else{data[3]=radius;data[4]=height;data[5]=0;}
  let k=6;
  for(const row of rows){
   if(row.walkable||row.blocksMovement===false)continue;
   const shape=collisionShape(row);
   if(!shape)continue;
   const {center,half,yaw}=shape;
   if(center.length!==3||half.length!==3)return false;
   data.set(center,k);data.set(half,k+3);
   data[k+6]=Math.cos(yaw);data[k+7]=Math.sin(yaw);k+=8;
  }
  return k;
 },(data,k)=>{
  if(data[k]!==0&&data[k]!==1)throw Error('Invalid overlap flag');
  return data[k]===1;
 });
}
function polygonContains(x,z,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[2]>z)!==(b[2]>z)&&x<(b[0]-a[0])*(z-a[2])/(b[2]-a[2])+a[0])hit=!hit;}return hit;}
export function groundAt(world,x,z,feetY,maxRise=.32){let best=heightAt(x,z);const paved=world.modularRoads?.heightAt(x,z);if(Number.isFinite(paved))best=Math.max(best,paved);const wasteFloor=world.waste?.groundAt(x,z);if(Number.isFinite(wasteFloor)&&wasteFloor<=feetY+maxRise)best=Math.max(best,wasteFloor);for(const site of world.stream.activeBuildings()){if(!inside(x,z,site.bounds,1))continue;const q=site.worldToLocal([x,feetY,z]);for(const s of walkableSurfaces(site)){let y;if(s.polygon){if(!polygonContains(q[0],q[2],s.polygon))continue;y=s.height??s.polygon[0][1];}else{if(q[0]<s.x0-.02||q[0]>s.x1+.02||q[2]<s.z0-.02||q[2]>s.z1+.02)continue;y=s.ramp?s.ramp.y0+(s.ramp.y1-s.ramp.y0)*clamp((q[2]-s.ramp.start)/(s.ramp.end-s.ramp.start),0,1):s.axis&&Number.isFinite(s.rise)&&Math.abs(s.end-s.start)>1e-9?s.y+s.rise*clamp(((s.axis==='x'?q[0]:q[2])-s.start)/(s.end-s.start),0,1):s.y;}if(Number.isFinite(y)){const wy=site.localToWorld([q[0],y,q[2]])[1];if(wy<=feetY+maxRise)best=Math.max(best,wy);}}
 // Some furnished markets expose their navigation floor as nodes, not a surface list.
 if(site.id==='D01'&&Math.abs(q[0])<=17.7&&Math.abs(q[2])<=11.7){const wy=site.localToWorld([q[0],.15,q[2]])[1];if(wy<=feetY+maxRise)best=Math.max(best,wy);}
 }return best;}
export function canOccupy(world,p,{radius=.23,height=1.68,from=null}={}){if(p?.length!==3||!p.every(Number.isFinite)||!Number.isFinite(radius)||radius<0||!Number.isFinite(height)||height<=0||p[0]<radius||p[0]>300-radius||p[2]<radius||p[2]>300-radius)return false;const cell=cellAt(p[0]/scale,p[2]/scale);if(!cell||!world.stream.canEnterCell(cell)||world.obstructs?.(p,{radius,height,from}))return false;for(const site of world.stream.activeBuildings()){if(!inside(p[0],p[2],site.bounds,radius+.1))continue;const q=site.worldToLocal(p);const candidates=site.group?.collisionCandidates?.(q,radius)??site.group?.collisionNear?.(q[1],height)??site.collision();
 const hit=boxBatch(candidates,q,null,radius,height);
 if(hit===true)return false;
 if(hit===false)continue;
 for(const c of candidates){if(c.walkable||c.blocksMovement===false)continue;const s=collisionShape(c);if(!s)continue;const [x,y,z]=s.center,[hx,hy,hz]=s.half;if(q[1]+.025>=y+hy-CONTACT_EPS||q[1]+height<=y-hy+CONTACT_EPS)continue;const dx=q[0]-x,dz=q[2]-z,co=Math.cos(s.yaw),si=Math.sin(s.yaw);const ox=co*dx-si*dz,oz=si*dx+co*dz;if(Math.abs(ox)<hx+radius-CONTACT_EPS&&Math.abs(oz)<hz+radius-CONTACT_EPS)return false;}}return true;}
/* A collision-free capsule can still be hundreds of metres above terrain.
 * Validate restored feet against the real support, not only overlap.
 * Existing saves may be mid-step or mid-buoyancy transition. */
export function isPlayerPositionSupported(world,p,{water=null,height=1.68}={}){
 if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!canOccupy(world,p,{height}))return false;
 const ground=groundAt(world,p[0],p[2],p[1],.32),gap=p[1]-ground;
 if(gap<-.32)return false;
 const sample=water?.sample(p[0],p[2]);
 if(sample?.wet&&sample.depth>=1.06)return p[1]<=Math.max(ground,sample.meanSurface-1.08)+.45;
 return gap<=.45;
}
/* Releasing crouch under a low ceiling must not expand the capsule or camera
 * through solid geometry. Check only when leaving the crouched stance. */
export function playerCrouch(world,p,{requested=false,previous=false,swimming=false}={}){
 return !swimming&&(requested||previous&&!canOccupy(world,p,{height:1.68}));
}
export function movePlayer(world,p,dx,dz,{radius=.23,height=1.68,stepHeight=.32,resolveY=null,settle=false}={}){
 // The public movement request is a sweep, never a teleport or an unbounded loop.
 const distance=Math.hypot(dx,dz);
 if(!Number.isFinite(distance)||distance>MAX_SWEEP_DISTANCE||!Number.isFinite(stepHeight)||stepHeight<0)return [...p];
 const count=Math.max(1,Math.ceil(distance/SWEEP_STEP));let pos=[...p];
 for(let i=0;i<count;i++){
  for(const [x,z] of [[dx/count,dz/count],[dx/count,0],[0,dz/count]]){
   if(!x&&!z&&!settle)continue;
   const nx=pos[0]+x,nz=pos[2]+z;
   const ground=groundAt(world,nx,nz,pos[1],stepHeight),y=resolveY?.(nx,nz,ground,pos[1])??ground;
   if(!Number.isFinite(y)||y>pos[1]+stepHeight+.001)continue;
   // No teleport down through a stair opening or an unsupported balcony edge.
   if(pos[1]-y>.45&&world.stream.activeBuildings().some(a=>a.group?.floorStats&&inside(pos[0],pos[2],a.bounds,.3)&&a.worldToLocal(pos)[1]>.45))continue;
   const candidate=[nx,y,nz];
   if(canOccupy(world,candidate,{radius,height,from:pos})){pos=candidate;break;}
  }
 }
 return pos;
}
// Short line-of-sight check for D01 equipment. Own carcass and the selected
// component are excluded, not intervening walls or other fixtures.
function marketReachable(a,p,c){const q=a.worldToLocal(p),target=[c.x,c.y+c.h/2,c.z],start=[q[0],q[1]+1.2,q[2]],shapes=a.collision().filter(s=>s.id!==c.id&&(!c.owner||s.fixture!==c.owner)).map(collisionShape).filter(Boolean);for(let t=.08;t<.94;t+=.08){const [x,y,z]=start.map((n,i)=>n+(target[i]-n)*t);for(const s of shapes){const dx=x-s.center[0],dz=z-s.center[2],co=Math.cos(s.yaw),si=Math.sin(s.yaw);if(Math.abs(y-s.center[1])<s.half[1]-.01&&Math.abs(co*dx-si*dz)<s.half[0]-.01&&Math.abs(si*dx+co*dz)<s.half[2]-.01)return false;}}return true;}
export function nearestDoor(world,p,maxDistance=2.1,{tool=false}={}){
 let best=null;for(const a of world.stream.activeBuildings()){
  if(!inside(p[0],p[2],a.bounds,maxDistance))continue;
  const g=a.group,h=g.userData.houseModel,apartment=!!g.floorStats,market=!!g.marketStats,controlled=apartment||market;
  if(g.utilityControls){const local=a.worldToLocal(p);for(const c of g.utilityControls){const s=c.read(),q=a.localToWorld(c.pos),distance=Math.hypot(p[0]-q[0],p[1]+.84-q[1],p[2]-q[2]);if(s.destroyed||distance>maxDistance||best&&distance>=best.distance)continue;const open=s.target>.5,locked=s.locked||s.jammed,label=c.kind==='garage'?'sectional bay door':c.kind==='container'?'waste lid':c.kind==='gate'?'gate':'service door';best={id:c.id,site:a.id,kind:'equipment',distance,open,prompt:locked?'Locked or jammed '+label:'E · '+(open?'Close ':'Open ')+label,toggle:()=>!locked&&c.write(open?'closed':'open',a.worldToLocal(p))};}continue;}
  const items=h?[...h.interactions.values()].filter(i=>i.type.startsWith('D')).map(i=>({id:i.id,pos:i.pos,open:i.state.target>0.5})):g.model?.components?.filter(c=>c.kind==='door'||apartment&&c.kind==='window'||market&&c.kind==='equipment').map(c=>({id:c.id,pos:[c.x,c.y+(c.kind==='window'?.3:c.kind==='equipment'?c.h/2:0),c.z],kind:c.kind,state:c.state,open:c.state==='open'||c.state==='partial'||c.state==='heating',component:c}))??(g.userData.utility?.doors??[]).filter(d=>['door','gate'].includes(d.kind)&&!d.destroyed&&g.userData.utility.anchors[d.id]?.localPosition).map(d=>({id:d.id,pos:g.userData.utility.anchors[d.id].localPosition,open:d.target>.5}));
  for(const i of items){const q=a.localToWorld(i.pos),eq=i.kind==='equipment',distance=Math.hypot(p[0]-q[0],p[1]+(eq?1:0)-q[1],p[2]-q[2]);if(distance>(eq?Math.min(maxDistance,1.55):maxDistance)||best&&distance>=best.distance||eq&&!marketReachable(a,p,i.component))continue;
   const kind=i.kind??'door',barred=['boarded','barricaded'].includes(i.state),locked=i.state==='locked',ruined=['broken','destroyed'].includes(i.state),fn=eq?g.setEquipmentState:kind==='window'?g.setWindowState:g.setDoorState,heat=eq&&i.component.style==='heat';
   if(controlled&&ruined||!fn)continue;
   const prompt=controlled?(barred?(tool?'E · Clear '+kind+' barricade':'Barricaded '+kind+' · workshop tool required'):locked?'Locked '+kind:eq?'E · '+(heat?(i.open?'Stop heating':'Start heating'):(i.open?'Close':'Open'))+' '+i.id.replaceAll('_',' ').toLowerCase():'E · '+(i.open?'Close':'Open')+' '+kind):undefined;
   best={id:i.id,site:a.id,distance,open:i.open,kind,prompt,toggle:()=>controlled&&(locked||barred&&!tool)?false:fn.call(g,i.id,heat?(i.open?'off':'heating'):barred?'closed':i.open?'closed':'open')};
  }
  if(g.retail){const local=a.worldToLocal(p);for(const c of g.retail.controls){const q=a.localToWorld(c.pos),distance=Math.hypot(p[0]-q[0],p[1]+.85-q[1],p[2]-q[2]);if(distance>1.55||best&&distance>=best.distance||!g.retail.canUse(c,local)||!marketReachable(a,p,{id:c.id,owner:c.owner,x:c.pos[0],y:c.pos[1],z:c.pos[2],h:0}))continue;const open=!!c.read();best={id:c.id,site:a.id,distance,open,kind:'equipment',prompt:'E · '+(c.key==='BELT'?(open?'Stop ':'Start '):(open?'Close ':'Open '))+c.label,toggle:()=>c.write(!c.read(),a.worldToLocal(p))};}}
 }return best;
}
