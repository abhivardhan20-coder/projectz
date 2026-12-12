/* One shared native template per resource. Mutable instances never share rigs. */
import {loadNativeTemplate} from './native-asset.mjs';
import {assertPlainData} from '../../core/plain-data.mjs';
import {nativeFilename} from './native-security.mjs';
export function validateNativeRegistry(registry,onValidated){
 if(registry?.version!==1||registry.units!=='metres'||!Array.isArray(registry.assets)||registry.assets.length>2048)throw Error('Invalid native registry');
 assertPlainData(registry,{maxValues:200000,maxDepth:32,maxStringBytes:4*1024*1024});const entries=new Map();for(const a of registry.assets){if(!a||typeof a.id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(a.id)||entries.has(a.id))throw Error('Duplicate or missing native asset ID');if(!Array.isArray(a.dimensions)||a.dimensions.length!==3||!a.dimensions.every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid dimensions '+a.id);if(!nativeFilename(a.manifest,'manifest')||typeof a.rights!=='string'||typeof a.source!=='string'||typeof a.family!=='string'||!Number.isInteger(a.lod)||a.lod<0||a.lod>16||a.geometryBuffer!==undefined&&!nativeFilename(a.geometryBuffer,'geometry')||a.images!==undefined&&(!Array.isArray(a.images)||a.images.length>64||!a.images.every(i=>nativeFilename(i,'image'))))throw Error('Missing native asset metadata '+a.id);entries.set(a.id,Object.freeze({...a}));onValidated?.(entries.size,registry.assets.length,a.id);}return entries;
}
export function createNativeLibrary(registry,{baseURL='/assets/native/',load=loadNativeTemplate,cacheLimit=12,onValidated,allow=()=>true}={}){
 if(!Number.isSafeInteger(cacheLimit)||cacheLimit<0)throw Error('Invalid native template cache limit');
 const entries=validateNativeRegistry(registry,onValidated),cache=new Map(),acquiring=new Set();let serial=0,closed=false;
 const resolve=async id=>{if(closed)throw Error('Native library closed');const spec=entries.get(id);if(!spec)throw Error('Unknown native asset '+id);if(!allow(spec))throw Error('Asset not cleared for this build: '+id);
 let e=cache.get(id);if(e?.retiring)throw Error('Native template retirement incomplete: '+id);
 if(!e){e={id,pending:true,refs:0,stamp:++serial,controller:new AbortController()};cache.set(id,e);e.promise=Promise.resolve().then(()=>load(baseURL+spec.manifest,{signal:e.controller.signal,expected:spec})).then(t=>{e.template=t;e.pending=false;return t;}).catch(err=>{if(cache.get(id)===e)cache.delete(id);throw err;});}e.refs++;e.stamp=++serial;try{return [e,await e.promise];}catch(err){e.refs--;throw err;}};
 function trim(limit=cacheLimit){
  if(!Number.isSafeInteger(limit)||limit<0)throw Error('Invalid native template cache limit');
  if(closed)limit=0;
  const idle=[...cache.values()].filter(e=>!e.pending&&!e.refs).sort((a,b)=>a.stamp-b.stamp),healthy=idle.filter(e=>!e.retiring),errors=[];
  // Failed retirement is never a cache hit. Retry quarantined entries and
  // continue evicting the others, even if an individual disposer throws.
  for(const e of [...idle.filter(e=>e.retiring),...healthy.slice(0,Math.max(0,healthy.length-limit))]){
   e.retiring=true;try{if(!e.template.dispose())throw Error('Native resource still referenced: '+e.id);cache.delete(e.id);}catch(error){errors.push(error);}
  }
  if(errors.length)throw new AggregateError(errors,'Native template retirement failed');
 }
 function release(e,errors=[]){e.refs--;e.stamp=++serial;try{trim(closed?0:cacheLimit);}catch(error){errors.push(error);}if(errors.length===1)throw errors[0];if(errors.length)throw new AggregateError(errors,'Native instance release failed');}
 async function acquireOne(id){
  const [e,template]=await resolve(id);
  if(closed)return release(e,[Error('Native library closed')]);
  let instance;try{instance=template.instantiate();}catch(error){return release(e,[error]);}
  let done=false;return {...instance,spec:entries.get(id),dispose(){if(done)return;done=true;const errors=[];try{instance.dispose();}catch(error){errors.push(error);}release(e,errors);}};
 }
 function acquire(id){const task=acquireOne(id);acquiring.add(task);const finish=()=>acquiring.delete(task);task.then(finish,finish);return task;}
 function choose(family,lod=0,variant='default'){
  let best=null,distance=Infinity;
  for(const a of entries.values()){
   if(a.family!==family||a.variant!==variant||!allow(a))continue;
   const d=Math.abs(a.lod-lod),next=Number.isNaN(d)?Infinity:d;
   if(!best||next<distance||next===distance&&a.lod<best.lod){best=a;distance=next;}
  }
  return best?.id??null;
 }
 async function close(){
  closed=true;for(const e of cache.values())if(e.pending)e.controller.abort();
  // Wait for whole acquire operations, not merely their shared download.
  // Only already-issued leases may remain after this barrier.
  await Promise.allSettled([...acquiring]);trim(0);return [...cache.values()].reduce((n,e)=>n+e.refs,0);
 }
 return {acquire,choose,entries,trim,close,stats:()=>({templates:cache.size,active:[...cache.values()].reduce((n,e)=>n+e.refs,0),pending:[...cache.values()].filter(e=>e.pending).length})};
}
