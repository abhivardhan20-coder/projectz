/* Native R01 per-owner population. One source kit, stable source states,
 * per-material static merges, native instancing for repeated templates,
 * original host inventory and time-sliced distance/weather refresh. */
import * as T from '../vendor/three.mjs';
import {createEnvironmentalClutterKit,definition,selectClutterLOD} from '../assets/environment/clutter.mjs';
import {populateClutterZones} from './clutter-layout.mjs';
import {registerContainer} from '../gameplay/survival-state.mjs';
import {collisionShape} from '../player/navigation.mjs';
const M=T.Matrix4;
function mergeOpaque(root){
 const byMaterial=new Map(),owned=[];
 for(const o of root.children){if(!o.isInstancedMesh||o.material.transparent)continue;if(!byMaterial.has(o.material))byMaterial.set(o.material,[]);byMaterial.get(o.material).push(o);}
 for(const [mat,meshes] of byMaterial){
  if(meshes.length<2)continue;
  const attr={position:[],normal:[],uv:[]},idx=[];let offset=0;
  for(const mesh of meshes)for(let i=0;i<mesh.count;i++){
   const g=mesh.geometry.clone(),m=new M();mesh.getMatrixAt(i,m);g.applyMatrix4(m);
   for(const k of Object.keys(attr))for(const v of g.attributes[k].array)attr[k].push(v);
   if(g.index)for(const n of g.index.array)idx.push(n+offset);else for(let n=0;n<g.attributes.position.count;n++)idx.push(n+offset);
   offset+=g.attributes.position.count;g.dispose();
  }
  const g=new T.BufferGeometry();for(const [k,a] of Object.entries(attr))g.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='R01 merged native static material';root.add(mesh);owned.push(mesh);for(const m of meshes)m.visible=false;
 }
 return ()=>{for(const m of owned){m.removeFromParent();m.geometry.dispose();}};
}
const countDraws=g=>{let n=0,triangles=0;g?.traverseVisible(o=>{if(o.isMesh){n++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});return {draws:n,triangles};};
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2]);
const hasLoot=o=>Object.values(o??{}).some(n=>n>0);
export function createClutterWorld({onError=()=>{},roadSurface=null}={}){
 let state=null,wetness=0,clock=0,closed=false,serial=0;
 const owners=new Map(),interactive=new Map(),active=new Set(),indoor=new Set();
 const kit=createEnvironmentalClutterKit(T,{maxGeometry:384,maxMaterials:192,weatherAdapter:{deriveCondition:s=>({...s.condition,wetness:indoor.has(s.instanceId)?0:Math.max(s.condition.wetness,wetness)})}});
 function bindState(s){state=s;for(const r of interactive.values())registerContainer(state,r.s.instanceId,r.s.loot);}
 function visibleState(s,r){
  if(s.windowId){const w=r.site?.group.model?.components?.find(q=>q.id===s.windowId);if(!['broken','shattered','destroyed'].includes(w?.state))return false;}
  if(s.interactionRole==='collectible'&&state&&Object.hasOwn(state.world.containers,s.instanceId)&&!hasLoot(state.world.containers[s.instanceId]))return false;
  return true;
 }
 function signature(r){return r.states.filter(s=>s.windowId).map(s=>visibleState(s,r)?'1':'0').join('');}
 function release(r){for(const b of r.batches){b.unmerge?.();b.h.release();}r.batches=[];}
 function render(r,lod){
  release(r);r.lod=lod;r.wet=wetness;r.gates=signature(r);let all=r.states.filter(s=>visibleState(s,r));
  // Preserve recognizable bags, boxes, branches and clothing at distance.
  // Small cans/pages/shards/leaves are limited at LOD2, never change loot.
  if(lod===2)all=all.filter(s=>s.loot||![2,3,5,7,8].includes(definition(s.assetId).kind)||s.seed%3===0);
  const groups=new Map();
  for(const s of all){const k=(s.indoor?'inside':'outside')+':'+(s.loot?'interactive':'static');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(s);}
  for(const [k,states] of groups){
   const h=kit.createBatch(states,lod,'R01:'+r.id+':'+k+':'+(++serial));
   const native=countDraws(h.root),unmerge=k.endsWith(':static')?mergeOpaque(h.root):null;
   h.root.name='Clutter '+r.id+' '+k;h.root.visible=!k.startsWith('inside')||r.site?.group.interior!==false;r.root.add(h.root);r.batches.push({h,unmerge,k,native});
  }
 }
 function mount(id,parent,zones,site=null,actor=null){
  if(closed||owners.has(id))return null;
  const states=populateClutterZones(zones,id,{site,roadSurface}),root=new T.Group();root.name='Hillview R01 '+id;parent.add(root);
  const r={id,root,site,states,batches:[],lod:1,wet:wetness,gates:'',center:states.length?states.reduce((p,s)=>[p[0]+s.position[0]/states.length,0,p[2]+s.position[2]/states.length],[0,0,0]):[0,0,0],next:0};
  owners.set(id,r);active.add(id);
  try{
   for(const s of states){if(s.indoor)indoor.add(s.instanceId);if(s.loot){if(interactive.has(s.instanceId))throw Error('Duplicate R01 inventory ID '+s.instanceId);interactive.set(s.instanceId,{s,r});if(state)registerContainer(state,s.instanceId,s.loot);}}
   const lod=actor&&states.length&&dist(actor,r.center)>28?2:1;render(r,lod);return r;
  }catch(e){remove(id);throw e;}
 }
 function remove(id){
  const r=owners.get(id);if(!r)return;owners.delete(id);active.delete(id);for(const s of r.states){interactive.delete(s.instanceId);indoor.delete(s.instanceId);}release(r);r.root.removeFromParent();r.root.clear();
 }
 function syncInventory(){
  if(!state)return;
  for(const {s,r} of interactive.values())if(s.interactionRole==='collectible'&&!hasLoot(state.world.containers[s.instanceId]))for(const b of r.batches)if(b.h.ids.has(s.instanceId))b.h.remove(s.instanceId);
 }
 function canSearch(id,p){
  const a=interactive.get(id);if(!a||!state||!p||!active.has(a.r.id)||!visibleState({...a.s,interactionRole:'searchable'},a.r))return false;
  if(Math.hypot(p[0]-a.s.position[0],p[1]-a.s.position[1],p[2]-a.s.position[2])>=1.25)return false;
  const site=a.r.site;if(!site)return true;
  const start=site.worldToLocal([p[0],p[1]+.75,p[2]]),end=site.worldToLocal([a.s.position[0],a.s.position[1]+.12,a.s.position[2]]);
  for(const c of site.collision()){
   if(c.walkable||c.blocksMovement===false)continue;const q=collisionShape(c);if(!q)continue;const co=Math.cos(q.yaw),si=Math.sin(q.yaw);
   for(let t=.08;t<.95;t+=.09){const [x,y,z]=start.map((v,i)=>v+(end[i]-v)*t),dx=x-q.center[0],dz=z-q.center[2];if(Math.abs(y-q.center[1])<q.half[1]&&Math.abs(co*dx-si*dz)<q.half[0]&&Math.abs(si*dx+co*dz)<q.half[2])return false;}
  }return true;
 }
 function nearbyLoot(p,best=null){
  for(const {s} of interactive.values())if(canSearch(s.instanceId,p)&&(s.interactionRole!=='collectible'||hasLoot(state.world.containers[s.instanceId]))){
   const distance=Math.hypot(p[0]-s.position[0],p[1]-s.position[1],p[2]-s.position[2]);if(!best||distance<best.distance)best={id:s.instanceId,distance,label:s.interactionRole==='collectible'?'Scrap wood':'Discarded bag',type:'container'};
  }return best;
 }
 function tick(activeIds,environment={}){
  active.clear();for(const id of activeIds)active.add(id);
  const actor=environment.actorPosition??environment.camera?.position?.toArray(),rain=environment.rain??0;
  // Rain/drying hysteresis limits wet/dry material rebuilds.
  if(wetness===0&&rain>.42)wetness=.5;else if(wetness>.0&&rain<.18)wetness=0;
  syncInventory();for(const r of owners.values()){r.root.visible=active.has(r.id);for(const b of r.batches)if(b.k.startsWith('inside'))b.h.root.visible=r.site?.group.interior!==false;}
  if(!actor||closed)return;
  const now=environment.clutterTime??performance.now();if(now<clock)return;
  const options=[];
  for(const r of owners.values()){
   if(!active.has(r.id)||!r.states.length)continue;let d=Infinity;for(const s of r.states)d=Math.min(d,dist(actor,s.position));
   const pixels=(environment.quality==='high'?740:environment.quality==='low'?250:430)/Math.max(d,1),l=selectClutterLOD(r.lod,pixels);
   if(l!==r.lod||r.wet!==wetness||r.gates!==signature(r))options.push({r,l,d});
  }
  options.sort((a,b)=>a.d-b.d);if(options.length){const {r,l}=options[0];clock=now+300;try{render(r,l);}catch(e){onError('clutter refresh',r.id,e);}}
 }
 function stats(){
  const a=[...owners.values()].filter(r=>active.has(r.id)),all=a.flatMap(r=>r.states),families={},districts={};
  for(const s of all){families[s.assetId]=(families[s.assetId]??0)+1;districts[s.district]=(districts[s.district]??0)+1;}
  const draws=a.reduce((n,r)=>n+countDraws(r.root).draws,0),nativeDraws=a.reduce((n,r)=>n+r.batches.reduce((v,b)=>v+b.native.draws,0),0);
  return {owners:a.length,states:all.length,draws,nativeDraws,nativeTriangles:a.reduce((n,r)=>n+r.batches.reduce((v,b)=>v+b.native.triangles,0),0),triangles:a.reduce((n,r)=>n+countDraws(r.root).triangles,0),wetness,families,districts,resources:kit.resourceStats(),interactive:all.filter(s=>s.loot).length,visible:a.map(r=>({id:r.id,lod:r.lod,states:r.states.length,wetness:r.wet,draws:countDraws(r.root).draws})),sample:all.slice(0,12).map(s=>({id:s.instanceId,asset:s.assetId,position:s.position,zone:s.zoneId,role:s.interactionRole}))};
 }
 return {mount,remove,tick,bindState,syncInventory,nearbyLoot,canSearch,owns:id=>interactive.has(id),isCollectible:id=>interactive.get(id)?.s.interactionRole==='collectible',stats,states:id=>owners.get(id)?.states??[],close(){if(closed)return;closed=true;for(const id of [...owners.keys()])remove(id);kit.dispose();active.clear();}};
}
