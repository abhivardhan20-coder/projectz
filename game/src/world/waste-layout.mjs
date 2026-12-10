/* Locked Hillview service placements. All offsets are in metres, derived
 * from actual site bounds and existing service anchors; no parcel is moved. */
import {heightAt,surfaceAt} from './civil-mesh.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from './district-b-exterior.mjs';
export const WASTE_IDS=Object.freeze({B01:'B:shared:waste:R05',C01:'C01:waste:R05',D01:'D01:waste:R05',E01:'E01:waste:DUMPSTER_LOOT'});
const specs=Object.freeze({B01:{seed:1404,condition:'dirty',fillFraction:.40,loot:{scrap:1,cloth:2}},C01:{seed:1405,condition:'clean',fillFraction:.18,loot:{scrap:1}},D01:{seed:1406,condition:'rusted',fillFraction:.55,loot:{scrap:2,cloth:1}},E01:{seed:1407,condition:'damaged',fillFraction:.32,loot:{scrap:2,cloth:1}}});
export const WASTE_ASSET='HVR14_Dumpster_R05';
const plain=v=>[v[0],v[2]];
export function serviceWastePlan(site){
 const id=WASTE_IDS[site.id];if(!id)return null;
 let x,z,y,yaw=Math.PI,enclosure=null,anchor;
 if(site.id==='D01'){
  const a=site.group.model?.anchors??[],loading=a.find(q=>q.id==='side_loading'),rear=a.find(q=>q.id==='emergency_exit');
  if(!loading||!rear)throw Error('D01 waste requires original loading and rear exit anchors');
  // Rear wall bay between receiving and emergency exits, outside truck approach.
  [x,,z]=site.localToWorld([loading.position[0]-15,0,rear.position[2]+2.5]);yaw= Math.PI;anchor='side_loading/rear clearance';
  y=heightAt(x,z);
 }else if(site.id==='C01'){
  x=(site.bounds.min.x+site.bounds.max.x)/2-5.5;z=site.bounds.min.z-1.8;y=heightAt(x,z);anchor='rear external general waste (not clinical)';
 }else if(site.id==='B01'){
  // Single shared service enclosure on the west edge, outside courtyard and
  // marked parking. Native U07 fence/slab and wheelie are retained.
  const ex=site.bounds.min.x-3.5,ez=B_EXTERIOR.parking[1]-2.8,ey=heightAt(ex,ez);
  enclosure={position:[ex,ey,ez],yaw:Math.PI,width:3.6,depth:3.4};
  x=ex+.58;z=ez-1.01;y=ey+.15;yaw=0;anchor='B:shared-exterior west service margin';
 }else{
  const a=site.group.userData.utility?.anchors?.['waste:R05_WASTE_BODY'];if(!a)throw Error('E01 missing native U07 waste socket');
  [x,y,z]=site.localToWorld(a.localPosition);yaw=0;anchor=a.id;
 }
 const approach=[x+Math.sin(yaw)*1.12,y,z+Math.cos(yaw)*1.12];
 const samples=enclosure?[[enclosure.position[0],enclosure.position[2]],...[-1,1].flatMap(a=>[-1,1].map(b=>[enclosure.position[0]+a*1.8,enclosure.position[2]+b*1.7]))]:[[x,z],...[-1,1].flatMap(a=>[-1,1].map(b=>[x+a*1.03,z+b*.49])),plain(approach)];
 if(samples.some(([a,b])=>!['grass'].includes(surfaceAt(a,b))))throw Error('Waste placement leaves service land: '+id);
 if(site.id==='B01'&&samples.some(([a,b])=>districtBSurfaceAt(a,b)))throw Error('Waste enclosure overlaps courtyard or parking: '+id);
 return {id,siteId:site.id,assetId:WASTE_ASSET,position:[x,y,z],yaw,approach,anchor,enclosure,...specs[site.id]};
}
export function wasteReserved(site,p){
 if(!WASTE_IDS[site.id]||site.id==='E01'&&!site.group.userData.utility?.anchors?.['waste:R05_WASTE_BODY'])return false;
 const q=serviceWastePlan(site);if(!q)return false;const [x,,z]=q.enclosure?.position??q.position;
 return Math.hypot(p.x-x,p.z-z)<(q.enclosure?2.8:2.35)+p.pad;
}
