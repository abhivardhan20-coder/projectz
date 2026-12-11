/* R01 semantic placement: source geometry/profile algorithms, frozen Hillview
 * parcels/roads, native service anchors. All coordinates are physical metres. */
import * as T from '../vendor/three.mjs';
import {sites,roads,roadNodes,scale,chunkSize,size} from './layout.mjs';
import {heightAt,surfaceAt,shorelineAt,terrainTypeAt} from './civil-mesh.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from './district-b-exterior.mjs';
import {serviceWastePlan,WASTE_IDS} from './waste-layout.mjs';
import {groundAt,collisionShape} from '../player/navigation.mjs';
import {roadModulePlan,transformRoadPoint} from './modular-roads.mjs';
import {buildModel,definition,populateZone,createCluster,SpatialHash} from '../assets/environment/clutter.mjs';

export const CLUTTER_REVISION='hillview-clutter-r01-v1';
const M=scale*chunkSize,extent=scale*size;
const parcels=sites.map(s=>({id:s.id,b:s.bounds.map(n=>n*scale)}));
const points=Object.values(roadNodes).map(p=>p.map(n=>n*scale));
const landTypes=new Set(['grass','woodland','verge','sidewalk']);
const blockedTerrain=new Set(['parking','road','ditch','drainage']);
const cond=(dirt=.5,fading=.25,damage=.25,wetness=0)=>({dirt,fading,damage,wetness});
const rect=(x,z,hx,hz)=>[x-hx,z-hz,x+hx,z+hz];
const clip=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
const valid=b=>b[2]-b[0]>.12&&b[3]-b[1]>.12;
const inside=(x,z,b,p=0)=>x>=b[0]-p&&x<=b[2]+p&&z>=b[1]-p&&z<=b[3]+p;
const overlap=(a,b,gap=0)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap;
const boxRect=b=>[b.min.x,b.min.z,b.max.x,b.max.z];
const expanded=(b,p)=>[b[0]-p,b[1]-p,b[2]+p,b[3]+p];
const fromPoints=a=>[Math.min(...a.map(p=>p[0])),Math.min(...a.map(p=>p[2])),Math.max(...a.map(p=>p[0])),Math.max(...a.map(p=>p[2]))];
const worldRect=(site,b,y=0)=>fromPoints([[b[0],y,b[1]],[b[2],y,b[1]],[b[0],y,b[3]],[b[2],y,b[3]]].map(p=>site.localToWorld(p)));
const zone=(id,district,profile,bounds,count,extra={})=>({id,district,profile,bounds,count,density:.8,condition:cond(),...extra});
function rectExclusions(plan){return plan.filter(p=>p.key!=='clutter'&&p.key!=='clutter-zone'&&p.key!=='grass-batch'&&Number.isFinite(p.pad)&&p.pad>0).map(p=>rect(p.x,p.z,p.pad+.12,p.pad+.12));}
function closestRoadNode(x,z){return points.some(p=>Math.hypot(x-p[0],z-p[1])<7);}
function solidFootprints(site,{interior=false}={}){
 const out=[];
 for(const c of site.collision()){
  if(c.walkable||c.blocksMovement===false)continue;
  const s=collisionShape(c);if(!s)continue;
  const [x,y,z]=s.center,[hx,hy,hz]=s.half;if(y-hy>.65||y+hy<.04)continue;
  const co=Math.cos(s.yaw),si=Math.sin(s.yaw);
  out.push(expanded(fromPoints([[-hx,-hz],[hx,-hz],[-hx,hz],[hx,hz]].map(([a,b])=>site.localToWorld([x+co*a+si*b,y,z-si*a+co*b]))),interior?.12:.16));
 }
 return out;
}
function reserveEntry(site){
 if(!site.entry)return [];
 const [x,,z]=site.entry.position,[dx,,dz]=site.entry.direction;
 return [expanded(fromPoints([[x,0,z],[x+dx*24,0,z+dz*24]]),1.65)];
}
function siteGround(site,x,z,roadSurface,indoor){
 const p=roadSurface?.(x,z),y=heightAt(x,z);
 return groundAt({stream:{activeBuildings:()=>[site]},modularRoads:{heightAt:()=>p}},x,z,site.group.position.y+(indoor?.2:.45),.6)??y;
}
export function terrainClutterZones(cellId,reserved=[],{modular=false}={}){
 const [i,j]=cellId.split(':').map(Number),cell=[i*M,j*M,(i+1)*M,(j+1)*M],zones=[],excluded=[...parcels.map(s=>s.b),...rectExclusions(reserved)];
 const add=z=>{const b=clip(z.bounds,cell);if(valid(b))zones.push({...z,bounds:b,exclusions:excluded});};
 // Drain and sidewalk edge traps: stay on the narrow verge, never asphalt
 // or the usable pavement; no placement inside junction/crossing reserves.
 for(const r of roads){
  const [x,z]=r.from.map(n=>n*scale),[xx,zz]=r.to.map(n=>n*scale),len=Math.hypot(xx-x,zz-z),ux=(xx-x)/len,uz=(zz-z)/len;
  for(let t=10,k=0;t<len-9;t+=23,k++){
   const side=(k+r.id.length)%2?1:-1,px=x+ux*t-uz*side*3.75,pz=z+uz*t+ux*side*3.75;
   if(!inside(px,pz,cell)||closestRoadNode(px,pz))continue;
   const id='road:'+r.id+':'+k,profile='sidewalk_corner';
   add(zone(id,'street',profile,rect(px,pz,ux?1.65:.42,uz?1.65:.42),10,{surface:'verge',kinds:[2,3,5,7],condition:cond(.25),density:.65}));
  }
 }
 // Actual drainage hardware anchors: the modular R01/R09 source uses
 // local grate positions (+3.35,-2.7), (-3.35,+2.7). Accumulation stays
 // on the adjacent verge rather than obstructing the grate or roadway.
 const drainPoints=modular?roadModulePlan().filter(q=>!q.junction&&q.stormDrains&&q.asset!=='R09').flatMap(q=>[-1,1].map(side=>{const p=transformRoadPoint(q,[side*4.0,0,-side*2.7],'concrete');return {id:q.id+':'+side,x:p[0],z:p[2],horizontal:Math.abs(Math.sin(q.rotation))>.5};})):reserved.filter(p=>p.id==='DRAIN_StormDrainGrate').map(p=>{const r=roads.find(r=>{const a=r.from.map(v=>v*scale),b=r.to.map(v=>v*scale);return Math.abs(a[0]-b[0])<.01?Math.abs(p.x-a[0])<3.5&&p.z>=Math.min(a[1],b[1])&&p.z<=Math.max(a[1],b[1]):Math.abs(p.z-a[1])<3.5&&p.x>=Math.min(a[0],b[0])&&p.x<=Math.max(a[0],b[0]);});if(!r)return null;const a=r.from.map(v=>v*scale),horizontal=r.from[1]===r.to[1];return {id:p.identity,x:horizontal?p.x:a[0]+Math.sign(p.x-a[0])*3.75,z:horizontal?a[1]+Math.sign(p.z-a[1])*3.75:p.z,horizontal};}).filter(Boolean);
 for(const d of drainPoints){if(!inside(d.x,d.z,cell)||closestRoadNode(d.x,d.z))continue;add(zone('drain:'+d.id,'street','storm_drain',rect(d.x,d.z,d.horizontal?1.05:.4,d.horizontal?.4:1.05),8,{kinds:[2,3,5,7],surface:'verge',density:.75,condition:cond(.5)}));}
 // Shared courtyard has one terrain owner per cell, not a copy per block.
 const [cx,cz]=B_EXTERIOR.center;
 for(const [k,[x,z]] of [[cx-6,cz-12],[cx+6,cz+12],[cx-7,cz+4],[cx+7,cz-4]].entries()){
  if(inside(x,z,cell))add(zone('B:windtrap:'+k,'B','sidewalk_corner',rect(x,z,1.7,1.2),14,{kinds:[2,3,5,7],condition:cond(.25),density:.8}));
 }
 // Natural debris pockets along woodland transitions and high-water wrack.
 if(i===0){
  for(const [k,[x,z]] of [[11+(j*7)%7,j*M+5+(j*3)%7],[20+(j*11)%6,j*M+19+(j*5)%6]].entries())add(zone('H:organic:'+j+':'+k,'H','residential',rect(x,z,2.1,2.4),26,{...(k===1&&j%3===0?{cluster:'CLUSTER_BranchLeavesBrick'}:{}),kinds:[6,7],looseDensity:0,leafCoverage:1.25,condition:cond(.25,.25,.25),surface:'woodland'}));
 }
 if(i>=8){
  const z=j*M+11+(j%3)*3,x=shorelineAt(z)-5.1;
  if(inside(x,z,cell))add(zone('I:wrack:'+j,'I','residential',rect(x,z,1.15,2.0),28,{kinds:[2,3,5,6,7],looseDensity:.12,leafCoverage:.65,surface:'wrack',condition:cond(.5,.25,.25,.5)}));
 }
 return zones;
}
export function siteClutterZones(site,reserved=[]){
 const p=parcels.find(s=>s.id===site.id);if(!p)return [];
 const s=sites.find(v=>v.id===site.id),b=p.b,[a,c,d,e]=b,bb=boxRect(site.bounds),zones=[];
 // Modular hedges are planned against the original seeded site clutter.
 // Do not feed their new footprints back into the old RNG population.
 const solids=solidFootprints(site),outside=[...rectExclusions(reserved.filter(p=>!p.hedge)),...reserveEntry(site),...solids];
 // Exclude actual shell rather than a demo footprint. Workshop's rear
 // enclosure is a separate source record; don't exclude its entire yard.
 let shell=bb;
 if(site.id==='D01')shell=worldRect(site,[-18,-12,18,12]);
 if(site.id==='E01'){
  const r=site.group.utilityRecords?.find(r=>r.key==='shell');if(r)shell=boxRect(new T.Box3().setFromObject(r.asset,true));
 }
 if(site.id!=='F01'&&s.family!=='farm')outside.push(expanded(shell,.12));
 if(site.id==='F01')outside.push(expanded(bb,.12));
 // Protect every market exit and loading lane, not just the customer entry.
 if(site.id==='D01'){
  for(const q of site.group.model?.components??[])if(q.kind==='door'&&['REAR_EXIT','RECEIVING_EXIT','LOADING_DOOR'].includes(q.id)){
   const [x,,z]=site.localToWorld([q.x,0,q.z]),loading=q.id==='LOADING_DOOR';
   outside.push(loading?rect(x-7,z,10,2.35):rect(x,z-5,1.35,6.0));
  }
 }
 if(site.id==='E01')for(const v of site.group.userData.utility?.vehicleAnchors??[]){
  const [x,,z]=site.localToWorld(v.localPosition);outside.push(rect(x,z+8,(v.maxWidth??4)/2+1,(v.maxLength??9)/2+9));
 }
 const add=(z,ex=outside)=>{const q=clip(z.bounds,b);if(valid(q))zones.push({...z,bounds:q,exclusions:ex,siteId:site.id});};
 if(s.family==='house'){
  const f=s.entry==='S'?e-1.4:c+1.4,back=s.entry==='S'?c+1.9:e-1.9;
  // Organic drift and paper at the sides of the entrance; no central
  // doorway or garage approach occupation. Larger debris lives in backyards.
  for(const [k,x] of [a+2.0,d-2.0].entries()){
   add(zone(site.id+':front-edge:'+k,s.district,'residential',rect(x,f,1.35,1.0),22,{condition:cond(.25),kinds:[2,3,5,6,7]}));
   add(zone(site.id+':backyard:'+k,s.district,'backyard',rect(x,back,1.6,1.3),12,{kinds:[4,6,7,9,11,12],salvage:true}));
  }
  const [ex,,ez]=site.entry.position,[dx,,dz]=site.entry.direction;
  add(zone(site.id+':abandoned-garment',s.district,'wall_base',rect(ex+dz*2.5+dx*2,ez-dx*2.5+dz*2,.9,.8),6,{cluster:'CLUSTER_CardboardNewspaperCloth',kinds:[4,5,9],condition:cond(.25)}));
 }else if(site.id==='D01'){
  add(zone('D01:storefront-edge','D','wall_base',rect((shell[0]+shell[2])/2-7,shell[3]+1.7,3.2,.85),18,{kinds:[2,3,4,5,7],condition:cond(.25)}));
  // This explicitly authored damaged panel is a genuine native window state.
  // Old saves may keep it intact: the associated glass is then hidden.
  const w=site.group.model?.components?.find(q=>q.id==='FRONT_5.8_03');
  if(w){const [x,,z]=site.localToWorld([w.x,0,w.z]);add(zone('D01:damaged-window:'+w.id,'D','storefront',rect(x,z+1.0,1.5,.76),13,{kinds:[8],windowId:w.id,condition:cond(.5,.25,.5)}));}
  add(zone('D01:rear-packaging','D','alley_edge',rect(shell[0]+6,shell[1]-2.0,3,1.4),20,{kinds:[0,1,2,3,4,5,9],salvage:true}));
  // Stockroom packaging uses the actual native room's floor, not the
  // terrain surface. Preserve the central route and existing stock fixtures.
  const room=site.group.model?.rooms?.find(r=>r.id==='BACKROOM');
  if(room){
   const inner=worldRect(site,[12.0,7.05,17.4,11.4],.15),aisle=worldRect(site,[13.0,6.7,15.8,11.7],.15);
   add(zone('D01:stockroom-packaging','D','wall_base',inner,16,{kinds:[4,5],indoor:true,condition:cond(.25)}),[...solidFootprints(site,{interior:true}),aisle]);
  }
 }else if(site.id==='E01'){
  add(zone('E01:rear-repair-offcuts','E','backyard',rect(shell[0]+5,shell[1]-1.6,3.1,1.1),18,{kinds:[4,6,7,11,12],salvage:true}));
  add(zone('E01:wall-rubble','E','storefront',rect(shell[0]-1.2,(shell[1]+shell[3])/2+3,.85,3.2),18,{kinds:[4,5,10,11],condition:cond(.5,.25,.5)}));
 }else if(site.id==='F01'){
  add(zone('F01:fence-drift','F','wall_base',rect((bb[0]+bb[2])/2-4,bb[1]-1.0,3.5,.7),15,{kinds:[4,5,7],condition:cond(.25)}));
 }else if(site.id==='C01'){
  add(zone('C01:general-litter','C','wall_base',rect(bb[2]+1.7,bb[1]+2.5,1.1,1.8),9,{kinds:[2,3,5,7],condition:cond(.25),density:.45}));
 }else if(s.family==='farm'){
  add(zone('G01:perimeter-organic','G','backyard',rect(a+3,c+1.4,2.1,1.0),18,{kinds:[6,7,12],salvage:true}));
 }
 // Waste corners are anchored to the single R05 service placement, not a
 // second dumpster or its embedded contents. Keep its approach and U07 slab.
 if(WASTE_IDS[site.id]&&(site.id!=='E01'||site.group.userData.utility?.anchors?.['waste:R05_WASTE_BODY'])){
  const w=serviceWastePlan(site),[x,,z]=w.position,profile=site.id==='C01'?'dumpster_maintained':site.id==='B01'?'dumpster_used':'dumpster_abandoned';
  const protectedRects=[rect(x,z,1.25,.68),rect(w.approach[0],w.approach[2],1.5,1.35)];
  if(w.enclosure)protectedRects.push(rect(w.enclosure.position[0],w.enclosure.position[2],2.0,1.9));
  if(site.id==='E01'){const r=site.group.utilityRecords?.find(r=>r.key==='waste');if(r)protectedRects.push(expanded(boxRect(new T.Box3().setFromObject(r.asset,true)),.15));}
  outside.push(...protectedRects);
  const side=site.id==='B01'?1:-1;
  add(zone(site.id+':waste-edge',s.district,profile,rect(x+side*3.1,z+.3,1.5,1.4),site.id==='C01'?12:24,{kinds:site.id==='C01'?[2,3,5]:[0,1,2,3,4,5,9],salvage:site.id!=='C01',condition:cond(site.id==='C01'?.25:.5)}));
  if(site.id==='D01'||site.id==='E01')add(zone(site.id+':service-cluster',s.district,'alley_edge',rect(x-3.4,z-2.0,1.2,.95),8,{cluster:site.id==='E01'?'CLUSTER_MixedAlleyRubble':'CLUSTER_BagBottlesCans',kinds:site.id==='E01'?[0,2,3,4,10,11,12]:[0,2,3,5],salvage:true}));
 }
 return zones;
}
export function clutterFootprint(s,lod=0){
 const [w,,d]=buildModel(s.assetId,s,lod).bounds.size,co=Math.abs(Math.cos(s.yaw)),si=Math.abs(Math.sin(s.yaw));
 return {x:s.position[0],z:s.position[2],hx:(w*s.scale[0]*co+d*s.scale[2]*si)/2,hz:(w*s.scale[0]*si+d*s.scale[2]*co)/2};
}
export function clutterSupport(z,x,y,{site=null,roadSurface=null}={}){
 if(!inside(x,y,z.bounds)||z.exclusions?.some(b=>inside(x,y,b)))return NaN;
 if(z.indoor)return site?siteGround(site,x,y,roadSurface,true):NaN;
 const surface=surfaceAt(x,y),type=terrainTypeAt(x,y);
 if(z.surface==='verge'&&(surface!=='verge'||closestRoadNode(x,y)))return NaN;
 if(z.surface==='woodland'&&(surface!=='woodland'||type==='dirt'))return NaN;
 if(z.surface==='wrack'&&(surface!=='grass'||x>shorelineAt(y)-3.2||heightAt(x,y)<.13))return NaN;
 if(!landTypes.has(surface)||surface==='sidewalk'||blockedTerrain.has(type)||districtBSurfaceAt(x,y))return NaN;
 if(!z.siteId&&parcels.some(p=>inside(x,y,p.b,.015)))return NaN;
 return site?siteGround(site,x,y,roadSurface,false):Math.max(heightAt(x,y),roadSurface?.(x,y)??-Infinity);
}
const asRect=f=>rect(f.x,f.z,f.hx,f.hz);
const separated=(f,q)=>Math.abs(f.x-q.x)>=f.hx+q.hx+.002||Math.abs(f.z-q.z)>=f.hz+q.hz+.002;
export function populateClutterZones(zones,owner,{site=null,roadSurface=null,maxStates=76}={}){
 const states=[],spatial=new SpatialHash(.5),occupied=[],interactive=new Set();
 for(const z of zones){
  if(states.length>=maxStates)break;
  const exclusions=[...(z.exclusions??[]),...occupied],support=(x,y)=>clutterSupport({...z,exclusions},x,y,{site,roadSurface});
  const cfg={zoneId:z.id,profileId:z.profile,chunkId:owner,seed:14011,density:z.density,count:z.count,bounds:z.bounds,exclusions,support,condition:z.condition,looseDensity:z.looseDensity??1,leafCoverage:z.leafCoverage??1};
  const result=z.cluster?createCluster({...cfg,definitionId:z.cluster,clusterId:z.id+':cluster',position:[(z.bounds[0]+z.bounds[2])/2,0,(z.bounds[1]+z.bounds[3])/2]}):populateZone(cfg);
  for(const raw of result.states){
   if(states.length>=maxStates)break;
   const kind=definition(raw.assetId).kind;if(z.kinds&&!z.kinds.includes(kind))continue;
   const f=clutterFootprint(raw),r=asRect(f);if(!inside(r[0],r[1],z.bounds)||!inside(r[2],r[3],z.bounds)||spatial.query(f).some(q=>!separated(f,q)))continue;
   const sample=[[f.x,f.z],[r[0],r[1]],[r[0],r[3]],[r[2],r[1]],[r[2],r[3]]].map(([x,y])=>support(x,y));
   if(!sample.every(Number.isFinite)||Math.max(...sample)-Math.min(...sample)>.035)continue;
   const id=('clutter:'+raw.instanceId).replace(/\|/g,':');
   const state={...raw,instanceId:id,position:[f.x,Math.max(...sample)+.0004,f.z],district:z.district,zoneId:z.id,indoor:!!z.indoor,windowId:z.windowId??null,loot:null};
   // One meaningful salvage opportunity per authored zone. Empty PET,
   // cloth, glass and decorative wood never mint independent resource IDs.
   if(z.salvage&&!interactive.has(z.id)&&[0,1,12].includes(kind)&&definition(raw.assetId).compatibleRoles.includes(kind===12?'collectible':'searchable')){
    state.interactionRole=kind===12?'collectible':'searchable';state.loot=kind===12?{wood:1}:raw.seed%2?{cloth:1}:{scrap:1};interactive.add(z.id);
   }
   spatial.insert(f);occupied.push(expanded(r,.002));states.push(state);
  }
 }
 return states;
}
