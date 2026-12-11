/* The existing terrain and town schedulers own mounts. One native pool,
 * one wind clock and bounded chunk-detail refreshes, not a second world. */
import * as T from '../vendor/three.mjs';
import {heightAt,normalAt} from './civil-mesh.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {shrubMutation,effectiveShrubState,storeShrubMutation,validateShrubState} from '../gameplay/shrub-state.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),V=a=>new T.Vector3(...a);
const small=r=>r.kind>=4&&r.kind!==7;
export function createShrubWorld({onError=()=>{}}={}){
 let closed=false,state=null,pool=null,api=null,loading=null,closeJob=null,elapsed=0,nextDetail=0,nextTrample=0,lastActor=null;
 const owners=new Map(),active=new Set();
 const time=()=>state?.world.time??0;
 function bindState(s){validateShrubState(s);if(state&&state!==s&&owners.size)throw Error('Bind shrubs state before streaming');state=s;}
 async function initialize(){
  if(!loading)loading=import('../assets/environment/vegetation/shrubs-r02/chunk.mjs').then(m=>{if(closed)return null;api=m;pool=m.createShrubPool(T);return pool;}).catch(e=>{loading=null;throw e;});
  return loading;
 }
 function optionsFor(r,t,season){
  const effective=effectiveShrubState(shrubMutation(state,r),t);
  // Validate stored branch IDs against the original seeded graph. A state
  // mismatch is not silently repaired or applied to another asset.
  const valid=new Map(r.baseGraph.nodes.map(n=>[n.id,n]));if(effective.removed.some(id=>!valid.has(id)||valid.get(id).order===0))throw Error('Unknown saved shrub branch '+r.id);
  const options={...r.dimensions,seed:r.seed,season,state:effective.state,cut:effective.cut,removed:effective.removed},key=JSON.stringify(options);
  if(r.detailKey!==key){r.graph=pool.structure(r.asset,options);r.detailKey=key;}
  return options;
 }
 function desired(o,environment={}){
  const actor=environment.actorPosition,t=environment.worldTime??time(),season=api.shrubSeason(t),quality=environment.quality??'auto';
  return o.rows.map(r=>{
   const d=actor?distance(actor,r.position):15,lod=api.shrubLOD(d,quality,r.lod),options=optionsFor(r,t,season);
   // Stable distance density only for small nonblocking decorative plants;
   // hedges and fruiting/woody specimens never disappear with quality.
   const rank=parseInt(r.id.slice(-2),16)/255,hidden=small(r)&&d>(quality==='low'?35:55)&&rank>.45;
   r.lod=lod;return {row:r,lod,options,hidden};
  });
 }
 function refresh(o,environment){
  const rows=desired(o,environment),quality=environment?.quality??'auto',key=JSON.stringify([quality,rows.map(r=>[r.row.id,r.lod,r.hidden,r.options])]);
  if(key===o.last)return false;o.handle.refresh(rows,quality);o.last=key;return true;
 }
 async function mount(owner,parent,plan,environment={}){
  if(closed||owners.has(owner)||!plan.length)return null;
  const o={id:owner,parent,rows:[],handle:null,cancelled:false,last:''};owners.set(owner,o);
  try{
   if(!await initialize()||o.cancelled||closed)return null;
   const rows=plan.map(p=>({p,r:pool.fit(owner,p,heightAt,normalAt)})),failed=new Set(rows.filter(x=>!x.r&&x.p.hedgeRun).map(x=>x.p.hedgeRun));
   o.rows=rows.filter(x=>x.r&&!failed.has(x.p.hedgeRun)).map(x=>x.r);
   if(new Set(o.rows.map(r=>r.id)).size!==o.rows.length)throw Error('Duplicate shrub identity '+owner);
   // Accept all modules of a run or none, never leave accidental holes.
   o.blocks=o.rows.filter(r=>r.block);o.handle=pool.buildChunk(parent,o.rows);refresh(o,environment);return o;
  }catch(e){remove(owner);throw e;}
 }
 function remove(id){const o=owners.get(id);if(!o)return;owners.delete(id);active.delete(id);o.cancelled=true;o.handle?.dispose();o.rows.length=0;}
 function actorRows(){return [...active].flatMap(id=>owners.get(id)?.rows??[]);}
 function command(r,type,id){
  if(!state||!pool)return false;
  const old=shrubMutation(state,r),effective=effectiveShrubState(old,time()),base={...pool.initialState(r.id,r.asset,r.seed),...r.dimensions,...effective,season:api.shrubSeason(time())};
  // The caller owns tool/reach checks. Trampling is a host movement event.
  const next=pool.applyEvent(base,{type,id},{approve:()=>true});if(next===base)return false;
  const mode=type==='cut'?'cut':type==='trample'?'trampled':next.state==='trimmed'?'trimmed':'mature';
  storeShrubMutation(state,r,mode,next.removed);optionsFor(r,time(),api.shrubSeason(time()));return true;
 }
 function tick(tiles,sites,dt,environment={}){
  if(closed)return;active.clear();for(const t of tiles){active.add('terrain:'+t.id);active.add('town:'+t.id);}for(const s of sites)active.add('site:'+s.id);
  if(!pool)return;elapsed+=Math.max(0,Math.min(.25,dt??0));const actor=environment.actorPosition,wind=environment.wind??[.3,.1],wx=Number.isFinite(wind[0])?wind[0]:.3,wz=Number.isFinite(wind[1])?wind[1]:.1;
  const moving=actor&&lastActor&&distance(actor,lastActor)>.006;lastActor=actor?.slice()??null;
  pool.setWind(elapsed,Math.min(.7,Math.hypot(wx,wz)),Math.atan2(wz,wx),actor?{x:actor[0],z:actor[2],radius:.65,strength:moving?.18:0}:null);
  if(state?.player.health>0&&moving&&elapsed>=nextTrample){
   nextTrample=elapsed+.20;
   const feet=state.player.position,r=actorRows().find(r=>small(r)&&Math.abs(feet[1]-r.position[1])<.42&&distance(feet,r.position)<.31&&!effectiveShrubState(shrubMutation(state,r),time()).cut&&effectiveShrubState(shrubMutation(state,r),time()).state==='mature');
   if(r)try{command(r,'trample');}catch(e){onError('shrubs trample',r.id,e);}
  }
  if(elapsed<nextDetail)return;nextDetail=elapsed+.30;
  const rows=[...active].map(id=>owners.get(id)).filter(o=>o?.handle);
  if(actor)rows.sort((a,b)=>distance(actor,a.rows[0]?.position??actor)-distance(actor,b.rows[0]?.position??actor));
  for(const o of rows)try{if(refresh(o,environment))break;}catch(e){onError('shrubs detail',o.id,e);break;}
 }
 function obstructs(p,{radius,height,from=null}){
  const [x,y,z]=p;
  for(const id of active)for(const r of owners.get(id)?.blocks??[]){
   const b=r.block;if(!b||y+height<=b.y||y+.025>=b.y+b.h)continue;
   const co=Math.cos(b.yaw),si=Math.sin(b.yaw),dist=(u,v)=>{const dx=u-b.x,dz=v-b.z;const u0=Math.abs(dx*co-dz*si)-b.hx,v0=Math.abs(dx*si+dz*co)-b.hz;return Math.hypot(Math.max(0,u0),Math.max(0,v0))+Math.min(Math.max(u0,v0),0);};
   const d=dist(x,z);if(d>=radius)continue;
   if(from&&dist(from[0],from[2])<d-1e-6)continue;return true;
  }return false;
 }
 const shears=()=>state?.player.health>0&&state.player.equippedTool==='tool_shears'&&state.player.inventory.tool_shears===1;
 function target(world,camera){
  if(!shears())return null;
  const feet=state.player.position,eye=camera?.position?.toArray?.()??[feet[0],feet[1]+1.35,feet[2]],forward=camera?.getWorldDirection?.(new T.Vector3());let best=null;
  for(const r of actorRows()){
   if(distance(r.position,feet)>3.2)continue;
   const effective=effectiveShrubState(shrubMutation(state,r),time());if(effective.cut||effective.state==='regrowing')continue;
   const type=small(r)?'cut':r.kind<2&&effective.state!=='trimmed'?'trim':'prune',g=r.graph;
   // Target real foliage or side branches, not an arbitrary invisible center.
   const candidates=type==='prune'?g.nodes.filter(n=>n.order>0).map(n=>({id:n.id,p:n.path.at(-1)})):g.leaves.map(l=>({id:l.id,p:l.pos.map((v,k)=>v+l.dir[k]*l.length*.75)}));
   const q=new T.Quaternion().fromArray(r.quaternion);
   for(const c of candidates){
    const point=V(c.p).multiplyScalar(r.scale).applyQuaternion(q).add(V(r.position)),delta=point.clone().sub(V(eye)),d=delta.length();
    if(d>1.85||d<.05||point.y<feet[1]-.04||point.y>feet[1]+2||best&&d>=best.distance||forward&&delta.clone().normalize().dot(forward)<.52)continue;
    let clear=true;
    // Existing navigation and world obstruction, with a small final contact
    // tolerance for the selected leaf. No interaction through walls.
    for(let t=.12;t<d-.16;t+=.10){const a=V(eye).addScaledVector(delta,t/d).toArray();if(!canOccupy(world,a,{radius:.025,height:.05})){clear=false;break;}}
    if(clear)best={id:r.id,row:r,branch:c.id,type,distance:d,point:point.toArray(),label:type==='trim'?'Trim hedge':type==='prune'?'Prune shrub':'Cut plant'};
   }
  }
  return best;
 }
 function maintain(world,camera){
  const t=target(world,camera);if(!t)return false;
  try{return command(t.row,t.type,t.branch);}catch(e){onError('shrubs action',t.id,e);return false;}
 }
 function stats(){const visible=[...owners.values()].filter(o=>active.has(o.id)&&o.handle),detail=visible.map(o=>o.handle.stats());return {owners:owners.size,active:visible.length,plants:detail.reduce((n,r)=>n+r.plants,0),selected:detail.reduce((n,r)=>n+r.selected,0),draws:detail.reduce((n,r)=>n+r.draws,0),triangles:detail.reduce((n,r)=>n+r.triangles,0),hedges:visible.flatMap(o=>o.rows).filter(r=>r.block).length,pool:pool?.stats()??null,rows:visible.flatMap(o=>o.rows).map(r=>({id:r.id,asset:r.asset,position:r.position,scale:r.scale,lod:r.lod,zone:r.placement.zone??'garden',role:r.placement.role??null,block:r.block,season:r.graph.season,state:r.graph.state,cut:r.graph.cut}))};}
 return {mount,remove,bindState,tick,obstructs,target,maintain,stats,records:id=>owners.get(id)?.rows??[],close(){if(closeJob)return closeJob;closed=true;closeJob=(async()=>{for(const id of [...owners.keys()])remove(id);await loading;pool?.dispose();})();return closeJob;}};
}
