/* The runtime owns one entry per parcel, not one per intersecting chunk. */
import {ChunkStream} from '../core/chunk-stream.mjs';
import {scale,size,chunkSize,cellAt,queryCell,sites} from './layout.mjs';
const cellsPerAxis=size/chunkSize,cellMetres=scale*chunkSize;
const emptyView=Object.freeze([]);
function activeView(values){
 let ids=[],view=emptyView;
 return {
  set(next){
   if(ids.length===next.length&&ids.every((id,i)=>id===next[i]))return;
   ids=next;view=null;
  },
  changed(id){if(ids.includes(id))view=null;},
  read(){return view??=(ids.length?Object.freeze(ids.map(id=>values.get(id)).filter(Boolean)):emptyView);}
 };
}
export function nearbyCells(x,z,radius=1){
 const at=cellAt(x/scale,z/scale);if(!at)throw Error('Position outside world');if(!Number.isInteger(radius)||radius<0||radius>=cellsPerAxis)throw Error('Invalid stream radius');
 const [cx,cz]=at.split(':').map(Number),rows=[];
 for(let j=Math.max(0,cz-radius);j<=Math.min(cellsPerAxis-1,cz+radius);j++)for(let i=Math.max(0,cx-radius);i<=Math.min(cellsPerAxis-1,cx+radius);i++)rows.push({id:`${i}:${j}`,ring:Math.max(Math.abs(i-cx),Math.abs(j-cz)),distance:(x-(i+.5)*cellMetres)**2+(z-(j+.5)*cellMetres)**2});
 return rows.sort((a,b)=>a.ring-b.ring||a.distance-b.distance||a.id.localeCompare(b.id)).map(r=>r.id);
}
export function createWorldStream({loadTerrain,unloadTerrain,loadSite,unloadSite,supportedSites=sites.map(s=>s.id),captureState=()=>undefined,restoreState=()=>{},setVisible=()=>{},onError=()=>{},radius=1,maxNewTerrain=3,maxNewSites=1,terrainCache=8,siteCache=2}){
 if([loadTerrain,unloadTerrain,loadSite,unloadSite].some(fn=>typeof fn!=='function'))throw Error('Missing world streaming services');
 const supported=new Set(supportedSites),terrain=new Map(),buildings=new Map(),saved=new Map(),captureFailures=new Map();let activeTerrain=new Set(),activeSites=new Set(),requested=[],queue=Promise.resolve(),closing=false,closeJob=null,streamStarted=false;
 // Navigation, obstruction tests and world rendering share immutable member
 // lists. The lists contain live site objects, not cloned simulation state.
 const terrainView=activeView(terrain),buildingView=activeView(buildings),terrainVisibility=new Map(),siteVisibility=new Map();
 const terrainStream=new ChunkStream({maxNew:maxNewTerrain,cacheLimit:terrainCache,onError:(id,e)=>onError('terrain',id,e),load:async(id,signal)=>{const v=await loadTerrain(id,signal);terrain.set(id,v);terrainView.changed(id);return v;},unload:async(id,v)=>{terrain.delete(id);terrainVisibility.delete(id);terrainView.changed(id);await unloadTerrain(id,v);}});
 const buildingStream=new ChunkStream({maxNew:maxNewSites,cacheLimit:siteCache,onError:(id,e)=>onError('site',id,e),load:async(id,signal)=>{
   if(captureFailures.has(id))throw Error("Site state unavailable; reload last good save: "+id);const v=await loadSite(id,signal);try{if(saved.has(id))await restoreState(id,v,structuredClone(saved.get(id)));buildings.set(id,v);buildingView.changed(id);return v;}catch(e){await unloadSite(id,v);throw e;}
 },unload:async(id,v)=>{try{const state=await captureState(id,v);if(state!==undefined)saved.set(id,structuredClone(state));}catch(error){captureFailures.set(id,error);throw error;}finally{buildings.delete(id);siteVisibility.delete(id);buildingView.changed(id);await unloadSite(id,v);}}});
 function syncMembers(entries,active,visibility){for(const [id,v] of entries){
  const visible=active.has(id);if(visibility.get(id)===visible)continue;
  setVisible(v,visible);visibility.set(id,visible);
 }}
 const syncVisibility=()=>{syncMembers(terrain,activeTerrain,terrainVisibility);syncMembers(buildings,activeSites,siteVisibility);};
 function canEnterCell(id){return activeTerrain.has(id)&&terrain.has(id)&&queryCell(id).every(s=>supported.has(s.id)&&activeSites.has(s.id)&&buildings.has(s.id));}
 function snapshot(){const missing=[...new Set(requested.flatMap(id=>queryCell(id).map(s=>s.id)))].filter(id=>!supported.has(id));return {requested:[...requested],terrain:[...activeTerrain],sites:[...activeSites],ready:requested.filter(canEnterCell),unsupported:missing};}
 function update(x,z,progress){if(closing)return Promise.reject(Error('World stream closed'));streamStarted=true;const task=queue.then(async()=>{
  // close() can win while this operation is still waiting in the queue.
  // Keep already-entered work draining, but never allocate for a retired session.
  if(closing)throw Error('World stream closed');
  requested=nearbyCells(x,z,radius);
  try{await terrainStream.update(requested,progress?.terrain);
   if(progress?.beforeSites)await progress.beforeSites();
   const wanted=[...new Set(requested.flatMap(id=>queryCell(id).map(s=>s.id)))].filter(id=>supported.has(id));
   await buildingStream.update(wanted,progress?.sites);
  }finally{
   // A failed eviction must not leave stale traversal permission or visibility.
   const nextTerrain=terrainStream.snapshot().active,nextSites=buildingStream.snapshot().active;
   activeTerrain=new Set(nextTerrain);activeSites=new Set(nextSites);terrainView.set(nextTerrain);buildingView.set(nextSites);syncVisibility();
  }
  return snapshot();
 });queue=task.catch(()=>{});return task;}
 function saveSnapshot(){
  if(closing)return Promise.reject(Error('World stream closed'));
  const task=queue.then(async()=>{
   if(captureFailures.size)throw new AggregateError([...captureFailures.values()],'Site state capture failed; last good save preserved. Reload before saving again.');
   const out=new Map(saved);for(const [id,v] of buildings){const state=await captureState(id,v);if(state!==undefined)out.set(id,structuredClone(state));}return Object.fromEntries(out);
  });
  queue=task.catch(()=>{});return task;
 }
 function loadSnapshot(states){
  if(closing||streamStarted)throw Error('Restore before world streaming');
  const next=new Map();for(const [id,state] of Object.entries(states??{}))if(supported.has(id))next.set(id,structuredClone(state));
  saved.clear();for(const [id,state] of next)saved.set(id,state);
 }
 function close(){if(closeJob)return closeJob;closing=true;closeJob=queue.then(async()=>{
  const errors=[];try{await buildingStream.close();}catch(e){errors.push(e);}try{await terrainStream.close();}catch(e){errors.push(e);}
  activeTerrain.clear();activeSites.clear();terrainView.set([]);buildingView.set([]);requested=[];if(errors.length)throw new AggregateError(errors,'World stream close failed');
 });return closeJob;}
 return {update,snapshot,canEnterCell,activeBuildings:buildingView.read,activeTerrain:terrainView.read,saveSnapshot,loadSnapshot,close};
}
