import * as T from '../vendor/three.mjs';
import {undergrowth} from './undergrowth.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {createHostYield} from '../core/host-yield.mjs';
import {terrainShrubPlan,excludePlantGrass} from './shrub-layout.mjs';
import {sites,roads,scale,chunkSize,physicalRoadBounds} from './layout.mjs';
import {heightAt,surfaceAt,WORLD_METRES,terrainAllowsVegetation} from './civil-mesh.mjs';
import {createInteractiveVegetation,createVegetationMotion} from '../systems/vegetation/interactive-vegetation.mjs';

const span=scale*chunkSize, roadEnvelopes=roads.map(physicalRoadBounds),envelopes=roadEnvelopes.concat(sites.map(s=>s.bounds.map(v=>v*scale)));
const hits=(x,z,pad,[x0,z0,x1,z1])=>x+pad>x0&&x-pad<x1&&z+pad>z0&&z-pad<z1;
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const cover=[['grassland','G2-02',.7],['grassland','G7-01',.6],['grassland','G8-01',.8],['ground-clutter','GC-09-01',.4],['ground-clutter','GC-02-01',.7],['shrubs-r02','SW-05-01',1.05]];
// Keep the near tree unchanged. A 15 m mid-tier pine used 118,696
// triangles on the low preset. Reuse the authored 39,765-triangle
// variant once fine sprays are small in the eye or shoulder projection.
export function pineViewDistance(distance,quality){
 return quality==='low'?distance+Math.max(0,distance-10)*2.7:distance;
}
export function dressingPlan(cell){
 const [ix,iz]=cell.split(':').map(Number);if(![ix,iz].every(v=>Number.isInteger(v)&&v>=0&&v<10))throw Error('Invalid decoration cell '+cell);
 const rand=rng(0x5179+137*ix+3497*iz);
 const groups=ix===0?[
  ['woodland-r03','T1-02',6],['woodland-r03','T2-03',5],['conifer-r02','C1-02',4],['shrubs-r02','SW-08-01',1.5],...cover
 ]:ix===8||ix===9?[
  ['bamboo-r01','B4-02',2.5],['bamboo-r01','B2-02',1.5],['shrubs-r02','SW-05-01',1],...cover
 ]:[
  ...(iz<5&&ix<5?[['woodland-r03','T4-01',3.4],['climbing-r02','CV-03-01',1.8]]:[]),
  ['shrubs-r02','SW-04-01',1.3],...cover
 ];
 const out=[];
 for(const [key,id,pad] of groups)for(let i=0;i<65;i++){
  const x=ix*span+2+rand()*(span-4),z=iz*span+2+rand()*(span-4),y=heightAt(x,z);
  if(y<.16||!terrainAllowsVegetation(x,z)||envelopes.some(e=>hits(x,z,pad+.4,e))||out.some(p=>Math.hypot(x-p.x,z-p.z)<p.pad+pad+.45))continue;
  out.push({key,id,pad,x,y,z,yaw:rand()*Math.PI*2,lod:key==='woodland-r03'?3:2});break;
 }
 return out;
}
export function grassPatchPlan(cell,maxPoints=64){
 maxPoints=Math.max(0,Math.min(384,Math.floor(maxPoints)));
 const [ix,iz]=cell.split(':').map(Number);
 if(![ix,iz].every(v=>Number.isInteger(v)&&v>=0&&v<10))throw Error('Invalid grass cell '+cell);
 const rand=rng(0x4193+14197*ix+18371*iz),points=[];
 // Reserve paved and built areas from ground cover.
 for(let i=0;i<Math.max(288,maxPoints*4)&&points.length<maxPoints;i++){
  const x=ix*span+1+rand()*(span-2),z=iz*span+1+rand()*(span-2),type=surfaceAt(x,z);
  if((type!=='grass'&&type!=='woodland')||!terrainAllowsVegetation(x,z)||envelopes.some(e=>hits(x,z,1.2,e)))continue;
  const y=heightAt(x,z);if(y<.23)continue;
  const zone=type==='woodland'?'forest':roadEnvelopes.some(e=>hits(x,z,3,e))?'roadside':'meadow';
  points.push({x,y:y-.012,z,yaw:rand()*Math.PI*2,size:(.78+rand()*.48)*(zone==='forest'?1.28+.38*Math.sin(x*.62+Math.cos(z*.44)):1),tint:.82+rand()*.27,zone});
 }
 return {points,id:['G3-02','G2-04','G8-01'][(ix*7+iz)%3],x:(ix+.5)*span,z:(iz+.5)*span};
}
export function createTerrainDressing({onError=()=>{},library=null,interactive=true,grassDensity=64,woodlandSeason='summer',climbing=null,shrubs=null,naturalClutter=true,naturalReservations=async()=>({reserved:[],trees:[]}),yieldTask=createHostYield(),paintBetweenAssets=typeof requestAnimationFrame==='function'}={}){
 if(!['spring','summer','autumn','winter'].includes(woodlandSeason))throw Error('Invalid woodland season');
 const ecology=interactive?createInteractiveVegetation({extent:WORLD_METRES,terrainHeight:heightAt}):null;
 library??=createWaveLibrary({grassTrail:ecology?.trail});
 const byCell=new Map();let current=null,closed=false,closeJob=null,naturalModule=null,elapsed=0,nextDetail=0,wetness=0,activeCells=new Set();
 function register(tile){if(closed)throw Error('Terrain dressing closed');if(byCell.has(tile.id))throw Error('Duplicate terrain dressing '+tile.id);byCell.set(tile.id,{tile,assets:[],blocks:[],motion:[],batch:null,natural:null,naturalRows:[],naturalDetail:null,loaded:false,cancelled:false,controller:new AbortController()});}
 function remove(id){
  const c=byCell.get(id);if(!c)return;c.cancelled=true;c.controller.abort();byCell.delete(id);
  const errors=[];try{c.edge?.dispose();}catch(error){errors.push(error);}try{shrubs?.remove('terrain:'+id);}catch(error){errors.push(error);}for(const m of c.motion)try{m.dispose();}catch(error){errors.push(error);}c.motion.length=0;
  for(const a of c.assets)try{a.dispose();}catch(error){errors.push(error);}c.assets.length=0;c.blocks.length=0;c.batch=null;c.natural=null;c.naturalRows=[];
  if(errors.length)throw new AggregateError(errors,'Terrain dressing cell disposal failed: '+id);
 }
 function tick(active,dt,environment){
  if(closed)return;
  const cells=active.map(tile=>byCell.get(tile.id)).filter(Boolean);activeCells=new Set(cells.map(c=>c.tile.id));
  ecology?.advance(dt,environment,cells,library);
  for(const cell of cells)cell.edge?.tick(environment,elapsed);
  elapsed+=Math.max(0,Math.min(.25,dt??0));const rain=Number.isFinite(environment?.rain)?Math.max(0,Math.min(1,environment.rain)):0;wetness+=((environment?.wetness??rain)-wetness)*Math.min(1,Math.max(0,dt??0)*.6);library.setGroundClutterMoisture?.(wetness);
  if(current)return;
  const camera=environment?.camera?.position,actor=environment?.actorPosition;
  if(camera||actor){
   const x=camera?.x??actor[0],z=camera?.z??actor[2];
   const distance=a=>pineViewDistance(Math.hypot(a.group.position.x-x,a.group.position.z-z),environment.quality);
   for(const cell of cells){
    const a=cell.assets.find(a=>a.handle?.needsDetail?.(distance(a)));
    if(a){try{a.handle.setView(distance(a));}catch(error){onError('pine detail',cell.tile.id,error);}break;}
   }
  }
  const c=cells.find(c=>!c.loaded&&!c.cancelled);
  if(!c){
   if(naturalModule&&elapsed>=nextDetail){
    nextDetail=elapsed+.35;
    const actor=environment?.actorPosition??environment?.camera?.position?.toArray?.(),quality=environment?.quality??'auto';
    const n=cells.find(c=>{if(!c.natural)return false;const d=naturalModule.naturalClutterDetail(c.naturalRows,c.tile.id,actor,quality,c.naturalDetail);return d.lod!==c.naturalDetail.lod||d.limit!==c.naturalDetail.limit;});
    if(n){const detail=naturalModule.naturalClutterDetail(n.naturalRows,n.tile.id,actor,quality,n.naturalDetail);try{n.natural.handle.setDetail(detail.lod,detail.limit);n.naturalDetail=detail;}catch(error){onError('natural clutter detail',n.tile.id,error);}}
   }
   return;
  }c.loaded=true;
  // Yield before building one cell.
  current=(async()=>{if(!await yieldTask(c.controller.signal))return;
   const base=dressingPlan(c.tile.id);
   if(naturalClutter&&c.tile.group?.isObject3D){
    c.edge=undergrowth(c.tile,base);
   }
   const trees=c.trees=[],climbTrees=[];let reserved=[],extraTrees=[],shrubRows=[];
   for(const p of base){
    // Generic clutter anchors are reserved, not rendered twice.
    if(naturalClutter&&library.groundClutterBatch&&p.key==='ground-clutter')continue;
    if(climbing&&p.key==='climbing-r02')continue;
    if(shrubs&&p.key==='shrubs-r02')continue;
    if(c.cancelled||closed)break;
    if(paintBetweenAssets&&!await yieldTask(c.controller.signal,{afterPaint:true}))break;
    if(c.cancelled||closed)break;
    try{
     const h=await library.create(p.key,p.id,{lod:p.lod,...(p.key==='woodland-r03'?{season:woodlandSeason}:p.key==='conifer-r02'?{presentation:'pine-v1'}:{})});if(c.cancelled||closed){h.dispose();break;}
     h.group.position.set(p.x,p.y,p.z);h.group.rotation.y=p.yaw;h.group.updateWorldMatrix(true,true);
     const bounds=h.handle?.placementBounds?h.handle.placementBounds(h.group.matrixWorld):new T.Box3().setFromObject(h.group,true);
     if(bounds.isEmpty()||bounds.min.x<0||bounds.min.z<0||bounds.max.x>300||bounds.max.z>300||
       envelopes.some(([x0,z0,x1,z1])=>bounds.min.x<x1+.15&&bounds.max.x>x0-.15&&bounds.min.z<z1+.15&&bounds.max.z>z0-.15)){
      h.dispose();continue;
     }
     c.tile.group.add(h.group);c.assets.push(h);
     if(['woodland-r03','conifer-r02'].includes(p.key))trees.push({x:p.x,z:p.z,pad:p.pad,radius:h.blocks[0]?.radius??.3});
     if(climbing&&p.key==='woodland-r03')climbTrees.push(h);
     const motion=ecology&&createVegetationMotion(h,p.key);if(motion)c.motion.push(motion);
     for(const b of h.blocks){
      if(!(b.radius>0)||!(b.height>0))continue;
      const v=h.group.localToWorld(new T.Vector3(...(b.base??[0,0,0])));
      c.blocks.push({x:v.x,y:v.y,z:v.z,radius:b.radius,height:b.height});
     }
    }catch(error){onError('decoration',c.tile.id,error);}
   }
   if(!c.cancelled&&!closed&&naturalClutter&&library.groundClutterBatch)try{
    if(paintBetweenAssets&&!await yieldTask(c.controller.signal,{afterPaint:true}))return;
    const [m,extra]=await Promise.all([import('./natural-ground-clutter.mjs'),naturalReservations(c.tile.id)]);
    if(c.cancelled||closed)return;naturalModule=m;reserved=extra?.reserved??[];extraTrees=extra?.trees??[];
    const rows=m.naturalClutterPlan(c.tile.id,{base,trees:[...trees,...(extra?.trees??[])],reserved:extra?.reserved??[]}),detail=m.naturalClutterDetail(rows,c.tile.id,environment?.actorPosition,environment?.quality??'auto');
    if(rows.length){
     const h=await library.groundClutterBatch(rows,{lod:detail.lod,limit:detail.limit});if(c.cancelled||closed){h.dispose();return;}
     c.tile.group.add(h.group);c.assets.push(h);c.natural=h;c.naturalRows=rows;c.naturalDetail=detail;
     for(const row of rows)if(row.block)c.blocks.push(row.block);
    }
   }catch(error){onError('natural clutter',c.tile.id,error);}
   if(!c.cancelled&&!closed&&shrubs)try{
    const plan=terrainShrubPlan(c.tile.id,base,{reserved,trees:[...trees,...extraTrees],naturalRows:c.naturalRows});
    const o=await shrubs.mount('terrain:'+c.tile.id,c.tile.group,plan,environment);
    if(c.cancelled||closed)return;
    shrubRows=o?.rows.map(r=>r.placement)??[];
   }catch(error){onError('terrain shrubs',c.tile.id,error);}
   if(!c.cancelled&&!closed&&climbing){
    const anchor=base.find(p=>p.key==='climbing-r02');if(anchor)climbing.ground(c.tile,anchor,{reserved,naturalRows:c.naturalRows});
    if(climbTrees.length&&c.tile.id.startsWith('0:'))climbing.tree(c.tile,climbTrees[0],'tree');
   }
   if(!c.cancelled&&!closed&&ecology&&library.grassBatch)try{
    const {points:all,id,x,z}=grassPatchPlan(c.tile.id,grassDensity),cover=c.assets.filter(a=>['grassland','ground-clutter'].includes(a.group.userData.hillviewAsset?.key)).map(a=>a.group.position);
    const points=excludePlantGrass(all,[...shrubRows,...base.filter(p=>p.key==='climbing-r02'||!shrubs&&p.key==='shrubs-r02')]).filter(p=>!reserved.some(([a,b,d,e])=>p.x>=a-.35&&p.x<=d+.35&&p.z>=b-.35&&p.z<=e+.35)).filter(p=>!c.naturalRows.some(r=>r.solid&&p.x>=r.footprint[0]-.12&&p.x<=r.footprint[2]+.12&&p.z>=r.footprint[1]-.12&&p.z<=r.footprint[3]+.12)).filter(p=>!c.blocks.some(b=>{const d=(b.segment||b.shape==='box')&&naturalModule?naturalModule.naturalObstacleDistance(b,p.x,p.z):Math.hypot(p.x-b.x,p.z-b.z);return d<b.radius+.35*p.size;})&&!cover.some(v=>Math.hypot(p.x-v.x,p.z-v.z)<.55));
    if(points.length){
     const h=library.grassBatches?await library.grassBatches(c.tile.id,points):await library.grassBatch(id,points);
     if(c.cancelled||closed){h.dispose();return;}
     c.tile.group.add(h.group);c.assets.push(h);c.batch={asset:h,count:points.length,x,z};
    }
   }catch(error){onError('grass batch',c.tile.id,error);}
  })().catch(error=>onError('terrain dressing scheduler',c.tile.id,error)).finally(()=>{current=null;});
 }
 function obstructs(active,p,{radius,height,from=null}){
  const [x,y,z]=p;
  for(const tile of active)for(const b of byCell.get(tile.id)?.blocks??[])
   if(y+height>b.y&&y+.025<b.y+b.height){
    const dist=(u,v)=>(b.segment||b.shape==='box')&&naturalModule?naturalModule.naturalObstacleDistance(b,u,v):Math.hypot(u-b.x,v-b.z);
    const distance=dist(x,z);
    if(distance>=radius+b.radius)continue;
    // A restored overlap permits escape, never deeper penetration.
    if(from&&from[1]+height>b.y&&from[1]+.025<b.y+b.height&&
      distance>dist(from[0],from[2])+1e-6)continue;
    return true;
   }
  return false;
 }
 function prepareCamera(camera){
  for(const id of activeCells)byCell.get(id)?.edge?.prepareCamera(camera);
 }
 return {register,remove,tick,obstructs,prepareCamera,shadowCasters:()=>[...activeCells].flatMap(id=>id.startsWith('0:')?byCell.get(id)?.trees??[]:[]),naturalStats:()=>{const resident=[...byCell.values()].filter(c=>c.natural),cells=resident.filter(c=>activeCells.has(c.tile.id)),stats=cells.map(c=>c.natural.handle.stats());return {residentCells:resident.length,cells:cells.length,planned:cells.reduce((n,c)=>n+c.naturalRows.length,0),obstacles:cells.reduce((n,c)=>n+c.naturalRows.filter(r=>r.solid).length,0),instances:stats.reduce((n,s)=>n+s.instances,0),draws:stats.reduce((n,s)=>n+s.draws,0),triangles:stats.reduce((n,s)=>n+s.triangles,0),wetness,owners:cells.map(c=>({id:c.tile.id,...c.natural.handle.stats()}))};},vegetationStats:()=>ecology?.stats()??null,whenIdle:()=>current??Promise.resolve(),count:()=>[...byCell.values()].reduce((n,c)=>n+c.assets.length,0),
  close(){if(closeJob)return closeJob;closed=true;closeJob=(async()=>{
   const errors=[];for(const id of [...byCell.keys()])try{remove(id);}catch(error){errors.push(error);}
   try{await current;}catch(error){errors.push(error);}try{await library.close();}catch(error){errors.push(error);}try{ecology?.close();}catch(error){errors.push(error);}
   if(errors.length)throw new AggregateError(errors,'Terrain dressing close failed');
  })();return closeJob;}};
}
