/* Deterministic native parcel landscaping, avoiding the building and door access. */
import {sites,scale} from './layout.mjs';
import {heightAt,surfaceAt,terrainAllowsVegetation} from './civil-mesh.mjs';
import {HEN_GROUND,inHenRun} from '../gameplay/hen-state.mjs';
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
// Sparse roots on the existing pad inside the fixed fence. No authored
// crop, terrain surface or simulation state is added by this visual batch.
function henRunGrass(site,limit,clear){
 const run=site.group?.getObjectByName('chicken run');
 if(!run||!site.localToWorld)return [];
 const {width,depth}=run.geometry.parameters,r=seeded('G01:hen-run-verge'),points=[];
 for(const [axis,sign,mid] of [[0,-1,-3.9],[0,-1,1.8],[0,1,-1.7],[0,1,3.8],[1,-1,-5.3],[1,-1,4.35],[1,1,-4.1],[1,1,3.3]]){
  for(let i=0;i<7&&points.length<Math.min(limit,40);i++){
   const edge=(axis?depth:width)*.5-(.24+r()*.64),along=mid+(r()-.5)*2.25;
   const [x,z]=axis?[along,sign*edge]:[sign*edge,along];
   if(!inHenRun(x,z)||z< -4.7&&Math.abs(x+2)<1.7)continue;
   const [wx,y,wz]=site.localToWorld([x,HEN_GROUND-.003,z]);
   if(!clear({x:wx,z:wz})||points.some(p=>Math.hypot(p.x-wx,p.z-wz)<.28))continue;
   points.push({x:wx,y,z:wz,yaw:2*Math.PI*r(),size:.53+.31*r(),tint:.72+.21*r()});
  }
 }
 if(!points.length)return [];
 return [{key:'grass-batch',id:'G2-04',points,x:site.group.position.x,z:site.group.position.z,pad:0,yaw:0,identity:'yard-grass:G01:hen-run'}];
}
export function yardGrassPlan(site,{limit=320,clear=()=>true,frontageDrifts=true}={}){
 if(site.id==='G01')return henRunGrass(site,limit,clear);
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
 if(frontageDrifts&&spec.district==='A'&&site.entry){
  // Redistribute decorative grass from the open rear lawn into small front
  // drifts. Keep each native batch and instance count; no extra draws or
  // resources. Deliberately leave open lawn and gaps between drifts.
  const [ex,,ez]=site.entry.position,[dx,,dz]=site.entry.direction;
  const anchor=site.group?.userData?.anchors?.find(a=>a.id==='DRIVEWAY');
  const drive=anchor&&site.localToWorld(anchor.position);
  const clearDrive=(x,z)=>!drive||(x-drive[0])*dx+(z-drive[2])*dz<-.70
   ||Math.abs((x-drive[0])*dz-(z-drive[2])*dx)>=2.42;
  const distance=p=>(p.x-ex)*dx+(p.z-ez)*dz;
  const random=seeded(site.id+':frontage-drifts');
  const frontage=dz>0?z1-ez:dz<0?ez-z0:dx>0?x1-ex:ex-x0;
  const used=[...points.values()].flat();
  const place=(rows,kind,lateral,out)=>{
   const slot=rows.findLastIndex(p=>distance(p)<-3&&!p.frontage&&clear(p));
   if(slot<0)return false;
   const x=ex+dx*out+dz*lateral,z=ez+dz*out-dx*lateral;
   // Allow a soft tapered edge, but never stack a pair of root crowns.
   const spacing=kind==='G8-01'?.50:.38;
   if(!clear({x,z})||!clearDrive(x,z)||!yardPointAllowed(site,x,z,.70)||used.some(p=>Math.hypot(p.x-x,p.z-z)<spacing))return false;
   const p={x,y:heightAt(x,z)-.007,z,yaw:random()*Math.PI*2,
    size:kind==='G8-01'?.98+random()*.46:.72+random()*.28,
    tint:.67+random()*.25,frontage:true};
   used.splice(used.indexOf(rows[slot]),1,p);
   rows[slot]=p;
   return true;
  };
  for(const side of [-1,1]){
   const mid=side*(4.35+random()*1.5),near=frontage*(.55+random()*.12);
   for(let j=0,added=0;j<80&&added<22;j++){
    const a=random()*Math.PI*2,d=Math.sqrt(random()),l=mid+Math.cos(a)*d*2.9,
     out=near+Math.sin(a)*d*1.8,kind=j%3===0?'G5-02':'G8-01';
    if(place(points.get(kind),kind,l,out))added++;
   }
  }
 }
 return [...points].filter(([,rows])=>rows.length).map(([id,rows])=>({key:'grass-batch',id,points:rows,x:rows.reduce((s,p)=>s+p.x,0)/rows.length,z:rows.reduce((s,p)=>s+p.z,0)/rows.length,pad:0,yaw:0,identity:'yard-grass:'+site.id+':'+id}));
}
