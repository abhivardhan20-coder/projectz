/* Authoring-only cross-check of the existing production manifest; never adds runtime IDs or rights. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,posix} from 'node:path';

const root=fileURLToPath(new URL('../../',import.meta.url));
const tracked=()=>execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
const bytes=p=>readFileSync(join(root,p));
const sha=p=>createHash('sha256').update(bytes(p)).digest('hex');
const json=p=>JSON.parse(bytes(p));
const production='docs/assets/ASSET_PRODUCTION_MANIFEST.json';
function safe(p){return typeof p==='string'&&!posix.isAbsolute(p)&&!p.includes('\\')&&!p.split('/').some(k=>!k||k==='.'||k==='..');}
const refs=value=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(refs):[];
const fileRef=p=>p.includes('/')&&/\.[a-z0-9]+$/i.test(p)&&!p.includes('://')&&!p.includes('!');
const subsets={
 authoring:'authoring/',gallery:'asset-gallery/',runtimeAssetModules:'game/src/assets/',publicAssets:'public/assets/',
 assetRegistryData:'game/data/','worldAdapters':'game/src/world/',validators:'tools/',
 tests:'tests/',documentation:'docs/assets/'
};
const collectionDirs={
 architecture:['architecture'], interiors:['interiors','retail'], infrastructure:['infrastructure'],
 vegetation:['environment/vegetation'], charactersAndWildlife:['characters','animals'],
 equipmentAndResources:['equipment','interactions'], environmentalDetail:['environment','vehicles','materials']
};
function collection(p){const rel=p.slice('game/src/assets/'.length);for(const [family,dirs] of Object.entries(collectionDirs))if(dirs.some(d=>rel.startsWith(d+'/')))return family;return 'sharedOrLegacyAdapter';}
export function auditProductionAssetCatalog({manifest=json(production),registry=json('game/data/public-native-registry.json')}={}){
 const files=tracked(),paths=new Set(files),m=manifest;
 const ids=new Set(),groupCounts={},runtimeRefs=new Set(),sourceRefs=new Set(),unresolvedSourceLabels=new Set();
 const checkPath=p=>{assert.ok(safe(p)&&paths.has(p),'Missing tracked reference: '+p);};
 const takeSource=(v)=>{
  if(typeof v==='string'){if(paths.has(v))sourceRefs.add(v);else if(v.length&&v!=='—')unresolvedSourceLabels.add(v);}
  else if(Array.isArray(v))v.forEach(takeSource);
  else if(v&&typeof v==='object'){for(const p of v.exactPathCandidates??[]){checkPath(p);sourceRefs.add(p);}for(const e of v.publishedSourcePaths??[]){if(e.path){checkPath(e.path);sourceRefs.add(e.path);}}if(v.name&&!v.exactPathCandidates?.length&&!v.publishedSourcePaths?.some(e=>e.path))takeSource(v.name);}
 };
 for(const g of m.groups){
  assert.ok(!Object.hasOwn(groupCounts,g.name),'Duplicate manifest group '+g.name);
  groupCounts[g.name]=g.rows.length;
  assert.equal(m.counts[g.name],g.rows.length,g.name+' row count');
  assert.equal(new Set(g.columns).size,g.columns.length,g.name+' duplicate column');
  for(const row of g.rows){
   assert.equal(row.length,g.columns.length,g.name+' row width: '+row[0]);
   const x={...g.defaults,...Object.fromEntries(g.columns.map((c,i)=>[c,row[i]]))};
   assert.ok(typeof x.id==='string'&&x.id.trim()&&!ids.has(x.id),'Invalid or duplicate ID: '+x.id);
   ids.add(x.id);
   for(const p of refs(x.runtime).filter(fileRef)){checkPath(p);runtimeRefs.add(p);}
   takeSource(x.source);
  }
 }
 const nativeRows=new Map(m.groups.find(g=>g.name==='public-native-representations').rows.map(r=>[r[0],r]));
 for(const a of registry.assets){
  const r=nativeRows.get(a.id);assert.ok(r,'Registry entry not inventoried: '+a.id);nativeRows.delete(a.id);
  assert.equal(r[5],a.sourceSHA256,a.id+' original source digest');
  for(const p of [a.manifest,a.geometryBuffer,...(a.images??[])].filter(Boolean).filter(v=>typeof v==='string')){
   const full=p.startsWith('public/')?p:'public/assets/native/'+p;checkPath(full);
  }
  assert.equal(sha(r[4]),a.descriptorSHA256,a.id+' live descriptor digest');
 }
 assert.equal(nativeRows.size,0,'Manifest contains noncanonical converted entries');
 const fileCounts=Object.fromEntries(Object.entries(subsets).map(([k,prefix])=>[k,files.filter(f=>f.startsWith(prefix)).length]));
 const collections={};for(const file of files.filter(p=>p.startsWith(subsets.runtimeAssetModules))){const k=collection(file);collections[k]=(collections[k]??0)+1;}
 const registeredSources=Object.fromEntries([...sourceRefs].sort().map(p=>[p,sha(p)]));
 return {schema:1,scope:'audit of manifest records, public converted assets, source paths and file categories; no visual, rights or GPU signoff',manifestIds:ids.size,groupCounts,fileCounts,collections,publicConverted:registry.assets.length,trackedRuntimePaths:runtimeRefs.size,trackedSourcePaths:sourceRefs.size,registeredSources,unresolvedSourceLabels:[...unresolvedSourceLabels].sort(),looseGltfFiles:files.filter(p=>/\.(glb|gltf)$/i.test(p)).length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const r=auditProductionAssetCatalog();
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(r,null,2)+'\n');
 console.log(JSON.stringify({...r,registeredSources:undefined,unresolvedSourceLabels:r.unresolvedSourceLabels.length},null,2));
}
