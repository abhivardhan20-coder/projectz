/* Placement adapter for authored native resources. Resource rights remain under review. */
import * as T from '../vendor/three.mjs';
import {SuburbanHouseFactory} from '../assets/architecture/house.mjs';
import {M_UtilityStructuresFactory} from '../assets/architecture/utility.mjs';
import {ApartmentBuildingFactory,Model} from '../assets/architecture/apartment.mjs';
import {SupermarketAssetFactory,MarketModel} from '../assets/retail/market.mjs';
import {sites,scale,grade,fitSite} from './layout.mjs';
import {utilityLoot} from './workshop-detail.mjs';
import {apartmentLoot} from './apartment-loot.mjs';
const frontYaw=Object.freeze({N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2});
export const nativeSiteIds=Object.freeze(sites.filter(s=>['house','utility','apartment','market'].includes(s.family)).map(s=>s.id));
// A showcase's 100x100 m display pad must not overlap independently authored town parcels.
export function prepareApartment(s,seed){
  const m=new Model({floors:s.storeys,unitsPerFloor:4,seed,quality:'low',vegetation:0}).build();
  m.parts=m.parts.filter(p=>!['ground','landscape'].includes(p.zone));
  m.surfaces=m.surfaces.filter(p=>p.kind!=='grade');
  m.anchors=m.anchors.filter(a=>!['parking','landscape'].includes(a.id));
  return m;
}
export function prepareMarket(seed){
  const m=new MarketModel({checkoutCount:3,storeName:'HILLVIEW SUPERMARKET',seed,quality:'low',vegetation:0}).build();
  // Retain immediate ramps, loading equipment, bins, trolley bay and narrow sidewalks.
  const local=p=>{const c=Math.abs(Math.cos(p.ry||0)),s=Math.abs(Math.sin(p.ry||0));return Math.abs(p.x)+(p.w*c+p.d*s)/2<=21&&Math.abs(p.z)+(p.w*s+p.d*c)/2<=17.5;};
  m.parts=m.parts.filter(p=>p.zone!=='Site'||(p.mat!=='ground'&&p.mat!=='asphalt'&&local(p)));
  m.solids=m.solids.filter(p=>p.zone!=='Site'||local(p));
  m.anchors=m.anchors.filter(a=>Math.abs(a.position[0])<=21&&Math.abs(a.position[2])<=17.5);
  m.buildNav();return m;
}
export function makeSiteLibrary({textureSize=128,utilityQuality='balanced'}={}){
  const houses=new SuburbanHouseFactory(T,{textureSize});
  const utility=new M_UtilityStructuresFactory.UtilityStructuresFactory({THREE:T,quality:utilityQuality});
  // Instantiate expensive material libraries only when a building family is needed.
  let apartments,market;
  const live=new Map();let closed=false;
  function instantiate(id,{lod=1}={}){
    if(closed)throw Error('Site library disposed');
    if(live.has(id))throw Error('Duplicate live site: '+id);
    const s=sites.find(x=>x.id===id);if(!s||!nativeSiteIds.includes(id))throw Error('Native site not integrated: '+id);
    const seed=48291+sites.indexOf(s)*7919;let group,registry;
    if(s.family==='house')group=houses.createHouse({id,variant:s.variant,floors:s.storeys,seed,lod});
    else if(s.family==='utility')group=utility.create(s.variant,{instanceId:id,seed,lod});
    else if(s.family==='apartment'){
      apartments??=new ApartmentBuildingFactory({quality:'low'});registry=apartments.instances;
      group=apartments.register(prepareApartment(s,seed),false,id);
    }else{
      market??=new SupermarketAssetFactory({quality:'low',seed});registry=market.instances;
      group=market.register(prepareMarket(seed));group.name=id;
    }
    const release=()=>{registry?.delete(group);group.dispose();};
    try{
      const local=new T.Box3().setFromObject(group,true);
      const dimensions=local.getSize(new T.Vector3()).toArray();const fit=fitSite(id,dimensions);
      if(!fit.fits||!dimensions.every(n=>Number.isFinite(n)&&n>0))throw Error('Native dimensions do not fit: '+id+' '+dimensions.join(','));
      const yaw=frontYaw[s.entry];group.rotation.y=yaw;
      const center=local.getCenter(new T.Vector3());center.y=['apartment','market'].includes(s.family)?0:local.min.y;center.applyAxisAngle(new T.Vector3(0,1,0),yaw);
      group.position.set(s.center[0]*scale-center.x,grade(...s.center)-center.y,s.center[1]*scale-center.z);
      group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group,true);
      const [x0,z0,x1,z1]=s.bounds.map(x=>x*scale);if(bounds.min.x<x0-.01||bounds.min.z<z0-.01||bounds.max.x>x1+.01||bounds.max.z>z1+.01)throw Error('Transformed asset exceeds assigned parcel: '+id);
      const mainDoor=group.model?.components?.find(c=>c.id==='MAIN_ENTRY'&&c.kind==='door');
      const utilityDoor=group.userData.utility?.connectors?.[0];
      const anchor=group.userData.anchors?.find(a=>a.id==='FRONT_ENTRY')??(mainDoor&&{position:[mainDoor.x,mainDoor.y,mainDoor.z],direction:[0,0,-1]})??(utilityDoor&&{position:utilityDoor.localPosition,direction:[0,0,-1]});
      const entry=anchor?{position:group.localToWorld(new T.Vector3(...anchor.position)).toArray(),direction:new T.Vector3(...anchor.direction).applyQuaternion(group.quaternion).toArray()}:null;
      const entryState={id,group,dimensions,bounds,entry,coverage:s.family==='house'?'native architectural shell':s.family==='utility'?'native utility component only':'native furnished building geometry',
        localToWorld:(xyz)=>group.localToWorld(new T.Vector3(...xyz)).toArray(),worldToLocal:(xyz)=>group.worldToLocal(new T.Vector3(...xyz)).toArray(),
        collision:()=>group.getCollisionShapes?.()??group.getCollision?.()??group.userData.utility?.collisionShapes??[],navigation:()=>group.getNavigation?.()??(group.userData.utility?{nodes:group.userData.utility.navigationNodes,edges:group.userData.utility.navigationEdges,surfaces:group.userData.utility.walkableSurfaces}:null),
        dispose(){if(live.get(id)!==entryState)return;live.delete(id);group.removeFromParent();release();}};
      if(s.family==='utility')entryState.furnishings=utilityLoot(entryState);
      if(s.family==='apartment')entryState.furnishings=apartmentLoot(entryState);
      live.set(id,entryState);return entryState;
    }catch(e){release();throw e;}
  }
  return {instantiate,liveIds:()=>[...live.keys()],tick(dt,camera){utility.update(dt,camera);},dispose(){if(closed)return;closed=true;for(const a of [...live.values()])a.dispose();houses.dispose();utility.dispose();apartments?.dispose();market?.dispose();}};
}
