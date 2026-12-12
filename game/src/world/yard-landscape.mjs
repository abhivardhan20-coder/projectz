/* Deterministic native parcel landscaping, avoiding the building and door access. */
import {sites,scale} from './layout.mjs';
import {heightAt,surfaceAt,terrainAllowsVegetation} from './civil-mesh.mjs';
function seeded(s){let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};}
export function yardPointAllowed(site,x,z,pad=.65){
 const spec=sites.find(s=>s.id===site.id),b=site.bounds;
 if(!spec||spec.family!=='house'||!b||!Number.isFinite(x+z+pad)||pad<0)return false;
 const [x0,z0,x1,z1]=spec.bounds.map(v=>v*scale);
 if(x-pad<x0||x+pad>x1||z-pad<z0||z+pad>z1)return false;
 if(x+pad+.3>b.min.x&&x-pad-.3<b.max.x&&z+pad+.3>b.min.z&&z-pad-.3<b.max.z)return false;
 if(site.entry){const [ex,,ez]=site.entry.position,[dx,,dz]=site.entry.direction;
  const along=(x-ex)*dx+(z-ez)*dz,lateral=Math.abs((x-ex)*dz-(z-ez)*dx);
  if(along>=-pad-1&&lateral<pad+1.35)return false;
  const drive=site.group?.userData?.anchors?.find(a=>a.id==='DRIVEWAY');
  if(drive&&along>=-pad&&Math.abs((x-ex)*dz-(z-ez)*dx-drive.position[0])<1.76+pad)return false;
 }
 return ['grass','woodland'].includes(surfaceAt(x,z))&&terrainAllowsVegetation(x,z)&&heightAt(x,z)>.2;
}
export function yardGrassPlan(site,{limit=320}={}){
 const spec=sites.find(s=>s.id===site.id);if(!spec||spec.family!=='house'||!site.bounds)return [];
 const [x0,z0,x1,z1]=spec.bounds.map(v=>v*scale),b=site.bounds,r=seeded(site.id+':native-gardens');
 const types=['G2-04','G5-02','G8-01','G3-02'],points=new Map(types.map(id=>[id,[]]));let count=0;
 // Jittered, clustered vegetation: tall growth around borders and foundations,
 // with shorter, less dense plants over the remaining yard.
 for(let z=z0+.9;z<z1-.8;z+=1.05)for(let x=x0+.9;x<x1-.8;x+=1.05){
  if(count>=limit)break;
  const xx=x+(r()-.5)*.62,zz=z+(r()-.5)*.62;
  if(!yardPointAllowed(site,xx,zz,.65))continue;
  const edge=Math.min(xx-x0,x1-xx,zz-z0,z1-zz);
  const house=Math.hypot(Math.max(b.min.x-xx,0,xx-b.max.x),Math.max(b.min.z-zz,0,zz-b.max.z));
  const border=edge<3.2||house<2.6,cluster=.5+.5*Math.sin(xx*.51+zz*.33+spec.center[0])*Math.cos(zz*.75-xx*.16);
  if(r()>(border?.94:.48+.22*cluster))continue;
  const type=border?(r()<.64?'G8-01':'G3-02'):(r()<.76?'G2-04':'G5-02');
  points.get(type).push({x:xx,y:heightAt(xx,zz)-.007,z:zz,yaw:r()*Math.PI*2,size:(border?.82:.70)+r()*(border?.55:.42),tint:.83+r()*.22});
  count++;
 }
 return [...points].filter(([,rows])=>rows.length).map(([id,rows])=>({key:'grass-batch',id,points:rows,x:rows.reduce((s,p)=>s+p.x,0)/rows.length,z:rows.reduce((s,p)=>s+p.z,0)/rows.length,pad:0,yaw:0,identity:'yard-grass:'+site.id+':'+id}));
}
