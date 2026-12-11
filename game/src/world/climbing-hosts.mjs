/* Resolve real host surfaces. All chart outputs are physical world metres.
 * A failed fit is a declined placement, never a floating fallback plant. */
import * as T from '../vendor/three.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,normalAt,terrainAllowsVegetation,surfaceAt,shorelineAt} from './civil-mesh.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {districtBSurfaceAt} from './district-b-exterior.mjs';
import {collisionShape} from '../player/navigation.mjs';
const Y=new T.Vector3(0,1,0),V=p=>new T.Vector3(...p),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
const rounded=a=>a.map(v=>Math.round(v*10000)/10000);
const digest=x=>hash(JSON.stringify(x)).toString(16).padStart(8,'0');
const rects=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale)),terrainRegions.filter(r=>['path','track','compacted'].includes(r.variant)||['parking','road','sidewalk','ditch','drainage'].includes(r.type)).map(r=>r.bounds));
const inside=(x,z,b,pad=0)=>x>=b[0]-pad&&x<=b[2]+pad&&z>=b[1]-pad&&z<=b[3]+pad;
const specFor=id=>sites.find(s=>s.id===id);
const normalFor=side=>({Front:[0,0,-1],Rear:[0,0,1],Left:[-1,0,0],Right:[1,0,0],front:[0,0,-1],rear:[0,0,1],left:[-1,0,0],right:[1,0,0]})[side];
function basis(normal){const n=V(normal),u=new T.Vector3().crossVectors(Y,n);return {u,n};}
function toWorld(parent,p,n){parent.updateWorldMatrix(true,false);return {p:V(p).applyMatrix4(parent.matrixWorld).toArray(),n:V(n).transformDirection(parent.matrixWorld).toArray()};}
function makeSpec(owner,key,kind,parent,geometry,variantId,host,stage,project,extra={}){
 const id='climb:r02:'+owner+':'+key,signature=digest([geometry,rounded(parent.matrixWorld.elements)]),recipe={variantId,seed:hash(id+':'+variantId),host,stage,state:extra.state??'natural',coverage:extra.coverage??.76,recipe:1,support:signature};
 return {id,owner,kind,signature,recipe,project,hostGeometry:geometry,normal:extra.normal,approach:extra.approach,center:extra.center};
}
function localPlanar({parent,origin,u,n,half,height,hanging=false,depth=.33,minDepth=.002}){
 // Actual donor leaves are not clipped at panel borders. Entire plant is
 // declined if any of its four LODs spills out of the selected safe region.
 const matrix=parent.matrixWorld.clone(),dir=new T.Vector3(),p=new T.Vector3(),worldNormal=n.clone().transformDirection(matrix).toArray();
 return a=>{
  const [x,y,z]=a;if(Math.abs(x)>half||(!hanging&&(y<-.055||y>height))||(hanging&&(y>.075||y< -height))||z>depth||z<-.095)return null;
  let offset=Math.max(minDepth,z);
  // Attach the uppermost hanging stem bases to the verified slab/board face.
  if(hanging)offset=Math.max(minDepth,offset-.041*clamp(1+y/.2,0,1));
  p.copy(origin).addScaledVector(u,x).addScaledVector(Y,y).addScaledVector(n,offset).applyMatrix4(matrix);
  return {p:p.toArray(),n:worldNormal.slice()};
 };
}
function safeApproach(site,worldCenter,outward,allReserved=[]){
 const [x,,z]=worldCenter,parcel=specFor(site.id)?.bounds.map(v=>v*scale);
 if(!parcel)return null;
 // Select a real outside ground approach, not an interior point, glass
 // panel or the protected corridor of the authored entrance.
 const entry=site.entry;
 for(const offset of [.85,1.1,1.35]){
  const q=[x+outward[0]*offset,0,z+outward[2]*offset];q[1]=heightAt(q[0],q[2]);
  if(!inside(q[0],q[2],parcel,-.25)||!terrainAllowsVegetation(q[0],q[2])||allReserved.some(b=>inside(q[0],q[2],b,.25)))continue;
  if(entry){const [ex,,ez]=entry.position,[dx,,dz]=entry.direction;if((q[0]-ex)*dx+(q[2]-ez)*dz>=-1&&Math.abs((q[0]-ex)*dz-(q[2]-ez)*dx)<1.7)continue;}
  const lp=site.worldToLocal(q),blocked=site.collision().some(c=>{if(c.walkable||c.blocksMovement===false)return false;const s=collisionShape(c);if(!s)return false;const dx=lp[0]-s.center[0],dz=lp[2]-s.center[2],co=Math.cos(s.yaw),si=Math.sin(s.yaw);return lp[1]+1.68>s.center[1]-s.half[1]&&lp[1]+.025<s.center[1]+s.half[1]&&Math.abs(dx*co-dz*si)<s.half[0]+.24&&Math.abs(dx*si+dz*co)<s.half[2]+.24;});
  if(!blocked)return q;
 }
 return null;
}
function housePanels(site){
 const r=site.group.userData.houseModel?.recipe;if(!r)return [];
 const panels=[];
 for(const [index,c] of r.colliders.entries()){
  if(!/^F0:(Rear|Left|Right)$/.test(c.group??'')||c.size[1]<2.3)continue;
  const normal=normalFor(c.group.split(':')[1]),{u,n}=basis(normal),center=V(c.center),width=Math.abs(u.x)*c.size[0]+Math.abs(u.z)*c.size[2],bottom=c.center[1]-c.size[1]/2;
  if(width<1.2||bottom>r.config.foundationHeight+.06)continue;
  // Rendered siding / masonry boxes have their own thin exterior skin.
  // Resolve the actual face instead of assuming the collision plane is visual.
  const skin=r.parts.filter(p=>p.kind==='box'&&p.group===c.group&&['brick','siding'].includes(p.mat)&&Math.abs(V(p.pos).dot(u)-center.dot(u))<.002&&Math.abs(p.size[0]-width)<.003&&p.pos[1]+p.size[1]/2>bottom&&p.pos[1]-p.size[1]/2<bottom+c.size[1]);
  if(!skin.length)continue;
  const plane=Math.max(...skin.map(p=>V(p.pos).dot(n)+p.size[2]/2)),top=Math.min(bottom+c.size[1],Math.max(...skin.map(p=>p.pos[1]+p.size[1]/2)));
  if(top-bottom<1.1)continue;
  const origin=center.clone().addScaledVector(n,plane-center.dot(n));origin.y=bottom;
  panels.push({index,side:c.group.split(':')[1],u,n,origin,plane,width,height:top-bottom,material:skin.some(p=>p.mat==='brick')?'brick':'concrete'});
 }
 return panels;
}
export function siteClimbingCandidates(site,{reserved=[]}={}){
 const authored=specFor(site.id);if(!authored)return [];
 site.group.updateWorldMatrix(true,false);const parent=site.group,owner='site:'+site.id,candidates=[];
 // Selective sites; not a blanket "abandoned" designation or new building
 // assignment. Keep A01 spawn and clinic/utility/market entrances untouched.
 if(['A02','A04','A05','A06','G01-HOUSE'].includes(site.id)){
  const panels=housePanels(site).sort((a,b)=>b.width-a.width||a.index-b.index),cornerPreferred=site.id==='A05'||site.id==='G01-HOUSE';
  if(cornerPreferred)for(const z of panels)for(const x of panels){
   if(Math.abs(x.n.dot(z.n))>.01||new T.Vector3().crossVectors(x.n,Y).dot(z.n)<.99||Math.abs(x.origin.y-z.origin.y)>.05)continue;
   const origin=x.n.clone().multiplyScalar(x.plane).addScaledVector(z.n,z.plane);origin.y=Math.max(x.origin.y,z.origin.y);
   const dx=origin.clone().sub(z.origin).dot(z.u),dz=origin.clone().sub(x.origin).dot(x.u);
   if(Math.abs(Math.abs(dx)-z.width/2)>.32||Math.abs(Math.abs(dz)-x.width/2)>.32)continue;
   // Both verified face spans must extend inward from their intersection.
   if(z.origin.clone().sub(origin).dot(x.n)>=-.3||x.origin.clone().sub(origin).dot(z.n)>=-.3)continue;
   const height=Math.min(x.height,z.height)-.23,wx=z.width-.32,wz=x.width-.32;
   if(Math.min(height,wx,wz)<.7)continue;
   const matrix=parent.matrixWorld.clone(),out=x.n.clone().add(z.n).normalize().transformDirection(matrix).toArray(),world=origin.clone().applyMatrix4(matrix).toArray(),approach=safeApproach(site,world,out,reserved);
   if(!approach)continue;
   const projection=a=>{
    let [px,py,pz]=a;if(py<-.045||py>height||px< -wx||pz< -wz||px>.38||pz>.38)return null;
    if(px<.003&&pz<.003){if(px>pz)px=.003;else pz=.003;}
    // The original corner trim protrudes from the seam. Clear that actual
    // trim envelope only at the seam; do not offset the entire wall chart.
    if(px>-.115&&pz>-.115){if(px>=pz)px=Math.max(px,.052);else pz=Math.max(pz,.052);}
    const n=(px>=pz?x.n:z.n).clone().transformDirection(matrix).toArray(),p=origin.clone().addScaledVector(x.n,px).addScaledVector(Y,py).addScaledVector(z.n,pz).applyMatrix4(matrix).toArray();
    return {p,n};
   };
   candidates.push(makeSpec(owner,'corner-'+z.index+'-'+x.index,'corner',parent,[origin.toArray(),x.n.toArray(),z.n.toArray(),wx,wz,height],'CV-02-07','corner','young',projection,{center:world,normal:out,approach,coverage:.62}));
  }
  for(const p of panels.slice(0,8)){
   const half=p.width/2-.36,height=p.height-.23;if(half<.35||height<.65)continue;
   const world=p.origin.clone().applyMatrix4(parent.matrixWorld).toArray(),out=p.n.clone().transformDirection(parent.matrixWorld).toArray(),approach=safeApproach(site,world,out,reserved);
   if(!approach)continue;
   const project=localPlanar({parent,origin:p.origin,u:p.u,n:p.n,half,height});
   for(const stage of ['young','emerging'])candidates.push(makeSpec(owner,'wall-'+p.index,'wall',parent,[p.origin.toArray(),p.n.toArray(),half,height],site.id==='A04'?'CV-02-03':'CV-02-04',p.material,stage,project,{center:world,normal:out,approach,coverage:.72}));
  }
 }
 if(site.id==='B02'){
  // The model's real balcony slabs, not a guessed facade bounding box.
  // Only a short high-level trail outside the front slab, never the railing
  // walking surface or the door, and not down to the balcony below.
  const slabs=(parent.model?.parts??[]).map((p,index)=>({p,index})).filter(({p})=>p.zone==='balcony'&&p.floor>=1&&p.shape==='box'&&p.mat==='concreteDark'&&p.h>=.17&&p.h<=.21&&p.d>1.4&&p.w>2.2).sort((a,b)=>b.p.floor-a.p.floor||a.index-b.index);
  for(const {p,index} of slabs.slice(0,6)){
   const n=V([0,0,-1]),u=V([-1,0,0]),origin=V([p.x,p.y+p.h/2-.018,p.z-p.d/2]),half=p.w/2-.35,height=1.1,world=origin.clone().applyMatrix4(parent.matrixWorld).toArray();
   candidates.push(makeSpec(owner,'balcony-'+index,'balcony',parent,[origin.toArray(),p.w,p.d,p.h,p.floor],'CV-04-08','balcony','emerging',localPlanar({parent,origin,u,n,half,height,hanging:true,depth:.52}),{center:world,normal:n.clone().transformDirection(parent.matrixWorld).toArray(),coverage:.60}));
  }
 }
 return candidates;
}
export function groundClimbingCandidates(owner,parent,p,{reserved=[],naturalRows=[]}={}){
 parent.updateWorldMatrix(true,false);const angle=p.yaw??0,c=Math.cos(angle),s=Math.sin(angle),[ix,iz]=owner.slice(5).split(':').map(Number),bounds=[ix*30,iz*30,(ix+1)*30,(iz+1)*30];
 const exclusions=[...rects,...reserved,...naturalRows.map(r=>r.footprint)],center=[p.x,heightAt(p.x,p.z),p.z];
 const project=a=>{
  const [u,y,v]=a,x=p.x+c*u+s*v,z=p.z-s*u+c*v;
  if(Math.hypot(u,v)>p.pad-.12||!inside(x,z,bounds,-.12)||x>=shorelineAt(z)-3.2||heightAt(x,z)<.23||!terrainAllowsVegetation(x,z)||!['grass','woodland'].includes(surfaceAt(x,z))||districtBSurfaceAt(x,z)||exclusions.some(b=>inside(x,z,b,.06)))return null;
  return {p:[x,heightAt(x,z)+Math.max(.002,y),z],n:normalAt(x,z)};
 };
 return ['young','emerging'].map(stage=>makeSpec(owner,'ground','ground',parent,[center,angle,p.pad,bounds],p.id,'ground',stage,project,{center,coverage:.68,approach:center}));
}
export function treeClimbingCandidates(owner,parent,asset,key){
 const host=asset?.group,graph=asset?.handle?.structure,mesh=host?.getObjectByName('VIS_Trunk_Branches'),trunk=graph?.nodes?.find(n=>n.kind==='trunk');
 if(!host||!mesh||!trunk||graph.family==='stump')return [];
 host.updateWorldMatrix(true,true);parent.updateWorldMatrix(true,false);
 const lod=asset.handle.stats.lod,stride=[1,2,4,7][lod],sides=[24,14,9,6][lod];
 if(!stride||!sides)return [];
 const points=trunk.points.filter((_,i)=>i%stride===0||i===trunk.points.length-1),count=points.length*(sides+1),g=mesh.geometry,pos=g.attributes.position,idx=g.index?.array,triangles=[];
 if(!idx||pos.count<count)return [];
 for(let i=0;i<idx.length;i+=3){if(idx[i]>=count||idx[i+1]>=count||idx[i+2]>=count)continue;const a=new T.Vector3().fromBufferAttribute(pos,idx[i]),b=new T.Vector3().fromBufferAttribute(pos,idx[i+1]),c=new T.Vector3().fromBufferAttribute(pos,idx[i+2]);triangles.push({a,b,c,lo:Math.min(a.y,b.y,c.y),hi:Math.max(a.y,b.y,c.y)});}
 if(!triangles.length)return [];
 const maxHeight=Math.min(2.2,graph.height*.35),matrix=mesh.matrixWorld.clone(),rotation=hash(owner+key)/4294967296*Math.PI*2,ray=new T.Ray(),hit=new T.Vector3(),direction=new T.Vector3(),center=new T.Vector3();
 const project=a=>{
  const [x,y,z]=a,h=Math.max(.055,y+.10);if(h>maxHeight||y<-.055)return null;
  let j=1;while(j<points.length-1&&points[j][1]<h)j++;
  if(h>points[j][1])return null;
  const a0=points[j-1],a1=points[j],t=(h-a0[1])/(a1[1]-a0[1]);center.set(a0[0]+(a1[0]-a0[0])*t,h,a0[2]+(a1[2]-a0[2])*t);
  const angle=Math.atan2(x,z)+rotation,offset=Math.max(.002,Math.hypot(x,z)-(.29-.018*clamp(y,0,5)));if(offset>.38)return null;
  direction.set(Math.sin(angle),0,Math.cos(angle));ray.set(center,direction);let nearest=Infinity;
  for(const tri of triangles){if(h<tri.lo-1e-6||h>tri.hi+1e-6)continue;const q=ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit);if(q){const d=q.distanceTo(center);if(d<nearest)nearest=d;}}
  if(!Number.isFinite(nearest))return null;
  return {p:center.clone().addScaledVector(direction,nearest+offset).applyMatrix4(matrix).toArray(),n:direction.clone().transformDirection(matrix).toArray()};
 };
 const world=host.getWorldPosition(new T.Vector3()).toArray(),r=asset.blocks?.[0]?.radius??graph.diameter/2,approach=[world[0]+Math.sin(rotation)*(r+.85),world[1],world[2]+Math.cos(rotation)*(r+.85)];approach[1]=heightAt(approach[0],approach[2]);
 return ['young','emerging'].map(stage=>makeSpec(owner,key,'tree',parent,[graph.id,graph.seed,rounded(matrix.elements),lod,maxHeight],'CV-02-10','tree',stage,project,{center:world,approach,coverage:.66}));
}
export function fenceClimbingCandidates(owner,parent,root,handle,identity){
 // Privacy fences are continuous supports. Do not use picket gaps,
 // chain-link alpha cards or movable gates as solid masonry surfaces.
 const span=handle?.getCollisionDescriptors?.().find(c=>c.id==='span');if(!span||!root||!handle.id?.includes('WoodenPrivacyFence'))return [];
 parent.updateWorldMatrix(true,false);root.updateWorldMatrix(true,true);
 const [x,y,z]=span.center,[w,h,d]=span.size,half=w/2-.22,height=h-.18;if(half<.32||height<.4)return [];
 const n=V([0,0,1]),u=V([1,0,0]),ray=new T.Raycaster(),matrix=root.matrixWorld.clone();
 // Measure the face of the actual renderable fence, not its navigation box.
 const samples=[];for(const dx of [-.32,0,.32])for(const dy of [.28,.56,.78]){
  const start=V([x+dx*w,y-h/2+dy*h,z+d/2+.45]).applyMatrix4(matrix),dir=V([0,0,-1]).transformDirection(matrix);ray.set(start,dir);ray.far=.85;
  const hit=ray.intersectObject(root,true)[0];if(hit)samples.push(hit.point.clone().applyMatrix4(matrix.clone().invert()).z);
 }
 if(samples.length<6||Math.max(...samples)-Math.min(...samples)>.09)return [];
 const face=samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)],origin=V([x,y-h/2+.035,face]),world=origin.clone().applyMatrix4(matrix).toArray(),out=n.clone().transformDirection(matrix).toArray(),approach=[world[0]+out[0]*.9,0,world[2]+out[2]*.9];approach[1]=heightAt(approach[0],approach[2]);
 const key='fence-'+hash(identity).toString(16);
 return ['young','emerging'].map(stage=>makeSpec(owner,key,'fence',parent,[identity,rounded(matrix.elements),origin.toArray(),half,height],'CV-02-09','fence',stage,localPlanar({parent:root,origin,u,n,half,height,depth:.3}),{center:world,normal:out,approach,coverage:.58}));
}
