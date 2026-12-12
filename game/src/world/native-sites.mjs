/* Placement adapter for authored native resources. Resource rights remain under review. */
import * as T from '../vendor/three.mjs';
import {HillviewHouseFactory} from '../assets/architecture/hillview-house-finishes.mjs';
import {makeUtilityFactory,createHillviewUtility} from './utility-hillview.mjs';
import {ApartmentBuildingFactory} from '../assets/architecture/apartment.mjs';
import {prepareHillviewApartment,registerHillviewApartment} from './apartment-hillview.mjs';
import {SupermarketAssetFactory} from '../assets/retail/market.mjs';
import {prepareHillviewMarket,registerHillviewMarket} from './market-hillview.mjs';
import {sites,scale,grade,fitSite} from './layout.mjs';
import {utilityLoot} from './workshop-detail.mjs';
import {apartmentLoot} from './apartment-loot.mjs';
const frontYaw=Object.freeze({N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2});
export const nativeSiteIds=Object.freeze(sites.filter(s=>['house','utility','apartment','market'].includes(s.family)).map(s=>s.id));
// A showcase's 100x100 m display pad must not overlap independently authored town parcels.
export const prepareApartment=prepareHillviewApartment;
export const prepareMarket=prepareHillviewMarket;
export function makeSiteLibrary({textureSize=128,utilityQuality='balanced',serviceWaste=false}={}){
  const houses=new HillviewHouseFactory(T,{textureSize});
  const utility=makeUtilityFactory(utilityQuality);
  // Instantiate expensive material libraries only when a building family is needed.
  let apartments,market;
  const live=new Map();let closed=false;
  function instantiate(id,{lod=1}={}){
    if(closed)throw Error('Site library disposed');
    if(live.has(id))throw Error('Duplicate live site: '+id);
    const s=sites.find(x=>x.id===id);if(!s||!nativeSiteIds.includes(id))throw Error('Native site not integrated: '+id);
    const seed=48291+sites.indexOf(s)*7919;let group,registry;
    if(s.family==='house')group=houses.createHouse({id,variant:s.variant,floors:s.storeys,seed,lod});
    else if(s.family==='utility')group=createHillviewUtility(utility,id,{seed,lod,serviceWaste});
    else if(s.family==='apartment'){
      apartments??=new ApartmentBuildingFactory({quality:'low'});registry=apartments.instances;
      group=registerHillviewApartment(apartments,prepareApartment(s,seed),id);
    }else{
      market??=new SupermarketAssetFactory({quality:'low',seed});registry=market.instances;
      group=registerHillviewMarket(market,prepareMarket(seed));
    }
    const release=()=>{registry?.delete(group);group.dispose();};
    try{
      const local=new T.Box3().setFromObject(group,true);
      const dimensions=local.getSize(new T.Vector3()).toArray();const fit=fitSite(id,dimensions);
      if(!fit.fits||!dimensions.every(n=>Number.isFinite(n)&&n>0))throw Error('Native dimensions do not fit: '+id+' '+dimensions.join(','));
      const yaw=frontYaw[s.entry];group.rotation.y=yaw;
      const center=s.family==='utility'?new T.Vector3():local.getCenter(new T.Vector3());center.y=['apartment','market','utility'].includes(s.family)?0:local.min.y;center.applyAxisAngle(new T.Vector3(0,1,0),yaw);
      group.position.set(s.center[0]*scale-center.x,grade(...s.center)-center.y,s.center[1]*scale-center.z);
      group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group,true);
      const [x0,z0,x1,z1]=s.bounds.map(x=>x*scale);if(bounds.min.x<x0-.01||bounds.min.z<z0-.01||bounds.max.x>x1+.01||bounds.max.z>z1+.01)throw Error('Transformed asset exceeds assigned parcel: '+id);
      const mainDoor=group.model?.components?.find(c=>c.id==='MAIN_ENTRY'&&c.kind==='door');
      const utilityDoor=group.userData.utility?.connectors?.[0];
      const anchor=group.userData.anchors?.find(a=>a.id==='FRONT_ENTRY')??(mainDoor&&{position:[mainDoor.x,mainDoor.y,mainDoor.z],direction:[0,0,-1]})??(utilityDoor&&{position:utilityDoor.localPosition,direction:[0,0,-1]});
      const entry=anchor?{position:group.localToWorld(new T.Vector3(...anchor.position)).toArray(),direction:new T.Vector3(...anchor.direction).applyQuaternion(group.quaternion).toArray()}:null;
      const entryState={id,group,dimensions,bounds,entry,coverage:s.family==='house'?'native architectural shell':s.family==='utility'?'native modular utility site':'native furnished building geometry',
        localToWorld:(xyz)=>group.localToWorld(new T.Vector3(...xyz)).toArray(),worldToLocal:(xyz)=>group.worldToLocal(new T.Vector3(...xyz)).toArray(),
        collision:()=>group.getCollisionShapes?.()??group.getCollision?.()??group.userData.utility?.collisionShapes??[],navigation:()=>group.getNavigation?.()??(group.userData.utility?{nodes:group.userData.utility.navigationNodes,edges:group.userData.utility.navigationEdges,surfaces:group.userData.utility.walkableSurfaces}:null),
        dispose(){if(live.get(id)!==entryState)return;live.delete(id);group.removeFromParent();release();}};
      if(s.family==='utility')entryState.furnishings=utilityLoot(entryState);
      if(s.family==='apartment')entryState.furnishings=apartmentLoot(entryState);
      if(s.family==='market')entryState.furnishings=group.model.stockContainers.map(f=>({...f,loot:{...f.loot}}));
      live.set(id,entryState);return entryState;
    }catch(e){release();throw e;}
  }
  return {instantiate,createWasteEnclosure:id=>utility.create('UTIL_U07',{instanceId:id+':enclosure',width:3.6,depth:3.4,lod:1,seed:1404,condition:'D2',vegetationDensity:0,clutterDensity:0,hostExternalWaste:true}),liveIds:()=>[...live.keys()],tick(dt,camera){utility.update(dt,camera);},dispose(){if(closed)return;closed=true;for(const a of [...live.values()])a.dispose();houses.dispose();utility.dispose();apartments?.dispose();market?.dispose();}};
}
