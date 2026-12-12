/* Traffic R03: authored metric fixtures derived from the frozen Hillview graph.
 * The host owns time, power and collision. There is no vehicle/traffic AI here. */
import {roads,roadNodes,roadSection,sites,scale,cellAt} from './layout.mjs';
import {surfaceAt,heightAt} from './civil-mesh.mjs';
import {B_EXTERIOR} from './district-b-exterior.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {createIntersectionController} from '../assets/infrastructure/traffic.mjs';
const mid=roadNodes.MID.map(v=>v*scale);
const directions=Object.freeze([{name:'N',f:[0,-1],yaw:Math.PI,axis:'ns'},{name:'E',f:[1,0],yaw:Math.PI/2,axis:'ew'},{name:'S',f:[0,1],yaw:0,axis:'ns'},{name:'W',f:[-1,0],yaw:-Math.PI/2,axis:'ew'}]);
const point=(c,d,a,b)=>[c[0]+d.f[0]*a+d.f[1]*b,c[1]+d.f[1]*a-d.f[0]*b];
const parcels=sites.map(s=>s.bounds.map(x=>x*scale));
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
export function trafficFixturePlan(existing=[]){
 const out=[];
 const add=(name,id,xy,yaw,pad,options={},extra={})=>{
  const [x,z]=xy,identity='traffic:r03:'+name;
  if(x-pad<0||z-pad<0||x+pad>=scale*100||z+pad>=scale*100||heightAt(x,z)<.16)return false;
  if(parcels.some(([a,b,c,d])=>x+pad>a&&x-pad<c&&z+pad>b&&z-pad<d))return false;
  if(Array.from({length:12},(_,i)=>i*Math.PI/6).some(t=>surfaceAt(x+pad*Math.cos(t),z+pad*Math.sin(t))==='asphalt')||surfaceAt(x,z)==='asphalt')return false;
  if([...existing,...out].some(p=>Math.hypot(p.x-x,p.z-z)<p.pad+pad+.12))return false;
  const seed=hash(identity),wear=[.25,.35,.45][seed%3];
  out.push({key:'traffic',id:'TRAFFIC_'+id,x,z,yaw,pad,identity,trafficFixture:true,options:{instanceId:identity,seed,lod:1,condition:'weathered',wear,...options},...extra});return true;
 };
 // Right-hand approach lane: local +X is driver's right when looking toward
 // the junction. The complete unscaled mast reaches 7.50m from the far-side pole.
 for(const d of directions){
  for(const distance of [8.6,10.6,12.6,14.6])if(add('MID:'+d.name+':mast','TrafficLightAssembly',point(mid,d,-distance,-6.9),d.yaw,.31,{arm:7.5,pole:6,heads:1,aspect:'off',power:false},{signal:d.axis,junction:'MID'}))break;
  for(const side of [-1,1]){
   const face=[-side*d.f[1],side*d.f[0]];
   add('MID:'+d.name+':ped:'+side,'PedestrianSignal',point(mid,d,4.65,side*5.85),Math.atan2(face[0],face[1]),.36,{pedestrian:'off',power:false,countdown:0},{signal:'pedestrian',junction:'MID'});
  }
 }
 // Stop control on the residential side arms only. No signs on MID.
 for(const [node,name] of [['WR','E'],['MR','W']]){
  const d=directions.find(q=>q.name===name),c=roadNodes[node].map(v=>v*scale);
  for(const distance of [8.4,9.5,10.6,11.7])if(add(node+':minor-stop','StopSign',point(c,d,distance,6.9),d.yaw,.42,{},{junction:node}))break;
 }
 for(const [node,name] of [['NR','S'],['SR','N']]){
  const d=directions.find(q=>q.name===name),c=roadNodes[node].map(v=>v*scale);
  add(node+':speed','SpeedLimitSign',point(c,d,15,-6.9),d.yaw+Math.PI,.38,{speed:25},{junction:node});
 }
 add('MID:street-names','StreetNameSign',[mid[0]+8.8,mid[1]+8.8],0,.76,{street1:'HILLVIEW AVE',street2:'MAPLE ST'},{junction:'MID'});
 // Existing traced parking regions only; put signs outside bay space.
 for(const [name,b] of [['B',B_EXTERIOR.parking],...terrainRegions.filter(r=>['C-parking','D-east-lot'].includes(r.id)).map(r=>[r.id[0],r.bounds])]){
  const [a,z,c,d]=b;
  add(name+':parking','ParkingSign',[c+.65,z+1.6],Math.PI/2,.38,{parking:'PARKING'},{district:name});
 }
 // Sparse delineators on the southern access, outside the carriageway.
 for(const [i,t] of [14,23,32].entries()){
  const d=directions.find(q=>q.name==='S'),c=roadNodes.ST.map(v=>v*scale);
  add('ST:rural-edge:'+i,'DelineatorPost',point(c,d,t,-6.85),0,.2,{},{junction:'ST'});
 }
 return out.map(p=>({...p,chunk:cellAt(p.x/scale,p.z/scale)}));
}
// Shared clock, derived from the persisted accelerated game clock (48x).
// Uses donor phase machine for visual aspects ONLY; no new traffic AI or
// crossing permission is fabricated. Unspecified power is fail-dark.
export function createTrafficVisualClock(){
 const controller=createIntersectionController('hillview:MID');
 let key='',snapshot=null;
 return (worldTime,power)=>{
  const second=Number.isFinite(worldTime)?Math.floor(worldTime/48):0;
  const next=String(second)+':'+(power===true);
  if(next===key&&snapshot)return snapshot;
  key=next;controller.reset();
  if(power===true)controller.update(((second%45)+45)%45);else controller.setPower(false);
  const s=controller.state();snapshot={powered:s.powered,ns:s.ns,ew:s.ew,pedestrian:s.pedestrian,countdown:['walk','clearance'].includes(s.pedestrian)?s.countdown:0,phase:s.powered?s.phase:'unpowered'};
  return snapshot;
 };
}
export function trafficVisualPatch(signal,s){
 // The R03 artwork draws a numeral only in clearance. Walk, off and
 // don't-walk never read the number. Keep the real clock's countdown, but
 // use a canonical visual key so an invisible second cannot allocate a new
 // 512px canvas, rebuild geometry or trigger another shader/texture upload.
 return signal==='pedestrian'?{power:s.powered,pedestrian:s.pedestrian,countdown:s.powered&&s.pedestrian==='clearance'?s.countdown:0}:{power:s.powered,aspect:s[signal]};
}
// Wait for the asynchronous kit before reading the phase. Return the
// actual patch passed to create(), not a later sample of the host clock.
export async function mountTrafficSignal(kitPromise,id,options,signal,readState,isCancelled=()=>false){
 const kit=await kitPromise;
 if(isCancelled())return null;
 const patch=trafficVisualPatch(signal,readState());
 return {handle:kit.create(id,{...options,...patch}),patch};
}
// Prepare the exact donor canvases before the first native frame. The
// authored display-only component uses the same graphic material key as the
// full pedestrian assembly. No dummy world fixtures or altered pixels.
// Every canonical powered state and the unpowered state is prepared.
export async function prepareTrafficDisplayVariants(kit,checkpoint=async()=>{}){
 const clock=createTrafficVisualClock(),states=new Map();
 for(const power of [false,true])for(let second=0;second<45;second++){
  const patch=trafficVisualPatch('pedestrian',clock(second*48,power));
  states.set(JSON.stringify(patch),patch);
 }
 const total=states.size;let completed=0;
 await checkpoint({completed,total,label:'Traffic display variants'});
 for(const patch of states.values()){
  const handle=kit.create('TRAFFIC_PedestrianDisplay',{instanceId:'hillview:traffic-prepare:'+completed,lod:1,condition:'weathered',wear:.35,...patch});
  try{
   // The kit owns its shared material/texture caches. Retire the temporary
   // display instance immediately; the eventual real assembly reuses them.
  }finally{handle.dispose();}
  completed++;await checkpoint({completed,total,label:'Traffic display variants'});
 }
 return completed;
}
export function stopBarPlan(){
 return [...directions.map(d=>({node:'MID',d})),...['WR','MR'].map((node,i)=>({node,d:directions.find(q=>q.name===(i===0?'E':'W'))}))].map(({node,d})=>({id:'traffic:stopbar:'+node+':'+d.name,node,approach:d.name,f:d.f,center:roadNodes[node].map(v=>v*scale),distance:roadSection.total/2+.48,near:.22,far:3.05,depth:.32}));
}
