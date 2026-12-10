import {bindOakKitchenSource} from './source.generated.mjs';
// Host injects its one Three.js namespace. State persistence and world placement
// are host responsibilities; this library owns only geometry/material lifetimes.
export function createOakKitchenLibrary(THREE){
 if(!THREE?.Group||THREE.SRGBColorSpace!=='srgb'||THREE.NoColorSpace!==''||THREE.ColorManagement?.enabled===false)throw TypeError('Expected a color-managed host Three.js namespace');
 const source=bindOakKitchenSource(THREE),byId=new Map(source.catalog.map(d=>[d.id,d]));
 if(byId.size!==source.catalog.length)throw Error('Duplicate Oak catalog ID');
 const contexts=new Map,active=new Map;
 let closed=false;
 function create(id,{instanceId,lod=1,seed=137,wear='clean',options={}}={}){
  if(closed)throw Error('Kitchen library is disposed');
  if(typeof instanceId!=='string'||!instanceId||active.has(instanceId))throw Error('Unique stable kitchen instanceId required');
  if(![0,1,2].includes(lod)||!Number.isSafeInteger(seed)||!['clean','worn'].includes(wear))throw Error('Invalid kitchen configuration');
  const d=byId.get(id);if(!d)throw Error('Unknown Oak kitchen catalog ID '+id);
  const key=JSON.stringify([lod,seed,wear]);let entry=contexts.get(key);
  if(!entry){entry={context:source.createContext({lod,seed,wear}),count:0};contexts.set(key,entry);}
  let asset;try{asset=source.createAsset(d.type,{...d.options,...options,instanceId},entry.context);}catch(e){if(!entry.count){entry.context.dispose();contexts.delete(key);}throw e;}
  entry.count++;active.set(instanceId,asset);let live=true;
  return {asset,root:asset.root,release(){if(!live)return;live=false;try{asset.dispose();}finally{active.delete(instanceId);if(--entry.count===0){entry.context.dispose();contexts.delete(key);}}}};
 }
 return {catalog:structuredClone(source.catalog),spec:structuredClone(source.spec),create,stats:()=>({instances:active.size,contexts:contexts.size}),dispose(){if(active.size)throw Error('Release all kitchen instances before disposing library');closed=true;}};
}
