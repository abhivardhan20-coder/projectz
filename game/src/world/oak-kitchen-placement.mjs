/* Host adapter for the exact recovered Oak donor. Do not edit generated geometry.
 * Only the isolated Oak QA build opts into this adapter until release gates pass. */
import * as T from '../vendor/three.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {releaseFurnishingSteps} from './furnishing-ownership.mjs';
const recipes=Object.freeze({sink:['sink'],pantry:['base-0.9','top-0.9'],fridge:['fridge'],range:['cooker']});
export function acquireOakFixture(library,name,id){
 const ids=recipes[name];if(!ids)return null;
 const root=new T.Group(),leases=[];
 try{
  for(const model of ids){
   const h=library.create(model,{instanceId:id+':'+model,lod:2,wear:'worn'});leases.push(h);
   if(model==='top-0.9'){
    const socket=leases[0].asset.sockets.find(s=>s.id==='countertop-support');
    if(!socket)throw Error('Oak worktop support socket missing');
    h.root.position.fromArray(socket.position);
   }
   root.add(h.root);
  }
  root.updateMatrixWorld(true);
  return {root,id,asset:ids.join('+'),leases,release(){releaseFurnishingSteps(leases.map(h=>()=>h.release()));}};
 }catch(e){try{releaseFurnishingSteps(leases.map(h=>()=>h.release()));}catch(cleanup){throw new AggregateError([e,cleanup],'Oak acquisition rollback failed');}throw e;}
}
const relative=new T.Matrix4(),inverse=new T.Matrix4(),box=new T.Box3(),point=new T.Vector3(),half=new T.Vector3(),center=new T.Vector3(),size=new T.Vector3();
export function createOakSiteControls(site){
 const fixtures=new Map();
 function refresh(f){
  site.group.updateMatrixWorld(true);inverse.copy(site.group.matrixWorld).invert();
  const proxies=[];
  for(const h of f.handle.leases)for(const c of h.asset.colliders){
   if(c.role!=='articulated'||c.shape!=='box')continue;
   const part=h.asset.articulations.find(a=>a.node.name===c.partId);
   if(!part)throw Error('Missing Oak articulation collider owner '+c.partId);
   if(part.current<1e-7)continue;
   relative.multiplyMatrices(inverse,part.node.matrixWorld);
   half.fromArray(c.size).multiplyScalar(.5);box.makeEmpty();
   for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    point.set(c.position[0]+x*half.x,c.position[1]+y*half.y,c.position[2]+z*half.z).applyMatrix4(relative);box.expandByPoint(point);
   }
   proxies.push({id:f.id+':'+c.id,center:box.getCenter(center).toArray(),size:box.getSize(size).toArray()});
  }
  f.proxies=proxies;
 }
 function add(handle,approach){
  if(fixtures.has(handle.id))throw Error('Duplicate Oak fixture '+handle.id);
  const f={id:handle.id,handle,approach,proxies:[]};fixtures.set(f.id,f);refresh(f);
 }
 const capture=()=>Object.fromEntries([...fixtures].map(([id,f])=>[id,f.handle.leases.map(h=>h.asset.serializeState())]));
 function restore(snapshot){
  if(snapshot==null)return;
  for(const [id,states] of Object.entries(snapshot)){
   const f=fixtures.get(id);if(!f)throw Error('Unknown saved Oak fixture '+id);
   if(!Array.isArray(states)||states.length!==f.handle.leases.length)throw Error('Invalid Oak fixture state '+id);
   states.forEach((v,i)=>{const a=f.handle.leases[i].asset;if(v?.instanceId!==a.serializeState().instanceId||v.version!==1||v.removed!==false||Object.keys(v.articulations??{}).length!==a.articulations.length||a.articulations.some(p=>![v.articulations?.[p.id],v.targets?.[p.id]].every(n=>Number.isFinite(n)&&n>=0&&n<=1)))throw Error('Invalid Oak articulation state '+id);a.applyState(v);});refresh(f);
  }
 }
 function nearest(p){
  let best;
  for(const f of fixtures.values()){
   const parts=f.handle.leases.flatMap(h=>h.asset.articulations.map(a=>({asset:h.asset,part:a})));
   if(!parts.length)continue;
   const q=site.localToWorld(f.approach),distance=Math.hypot(...p.map((n,i)=>n-q[i]));
   if(distance>.75||best&&distance>=best.distance)continue;
   const open=parts.some(({part})=>part.target>.5);
   best={id:f.id,distance,open,toggle(world){
    const previous=parts.map(({part})=>part.target);
    try{
     // Sample the actual donor motion, not merely the final open pose.
     for(const t of [.25,.5,.75,1]){
      parts.forEach(({asset,part},i)=>asset.setOpen(previous[i]+((open?0:1)-previous[i])*t,part.id,true));refresh(f);
      if(!canOccupy(world,p)){parts.forEach(({asset,part},i)=>asset.setOpen(previous[i],part.id,true));refresh(f);return false;}
     }
     return true;
    }catch(e){parts.forEach(({asset,part},i)=>asset.setOpen(previous[i],part.id,true));refresh(f);throw e;}
   }};
  }
  return best;
 }
 return {add,capture,restore,nearest,collision:()=>[...fixtures.values()].flatMap(f=>f.proxies),stats:()=>({fixtures:[...fixtures].map(([id,f])=>({id,asset:f.handle.asset,approach:site.localToWorld(f.approach),articulations:f.handle.leases.flatMap(h=>h.asset.articulations.map(p=>({id:p.id,target:p.target})))}))})};
}
export function nearestOakControl(world,p){
 let best;for(const site of world.stream.activeBuildings()){const c=site.oakKitchen?.nearest(p);if(c&&(!best||c.distance<best.distance))best=c;}return best;
}
