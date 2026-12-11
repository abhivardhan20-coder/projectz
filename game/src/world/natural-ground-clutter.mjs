/* Physical metres, canonical Hillview cells, deterministic native donor
 * geometry. No standalone demo-zone, demo terrain or donor loot ledger. */
import * as T from '../vendor/three.mjs';
import {models,Geometry} from '../assets/environment/natural-clutter/ground-clutter/index.mjs';
import {sites,roads,scale,size,chunkSize,physicalRoadBounds} from './layout.mjs';
import {heightAt,normalAt,surfaceAt,shorelineAt,terrainTypeAt,terrainFieldAt} from './civil-mesh.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {B_EXTERIOR} from './district-b-exterior.mjs';
const span=scale*chunkSize,extent=size*scale;
const roadRects=roads.map(physicalRoadBounds),parcelRects=sites.map(s=>s.bounds.map(v=>v*scale));
const entrances=sites.map(s=>{const [x0,z0,x1,z1]=s.bounds.map(v=>v*scale),m=24;return s.entry==='N'?[x0,z0-m,x1,z0]:s.entry==='S'?[x0,z1,x1,z1+m]:s.entry==='E'?[x1,z0,x1+m,z1]:[x0-m,z0,x0,z1];});
const paths=terrainRegions.filter(r=>['parking','road','sidewalk','ditch','drainage'].includes(r.type)||['path','track','compacted'].includes(r.variant)).map(r=>r.bounds);
const protectedRects=[...roadRects,...parcelRects,...entrances,...paths,B_EXTERIOR.court,B_EXTERIOR.entryPath,B_EXTERIOR.parking];
const overlap=(a,b,gap=0)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap;
const rect=(x,z,p)=>[x-p,z-p,x+p,z+p];
const distanceRect=(x,z,b)=>Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3]));
const rnd=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const families=Array.from({length:12},(_,k)=>models.filter(d=>d.kind===k));
const boundsCache=new Map();
export function naturalClutterBounds(asset,condition='fresh'){
 const key=asset+'|'+condition;if(boundsCache.has(key))return boundsCache.get(key);
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let lod=0;lod<4;lod++){const s=Geometry.stats(Geometry.createMesh(asset,lod,{condition}));for(let i=0;i<3;i++){min[i]=Math.min(min[i],s.min[i]);max[i]=Math.max(max[i],s.max[i]);}}
 const b={min,max};boundsCache.set(key,b);return b;
}
const definition=new Map(models.map(d=>[d.id,d]));
export function naturalClutterClass(asset){const d=definition.get(asset);if(!d)throw Error('Unknown natural clutter '+asset);
 // Donor harvest flags are not inventory authorization. Small pebbles, bark
 // and unspecified fungi are visual only. Full logs/boulders are obstacles;
 // approved stone and wood remain in the host's resource-world ledger.
 return d.kind===2||d.kind===5?'obstacle':'visual';
}
export function naturalGroundAllowed(x,z){
 if(!Number.isFinite(x+z)||x<0||z<0||x>=extent||z>=extent||x>shorelineAt(z)-3.2||heightAt(x,z)<.23)return false;
 if(protectedRects.some(b=>distanceRect(x,z,b)<.035))return false;
 const surface=surfaceAt(x,z),type=terrainTypeAt(x,z);
 return ['grass','woodland'].includes(surface)&&!['parking','road','sidewalk','ditch','drainage','mud'].includes(type);
}
function habitat(x,z,trees){
 const woodland=surfaceAt(x,z)==='woodland',type=terrainTypeAt(x,z),roadside=roadRects.some(b=>distanceRect(x,z,b)<4.5),shade=trees.some(t=>Math.hypot(x-t.x,z-t.z)<Math.min(6,t.pad??4)+.4);
 const erosion=['slope','embankment'].includes(type),bare=['dirt','gravel','dry'].includes(type),damp=woodland&&shade||terrainFieldAt(x,z).moisture>.48;
 return {woodland,roadside,shade,erosion,bare,damp,nearTree:trees.some(t=>Math.hypot(x-t.x,z-t.z)<(t.radius??.25)+2.3)};
}
function suitable(k,h,d){
 if(k===0||k===1)return true;
 if(k===2)return (h.woodland||h.erosion)&&!h.roadside;
 if(k===3)return h.roadside||h.bare||h.erosion;
 if(k===4)return h.woodland&&h.nearTree;
 if(k===5)return h.woodland&&!h.roadside;
 if(k===6||k===7)return h.woodland||h.shade&&!h.roadside;
 if(k===8)return h.woodland||h.shade;
 if(k===9)return h.damp&&(h.woodland||h.shade);
 if(k===10)return h.woodland&&h.shade&&h.damp;
 return d.variant===6?h.roadside:h.woodland||h.shade;
}
function candidate(d,condition,x,z,yaw,factor){
 const normal=normalAt(x,z),solid=naturalClutterClass(d.id)==='obstacle';
 if(!normal.every(Number.isFinite)||normal[1]<(solid?.965:.91))return null;
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...normal)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw));
 const b=naturalClutterBounds(d.id,condition),corners=[],bottom=[];
 for(const u of [b.min[0],b.max[0]])for(const v of [b.min[2],b.max[2]])for(const w of [b.min[1],b.max[1]]){
  const p=new T.Vector3(u*factor,w*factor,v*factor).applyQuaternion(q);corners.push(p);if(w===b.min[1])bottom.push(p);
 }
 const footprint=[x+Math.min(...corners.map(v=>v.x)),z+Math.min(...corners.map(v=>v.z)),x+Math.max(...corners.map(v=>v.x)),z+Math.max(...corners.map(v=>v.z))];
 const [x0,z0,x1,z1]=footprint,points=[[x,z],[x0,z0],[x0,z1],[x1,z0],[x1,z1],[(x0+x1)/2,z0],[(x0+x1)/2,z1],[x0,(z0+z1)/2],[x1,(z0+z1)/2]];
 if(points.some(([u,v])=>!naturalGroundAllowed(u,v))||protectedRects.some(r=>overlap(footprint,r,.035)))return null;
 const y=heightAt(x,z),deltas=[0,...bottom.map(p=>heightAt(x+p.x,z+p.z)-y-p.y)],spread=Math.max(...deltas)-Math.min(...deltas),tol=solid?.12:Math.max(.024,Math.min(.065,(b.max[1]-b.min[1])*factor*.4));
 if(spread>tol)return null;
 const settled=y+(Math.max(...deltas)+Math.min(...deltas))/2-Math.min(.008,tol*.15);
 const height=(b.max[1]-b.min[1])*factor;
 // Conservative swept segment for logs, round footprint for boulders;
 // collision stays independent of presentation LOD and density.
 let block=null;
 if(solid&&height>=.22){
  const axis=new T.Vector3(1,0,0).applyQuaternion(q),l=Math.hypot(axis.x,axis.z),u=[axis.x/l,axis.z/l],v=[-u[1],u[0]];
  const U=corners.map(p=>p.x*u[0]+p.z*u[1]),V=corners.map(p=>p.x*v[0]+p.z*v[1]),lo=[Math.min(...U),Math.min(...V)],hi=[Math.max(...U),Math.max(...V)],mid=lo.map((n,i)=>(n+hi[i])/2),half=hi.map((n,i)=>(n-lo[i])/2);
  const center=[x+u[0]*mid[0]+v[0]*mid[1],z+u[1]*mid[0]+v[1]*mid[1]],vertical={y:settled+Math.min(...corners.map(p=>p.y)),height:Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y))};
  if(d.kind===5){const radius=Math.min(half[0],half[1]),length=Math.max(0,half[0]-radius);block={x:center[0],z:center[1],...vertical,radius,segment:[u[0]*length,u[1]*length]};}
  else block={x:center[0],z:center[1],...vertical,shape:'box',axis:u,half,radius:0};
 }
 return {asset:d.id,kind:d.kind,x,y:settled,z,yaw,scale:factor,quaternion:q.toArray(),footprint,condition,solid:!!block,block,normal};
}
export function naturalClutterPlan(cell,{base=[],trees=[],reserved=[],maxRows=null}={}){
 const [i,j]=cell.split(':').map(Number);if(![i,j].every(v=>Number.isInteger(v)&&v>=0&&v<size/chunkSize))throw Error('Invalid natural clutter cell '+cell);
 const r=rnd(0x5ca127+Math.imul(i+1,9137)+Math.imul(j+1,39203)),x0=i*span,z0=j*span,x1=x0+span,z1=z0+span,wood=i===0;
 const capacity=maxRows??(wood?54:24);
 if(!Number.isInteger(capacity)||capacity<0||capacity>80)throw Error('Invalid natural clutter budget');
 const nearby=trees.filter(t=>t.x>=x0-6&&t.x<=x1+6&&t.z>=z0-6&&t.z<=z1+6);
 const blockers=[...reserved,...base.filter(p=>!['woodland-r03','conifer-r02','ground-clutter'].includes(p.key)).map(p=>rect(p.x,p.z,p.pad+.1)),...nearby.map(t=>rect(t.x,t.z,(t.radius??.25)+.08))];
 // Same two prototypes per family per cell, rotated/scaled copies for visual
 // variety and batching. Ground-only moss/fungi; surface-specific variants
 // remain in the catalog rather than floating on an unverified support.
 const palette=families.map((a,k)=>{const eligible=a.filter(d=>k===9?![4,5,6].includes(d.variant):k===10?d.variant!==10:true);const first=pick(r,eligible),second=pick(r,eligible);return [first,second];});
 const schedule=wood?[2,5,4,6,7,9,10,11,8,8,0,1,3,8,6,7,9,10,11,0,0,1,8,8]:[3,0,1,3,0,8,11,6,7,4,9,10,0,3,1,8];
 const rows=[],occupied=[],counts=new Map();let serial=0;
 for(let slot=0;slot<capacity*2&&rows.length<capacity;slot++){
  const k=schedule[slot%schedule.length];if((k===2||k===5)&&(counts.get(k)??0)>=1)continue;
  let placed=false;
  for(let attempt=0;attempt<22&&!placed;attempt++){
   let x=x0+.65+r()*(span-1.3),z=z0+.65+r()*(span-1.3);
   if([4,7,8,9,10].includes(k)&&nearby.length){const tree=pick(r,nearby),angle=r()*Math.PI*2,dist=(tree.radius??.25)+(k===4?.65+r()*1.1:.45+r()*3.3);x=tree.x+Math.cos(angle)*dist;z=tree.z+Math.sin(angle)*dist;}
   if(x<x0+.12||z<z0+.12||x>x1-.12||z>z1-.12||!naturalGroundAllowed(x,z)||blockers.some(b=>distanceRect(x,z,b)<.04))continue;
   const h=habitat(x,z,nearby);let d=palette[k][slot%2];if(k===11&&h.roadside&&!h.woodland)d=families[k].find(d=>d.variant===6);
   if(!d||!suitable(k,h,d))continue;
   const condition=k===8?'dry':(k===2||k===5)&&h.damp?'mossy':h.damp&&[6,7,9,10,11].includes(k)?'damp':k===5?'decaying':'fresh',factor=.90+r()*.20,yaw=r()*Math.PI*2;
   const row=candidate(d,condition,x,z,yaw,factor);if(!row)continue;
   const b=row.footprint;if(b[0]<x0+.02||b[1]<z0+.02||b[2]>x1-.02||b[3]>z1-.02||blockers.some(q=>overlap(b,q,.07))||occupied.some(q=>overlap(b,q,.055)))continue;
   // Make the ID deterministic for this immutable plan, never for its LOD.
   rows.push({...row,id:'natural:'+cell+':'+serial++,habitat:h});occupied.push(b);counts.set(k,(counts.get(k)??0)+1);placed=true;
  }
 }
 return rows;
}
export function naturalClutterDetail(rows,cell,actor,quality='auto',previous=null){
 const [i,j]=cell.split(':').map(Number),x=actor?.[0]??(i+.5)*span,z=actor?.[2]??(j+.5)*span,d=distanceRect(x,z,[i*span,j*span,(i+1)*span,(j+1)*span]);
 const q=quality==='high'?'high':quality==='low'?'low':'auto',thresholds=q==='high'?[5,20,38]:q==='low'?[0,8,22]:[2,14,30];
 let lod=thresholds.findIndex(n=>d<n);if(lod<0)lod=3;
 if(previous&&previous.quality===q&&Math.abs(lod-previous.lod)===1){const boundary=thresholds[Math.min(lod,previous.lod)];if(Math.abs(d-boundary)<2)lod=previous.lod;}
 const fraction=(q==='high'?1:q==='low'?.48:.72)*(lod===3?.5:1),limit=Math.ceil(rows.length*fraction);
 return {lod,limit,quality:q};
}
export function naturalObstacleDistance(b,x,z){
 if(b.shape==='box'){const [u,v]=b.axis,dx=x-b.x,dz=z-b.z,a=Math.abs(dx*u+dz*v)-b.half[0],c=Math.abs(-dx*v+dz*u)-b.half[1];return Math.hypot(Math.max(a,0),Math.max(c,0))+Math.min(Math.max(a,c),0);}
 const [dx,dz]=b.segment??[0,0],den=dx*dx+dz*dz,t=den?Math.max(-1,Math.min(1,((x-b.x)*dx+(z-b.z)*dz)/den)):0;
 return Math.hypot(x-b.x-dx*t,z-b.z-dz*t);
}
