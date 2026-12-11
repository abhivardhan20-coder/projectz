/* Presentation-only indoor visibility. Collision, loot, door state and save data
 * always stay in the authoritative native site, even when expensive visuals are hidden. */
import * as T from '../vendor/three.mjs';
const serviceRooms={Backroom:'BACKROOM',Receiving:'RECEIVING',Staff:'STAFF',Office:'OFFICE',Restroom:'RESTROOM',Utility:'UTILITY'};
const distToRect=(p,b)=>Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[1]),Math.max(b[2]-p[2],0,p[2]-b[3]));
const modeCache=new WeakMap();
export function viewDistance(bounds,p){return Math.hypot(Math.max(bounds.min.x-p[0],0,p[0]-bounds.max.x),Math.max(bounds.min.z-p[2],0,p[2]-bounds.max.z));}
export function marketProductBudget(distance,interior,quality='auto'){
 if(!interior||!Number.isFinite(distance)||distance<0||distance>(quality==='high'?38:quality==='low'?14:22))return {visible:false,lod:2};
 return {visible:true,lod:quality==='high'&&distance<8?0:distance<9?1:2};
}
export function updateSiteView(site,camera,quality='auto'){
 const group=site.group;if(!camera||!group)return;
 const p=camera.position.toArray(),distance=viewDistance(site.bounds,p),high=quality==='high',near=distance<=(high?9:5);
 if(site.id==='D01'&&group.productMeshes){
  const local=site.worldToLocal(p),inside=Math.abs(local[0])<=17.95&&Math.abs(local[2])<=11.95&&local[1]>=-.4&&local[1]<5.5;
  const showInterior=inside||near;
  const key='market:'+showInterior+':'+inside+':'+quality;
  if(modeCache.get(site)!==key){
   group.interior=showInterior;group.explore=inside;group.lod=showInterior?(high?0:1):2;group.refreshVisibility();modeCache.set(site,key);
  }
  for(const a of group.productMeshes){
   const d=Math.hypot(a.center.x-local[0],a.center.y-local[1],a.center.z-local[2]),b=marketProductBudget(d,showInterior,quality);
   a.mesh.visible=b.visible;if(b.visible)group.applyProductLOD(a,b.lod);
  }
  if(inside)for(const [zone,id] of Object.entries(serviceRooms)){const layer=group.zoneLayers.get(zone),room=group.model.rooms.find(r=>r.id===id);if(!layer||!room)continue;layer.visible=!layer.userData.hidden&&distToRect(local,room.bounds)<(high?19:12);}
  for(const child of group.children)if(child.name.startsWith('Native shelf stock '))child.visible=showInterior;
  group.retail?.visible(group);if(showInterior)group.retail?.view(local,quality);
 }else if(group.floorStats){
  const local=site.worldToLocal(p),feet=local[1]-1.62-.3,levels=group.model.cfg.floors,floor=Math.max(0,Math.min(levels-1,Math.floor((feet+.08)/3)));
  const stairs=local[0]>=-3.55&&local[0]<=2.16&&local[2]>=1.65&&local[2]<=5.31;
  const adjacent=stairs?(feet-floor*3>.35?floor+1:floor-1):null,key='apartment:'+near+':'+quality+':'+floor+':'+adjacent;
  if(modeCache.get(site)!==key){group.interior=near;group.explore=near;group.exploreFloor=floor;group.furniture=near;group.lod=near?(high?0:1):2;group.setFloorView(floor,near,adjacent);group.refreshVisibility();modeCache.set(site,key);}
 }else{
  if(group.utilityControls){group.updateUtilityLOD?.(camera,quality);group.setInteriorVisible?.(near);}
  else group.updateLOD?.(camera);
  if(group.userData.houseModel){
   // Do not re-enable a fixture superseded by its native visual replacement.
   for(const f of site.furnishings??[]){const original=group.getObjectByName(f.id);if(original)original.visible=near&&!f.visualAsset;}
   for(const child of group.children)if(child.name.startsWith('Alpha detail:'))child.visible=near;
  }
 }
}
