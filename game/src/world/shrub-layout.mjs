/* Pure, deterministic Hillview landscape planning. Existing site, road,
 * resource and climbing reservations take priority over new planting. */
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,normalAt,surfaceAt,terrainAllowsVegetation} from './civil-mesh.mjs';
import {districtBSurfaceAt} from './district-b-exterior.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {yardPointAllowed} from './yard-landscape.mjs';
import {wasteReserved} from './waste-layout.mjs';
import {siteClutterZones,populateClutterZones,clutterFootprint} from './clutter-layout.mjs';
const hash=s=>[...String(s)].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);
function random(s){let n=hash(s);return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export const shrubRect=(p,padding=0)=>[p.x-p.pad-padding,p.z-p.pad-padding,p.x+p.pad+padding,p.z+p.pad+padding];
export const shrubOverlap=(a,b,pad=0)=>a[0]<b[2]+pad&&a[2]>b[0]-pad&&a[1]<b[3]+pad&&a[3]>b[1]-pad;
const roadsAndParcels=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale)));
const protectedMasks=terrainRegions.filter(r=>['path','track','compacted'].includes(r.variant)||['parking','road','ditch','drainage'].includes(r.type)).map(r=>r.bounds);
const samples=([a,b,c,d])=>[[a,b],[a,d],[c,b],[c,d],[(a+c)/2,b],[(a+c)/2,d],[a,(b+d)/2],[c,(b+d)/2],[(a+c)/2,(b+d)/2]];
export function shrubGroundAllowed(p,{parcel=null,reserved=[]}={}){
 const rect=shrubRect(p),[a,b,c,d]=rect;
 if(![a,b,c,d,p.yaw].every(Number.isFinite)||a<.15||b<.15||c>299.85||d>299.85)return false;
 if(parcel&&(a<parcel[0]||b<parcel[1]||c>parcel[2]||d>parcel[3]))return false;
 if((parcel?roads.map(physicalRoadBounds):roadsAndParcels).some(r=>shrubOverlap(rect,r,.12))||protectedMasks.some(r=>shrubOverlap(rect,r,.10))||reserved.some(r=>shrubOverlap(rect,r,.08)))return false;
 return samples(rect).every(([x,z])=>heightAt(x,z)>.23&&terrainAllowsVegetation(x,z)&&['grass','woodland','verge'].includes(surfaceAt(x,z))&&!districtBSurfaceAt(x,z)&&normalAt(x,z)[1]>.96);
}
export function plantGrassClearance(rows,{margin=.40}={}){
 const boxes=rows.filter(r=>r.pad>0).map(r=>shrubRect(r,margin));
 return ({x,z})=>!boxes.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d);
}
export function excludePlantGrass(points,rows,options){
 return points.filter(plantGrassClearance(rows,options));
}
// Real exterior door corridors, including rear/garage/patio exits. The
// primary entry's existing exclusion remains enforced by yardPointAllowed.
export function shrubDoorClear(site,p){
 const interactions=site.group.userData.houseModel?.recipe?.interactions??[];
 const rect=shrubRect(p);
 for(const i of interactions){
  if(!i.exterior||!i.type?.startsWith('D'))continue;
  const q=site.localToWorld(i.pos),tip=site.localToWorld(i.pos.map((v,k)=>v+i.normal[k]*2));
  const dx=(tip[0]-q[0])/2,dz=(tip[2]-q[2])/2,w=i.width/2+1.0;
  // Keep the complete outward route clear as far as the parcel boundary.
  for(const [x,z] of samples(rect)){
   const along=(x-q[0])*dx+(z-q[2])*dz,lateral=Math.abs((x-q[0])*dz-(z-q[2])*dx);
   if(along>=-p.pad-.2&&lateral<w+p.pad*.25)return false;
  }
 }
 return true;
}
export function yardShrubAllowed(site,p,reserved=[]){
 const s=sites.find(s=>s.id===site.id);if(!s)return false;
 const parcel=s.bounds.map(n=>n*scale),b=site.bounds,rect=shrubRect(p);
 if(shrubOverlap(rect,[b.min.x,b.min.z,b.max.x,b.max.z],.30))return false;
 if(s.family==='house'&&(!yardPointAllowed(site,p.x,p.z,p.pad)||!shrubDoorClear(site,p)))return false;
 return shrubGroundAllowed(p,{parcel,reserved})&&!wasteReserved(site,p);
}
// Rear-edge modules are derived from parcel lines, not a second map.
// Adjacent modules deliberately overlap their leaf tips, but different runs
// and all other plants/props remain separated. No gap is ever filled in.
export function yardHedgePlan(site,base=[]){
 const s=sites.find(s=>s.id===site.id);if(!s||s.family!=='house')return [];
 const [x0,z0,x1,z1]=s.bounds.map(n=>n*scale),step=1.42,inward=s.entry==='S'?1:-1;
 // Existing litter and salvage IDs are seeded using the original yard
 // reservation set. New hedges yield to those stable placements rather
 // than rerolling the existing resource population. Keep old yard props.
 const legacy=populateClutterZones(siteClutterZones(site,base),'site:'+site.id,{site});
 const obstacles=base.filter(p=>p.pad>0).map(p=>shrubRect(p,.05)),candidates=[];
 for(const state of legacy){
  const f=clutterFootprint(state),pad=state.loot ? .70 : .12;
  obstacles.push([f.x-f.hx-pad,f.z-f.hz-pad,f.x+f.hx+pad,f.z+f.hz+pad]);
 }
 const valid=p=>yardShrubAllowed(site,p,obstacles);
 const make=(x,z,id,yaw,key,role='straight',extra={})=>({key:'wave:shrubs-r02',id,x,z,yaw,pad:1.32,identity:'yard:'+site.id+':hedge:'+key,hedge:true,role,...extra});
 const yaw=(dx,dz)=>-Math.atan2(dz,dx);
 const makeArm=(x,z,dx,dz,key,max=5)=>{
  const rows=[];
  for(let n=1;n<=max;n++){
   const p=make(x+dx*n*step,z+dz*n*step,'SW-01-08',yaw(dx,dz),key+'-'+n);
   if(!valid(p))break;rows.push(p);
  }return rows;
 };
 const finish=(rows,dx,dz,firstEnd=true)=>rows.map((p,i)=>{
  const endpoint=i===rows.length-1||i===0&&firstEnd,tilt=normalAt(p.x,p.z)[1]<.9975;
  return {...p,id:endpoint?'SW-01-11':tilt?'SW-01-12':'SW-01-08',role:endpoint?'end':tilt?'slope':'connector',yaw:yaw(dx,dz)+(endpoint&&i===0&&firstEnd?Math.PI:0)};
 });
 // Test real right-angle returns at either rear corner and at several
 // setback distances. Both arms must actually fit, or the elbow is declined.
 // Allow asymmetric setbacks: a legacy litter/salvage pocket may occupy
 // the exact parcel corner while a nearby return on the same border fits.
 // The front returns are also tested, with the identical door-corridor
 // and road guards; no corner may overwrite a legacy resource.
 for(const iz of [inward,-inward])for(const ox of [1.65,2.35,3.05,3.75,4.45,5.15])for(const oz of [1.65,2.35,3.05,3.75,4.45,5.15])for(const sx of [1,-1]){
  if(Math.min(ox,oz)>2.35)continue;
  const x=sx>0?x0+ox:x1-ox,z=iz>0?z0+oz:z1-oz,key='elbow-'+ox+'-'+oz+'-'+sx+'-'+iz,
   rotation=sx>0?(iz>0?0:Math.PI/2):(iz>0?-Math.PI/2:Math.PI),
   corner=make(x,z,'SW-01-09',rotation,key,'corner',{pad:1.56,dimensions:{width:1.6,depth:1.6}});
  if(!valid(corner))continue;
  const a=makeArm(x,z,sx,0,key+'-edge',5),b=makeArm(x,z,0,iz,key+'-side',4);
  if(!a.length||!b.length)continue;
  const rows=[corner,...finish(a,sx,0,false),...finish(b,0,iz,false)];candidates.push({rows,corner:true});
 }
 // Side and rear straight runs provide a safe alternative where a tree,
 // existing fence or exterior exit occupies a corner. Never fill a break.
 for(const offset of [1.65,2.35,3.05]){
  const rear=inward>0?z0+offset:z1-offset;
  const lines=[
   {x:x0+offset,z:rear,dx:1,dz:0,len:x1-x0-2*offset,key:'rear-'+offset},
   {x:x0+offset,z:z0+offset,dx:0,dz:1,len:z1-z0-2*offset,key:'left-'+offset},
   {x:x1-offset,z:z0+offset,dx:0,dz:1,len:z1-z0-2*offset,key:'right-'+offset}
  ];
  for(const l of lines){let run=[];const flush=()=>{if(run.length>=3)candidates.push({rows:finish(run.slice(0,8),l.dx,l.dz),corner:false});run=[];};
   for(let n=0;n*step<=l.len;n++){
    const p=make(l.x+l.dx*n*step,l.z+l.dz*n*step,'SW-01-08',yaw(l.dx,l.dz),l.key+'-'+n);
    if(valid(p))run.push(p);else flush();
   }flush();
  }
 }
 candidates.sort((a,b)=>Number(b.corner)-Number(a.corner)||b.rows.length-a.rows.length||a.rows[0].identity.localeCompare(b.rows[0].identity));
 const selected=[];
 for(const candidate of candidates){
  // Leave an actual gap between independent runs; no crossing paths or
  // creating a second hedge on an adjacent setback line.
  if(selected.length>=2)break;
  if(candidate.rows.some(p=>selected.some(r=>r.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<4.15))))continue;
  selected.push(candidate.rows);
 }
 return selected.flatMap(rows=>rows.map(p=>({...p,hedgeRun:rows[0].identity})));
}
export function terrainShrubPlan(cell,base,{reserved=[],trees=[],naturalRows=[]}={}){
 const [i,j]=cell.split(':').map(Number),box=[i*30,j*30,(i+1)*30,(j+1)*30],r=random('shrubs-r02:'+cell),out=[];
 if(![i,j].every(n=>Number.isInteger(n)&&n>=0&&n<10))throw Error('Invalid shrub cell');
 const occupied=[...reserved,...naturalRows.filter(x=>x.solid).map(x=>x.footprint),...base.filter(p=>p.key!=='shrubs-r02'&&!['woodland-r03','conifer-r02'].includes(p.key)).map(p=>shrubRect(p,.1)),...trees.map(t=>shrubRect({x:t.x,z:t.z,pad:(t.radius??.35)+.55}))];
 const take=p=>{
  const rect=shrubRect(p);if(rect[0]<box[0]+.15||rect[1]<box[1]+.15||rect[2]>box[2]-.15||rect[3]>box[3]-.15||!shrubGroundAllowed(p,{reserved:occupied}))return false;
  if(out.some(q=>shrubOverlap(rect,shrubRect(q),.12)))return false;
  out.push({...p,key:'wave:shrubs-r02'});return true;
 };
 for(const [k,p] of base.entries())if(p.key==='shrubs-r02')take({...p,identity:'terrain:'+cell+':base-'+k,zone:i===0?'woodland':'meadow'});
 const woodland=i===0,nearRoad=(x,z)=>roads.map(physicalRoadBounds).some(([a,b,c,d])=>x>=a-4&&x<=c+4&&z>=b-4&&z<=d+4);
 const choices=woodland?[['SW-05-03',1.0],['SW-09-05',.85],['SW-05-07',.9],['SW-08-08',1.35],['SW-04-07',1.6],['SW-05-03',1.0]]:[['SW-06-04',.95],['SW-06-02',.9],['SW-07-06',.85],['SW-09-01',.75]];
 for(let k=0;k<(woodland?8:4);k++)for(let attempt=0;attempt<36;attempt++){
  const x=box[0]+1.7+r()*26.6,z=box[1]+1.7+r()*26.6,shade=trees.some(t=>Math.hypot(x-t.x,z-t.z)<Math.min(t.pad??4,6)+1.0),neglected=terrainRegions.some(t=>t.type==='vacant'&&t.variant==='overgrown'&&x>t.bounds[0]+1.8&&x<t.bounds[2]-1.8&&z>t.bounds[1]+1.8&&z<t.bounds[3]-1.8),[id,pad]=neglected&&!woodland&&k%2===0?['SW-02-02',1.8]:choices[k%choices.length];
  if(woodland&&(!shade||surfaceAt(x,z)!=='woodland'))continue;
  if(id.startsWith('SW-07')&&!nearRoad(x,z))continue;
  if(take({id,x,z,pad,yaw:r()*Math.PI*2,identity:'terrain:'+cell+':habitat-'+k,zone:woodland?'woodland':neglected?'neglected-vacant':id.startsWith('SW-07')?'verge':'meadow'}))break;
 }
 return out;
}
