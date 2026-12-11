/* A host-owned adapter within the existing world-stream/vegetation tick.
 * One lazy queue, no timers or per-leaf/per-plant CPU animation loops. */
import * as T from '../vendor/three.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {createHostYield} from '../core/host-yield.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {heightAt} from './civil-mesh.mjs';
import {savedClimbingCuts,storeClimbingCuts,validateClimbingState} from '../gameplay/climbing-state.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
export function climbingSeason(worldTime){const day=Math.floor(Math.max(0,Number(worldTime)||0)/86400);return ['summer','autumn','winter','spring'][Math.floor(day/90)%4];}
export function hostedClimbingLOD(d,quality='auto',previous=null){
 const limits=quality==='high'?[12,25,48]:quality==='low'?[0,10,25]:[7,19,38];let lod=limits.findIndex(v=>d<v);if(lod<0)lod=3;
 if(previous!==null&&Math.abs(previous-lod)===1&&Math.abs(d-limits[Math.min(previous,lod)])<1.5)lod=previous;
 return lod;
}
export function createClimbingWorld({onError=()=>{},library=createWaveLibrary(),yieldTask=createHostYield()}={}){
 const owners=new Map(),active=new Set();let state=null,closed=false,current=null,closeJob=null,pool=null,hosts=null,nextDetail=0,elapsed=0;
 function register(id,parent){if(closed)throw Error('Climbing world closed');if(owners.has(id))throw Error('Duplicate climbing owner '+id);owners.set(id,{id,parent,queue:new Map(),plants:new Map(),cancelled:false,controller:new AbortController()});}
 function enqueue(id,key,factory){const o=owners.get(id);if(!o||o.cancelled||o.queue.has(key)||o.plants.has(key))return;o.queue.set(key,factory);}
 function registerTile(tile){register('cell:'+tile.id,tile.group);}
 function registerSite(site,reserved=[]){const id='site:'+site.id;register(id,site.group);if(['A02','A04','A05','A06','G01-HOUSE','B02'].includes(site.id))enqueue(id,'facade',m=>m.siteClimbingCandidates(site,{reserved}));}
 function ground(tile,anchor,options){const id='cell:'+tile.id;enqueue(id,'ground',m=>m.groundClimbingCandidates(id,tile.group,anchor,options));}
 function tree(tile,asset,key){if(!tile.id.startsWith('0:'))return;const id='cell:'+tile.id;enqueue(id,'tree',m=>m.treeClimbingCandidates(id,tile.group,asset,key));}
 function fence(owner,root,handle,identity){if(!['site:A04','site:A06','site:G01-HOUSE'].includes(owner.id))return;enqueue(owner.id,'fence',m=>m.fenceClimbingCandidates(owner.id,owner.root,root,handle,identity));}
 function remove(id){const o=owners.get(id);if(!o)return;o.cancelled=true;o.controller.abort();owners.delete(id);active.delete(id);o.queue.clear();const errors=[];for(const p of o.plants.values())try{p.handle.dispose();}catch(e){errors.push(e);}o.plants.clear();if(errors.length)throw new AggregateError(errors,'Climbing owner disposal '+id);}
 function bindState(s){validateClimbingState(s);if(state&&state!==s&&[...owners.values()].some(o=>o.plants.size))throw Error('Bind climbing state before streaming');state=s;}
 function targetLOD(spec,environment,old=null){const actor=environment?.actorPosition??environment?.camera?.position?.toArray?.(),d=actor?distance(actor,spec.center):15;return hostedClimbingLOD(d,environment?.quality??'auto',old);}
 function tick(tiles,sites,dt,environment={}){
  if(closed)return;active.clear();for(const t of tiles)active.add('cell:'+t.id);for(const s of sites)active.add('site:'+s.id);
  elapsed+=Math.max(0,Math.min(.25,dt??0));pool?.advance(dt,environment);if(current)return;
  const list=[...active].map(id=>owners.get(id)).filter(Boolean),actor=environment.actorPosition,season=climbingSeason(environment.worldTime);
  // One bounded host or LOD refresh per existing world tick. Never delay the
  // player simulation for a cosmetic plant, and never replace all at once.
  const o=list.find(r=>r.queue.size>0);
  if(o){
   const [key,factory]=o.queue.entries().next().value;o.queue.delete(key);
   current=(async()=>{
    if(!await yieldTask(o.controller.signal))return;
    hosts??=await import('./climbing-hosts.mjs');pool??=await library.hostedClimbing();if(o.cancelled||closed)return;
    const specs=factory(hosts);let chosen=null;
    // A saved plant wins over a fresh candidate; never silently move its cuts
    // to a different host. A disappeared or changed support stays preserved.
    const saved=Object.entries(state?.world.climbingR02?.plants??{}).filter(([id])=>id.startsWith('climb:r02:'+o.id+':')&&((key==='facade'&&/:(wall|corner|balcony)-/.test(id))||(key==='ground'&&id.endsWith(':ground'))||(key==='tree'&&id.endsWith(':tree'))||(key==='fence'&&id.includes(':fence-'))));
    const eligible=saved.length?specs.filter(s=>saved.some(([id,r])=>id===s.id&&r.support===s.signature&&r.stage===s.recipe.stage)):specs;
    for(const spec of eligible){
     if(o.cancelled||closed)return;
     if(pool.fit(spec.recipe,spec.project)){chosen=spec;break;}
    }
    if(!chosen){if(saved.length)throw Error('Saved R02 support no longer fits '+saved[0][0]);return;}
    const cuts=savedClimbingCuts(state,chosen.id,chosen.recipe),lod=targetLOD(chosen,environment),handle=pool.create(chosen,{lod,season,cuts});
    if(o.cancelled||closed){handle.dispose();return;}
    try{
     // Geometry is in world metres; attach under the original tile/site
     // owner with its inverse transform, so stream visibility stays canonical.
     o.parent.updateWorldMatrix(true,false);handle.group.matrix.copy(o.parent.matrixWorld).invert();handle.group.matrixAutoUpdate=false;
     o.parent.add(handle.group);o.plants.set(key,{spec:chosen,handle});
    }catch(e){handle.dispose();throw e;}
   })().catch(e=>onError('climbing R02',o.id+':'+key,e)).finally(()=>{current=null;});
   return;
  }
  if(elapsed<nextDetail)return;nextDetail=elapsed+.30;
  const plants=list.flatMap(o=>[...o.plants.values()]);if(actor)plants.sort((a,b)=>distance(a.spec.center,actor)-distance(b.spec.center,actor));
  const p=plants.find(p=>targetLOD(p.spec,environment,p.handle.lod)!==p.handle.lod||season!==p.handle.season);
  if(p)try{p.handle.replace(targetLOD(p.spec,environment,p.handle.lod),season,p.handle.cuts);}catch(e){onError('climbing detail',p.spec.id,e);}
 }
 const hasShears=()=>state?.player.health>0&&state.player.equippedTool==='tool_shears'&&state.player.inventory.tool_shears===1;
 function target(world,camera){
  if(!hasShears())return null;const feet=state.player.position,eye=camera?.position?.toArray?.()??[feet[0],feet[1]+1.35,feet[2]],forward=camera?.getWorldDirection?.(new T.Vector3());let best=null;
  for(const id of active){const o=owners.get(id);if(!o)continue;for(const p of o.plants.values()){
   if(distance(p.spec.center,feet)>4||p.handle.lod===3)continue;
   for(const s of p.handle.graph.stems){if(s.order===0||p.handle.lod===2&&s.order>1)continue;
    const node=p.handle.graph.nodes[s.nodes[Math.min(2,s.nodes.length-1)]],q=p.spec.project(node.point,node.normal);if(!q)continue;
    const point=V(q.p),delta=point.clone().sub(V(eye)),d=delta.length();if(d>1.85||d<.02||q.p[1]<feet[1]+.05||q.p[1]>feet[1]+2.0||forward&&delta.clone().normalize().dot(forward)<.55||best&&d>=best.distance)continue;
    // Reject reach-through masonry, doors, trees or solid debris; stop only
    // in the final 12 cm where the blade contacts the supported stem.
    let clear=true;for(let t=.15;t<d-.12;t+=.12){const sample=V(eye).addScaledVector(delta,t/d).toArray();if(!canOccupy(world,sample,{radius:.025,height:.04})){clear=false;break;}}
    if(clear)best={id:p.spec.id,branch:s.id,distance:d,point:q.p,record:p,label:'Trim side branch'};
   }
  }}
  return best;
 }
 function prune(world,camera){
  const t=target(world,camera);if(!t)return false;const {spec,handle}=t.record,old=handle.cuts;
  try{handle.replace(handle.lod,handle.season,[...old,t.branch]);try{storeClimbingCuts(state,spec.id,spec.recipe,handle.cuts);}catch(e){handle.replace(handle.lod,handle.season,old);throw e;}return true;}
  catch(e){onError('climbing prune',spec.id,e);return false;}
 }
 function stats(){
  const rows=[...active].flatMap(id=>[...(owners.get(id)?.plants.values()??[])]).map(p=>({id:p.spec.id,kind:p.spec.kind,variant:p.spec.recipe.variantId,recipe:p.spec.recipe,center:p.spec.center,normal:p.spec.normal,approach:p.spec.approach,...p.handle.stats()}));
  return {owners:owners.size,plants:rows.length,queued:[...owners.values()].reduce((n,o)=>n+o.queue.size,0),triangles:rows.reduce((n,r)=>n+r.triangles,0),draws:rows.reduce((n,r)=>n+r.draws,0),pool:pool?.stats()??null,rows};
 }
 return {registerTile,registerSite,ground,tree,fence,remove,bindState,tick,target,prune,stats,records:id=>[...(owners.get(id)?.plants.values()??[])],whenIdle:()=>current??Promise.resolve(),close(){if(closeJob)return closeJob;closed=true;closeJob=(async()=>{const errors=[];for(const id of [...owners.keys()])try{remove(id);}catch(e){errors.push(e);}try{await current;}catch(e){errors.push(e);}try{await library.close();}catch(e){errors.push(e);}if(errors.length)throw new AggregateError(errors,'Climbing world close failed');})();return closeJob;}};
}
const V=p=>new T.Vector3(...p);
