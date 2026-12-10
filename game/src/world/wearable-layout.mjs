/* R05 placements are derived from existing room/furniture/floor anchors.
 * A candidate must fit its full native envelope, rest on a measured face,
 * and leave a reachable standing approach. No blueprint edits/colliders. */
import * as T from '../vendor/three.mjs';
import {buildBagModel,requireBag} from '../assets/equipment/wearable.mjs';
import {WEARABLE_HOMES,makeWearableRecord} from '../gameplay/wearable-state.mjs';
import {canOccupy,groundAt} from '../player/navigation.mjs';
import {flatSupport} from './medical-world.mjs';
const P=Math.PI,Y=new T.Vector3(0,1,0),dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const localWorld=site=>({stream:{activeBuildings:()=>[site],canEnterCell:()=>true}});
const cardinal=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
function shape(model,yaw){
 const b=new T.Box3(new T.Vector3(...model.bounds.min),new T.Vector3(...model.bounds.max));b.applyMatrix4(new T.Matrix4().makeRotationY(yaw));return {bounds:b,size:b.getSize(new T.Vector3()),center:b.getCenter(new T.Vector3())};
}
function approach(site,world,p,y,foot,room,prefer=null){
 const candidates=prefer?[prefer]:cardinal.map(([x,z])=>[p[0]+x*(.47+foot),y,p[2]+z*(.47+foot)]);
 for(const q of candidates){
  if(room&&(q[0]<room[0]+.23||q[0]>room[1]-.23||q[2]<room[2]+.23||q[2]>room[3]-.23))continue;
  const w=site.localToWorld(q);if(!canOccupy(world,w)||Math.abs(groundAt(world,w[0],w[2],w[1],.04)-w[1])>.09)continue;
  return q;
 }
 return null;
}
function supported(site,world,model,{p,yaw,parent,root,room,support,floor,range,prefer=null,onFloor=false}){
 const {bounds:b,size,center}=shape(model,yaw),radius=Math.hypot(size.x,size.z)/2;
 if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0))return null;
 if(onFloor){
  const w=site.localToWorld(p);if(!canOccupy(world,w,{radius:radius+.015,height:size.y+.025}))return null;
 }
 const y=flatSupport(site,root,p,[size.x*.98,size.z*.98],range);
 if(y===null||Math.abs(y-p[1])>.035)return null;
 const a=approach(site,world,[p[0],y,p[2]],floor,onFloor?radius:0,room,prefer);
 if(!a||dist(a,p)>1.3)return null;
 const position=[p[0]-center.x,y-b.min.y,p[2]-center.z];
 return {position,center:[p[0],y,p[2]],yaw,approach:a,support,room,worldPosition:site.localToWorld(position),parent,floor,footprint:[size.x,size.z],height:size.y};
}
function doorPoints(site,floor){
 const h=site.group.userData.houseModel;if(h)return [...h.interactions.values()].filter(i=>i.type.startsWith('D')&&Math.abs(i.pos[1]-floor)<.4).map(i=>i.pos);
 return (site.group.model?.components??[]).filter(c=>c.kind==='door'&&Math.abs(c.y-floor)<.4).map(c=>[c.x,c.y,c.z]);
}
function roomFloor(site,world,model,{room,bounds,floor,parent=site.group,root=site.group,near=null}){
 const doors=doorPoints(site,floor),[x0,x1,z0,z1]=bounds,candidates=[];
 for(const yaw of [0,P,P/2,-P/2]){
  const {size}=shape(model,yaw),margin=Math.hypot(size.x,size.z)/2+.08;
  for(let x=x0+margin;x<=x1-margin+.001;x+=.18)for(let z=z0+margin;z<=z1-margin+.001;z+=.18){
   const edge=Math.min(x-x0,x1-x,z-z0,z1-z);if(edge>margin+.25)continue;
   if(doors.some(p=>dist(p,[x,floor,z])<1.15))continue;
   candidates.push({p:[x,floor,z],yaw,score:(near?dist(near,[x,floor,z]):0)+edge*.8});
  }
 }
 candidates.sort((a,b)=>a.score-b.score||a.p[0]-b.p[0]||a.p[2]-b.p[2]);
 for(const c of candidates){
  const fit=supported(site,world,model,{...c,parent,root,room:bounds,support:room+':floor',floor,range:[floor-.025,floor+.035],onFloor:true});
  if(fit)return {...fit,roomId:room};
 }
 return null;
}
export function wearablePlan(site,{floorParent=null}={}){
 const pair=Object.entries(WEARABLE_HOMES).find(([,s])=>s.site===site.id);if(!pair)return null;
 const [id,spec]=pair,d=requireBag(spec.asset),model=buildBagModel(d,makeWearableRecord(id).visual,2),world=localWorld(site),g=site.group,h=g.userData.houseModel;
 let fit=null;
 if(h){
  // Bedroom alcoves rather than counters already reserved by Pack 15.
  const furn=site.furnishings??[],wardrobes=furn.filter(f=>f.id.endsWith(':wardrobe')&&f.room.startsWith('F0'));
  for(const f of wardrobes){const room=h.recipe.rooms.find(r=>r.id===f.room);if(!room)continue;fit=roomFloor(site,world,model,{room:f.room,bounds:room.bounds,floor:f.localPosition[1],near:f.localPosition});if(fit)break;}
 }else if(g.floorStats){
  const items=g.model.furnitureItems.filter(f=>f.floor===0&&['bed','singleBed'].includes(f.kind)&&f.condition!=='barricaded');
  for(const f of items){const r=g.model.rooms.find(r=>r.id===f.room);if(!r)continue;fit=roomFloor(site,world,model,{room:r.id,bounds:r.bounds,floor:f.baseY,near:[f.x,f.baseY,f.z],parent:floorParent??g});if(fit)break;}
 }else if(site.id==='C01'){
  // Storage room is the native medical cart bay. The R04 trauma bag
  // and Pack15 blanket keep their own distinct storage/fixture ownership.
  const c=site.collision().find(c=>c.id==='C01:medicine-storage'),floor=site.navigation().surfaces.find(s=>s.id==='clinic-floor')?.y;
  if(c&&Number.isFinite(floor))fit=roomFloor(site,world,model,{room:'storage',bounds:[-8.86,-5.40,.30,4.66],floor,near:[c.center[0],floor,c.center[2]]});
 }else if(site.id==='E01'){
  const c=site.collision().find(c=>c.id==='shell:shelf_46');
  if(c){const [x,cy,z]=c.center,[w,h,d]=c.size,floor=cy-h/2,top=floor+.1425+(h-.22);
   // Top tier above the resource and workshop reserve volumes.
   fit=supported(site,world,model,{p:[x,top,z],yaw:0,parent:g,root:g,room:null,support:c.id+':top',floor,range:[top-.035,top+.035],prefer:[x,floor,z-.87]});
   if(fit)fit.roomId='workshop-storage';
  }
 }else if(site.id==='F01'){
  const c=site.collision().find(c=>c.id==='cabinet-01:Folded top_4');
  if(c){const [x,cy,z]=c.center,top=cy+c.size[1]/2,floor=.06;
   fit=supported(site,world,model,{p:[x,top,z],yaw:P,parent:g,root:g,room:null,support:c.id,floor,range:[top-.02,top+.02],prefer:[x,floor,z-.88]});
   if(fit)fit.roomId='service-storage';
  }
 }else if(site.id==='G01'){
  const f=site.navigation()?.surfaces?.find(s=>s.id==='shed:floor'),s=site.collision().find(c=>c.id==='shed:shelf_13');
  if(f&&s){const xs=f.polygon.map(p=>p[0]),zs=f.polygon.map(p=>p[2]);fit=roomFloor(site,world,model,{room:'shed',bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],floor:f.height,near:s.center});}
 }
 return fit?{id,site:site.id,asset:d.id,...fit}:null;
}
