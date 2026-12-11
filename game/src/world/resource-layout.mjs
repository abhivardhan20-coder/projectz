/* Resource placements derive from native supports, not the asset lab.
 * Owner-local rows are immutable; quantity is supplied only by host inventory. */
import * as T from '../vendor/three.mjs';
import {CAT,createRawInstance} from '../assets/equipment/resources.mjs';
import {materialFor} from '../gameplay/resource-stock.mjs';
import {sites,scale,physicalRoadBounds,roads} from './layout.mjs';
import {heightAt,shorelineAt,surfaceAt,terrainTypeAt} from './civil-mesh.mjs';
import {dressingPlan} from './hillview-terrain-dressing.mjs';
import {clutterFootprint} from './clutter-layout.mjs';
import {collisionShape,groundAt,canOccupy} from '../player/navigation.mjs';
const safe=(a,b)=>a.max[0]<=b.min[0]+.0001||a.min[0]>=b.max[0]-.0001||a.max[1]<=b.min[1]+.0001||a.min[1]>=b.max[1]-.0001||a.max[2]<=b.min[2]+.0001||a.min[2]>=b.max[2]-.0001;
const vec=p=>new T.Vector3(...p);
const seed=s=>[...s].reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619)>>>0,2166136261);
const localCollision=c=>{const s=collisionShape(c);if(!s)return null;const [x,y,z]=s.center,[a,b,d]=s.half,co=Math.abs(Math.cos(s.yaw)),si=Math.abs(Math.sin(s.yaw)),w=a*co+d*si,h=a*si+d*co;return {min:[x-w,y-b,z-h],max:[x+w,y+b,z+h],id:c.id,source:c};};
const sourceSpec=(district,id,asset,qty,p,approach,extra={})=>{
 const d=CAT[asset],variantId=extra.variantId??d.variants[0],item=materialFor(d,variantId);
 if(!item)throw Error('Missing material mapping '+asset);
 return {id:'resource:'+district+':'+id,asset,item,quantity:qty,position:p,approach,seed:seed(district+':'+id),arrangement:extra.arrangement??(qty===1?'single':d.defaultArrangement),variantId,cosmeticCondition:extra.cosmeticCondition??'weathered',...extra};
};
export function resourceBounds(spec,lod=1,qty=spec.quantity){
 const h=createRawInstance(spec.asset,{instanceId:spec.id,seed:spec.seed,quantity:qty,arrangement:spec.arrangement,variantId:spec.variantId,cosmeticCondition:spec.cosmeticCondition,lod}),b=h.getBounds();h.dispose();return b;
}
const boundsFor=(r,lod=1)=>{
 const b=resourceBounds(r,lod),co=Math.abs(Math.cos(r.yaw??0)),si=Math.abs(Math.sin(r.yaw??0)),hx=(b.size[0]*co+b.size[2]*si)/2,hz=(b.size[0]*si+b.size[2]*co)/2,[x,y,z]=r.position;
 return {min:[x-hx,y,z-hz],max:[x+hx,y+b.size[1],z+hz]};
};
function pathClear(site,p,r){
 const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true},modularRoads:null};
 const at=site.localToWorld(p);
 if(!canOccupy(world,at,{radius:.24,height:1.68}))return false;
 return Math.abs(groundAt(world,at[0],at[2],at[1],.35)-at[1])<.08;
}
function fitSiteRows(site,rows,clutter=[]){
 const accepted=[],colliders=site.collision().filter(c=>!c.walkable&&c.blocksMovement!==false).map(localCollision).filter(Boolean);
 const boxes=clutter.map(s=>{const f=clutterFootprint(s);const [x,y,z]=site.worldToLocal(s.position),swap=Math.abs(Math.sin(site.group.rotation.y))>.5;return {min:[x-(swap?f.hz:f.hx),y-.02,z-(swap?f.hx:f.hz)],max:[x+(swap?f.hz:f.hx),y+.6,z+(swap?f.hx:f.hz)]};});
 for(const r of rows){
  const b=boundsFor(r),c=boundsFor(r,2),full={min:b.min.map((v,i)=>Math.min(v,c.min[i])),max:b.max.map((v,i)=>Math.max(v,c.max[i]))};
  if(r.support){const {center,size,id}=r.support;if(full.min[0]<center[0]-size[0]/2+.012||full.max[0]>center[0]+size[0]/2-.012||full.min[2]<center[2]-size[1]/2+.012||full.max[2]>center[2]+size[1]/2-.012||full.max[1]>r.position[1]+(r.support.height??.65))continue;}
  const spec=sites.find(s=>s.id===site.id),parcel=spec.bounds.map(v=>v*scale);
  const worldCorners=[[full.min[0],full.min[1],full.min[2]],[full.max[0],full.max[1],full.max[2]],[full.min[0],full.min[1],full.max[2]],[full.max[0],full.max[1],full.min[2]]].map(p=>site.localToWorld(p));
  if(worldCorners.some(p=>p[0]<parcel[0]+.02||p[0]>parcel[2]-.02||p[2]<parcel[1]+.02||p[2]>parcel[3]-.02))continue;
  if(colliders.some(v=>!(r.support?.id!==undefined&&v.id===r.support.id)&&!safe(full,v))||boxes.some(v=>!safe(full,v)))continue;
  if(!pathClear(site,r.approach,r))continue;
  if(!r.support){
   const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}},pts=worldCorners.map(p=>groundAt(world,p[0],p[2],p[1],.06)),y=site.localToWorld(r.position)[1];
   if(pts.some(h=>Math.abs(h-y)>.042))continue;
  }
  accepted.push({...r,bounds:full,worldPosition:site.localToWorld(r.position),worldApproach:site.localToWorld(r.approach),worldYaw:(r.yaw??0)+site.group.rotation.y});boxes.push(full);
 }
 return accepted;
}
export function siteResourcePlan(site,clutter=[]){
 const id=site.id,rows=[],add=(name,asset,qty,p,approach,opts={})=>rows.push(sourceSpec(id,name,asset,qty,p,approach,opts));
 if(id==='A01'||id==='A06'){
  const g=site.navigation()?.surfaces?.find(s=>s.id==='garage_floor');if(!g)return [];
  const x=g.x1-.31,y=g.y,z=g.z1-1.45,approach=[g.x1-1.12,y,z-.55],stock='resource:'+id+':garage';
  add('garage-timber','RES_TimberPlank',2,[x,y,z-.35],approach,{ledger:stock,yaw:Math.PI/2,arrangement:'stack',indoor:true});
  add('garage-fasteners','RES_FastenerBox',id==='A01'?8:10,[x,y,z+.57],approach,{ledger:stock,arrangement:'container',variantId:id==='A01'?'nails':'screws',indoor:true});
  add('garage-rubber','RES_RubberPiece',2,[x,y,z+1.03],approach,{ledger:stock,arrangement:'stack',indoor:true});
 }
 if(id==='B01'){
  const room=site.group.model?.rooms?.find(r=>r.floor===0&&r.type==='service'),a=room?.furnitureAnchors?.find(p=>p[0]<0);
  if(a){const c=site.collision().map(localCollision).find(v=>v&&v.source.kind==='furniture'&&Math.abs((v.min[0]+v.max[0])/2-a[0])<.03&&Math.abs((v.min[2]+v.max[2])/2-a[2])<.03);
   if(c){const x=(c.min[0]+c.max[0])/2,z=(c.min[2]+c.max[2])/2,y=c.max[1],p=[x,.3,z+.88],support={id:c.id,center:[x,y,z],size:[c.max[0]-c.min[0],c.max[2]-c.min[2]],height:.4};
    // Collision descriptors may lack IDs. Exclude only the actual support
    // via non-overlap at the top face, never an arbitrary wall.
    add('service-organizer','RES_FastenerBox',8,[x-.14,y,z-.08],p,{ledger:'resource:B01:maintenance',variantId:'screws',arrangement:'container',support,indoor:true});
    add('service-cloth','RES_FoldedCloth',2,[x+.15,y,z+.10],p,{ledger:'resource:B01:maintenance',arrangement:'stack',support,indoor:true});
   }
  }
 }
 if(id==='C01'){
  const f=site.furnishings.find(f=>f.id==='C01:medicine-storage'),c=f?.collider;
  if(c){const [x,y,z]=f.localPosition,support={id:c.id,center:[x,y+.1625,z],size:[.724,.43],height:.12},approach=f.approach??[x-.75,y,z];
   add('clean-cloth','RES_FoldedCloth',2,[x-.17,y+.1625,z],approach,{ledger:f.id,legacy:true,support,arrangement:'stack',cosmeticCondition:'clean',indoor:true});
   add('clean-plastic','RES_PlasticFragment',2,[x+.16,y+.1625,z],approach,{ledger:f.id,legacy:true,support,arrangement:'stack',variantId:'beige edge',cosmeticCondition:'clean',indoor:true});
  }
 }
 if(id==='D01'){
  const room=site.group.model?.rooms?.find(r=>r.id==='BACKROOM');
  if(room){const [x0,x1,z0,z1]=room.bounds,approach=[x0+.90,.158,z0+.55];
   add('collapsed-packaging','RES_CardboardSheet',3,[x0+1.70,.158,z0+.55],approach,{ledger:'resource:D01:stockroom-packaging',arrangement:'stack',variantId:'creased',yaw:Math.PI/2,indoor:true});
  }
 }
 if(id==='F01'){
  // Grounded service stock at the west perimeter, away from all energized
  // equipment, cabinet approaches and the main gate corridor.
  const ledger='resource:F01:service-stock',p=[-7.5,.06,5.5];
  add('service-wire','RES_WireCoil',2,[-9.1,.06,5.18],p,{ledger,arrangement:'stack'});
  add('service-fasteners','RES_FastenerBox',8,[-9.1,.06,5.70],p,{ledger,variantId:'nails',arrangement:'container'});
  add('service-sheet','RES_SheetMetal',2,[-9.1,.06,6.65],p,{ledger,arrangement:'stack',variantId:'flat',yaw:Math.PI/2});
 }
 if(id==='G01'){
  const shelf=site.collision().find(c=>/shed:shelf_/.test(c.id)),f=site.furnishings.find(f=>f.id==='G01:coop');
  if(shelf&&f){const [x,cy,z]=shelf.center,[w,h,d]=shelf.size,y=cy-h/2+.1425,support={id:shelf.id,center:[x,y,z],size:[w,d],height:(h-.22)/3-.045};
   add('shed-firewood','RES_SplitFirewood',2,[x-.37,y,z],f.approach,{ledger:f.id,legacy:true,arrangement:'stack',support,indoor:true});
   add('shed-rope','RES_BindingRope',1,[x+.43,y,z],f.approach,{ledger:f.id,legacy:true,support,indoor:true});
  }
  // Cut log at the rural storage edge, not a collectible full tree trunk.
  add('shed-cut-log','RES_Log',1,[11.0,0,-13.2],[10.1,0,-13.2],{decorative:true,variantId:'bark stripped',yaw:Math.PI/2});
 }
 return fitSiteRows(site,rows,clutter);
}
const roadRects=roads.map(physicalRoadBounds),parcelRects=sites.map(s=>s.bounds.map(n=>n*scale));
const contains=(x,z,b,p=0)=>x>=b[0]-p&&x<=b[2]+p&&z>=b[1]-p&&z<=b[3]+p;
export function terrainResourceCell(cell){const [i,j]=cell.split(':').map(Number);return i===0&&[1,3,6,8].includes(j)||[8,9].includes(i)&&[1,2,6,7,9].includes(j);}
export function terrainResourcePlan(cell,clutter=[],{natural=null}={}){
 if(!terrainResourceCell(cell))return [];
 const [i,j]=cell.split(':').map(Number),district=i===0?'H':'I',other=dressingPlan(cell),blocked=clutter.map(s=>clutterFootprint(s)),rows=[],used=[];
 const seedBase=seed(cell),rng=()=>{let a=seedBase;return ()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);},random=rng();
 const choices=district==='H'?[['branch','RES_Branch',2,'bundle'],['stone','RES_Stone',2,'pile'],...(natural?[['deadwood','RES_ShortLog',1,'single']]:[])]:[['wrack-branch','RES_Branch',1,'single'],['shore-stone','RES_FlatStone',1,'single']];
 for(const [key,asset,q,arrangement] of choices){
  for(let attempt=0;attempt<70;attempt++){
   let z=j*30+4+random()*22,x=district==='H'?5+random()*21:shorelineAt(z)-4.4-random()*2.3;
   if(x<i*30+1||x>(i+1)*30-1||district==='I'&&x<270)continue;
   const r=sourceSpec(district,cell+':'+key,asset,q,[x,0,z],[x,0,z],{arrangement,yaw:random()*Math.PI*2,cosmeticCondition:'weathered'}),b=boundsFor(r),p=Math.max(b.max[0]-x,b.max[2]-z),pts=[[x,z],[b.min[0],b.min[2]],[b.min[0],b.max[2]],[b.max[0],b.min[2]],[b.max[0],b.max[2]]];
   if(pts.some(([u,v])=>u<i*30+.05||u>(i+1)*30-.05||v<j*30+.05||v>(j+1)*30-.05||roadRects.concat(parcelRects).some(k=>contains(u,v,k,.3))||district==='H'&&(surfaceAt(u,v)!=='woodland'||terrainTypeAt(u,v)==='dirt')||district==='I'&&(surfaceAt(u,v)!=='grass'||heightAt(u,v)<.13||u>shorelineAt(v)-3.2)))continue;
   if(other.some(v=>Math.hypot(v.x-x,v.z-z)<v.pad+p+.4)||blocked.some(v=>Math.abs(v.x-x)<v.hx+p+.1&&Math.abs(v.z-z)<v.hz+p+.1)||used.some(v=>Math.hypot(v.x-x,v.z-z)<v.p+p+.45))continue;
   if(key==='deadwood'){
    // New wood pickup uses the existing approved short-log resource; full
    // source fallen logs remain obstacles. Old two resource IDs/positions
    // and random draws are unchanged. Test both host resource LODs.
    const b2=boundsFor(r,2),full={min:b.min.map((v,i)=>Math.min(v,b2.min[i])),max:b.max.map((v,i)=>Math.max(v,b2.max[i]))};
    const radius=Math.hypot(full.max[0]-full.min[0],full.max[2]-full.min[2])*.5;
    pts.push([full.min[0],full.min[2]],[full.min[0],full.max[2]],[full.max[0],full.min[2]],[full.max[0],full.max[2]]);
    if(pts.some(([u,v])=>u<i*30+.05||u>(i+1)*30-.05||v<j*30+.05||v>(j+1)*30-.05||roadRects.concat(parcelRects).some(k=>contains(u,v,k,.3))||surfaceAt(u,v)!=='woodland'||terrainTypeAt(u,v)==='dirt'))continue;
    if(other.some(v=>Math.hypot(v.x-x,v.z-z)<v.pad+radius+.4)||blocked.some(v=>Math.abs(v.x-x)<v.hx+radius+.1&&Math.abs(v.z-z)<v.hz+radius+.1)||used.some(v=>Math.hypot(v.x-x,v.z-z)<v.p+radius+.45))continue;
    if(natural.trees?.some(t=>Math.hypot(t.x-x,t.z-z)<radius+(t.radius??.3)+.55)||natural.reserved?.some(q=>full.min[0]<q[2]+.2&&full.max[0]>q[0]-.2&&full.min[2]<q[3]+.2&&full.max[2]>q[1]-.2))continue;
    if(rows.some(v=>Math.hypot(v.worldApproach[0]-x,v.worldApproach[2]-z)<radius+.65))continue;
   }
   const hs=pts.map(([u,v])=>heightAt(u,v)),y=Math.max(...hs);
   if(y-Math.min(...hs)>.035)continue;
   // Adjacent reachable ground on the same dry surface. The actor need not
   // stand on the pile, and no wet shoreline reach-through is permitted.
   const ax=x+(district==='I'?-.7:.7),a=[ax,heightAt(ax,z),z];
   if(Math.abs(a[1]-y)>.12||district==='I'&&a[1]<.13||other.some(v=>Math.hypot(v.x-a[0],v.z-a[2])<v.pad+.3)||roadRects.concat(parcelRects).some(k=>contains(a[0],a[2],k,.3)))continue;
   if(key==='deadwood'&&(natural.trees?.some(t=>Math.hypot(t.x-ax,t.z-z)<(t.radius??.3)+.45)||natural.reserved?.some(q=>contains(ax,z,q,.40))||rows.some(v=>Math.hypot(v.worldPosition[0]-ax,v.worldPosition[2]-z)<.65)))continue;
   r.position[1]=y+.0004;r.approach=a;r.worldPosition=[...r.position];r.worldApproach=[...a];r.worldYaw=r.yaw;r.bounds=boundsFor(r);rows.push(r);used.push({x,z,p});break;
  }
 }
 return rows;
}
