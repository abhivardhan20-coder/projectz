/* Read-only all-variant comparison using the pinned host Three.js module.
 * Draw submissions are mesh/material batches, not renderer-measured GPU calls.
 * Hold R2 material leases across variants to avoid repeated procedural texture generation. */
import * as T from '../../game/src/vendor/three.mjs';
import * as Lab from '../../game/src/assets/interiors/bedroom/bedroom-lab/index.mjs';
import * as R2 from '../../game/src/assets/interiors/bedroom/bedroom-realistic-r02/index.mjs';
import {models as foundryModels,Materials,Furniture} from '../../game/src/assets/interiors/bedroom/bedroom-foundry-r02/index.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const [l,r]=[Lab,R2].map(m=>m.createBedroomLibrary(T)),f=Materials.createMaterialLibrary(T),rows=[];
const stat=root=>{let triangles=0,meshes=0;const materials=new Set();root.traverseVisible(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;assert.ok(p.array.every(Number.isFinite));triangles+=(o.geometry.index?.count??p.count)/3;meshes++;for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m);});const bounds=new T.Box3().setFromObject(root,true).getSize(new T.Vector3()).toArray();assert.ok(triangles>0&&bounds.every(v=>Number.isFinite(v)&&v>0));return {triangles,visibleMeshes:meshes,materialCount:materials.size,bounds,materials:[...materials].map(m=>({color:m.color?.getHex(),roughness:m.roughness,metalness:m.metalness,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height}:null,normalMap:!!m.normalMap,roughnessMap:!!m.roughnessMap}))};};
const handles=[];
try{
 for(const a of Lab.models){const start=performance.now(),lh=l.create(a.id,{lod:2}),labMs=performance.now()-start;handles.push(lh);const startR2=performance.now(),rh=r.create(a.id,{lod:2}),r2Ms=performance.now()-startR2;handles.push(rh);const ld=lh.description,rd=rh.description,fc=foundryModels.find(x=>x.id===a.id);const labNames=ld.parts.map(x=>x.name),r2Names=rd.parts.map(x=>x.name);
  const row={id:a.id,family:a.family,variant:a.variant,qualifiedIds:['bedroom-lab','bedroom-realistic-r02','bedroom-foundry-r02'].map(p=>'wave2.'+p+'.'+a.id.toLowerCase()),foundryName:fc.name,nominalDimensions:{lab:ld.size,r2:rd.size,foundry:fc.dimensions},parts:{lab:labNames,r2:r2Names,labOnly:labNames.filter(n=>!r2Names.includes(n)),r2Only:r2Names.filter(n=>!labNames.includes(n))},mechanisms:{lab:ld.motions,r2:rd.motions},storage:{lab:ld.storage,r2:rd.storage},colliders:{lab:ld.colliderDescriptors,r2:rd.colliderDescriptors},sockets:{lab:ld.sockets,r2:rd.sockets},saveCompatibility:{labToR2:'identical logical descriptors; tested separately',foundry:'different snapshot schema; no automatic migration',host:'stable host IDs/containers unchanged'},decision:'historical only; no uniquely named Lab component absent from R2; visual quality not certified',lods:[],initialConstructionMs:{lab:labMs,r2:r2Ms}};
  rows.push(row);
 }
 for(const lod of [2,0,1])for(let i=0;i<rows.length;i++){const row=rows[i],lh=handles[2*i],rh=handles[2*i+1];let t=performance.now();lh.setLOD(lod);let labMs=performance.now()-t;t=performance.now();rh.setLOD(lod);let r2Ms=performance.now()-t;t=performance.now();const fh=Furniture.createFurniture(T,row.id,{lod,condition:'neat',materials:f});let foundryMs=performance.now()-t;try{
  if(lod===2){row.mechanisms.foundry=[...fh.moving.keys()];row.storage.foundry=fh.storage;row.colliders.foundry=fh.colliders;row.sockets.foundry=fh.sockets;row.parts.foundry=fh.components.map(c=>c.name);}
  row.lods.push({lod,lab:stat(lh.group),r2:stat(rh.group),foundry:stat(fh.root),lodChangeOrConstructionMs:{lab:labMs,r2:r2Ms,foundry:foundryMs}});
 }finally{fh.dispose();}}
}finally{for(const h of handles)h.dispose();f.dispose();}
assert.equal(rows.length,72);assert.equal(l.stats().geometries,0);assert.equal(r.stats().geometries,0);
const totals=[0,1,2].map(lod=>({lod,...Object.fromEntries(['lab','r2','foundry'].map(k=>[k,{triangles:rows.reduce((n,row)=>n+row.lods.find(x=>x.lod===lod)[k].triangles,0),visibleMeshes:rows.reduce((n,row)=>n+row.lods.find(x=>x.lod===lod)[k].visibleMeshes,0)}]))}));
const out='qa-artifacts/bedroom-revisions';await mkdir(out,{recursive:true});
await writeFile(out+'/comparison.json',JSON.stringify({schema:1,threeRevision:T.REVISION,method:'Native geometry and material inspection; no GPU rendering. Foundry and Lab/R2 IDs are semantic equivalents, not save-schema aliases.',totals,rows},null,2)+'\n');
const heading='| ID | Variant | LOD0 triangles L/R/F | LOD1 triangles L/R/F | LOD2 triangles L/R/F | LOD2 meshes L/R/F | Lab/R2 state | Decision |\n|---|---|---:|---:|---:|---:|---|---|\n';
const val=(row,lod,key)=>['lab','r2','foundry'].map(k=>row.lods.find(x=>x.lod===lod)[k][key]).join(' / ');
await writeFile(out+'/comparison.md','# Bedroom revision comparison\n\nL = historical Lab; R = Realistic R2; F = Foundry R02. Full descriptors, material profiles and bounds in comparison.json. Counts are visible native meshes, not GPU draw calls.\n\n'+heading+rows.map(row=>'| '+[row.id,row.variant,val(row,0,'triangles'),val(row,1,'triangles'),val(row,2,'triangles'),val(row,2,'visibleMeshes'),'descriptor-compatible','retain historical'].join(' | ')+' |').join('\n')+'\n');
const families=[...new Set(rows.map(r=>r.family))].map(family=>({family,lods:[0,1,2].map(lod=>({lod,...Object.fromEntries(['lab','r2','foundry'].map(k=>[k,{triangles:rows.filter(r=>r.family===family).reduce((n,r)=>n+r.lods.find(x=>x.lod===lod)[k].triangles,0),visibleMeshes:rows.filter(r=>r.family===family).reduce((n,r)=>n+r.lods.find(x=>x.lod===lod)[k].visibleMeshes,0)}]))}))}));
await writeFile(out+'/family-totals.json',JSON.stringify(families,null,2)+'\n');
console.log(JSON.stringify({threeRevision:T.REVISION,assets:rows.length,totals,families},null,2));
