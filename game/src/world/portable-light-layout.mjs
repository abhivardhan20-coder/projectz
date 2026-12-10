/* Metric placements use existing source furniture/collision anchors. */
import {MODEL,STATE} from '../assets/equipment/portable-lighting.mjs';
import {LIGHT_HOMES,makeLightRecord} from '../gameplay/portable-light-state.mjs';
import {flatSupport} from './medical-world.mjs';
import {canOccupy,groundAt,collisionShape} from '../player/navigation.mjs';
import * as T from '../vendor/three.mjs';
const P=Math.PI;
const dirs=[[0,-1],[1,0],[-1,0],[0,1],[.707,-.707],[-.707,-.707],[.707,.707],[-.707,.707]];
// Bounds depend on geometry and articulation, not charge, wear or optical mode.
// Cache only numeric extents (not meshes), with bounded LRU eviction. Return
// independent boxes/vectors so callers cannot mutate shared cached results.
const boundsCache=new Map(),BOUNDS_CACHE_LIMIT=128;
export function lightBounds(asset,state,lod=2,yaw=0){
 const key=JSON.stringify([asset,lod,state.door,state.tilt,state.stand,state.handle,state.hook,state.flap,state.strap,state.clip,state.cells?.map(c=>c.installed)]);
 let b=boundsCache.get(key);
 if(b){boundsCache.delete(key);boundsCache.set(key,b);}else{
  const model=MODEL.buildModel(asset,lod);MODEL.applyPose(model,state);b=MODEL.bounds(model);boundsCache.set(key,b);
  if(boundsCache.size>BOUNDS_CACHE_LIMIT)boundsCache.delete(boundsCache.keys().next().value);
 }
 const box=new T.Box3(new T.Vector3(...b.min),new T.Vector3(...b.max)).applyMatrix4(new T.Matrix4().makeRotationY(yaw));return {box,size:box.getSize(new T.Vector3()),center:box.getCenter(new T.Vector3())};
}
function localWorld(site){return {stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};}
function fit(site,id,asset,visual,{center,range,floor,parent=site.group,object=site.group,support,container=null,offsets=[[0,0]],preferred=null,yaws=[0,P/2,P,-P/2]}){
 const world=localWorld(site);
 // Reuse the donor's posed metric bounds for every candidate offset/yaw.
 // Rotating this exact same source AABB preserves the previous contact test.
 const base=lightBounds(asset,visual,2),boundsByYaw=new Map();
 for(const [dx,dz] of offsets)for(const yaw of yaws){
  let b=boundsByYaw.get(yaw);if(!b){const box=base.box.clone().applyMatrix4(new T.Matrix4().makeRotationY(yaw));b={box,size:box.getSize(new T.Vector3()),center:box.getCenter(new T.Vector3())};boundsByYaw.set(yaw,b);}
  const p=[center[0]+dx,center[1],center[2]+dz];
  const y=flatSupport(site,object,p,[b.size.x*.96,b.size.z*.96],range);if(y===null)continue;
  const a=preferred?[preferred]:dirs.flatMap(([x,z])=>[.46,.68,.88,1.08].map(d=>[p[0]+x*d,floor,p[2]+z*d]));
  const approach=a.find(q=>{const w=site.localToWorld(q);return canOccupy(world,w)&&Math.abs(groundAt(world,w[0],w[2],w[1],.06)-w[1])<.11&&Math.hypot(q[0]-p[0],q[2]-p[2])<=1.35&&Math.abs(y-floor)<2.1;});
  if(!approach)continue;
  return {id,site:site.id,asset,support,container,center:[p[0],y,p[2]],position:[p[0]-b.center.x,y-b.box.min.y,p[2]-b.center.z],approach,yaw,parent,footprint:[b.size.x,b.size.z]};
 }
 return null;
}
function furniture(site,f,options={}){
 if(!f?.collider)return null;const c=collisionShape(f.collider);if(!c)return null;const y=c.center[1]+c.half[1];
 return {center:[c.center[0],y,c.center[2]],range:[y-.08,y+.025],floor:f.localPosition[1],support:f.id,object:site.group.getObjectByName(f.id)??site.group,offsets:[[0,0],[.13,0],[-.13,0],[0,.10],[0,-.10]],...options};
}
function shelf(site,key,offsets=[[0,0]]){
 const c=site.collision().find(c=>c.id===key);if(!c)return null;const [x,y,z]=c.center,h=c.size[1],floor=y-h/2,top=floor+.1425+h-.22;
 return {center:[x,top,z],range:[top-.09,top+.10],floor,support:key+':top',preferred:[x,floor,z-.90],offsets};
}
export function lightPlans(site){
 const g=site.group,plans=[],furn=site.furnishings??[];
 // Existing loot is migrated, not duplicated. Physical handheld models occupy
 // only the original two known source placements.
 const legacy=furn.filter(f=>f.loot?.flashlight>0);
 for(const f of legacy){
  const id='light:legacy:'+f.id+':0',asset='LIGHT_HandheldFlashlight',visual=STATE.newState(asset,id,{lod:2});
  let o=furniture(site,f,{container:f.id,offsets:[[.18,.03],[-.18,.03],[0,0]]});
  if(site.id==='E01'&&f.id==='E01:BENCH_STORAGE'){const a=g.userData.utility.craftingAnchors.find(a=>a.id==='REPAIR_BENCH');o={center:[a.localPosition[0]+.24,a.localPosition[1],a.localPosition[2]+.1],range:[a.localPosition[1]-.018,a.localPosition[1]+.015],floor:a.approach[1],support:'REPAIR_BENCH:reserved-light',container:f.id,preferred:a.approach,yaws:[0]};}
  if(o){const p=fit(site,id,asset,visual,o);if(p)plans.push(p);}
 }
 for(const [id,s] of Object.entries(LIGHT_HOMES)){
  if(s.site!==site.id)continue;let o=null;
  if(g.userData.houseModel){const f=furn.find(f=>f.id.endsWith(':'+s.support)&&f.room?.startsWith('F0'));o=furniture(site,f);}
  else if(site.id==='B01'){
   const parent=g.floorFurniture?.(0);if(!parent)continue;
   const f=g.model.furnitureItems.find(f=>f.floor===0&&f.kind==='nightstand');
   if(f){const y=f.baseY+f.h;o={center:[f.x,y,f.z],range:[y-.045,y+.045],floor:f.baseY,support:f.id,object:parent,parent,offsets:[[0,.15],[0,-.15],[.15,0],[-.15,0],[0,0]]};}
  }else if(site.id==='C01'){
   o=furniture(site,furn.find(f=>f.id==='C01:records'),{offsets:[[0,0],[0,.13],[0,-.13]]});
  }else if(site.id==='D01'){
   const room=g.model.rooms.find(r=>r.id==='STAFF'),c=site.collision().map(c=>({source:c,shape:collisionShape(c)})).find(({shape:b})=>b&&b.center[0]>room.bounds[0]&&b.center[0]<room.bounds[1]&&b.center[2]>room.bounds[2]&&b.center[2]<room.bounds[3]&&b.half[0]>.55&&b.half[0]<.8&&b.half[2]>.25&&b.half[2]<.5);
   if(c){const b=c.shape,y=b.center[1]+b.half[1];o={center:[b.center[0],y,b.center[2]],range:[y-.035,y+.06],floor:.158,support:'STAFF:break-table',offsets:[[.31,0],[-.31,0],[0,0]]};}
  }else if(site.id==='E01'){
   o=shelf(site,s.support==='bench'?'shell:shelf_45':'shell:shelf_47',[[.35,0],[-.35,0],[0,0]]);
  }else if(site.id==='F01'){
   const c=site.collision().find(c=>c.id==='cabinet-02:Folded top_4');
   if(c){const y=c.center[1]+c.size[1]/2;o={center:[c.center[0],y,c.center[2]],range:[y-.035,y+.025],floor:.06,support:c.id,preferred:[c.center[0],.06,c.center[2]-.88]};}
  }else if(site.id==='G01'){
   o=shelf(site,'shed:shelf_13',[[0,0],[.32,0],[-.32,0]]);
   if(o){o.preferred=null;o.floor=.135;o.range=[1.56,1.74];}
  }
  if(o){const p=fit(site,id,s.asset,makeLightRecord(id).visual,o);if(p)plans.push(p);}
 }
 return plans;
}
