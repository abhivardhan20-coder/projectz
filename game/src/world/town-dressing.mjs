/* Contextual placement of supplied Alpha infrastructure and landscape assets.
   Each native factory owns its resources; this scheduler owns leases by terrain cell or parcel. */
import * as T from '../vendor/three.mjs';
import {roads,roadNodes,sites,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,surfaceAt} from './civil-mesh.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {createMarkingLayer,makeSurfaceTexture} from './surface-detail.mjs';
import {yardGrassPlan,yardPointAllowed} from './yard-landscape.mjs';
import {yardHedgePlan,plantGrassClearance,yardShrubAllowed,shrubGroundAllowed,shrubRect,shrubOverlap} from './shrub-layout.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from './district-b-exterior.mjs';
import {trafficFixturePlan,createTrafficVisualClock,trafficVisualPatch,mountTrafficSignal,prepareTrafficDisplayVariants} from './traffic-dressing.mjs';
import {wasteReserved} from './waste-layout.mjs';
import {terrainClutterZones,siteClutterZones,populateClutterZones} from './clutter-layout.mjs';
import {createClutterWorld} from './clutter-world.mjs';
import {createResourceWorld} from './resource-world.mjs';
import {terrainResourceCell,terrainResourcePlan,resourceBounds} from './resource-layout.mjs';
const loaders={
 street:async()=>{const m=await import('../assets/infrastructure/street.mjs');return m.createStreetFurnitureKit(T,{lightBudget:0});},
 electrical:async()=>{const m=await import('../assets/infrastructure/electrical.mjs');return m.createUtilityInfrastructureKit(T);},
 boundary:async()=>{const m=await import('../assets/architecture/boundary.mjs');return m.createBoundaryConstructionKit({THREE:T});},
 traffic:async()=>{const m=await import('../assets/infrastructure/traffic.mjs');return m.createTrafficInfrastructureKit({THREE:T});},
 drainage:async()=>{const m=await import('../assets/infrastructure/drainage.mjs');return m.createUrbanDrainageKit({THREE:T});},
 dumpster:async()=>{const m=await import('../assets/infrastructure/dumpster.mjs');return m.createUrbanDumpsterLibrary({THREE:T});},
 workshop:async()=>{const m=await import('../assets/equipment/workshop.mjs');return m.createWorkshopToolKit({THREE:T});}
};
const parcels=sites.map(s=>s.bounds.map(x=>x*scale)),roadBounds=roads.map(physicalRoadBounds);
const nodes=Object.values(roadNodes).map(a=>a.map(x=>x*scale));
const inBounds=(x,z,p,[a,b,c,d])=>x+p>a&&x-p<c&&z+p>b&&z-p<d;
const cell=(x,z)=>Math.floor(x/30)+':'+Math.floor(z/30);
const worldOK=(x,z,p)=>x-p>=0&&z-p>=0&&x+p<300&&z+p<300&&heightAt(x,z)>.16;
const land=(x,z,p)=>worldOK(x,z,p)&&!parcels.some(b=>inBounds(x,z,p,b))&&!roadBounds.some(b=>inBounds(x,z,p,b));
const all=[];
function place(key,id,x,z,yaw,pad,extra={}){
 if(!worldOK(x,z,pad))return;
 if(!extra.road&&!land(x,z,pad))return;
 if(extra.road&&surfaceAt(x,z)!=='asphalt')return;
 if(all.some(p=>Math.hypot(x-p.x,z-p.z)<p.pad+pad+.12))return;
 all.push({key,id,x,z,yaw,pad,...extra,identity:'town:'+key+':'+id+':'+all.length});
}
for(const [rIndex,r] of roads.entries()){
 const a=r.from.map(x=>x*scale),b=r.to.map(x=>x*scale),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
 const yaw=Math.atan2(-ux,-uz),point=(t,side)=>[a[0]+ux*t-uz*side,a[1]+uz*t+ux*side];
 const add=(key,id,t,side,pad,extra={})=>{const [x,z]=point(t,side);if(nodes.some(n=>Math.hypot(x-n[0],z-n[1])<7))return;place(key,id,x,z,yaw+(side<0?Math.PI:0),pad,extra);};
 for(let t=12;t<length-8;t+=25){const side=(Math.round(t/25)+rIndex)%2===0?1:-1;add('street','URBAN_Streetlight',t,side*7.35,.85,{block:.24});}
 for(let t=18;t<length-8;t+=43){const side=rIndex%2?1:-1;add('electrical','UTILITY_WoodenPole',t,side*8.05,1.3,{block:.25});}
 for(let t=9;t<length-8;t+=32){
  add('street','URBAN_FireHydrant',t,-6.8,.32,{block:.3});
  add('drainage','DRAIN_StormDrainGrate',t,2.8,.35,{road:true,offset:.025});
 }
 if(length>23){add('traffic','TRAFFIC_StopSign',7.5,7.2,.55,{block:.23});add('traffic','TRAFFIC_StreetNameSign',length-7.5,-7.2,.6,{block:.23});}
 if(length>45){
  add('street','URBAN_PublicBench',length*.55,7.7,1,{block:.75});
  add('street','URBAN_PublicTrashBin',length*.55+2,7.0,.4,{block:.36});
  add('street','URBAN_BicycleRack',length*.3,-8.2,1.2,{block:.45});
  add('wave:shrubs-r02','SW-06-04',length*.72,8.1,.9);
 }
 if(rIndex%3===0&&length>30){add('drainage','DRAIN_ManholeCover',length*.48,0,.45,{road:true,offset:.028});add('electrical','UTILITY_RoadsideCabinet',length*.72,-7.6,1,{block:.65});}
}
// Place one courtyard population in terrain-cell ownership, with full asset
// footprint clearance from the shared paths, not just a centre-point check.
const [bcx,bcz]=B_EXTERIOR.center,clearCourt=(x,z,p)=>!districtBSurfaceAt(x,z)&&Array.from({length:12},(_,i)=>i*Math.PI/6).every(t=>!districtBSurfaceAt(x+Math.cos(t)*p,z+Math.sin(t)*p));
for(const [i,[x,z]] of [[bcx+3,bcz-10],[bcx-3,bcz+10],[bcx-7,bcz-4],[bcx+7,bcz+4]].entries()){if(!clearCourt(x,z,1.1))continue;place('street','URBAN_PublicBench',x,z,i*Math.PI/2,1.1,{block:.7});if(clearCourt(x+1.8,z,.4))place('street','URBAN_PublicTrashBin',x+1.8,z,.3,.36,{block:.32});}
for(const [i,[x,z]] of [[bcx-6,bcz-12],[bcx+6,bcz+12],[bcx-6,bcz+4],[bcx+6,bcz-4]].entries())if(clearCourt(x,z,1.15))place('wave:shrubs-r02',['SW-04-01','SW-05-01'][i%2],x,z,i,1.15);
// Keep original non-traffic IDs; replace generic sign sprinkling atomically.
const planned=all.filter(p=>p.key!=='traffic');planned.push(...trafficFixturePlan(planned));
export function townPlan(id){return planned.filter(p=>cell(p.x,p.z)===id).map(p=>({...p,options:p.options?{...p.options}:undefined}));}
const overlap=(b,p)=>p.x+p.pad>b.min.x&&p.x-p.pad<b.max.x&&p.z+p.pad>b.min.z&&p.z-p.pad<b.max.z;
export function yardPlan(site){
 const s=sites.find(v=>v.id===site.id);if(!s||!site.bounds||s.family==='apartment')return [];
 const [a,b,c,d]=s.bounds.map(x=>x*scale),out=[],front=s.entry,center=s.center.map(x=>x*scale);
 const entry=site.entry?.position??[center[0],0,center[1]],safe=(x,z,p)=>!overlap(site.bounds,{x,z,pad:p+.3})&&worldOK(x,z,p)&&x-p>=a&&x+p<=c&&z-p>=b&&z+p<=d&&((front==='N'||front==='S')?Math.abs(x-entry[0])>p+2:Math.abs(z-entry[2])>p+2);
 const add=(key,id,x,z,pad,yaw=0,extra={})=>{if(safe(x,z,pad)&&!out.some(p=>Math.hypot(x-p.x,z-p.z)<p.pad+pad+.3))out.push({key,id,x,z,pad,yaw,identity:'yard:'+s.id+':'+out.length,...extra});};
 const index=sites.indexOf(s);
 if(s.family==='house'){
  const frontZ=front==='S'?d-1.2:b+1.2,backZ=front==='S'?b+2.5:d-2.5;
  add('street','URBAN_CurbsideMailbox',entry[0]+2.8,frontZ,.35,front==='S'?Math.PI:0,{block:.22});
  for(const [i,[x,z]] of [[a+4.5,front==='S'?b+4.5:d-4.5],[c-4.5,front==='S'?d-4.5:b+4.5]].entries())add('wave:woodland-r03',['T4-01','T1-02','T2-03'][(index+i)%3],x,z,3.4,index*.7+i,{tree:true});
  add('wave:shrubs-r02','SW-04-01',c-1.7,frontZ,1.05,index);
  add('wave:shrubs-r02','SW-05-01',a+1.7,frontZ,1.05,index+1);
  const side=a+1.8,fenceZ=(b+d)/2;
  add('boundary',index%2?'BOUNDARY_WoodenPrivacyFence':'BOUNDARY_PicketFence',side,fenceZ,1.55,Math.PI/2,{length:2.5,height:index%2?1.35:.95,block:1.4});
  add('boundary','BOUNDARY_PicketFence',c-1.8,fenceZ,1.55,Math.PI/2,{length:2.5,height:.95,block:1.4});
  add('wave:ground-clutter','GC-09-01',a+2,frontZ+((front==='S')?-2:2),.55,index);
  const garden=['SW-03-01','SW-03-03','SW-10-03','SW-09-01','SW-05-03','SW-04-01'];
  const plant=(x,z,i)=>{if(yardPointAllowed(site,x,z,1.35))add('wave:shrubs-r02',garden[(index+i)%garden.length],x,z,1.35,(index+i)*1.3);};
  const bb=site.bounds;
  let k=0;for(let z=bb.min.z+1;z<=bb.max.z-1;z+=3.7){plant(bb.min.x-1.9,z,k++);plant(bb.max.x+1.9,z,k++);}
  for(let x=a+2.2;x<c-1.6;x+=3.8){plant(x,frontZ+((front==='S')?-1.8:1.8),k++);if(k%2===0&&yardPointAllowed(site,x,backZ,1.3))add('wave:shrubs-r02','SW-01-01',x,backZ,1.3,index*.4);}
  for(let x=bb.min.x-1;x<bb.max.x+2;x+=4.1){const z=front==='S'?bb.min.z-1.6:bb.max.z+1.6;if(yardPointAllowed(site,x,z,.8))add('wave:ground-clutter','GC-12-07',x,z,.8,index+x);}

 }else{
  if(s.id==='C01')for(const side of [-1,1])for(const [n,x] of [4.3,7.16,10.04].entries())
   add('wave:shrubs-r02',['SW-04-01','SW-05-01','SW-03-03'][n],entry[0]+side*x,entry[2]+4.87,1.26,n*1.77+side);
  for(const [x,z] of [[a+1.8,b+1.8],[c-1.8,d-1.8],[a+1.8,d-1.8]])add('wave:shrubs-r02','SW-05-01',x,z,1.15,index);
  if(site.id!=='F01')add('electrical','UTILITY_RoadsideCabinet',a+1.4,b+1.4,1,0,{block:.7});
  add('street','URBAN_PublicBench',c-2,d-2,1.1,Math.PI,{block:.7});
  if((s.district==='E'||s.district==='F')&&!site.group.utilityControls){
   add('traffic','TRAFFIC_ConstructionBarrier',a+2,d-2,1.1,0,{block:.95});
  }
 }
 const safeRows=out.filter(p=>!wasteReserved(site,p));
 const hedges=yardHedgePlan(site,safeRows);
 return [...safeRows,...hedges];
}
// Merge non-animated factory meshes by material and attribute layout. Keep native materials
// (including generated textures) and leases alive. Unsupported mesh types stay untouched.
export function compact(group,staticHydrant=false){
 group.updateMatrixWorld(true);const meshes=[];let supported=true;
 group.traverse(o=>{if(!o.isMesh)return;if(o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.geometry?.getAttribute('position')||o.geometry.drawRange.count!==Infinity){supported=false;return;}meshes.push(o);});
 if(!supported||meshes.length<(staticHydrant?4:8))return null;
 if(staticHydrant&&meshes.some(o=>o.material.transparent||!o.castShadow||!o.receiveShadow))return null;
 const buckets=new Map(),inverse=group.matrixWorld.clone().invert();
 for(const o of meshes){const a=o.geometry.attributes,names=Object.keys(a).sort();if(names.some(k=>!['position','normal','uv','color'].includes(k)))return null;
  const key=o.material.uuid+'|'+names.join(',');if(!buckets.has(key))buckets.set(key,{material:o.material,entries:[],names});buckets.get(key).entries.push(o);
 }
 if(buckets.size>=meshes.length)return null;
 const root=new T.Group(),owned=[];
 if(staticHydrant){root.name=group.name;root.userData=group.userData;}
 for(const b of buckets.values()){
  const arrays=Object.fromEntries(b.names.map(k=>[k,[]])),index=[];let offset=0,valid=true;
  for(const o of b.entries){const geo=o.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));const pos=geo.attributes.position;
   for(const k of b.names){const attr=geo.attributes[k];if(attr.isInterleavedBufferAttribute){valid=false;break;}for(const n of attr.array)arrays[k].push(n);}
   if(geo.index){for(const n of geo.index.array)index.push(n+offset);}else{for(let i=0;i<pos.count;i++)index.push(i+offset);}offset+=pos.count;geo.dispose();if(!valid)break;
  }
  if(!valid){for(const g of owned)g.dispose();return null;}
  const geo=new T.BufferGeometry();for(const k of b.names){const src=b.entries[0].geometry.attributes[k];geo.setAttribute(k,new T.Float32BufferAttribute(arrays[k],src.itemSize,src.normalized));}geo.setIndex(index);geo.computeBoundingSphere();owned.push(geo);const mesh=new T.Mesh(geo,b.material);mesh.castShadow=staticHydrant;mesh.receiveShadow=true;root.add(mesh);
 }
 return {root,dispose(){for(const g of owned)g.dispose();root.clear();}};
}
export function createTownDressing({onError=()=>{},enabled=true,modularRoads=false,roadSurface=null,naturalClutter=false,climbing=null,shrubs=null,groundTrees=async()=>[]}={}){
 const wave=createWaveLibrary(),kits=new Map(),owners=new Map(),materials={yellow:new T.MeshBasicMaterial({color:0xc1a052,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}),white:new T.MeshBasicMaterial({color:0xc4c2b1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})};
 let current=null,closed=false,seq=0,signalState=null;
 const trafficClock=createTrafficVisualClock(),signals=new Map(),clutter=createClutterWorld({roadSurface,onError}),resources=createResourceWorld({onError});let actor=null,currentEnvironment={};
 const walkwayMaterial=new T.MeshStandardMaterial({color:0xffffff,map:makeSurfaceTexture('sidewalk',256),roughness:.98,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 function register(id,parent,plan,isSite=false){if(!enabled)return;const root=new T.Group();root.name='Town detail:'+id;parent.add(root);parent.updateWorldMatrix(true,false);root.matrix.copy(parent.matrixWorld).invert();root.matrixAutoUpdate=false;owners.set(id,{id,root,parent,plan,index:0,leases:[],blocks:[],ids:[],grass:0,shadows:[],cancelled:false,isSite});}
 // Reserve actual town props, organic litter zones and the existing
 // deterministic resource footprints/approaches before natural decoration.
 function terrainReservations(id){
  const [i,j]=id.split(':').map(Number),cell=[i*30,j*30,(i+1)*30,(j+1)*30],near=b=>b[0]<cell[2]+.6&&b[2]>cell[0]-.6&&b[1]<cell[3]+.6&&b[3]>cell[1]-.6;
  const zones=terrainClutterZones(id,planned,{modular:modularRoads}),reserved=planned.filter(p=>p.pad>0).map(p=>[p.x-p.pad-.15,p.z-p.pad-.15,p.x+p.pad+.15,p.z+p.pad+.15]).filter(near);reserved.push(...zones.map(z=>z.bounds));
  return {zones,reserved};
 }
 function terrainResources(id){
  const owner=owners.get('cell:'+id);
  if(owner?.resourcePlan)return owner.resourcePlan;
  const job=(async()=>{const {zones,reserved}=terrainReservations(id),trees=naturalClutter?await groundTrees():[];const states=populateClutterZones(zones,'cell:'+id,{roadSurface});return terrainResourcePlan(id,states,{natural:naturalClutter?{trees,reserved}:null});})();
  if(owner)owner.resourcePlan=job;return job;
 }
 async function naturalClutterReservations(id){
  const {reserved}=terrainReservations(id);
  if(terrainResourceCell(id))for(const r of await terrainResources(id)){
   const b=resourceBounds(r,2),co=Math.abs(Math.cos(r.worldYaw)),si=Math.abs(Math.sin(r.worldYaw)),hx=(b.size[0]*co+b.size[2]*si)/2,hz=(b.size[0]*si+b.size[2]*co)/2,[x,,z]=r.worldPosition;
   reserved.push([Math.min(r.bounds.min[0],x-hx)-.18,Math.min(r.bounds.min[2],z-hz)-.18,Math.max(r.bounds.max[0],x+hx)+.18,Math.max(r.bounds.max[2],z+hz)+.18],[r.worldApproach[0]-.5,r.worldApproach[2]-.5,r.worldApproach[0]+.5,r.worldApproach[2]+.5]);
  }
  return reserved;
 }
 function shrubTasks(id,plan,site=null){
  if(!shrubs)return plan;const rows=plan.filter(p=>p.key==='wave:shrubs-r02'&&(site?yardShrubAllowed(site,p):shrubGroundAllowed(p)));
  const other=plan.filter(p=>p.key!=='wave:shrubs-r02');if(!rows.length)return other;
  const [x,z]=[rows.reduce((n,p)=>n+p.x,0)/rows.length,rows.reduce((n,p)=>n+p.z,0)/rows.length];
  return [...other,{key:'shrub-batch',id:'shrubs:'+id,x,z,rows}];
 }
 function registerTile(tile){if(!enabled)return;const plan=townPlan(tile.id).filter(p=>!modularRoads||p.key!=='drainage').sort((a,b)=>Number(!!b.signal)-Number(!!a.signal)),zones=terrainClutterZones(tile.id,planned,{modular:modularRoads});const [i,j]=tile.id.split(':').map(Number);if(zones.length)plan.splice(Math.min(plan.length,Math.max(1,plan.filter(p=>p.signal).length)),0,{key:'clutter-zone',id:'R01:'+tile.id,x:(i+.5)*30,z:(j+.5)*30,zones});if(terrainResourceCell(tile.id))plan.push({key:'resource-zone',id:'R01:resource:'+tile.id,x:(i+.5)*30,z:(j+.5)*30});register('cell:'+tile.id,tile.group,shrubTasks('cell:'+tile.id,plan));if(modularRoads)return;const owner=owners.get('cell:'+tile.id),lines=createMarkingLayer(tile.id,materials);owner.root.add(lines);owner.leases.push(()=>{lines.traverse(o=>o.geometry?.dispose());lines.removeFromParent();});}
 walkwayMaterial.bumpMap=walkwayMaterial.map;
 walkwayMaterial.bumpScale=.014;
 function registerSite(site){
  const id='site:'+site.id,plan=yardPlan(site),clear=plantGrassClearance(plan.filter(p=>p.key==='wave:shrubs-r02')),grass=yardGrassPlan(site,{clear}).map(g=>({...g,points:g.points.filter(clear)})).filter(g=>g.points.length),clutterTask={key:'clutter-zone',id:'R01:'+site.id,x:site.group.position.x,z:site.group.position.z,site,reserved:plan};const resourceTask=['A01','A06','B01','C01','D01','F01','G01'].includes(site.id)?[{key:'resource-zone',id:'R01:resource:'+site.id,x:site.group.position.x,z:site.group.position.z,site}]:[];register(id,site.group,[...grass.slice(0,1),clutterTask,...resourceTask,...grass.slice(1),...shrubTasks(id,plan,site)],true);
  const o=owners.get(id),s=sites.find(s=>s.id===site.id);if(!o||!site.entry||!s)return;
  const service=s.id==='C01'||s.id==='E01'||s.id==='F01'||s.id==='D01';
  if(s.family!=='house'&&!service)return;
  // Project actual porch and garage anchors along the outward bearing. The
  // shell bounds include the roof and are not the ends of the front steps.
  const [dx,,dz]=site.entry.direction,p=[],uv=[],idx=[];
  const entrances=service?[
   ...(s.id==='E01'?[{id:'BAY',position:[5.375,0,-11.54],width:11.08}]:[]),
   {id:'FRONT_WALK',world:s.id==='C01'?site.localToWorld([0,.03,-7.61]):site.entry.position,width:s.id==='C01'?5.62:s.id==='F01'?4.18:s.id==='D01'?3.15:1.48}
  ]:site.group.userData.anchors??[];
  for(const a of entrances){
   if(!['FRONT_WALK','DRIVEWAY','BAY'].includes(a.id))continue;
   const [ex,,ez]=a.world??site.localToWorld(a.position),drive=a.id==='DRIVEWAY',half=service?a.width/2:drive?1.72:.675;
   let end=0;
   for(;end<30;end+=.15){
    const x=ex+dx*end,z=ez+dz*end;
    if(x<0||z<0||x>=300||z>=300)break;
    if(surfaceAt(x,z)==='sidewalk'||surfaceAt(x,z)==='asphalt')break;
   }
   if(end<.6||end>=30)continue;
   // Sample across as well as along the approach at the sloping service lots.
   const steps=Math.ceil(end/.32),strips=service?Math.ceil(half*2/.62):1;
   for(let j=0;j<strips;j++){
    // Existing lights, rack and hydrant at the street constrain each
    // mouth. Ease outward from the landing without moving those props.
    const section=(t,r)=>{
     const taper=Math.min(1,t/(s.id==='C01'?4.6:10)),factor=Math.min(1,t/end*1.39);
     const shift=factor*factor*(3-2*factor);
     if(s.id==='C01')return (half-1.36*taper)*r-1.34*shift;
     if(s.id==='D01')return half*r-.65*shift;
     if(a.id==='BAY')return (half-4*taper)*r-1.17*shift;
     return half*r;
    };
    for(let i=0;i<=steps;i++){
     const t=end*i/steps,u=Math.max(0,1-(end-t)/1.8),v=p.length/3;
     for(const side of [j,j+1]){
      const r=side*2/strips-1,k=section(t,r),x=ex+dx*t-dz*k,z=ez+dz*t+dx*k;
      const edge=section(end,r),endX=ex+dx*end-dz*edge,endZ=ez+dz*end+dx*edge;
      const roadY=u>0?roadSurface?.(endX,endZ):null;
      const rise=Number.isFinite(roadY)?Math.max(0,Math.min(.25,roadY-heightAt(endX,endZ)-.034)):0;
      const ramp=rise*u*u*(3-2*u);
      p.push(x,heightAt(x,z)+.034+ramp+(drive?.046*Math.max(0,1-t):0),z);
      uv.push(k/(service?2.9:drive?3.44:1.35),t/(service?2.9:4));
     }
     if(i)idx.push(v-2,v-1,v,v-1,v+1,v);
    }
   }
  }
  if(!p.length)return;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new T.Mesh(geo,walkwayMaterial);mesh.name='Entry path:'+site.id;mesh.receiveShadow=true;o.root.add(mesh);o.leases.push(()=>{geo.dispose();mesh.removeFromParent();});
 }
 function remove(id){const o=owners.get(id);if(!o)return;o.cancelled=true;owners.delete(id);shrubs?.remove(id.startsWith('cell:')?'town:'+id.slice(5):id);clutter.remove(id);resources.remove(id);for(const f of o.leases)f();o.root.removeFromParent();o.root.clear();}
 const kitFor=key=>{if(!kits.has(key))kits.set(key,loaders[key]());return kits.get(key);};
 async function prepareTrafficDisplays(checkpoint){
  if(closed||!enabled)return 0;
  const kit=await kitFor('traffic');
  if(closed)return 0;
  return prepareTrafficDisplayVariants(kit,async measurement=>{
   if(closed)throw Error('Traffic preparation cancelled');
   await checkpoint(measurement);
   if(closed)throw Error('Traffic preparation cancelled');
  });
 }
 async function mount(o,p){
  let h,packed,appliedSignalPatch;
  try{
   if(p.key==='resource-zone'){let options={};if(!p.site&&naturalClutter){const specs=await terrainResources(o.id.slice(5)),project=await wave.prepareGroundResourceProjection();if(closed||o.cancelled)return;options={specs,project};}const r=resources.mount(o.id,o.root,p.site??null,clutter.states(o.id),options);if(r)for(const s of r.rows)o.ids.push(s.spec.asset);return;}
   if(p.key==='clutter-zone'){const zones=p.site?siteClutterZones(p.site,p.reserved):p.zones;const r=clutter.mount(o.id,o.root,zones,p.site??null,actor);if(r)for(const s of r.states)o.ids.push(s.assetId);return;}
   if(p.key==='shrub-batch'){
    const r=await shrubs.mount(o.id.startsWith('cell:')?'town:'+o.id.slice(5):o.id,o.root,p.rows,currentEnvironment);
    if(closed||o.cancelled)return;
    for(const v of r?.rows??[]){o.ids.push(v.asset);o.shadows.push({x:v.position[0],z:v.position[2],pad:v.placement.pad,radius:.18});}
    return;
   }
   if(p.key==='grass-batch'){
    h=await wave.grassBatch(p.id,p.points);if(closed||o.cancelled){h.dispose();return;}
    o.root.add(h.group);o.grass+=p.points.length;o.ids.push(p.id);o.leases.push(()=>h.dispose());return;
   }
   const options={instanceId:p.identity+':'+(++seq),lod:2,seed:413,quality:'low',length:p.length,height:p.height,...p.options};
   if(p.key.startsWith('wave:'))h=await wave.create(p.key.slice(5),p.id,{lod:p.tree?3:2,seed:413});
   else if(p.signal){const mounted=await mountTrafficSignal(kitFor(p.key),p.id,options,p.signal,()=>signalState??trafficClock(0,false),()=>closed||o.cancelled);if(!mounted)return;h=mounted.handle;appliedSignalPatch=mounted.patch;}
   else h=(await kitFor(p.key)).create(p.id,options);
   const release=()=>{packed?.dispose();(h.release??h.dispose)?.call(h);};
   if(closed||o.cancelled){release();return;}
   let root=h.root??h.group;if(!root?.isObject3D){release();throw Error('Native model has no root');}
   if(!p.key.startsWith('wave:')&&!p.signal){packed=compact(root,p.id==='URBAN_FireHydrant');if(packed)root=packed.root;}
   const ground=p.trafficFixture?(roadSurface?.(p.x,p.z)??heightAt(p.x,p.z)):heightAt(p.x,p.z);
   root.position.set(p.x,ground+(p.offset??0),p.z);root.rotation.y=p.yaw;root.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(root,true);
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)){release();return;}
   if(!o.isSite&&!p.road&&(parcels.some(q=>b.min.x<q[2]&&b.max.x>q[0]&&b.min.z<q[3]&&b.max.z>q[1])||(!p.trafficFixture&&roadBounds.some(q=>b.min.x<q[2]&&b.max.x>q[0]&&b.min.z<q[3]&&b.max.z>q[1])))){release();return;}
   if(p.tree)root.traverse(m=>{if(m.isMesh)m.castShadow=true;});
   o.root.add(root);o.ids.push(p.id);
   if(p.signal)signals.set(p.identity,{h,signal:p.signal,last:JSON.stringify(appliedSignalPatch)});
   o.leases.push(()=>{signals.delete(p.identity);root.removeFromParent();release();});
   if(climbing&&p.key==='boundary'&&p.id==='BOUNDARY_WoodenPrivacyFence')climbing.fence(o,root,h,p.identity);
   if(p.trafficFixture)for(const c of h.getCollisionDescriptors?.()??[]){if(!c.navigation)continue;const [cx,cy,cz]=c.center,cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);const radius=c.shape==='cylinder'?c.radius:Math.hypot(c.size[0],c.size[2])/2;const height=c.height??c.size[1];o.blocks.push({x:p.x+cos*cx+sin*cz,z:p.z-sin*cx+cos*cz,y:ground+cy-height/2,r:radius,h:height});}
   if(p.block)o.blocks.push({x:p.x,z:p.z,y:heightAt(p.x,p.z),r:p.block,h:Math.min(2.5,b.max.y-b.min.y)});
   if(p.tree||p.key==='wave:shrubs-r02')o.shadows.push({x:p.x,z:p.z,pad:Math.max(.45,Math.min(4,p.pad)),radius:Math.max(.1,Math.min(.4,p.pad*.15))});
   if(p.tree)for(const v of h.blocks??[]){if(v.radius>0&&v.height>0)o.blocks.push({x:p.x,z:p.z,y:heightAt(p.x,p.z),r:v.radius,h:v.height});}
  }catch(e){if(h){try{packed?.dispose();(h.release??h.dispose)?.call(h);}catch{}}onError('town detail',p.id,e);}
 }
 function tick(tiles,activeSites,environment){
  if(closed||!enabled)return;
  currentEnvironment=environment??{};signalState=trafficClock(environment?.worldTime,environment?.power);wave.setGroundClutterMoisture(environment?.wetness??environment?.rain??0);
  for(const v of signals.values()){const patch=trafficVisualPatch(v.signal,signalState),key=JSON.stringify(patch);if(v.last!==key){const result=v.h.command({type:'patch',patch});if(result.ok)v.last=key;else onError('traffic signal',v.h.id,new Error(result.reason));}}
  const active=[...tiles.map(t=>'cell:'+t.id),...activeSites.map(s=>'site:'+s.id)];actor=environment?.actorPosition;
  if(current)return;clutter.tick(active,environment);resources.tick(active,environment);
  const list=active.map(id=>owners.get(id)).filter(o=>o&&!o.cancelled&&o.index<o.plan.length);
  if(actor)list.sort((a,b)=>{const p=a.plan[a.index],q=b.plan[b.index];const cost=p=>Math.hypot(p.x-actor[0],p.z-actor[2])-(p.key==='grass-batch'?18:0);return cost(p)-cost(q);});
  const o=list[0];if(!o)return;const p=o.plan[o.index++];
  current=new Promise(resolve=>setTimeout(resolve,0)).then(()=>{if(!closed&&!o.cancelled)return mount(o,p);}).finally(()=>{current=null;});
 }
 function obstructs(tiles,activeSites,p,{radius,height,from=null}){
  for(const id of [...tiles.map(t=>'cell:'+t.id),...activeSites.map(s=>'site:'+s.id)])for(const b of owners.get(id)?.blocks??[]){
   if(p[1]+height<=b.y||p[1]+.025>=b.y+b.h)continue;
   const d=Math.hypot(p[0]-b.x,p[2]-b.z);if(d>=radius+b.r)continue;
   if(from&&d>Math.hypot(from[0]-b.x,from[2]-b.z)+1e-6)continue;return true;
  }return false;
 }
 return {clutter,resources,prepareTrafficDisplays,naturalClutterReservations,registerTile,registerSite,removeTile:id=>remove('cell:'+id),removeSite:id=>remove('site:'+id),tick,obstructs,whenIdle:()=>current??Promise.resolve(),shadowCasters:(tiles,sites)=>[...tiles.map(t=>'cell:'+t.id),...sites.map(s=>'site:'+s.id)].flatMap(id=>owners.get(id)?.shadows??[]),stats:()=>({clutter:clutter.stats(),resources:resources.stats(),traffic:{mounted:signals.size,phase:signalState?.phase??'unpowered',power:signalState?.powered??false,ns:signalState?.ns??'off',ew:signalState?.ew??'off',pedestrian:signalState?.pedestrian??'off'},yardGrass:[...owners.values()].reduce((n,o)=>n+o.grass,0),owners:owners.size,placed:[...owners.values()].reduce((n,o)=>n+o.ids.length,0),models:[...new Set([...owners.values()].flatMap(o=>o.ids))]}),async close(){closed=true;for(const id of [...owners.keys()])remove(id);await current;clutter.close();resources.close();await wave.close();for(const p of kits.values()){try{(await p).dispose();}catch{}}for(const m of Object.values(materials))m.dispose();walkwayMaterial.map.dispose();walkwayMaterial.dispose();}};
}
