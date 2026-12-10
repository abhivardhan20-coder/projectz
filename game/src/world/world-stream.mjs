/* The runtime owns one entry per parcel, not one per intersecting chunk. */
import {ChunkStream} from '../core/chunk-stream.mjs';
import {scale,size,chunkSize,cellAt,queryCell,sites} from './layout.mjs';
const cellsPerAxis=size/chunkSize,cellMetres=scale*chunkSize;
export function nearbyCells(x,z,radius=1){
 const at=cellAt(x/scale,z/scale);if(!at)throw Error('Position outside world');if(!Number.isInteger(radius)||radius<0||radius>=cellsPerAxis)throw Error('Invalid stream radius');
 const [cx,cz]=at.split(':').map(Number),rows=[];
 for(let j=Math.max(0,cz-radius);j<=Math.min(cellsPerAxis-1,cz+radius);j++)for(let i=Math.max(0,cx-radius);i<=Math.min(cellsPerAxis-1,cx+radius);i++)rows.push({id:`${i}:${j}`,ring:Math.max(Math.abs(i-cx),Math.abs(j-cz)),distance:(x-(i+.5)*cellMetres)**2+(z-(j+.5)*cellMetres)**2});
 return rows.sort((a,b)=>a.ring-b.ring||a.distance-b.distance||a.id.localeCompare(b.id)).map(r=>r.id);
}
export function createWorldStream({loadTerrain,unloadTerrain,loadSite,unloadSite,supportedSites=sites.map(s=>s.id),captureState=()=>undefined,restoreState=()=>{},setVisible=()=>{},onError=()=>{},radius=1,maxNewTerrain=3,maxNewSites=1,terrainCache=8,siteCache=2}){
 if([loadTerrain,unloadTerrain,loadSite,unloadSite].some(fn=>typeof fn!=='function'))throw Error('Missing world streaming services');
 const supported=new Set(supportedSites),terrain=new Map(),buildings=new Map(),saved=new Map();let activeTerrain=new Set(),activeSites=new Set(),requested=[],queue=Promise.resolve(),closing=false,closeJob=null;
 const terrainStream=new ChunkStream({maxNew:maxNewTerrain,cacheLimit:terrainCache,onError:(id,e)=>onError('terrain',id,e),load:async(id,signal)=>{const v=await loadTerrain(id,signal);terrain.set(id,v);return v;},unload:async(id,v)=>{terrain.delete(id);await unloadTerrain(id,v);}});
 const buildingStream=new ChunkStream({maxNew:maxNewSites,cacheLimit:siteCache,onError:(id,e)=>onError('site',id,e),load:async(id,signal)=>{
   const v=await loadSite(id,signal);try{if(saved.has(id))await restoreState(id,v,structuredClone(saved.get(id)));buildings.set(id,v);return v;}catch(e){await unloadSite(id,v);throw e;}
 },unload:async(id,v)=>{try{const state=await captureState(id,v);if(state!==undefined)saved.set(id,structuredClone(state));}finally{buildings.delete(id);await unloadSite(id,v);}}});
 const syncVisibility=()=>{for(const [id,v] of terrain)setVisible(v,activeTerrain.has(id));for(const [id,v] of buildings)setVisible(v,activeSites.has(id));};
 function canEnterCell(id){return activeTerrain.has(id)&&queryCell(id).every(s=>supported.has(s.id)&&activeSites.has(s.id));}
 function snapshot(){const missing=[...new Set(requested.flatMap(id=>queryCell(id).map(s=>s.id)))].filter(id=>!supported.has(id));return {requested:[...requested],terrain:[...activeTerrain],sites:[...activeSites],ready:requested.filter(canEnterCell),unsupported:missing};}
 function update(x,z){if(closing)return Promise.reject(Error('World stream closed'));const task=queue.then(async()=>{
  requested=nearbyCells(x,z,radius);
  try{await terrainStream.update(requested);
   const wanted=[...new Set(requested.flatMap(id=>queryCell(id).map(s=>s.id)))].filter(id=>supported.has(id));
   await buildingStream.update(wanted);
  }finally{
   // A failed eviction must not leave stale traversal permission or visibility.
   activeTerrain=new Set(terrainStream.snapshot().active);activeSites=new Set(buildingStream.snapshot().active);syncVisibility();
  }
  return snapshot();
 });queue=task.catch(()=>{});return task;}
 async function saveSnapshot(){await queue;const out=new Map(saved);for(const [id,v] of buildings){const state=await captureState(id,v);if(state!==undefined)out.set(id,structuredClone(state));}return Object.fromEntries(out);}
 function loadSnapshot(states){if(terrain.size||buildings.size)throw Error('Restore before world streaming');for(const [id,state] of Object.entries(states??{})){if(supported.has(id))saved.set(id,structuredClone(state));}}
 function close(){if(closeJob)return closeJob;closing=true;closeJob=queue.then(async()=>{
  const errors=[];try{await buildingStream.close();}catch(e){errors.push(e);}try{await terrainStream.close();}catch(e){errors.push(e);}
  activeTerrain.clear();activeSites.clear();requested=[];if(errors.length)throw new AggregateError(errors,'World stream close failed');
 });return closeJob;}
 return {update,snapshot,canEnterCell,activeBuildings:()=>[...activeSites].map(id=>buildings.get(id)).filter(Boolean),activeTerrain:()=>[...activeTerrain].map(id=>terrain.get(id)).filter(Boolean),saveSnapshot,loadSnapshot,close};
}
