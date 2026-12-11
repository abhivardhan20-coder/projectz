/* Complete native donor comparison, same recipe, season and LOD for both
 * revisions. CPU timings are observed on the runner; payload bytes are
 * typed geometry arrays, not process heap or GPU VRAM measurements. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import * as T from '../../game/src/vendor/three.mjs';
import * as R01 from '../../game/src/assets/environment/vegetation/climbing-r01/index.mjs';
import * as R02 from '../../game/src/assets/environment/vegetation/climbing-r02/index.mjs';
const revisions=[R01,R02],lods=[0,1,2,3],seasons=['spring','summer','autumn','winter'];
const signature=g=>JSON.stringify([g.nodes,g.stems,g.rootlets,g.tendrils]);
function bufferStats(b,label){
 let triangles=0,draws=0,vertices=0;
 for(const p of Object.values(b.parts)){
  if(!p.index.length)continue;
  const n=p.position.length/3;
  assert.ok(Number.isInteger(n)&&n>0,label);
  for(const [key,width] of [['position',3],['uv',2],['color',3],['flex',1],['phase',1],['normalHint',3]]){
   assert.equal(p[key].length,n*width,label+' '+key);assert.ok(p[key].every(Number.isFinite),label+' '+key);
  }
  assert.ok(p.index.length%3===0&&p.index.every(i=>Number.isInteger(i)&&i>=0&&i<n),label);
  vertices+=n;triangles+=p.index.length/3;draws++;
 }
 return {triangles,draws,vertices};
}
export function allocationStats(module,graph,lod,expected,warmTextures=null){
 const t=performance.now(),h=module.createClimbingAsset(T,{structure:graph,lod,season:'summer'}),allocationMs=performance.now()-t;
 let triangles=0,draws=0,vertices=0,geometryBytes=0;const textures=new Set();
 try{
  h.group.traverse(o=>{
   if(!o.isMesh)return;
   assert.ok(o.geometry instanceof T.BufferGeometry);assert.ok(o.material instanceof T.Material);
   assert.ok(o.customDepthMaterial instanceof T.MeshDepthMaterial);
   const g=o.geometry;draws++;triangles+=g.index.count/3;vertices+=g.attributes.position.count;
   geometryBytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);
   if(o.material.map){textures.add(o.material.map);if(warmTextures)assert.equal(o.material.map,warmTextures.get(o.name),'Expected shared warm texture '+o.name);}if(o.material.bumpMap)textures.add(o.material.bumpMap);
  });
  assert.deepEqual({triangles,draws,vertices},expected);
  const textureBytes=[...textures].reduce((n,t)=>n+(t.image?.data?.byteLength??0),0);
  return {allocationMs,geometryBytes,textureBytes,textures:textures.size};
 }finally{h.dispose();h.dispose();assert.equal(h.group.children.length,0);}
}
// Pin one low-detail native lease for each distinct material key during
// measurement. This uses the existing donor texture pools, not a synthetic
// cache; avoid regenerating the same expensive procedural alpha atlas for
// every one of 640 short-lived benchmark handles. Cold startup is separate.
function warmRevision(m,leases){
 const textures=new Map(),start=performance.now();
 for(const d of m.models){
  const g=m.createClimbingStructure(d.id),b=m.buildClimbingBuffers(g,3,{season:'summer'});
  const keys=Object.entries(b.parts).filter(([,p])=>p.index.length).map(([k])=>k);
  if(keys.every(k=>textures.has(k)))continue;
  const h=m.createClimbingAsset(T,{structure:g,lod:3,season:'summer'});leases.push(h);
  for(const mesh of h.group.children)textures.set(mesh.name,mesh.material.map);
 }
 return {textures,startupMs:performance.now()-start};
}
export function auditClimbingRevisions({allocate=false}={}){
 const leases=[];
 try{
 const warm=allocate?revisions.map(m=>warmRevision(m,leases)):[];
 assert.equal(R01.models.length,80);assert.deepEqual(R01.models,R02.models);
 const rows=[],totals=revisions.map(()=>lods.map(()=>({triangles:0,draws:0,vertices:0,bufferMs:0,geometryBytes:0,textureBytes:0,allocationMs:0}))),cases=[0,0],pruned=[0,0],cheaper=[0,0,0,0],higher=[0,0,0,0],same=[0,0,0,0];let supportEqual=0,leafEqual=0,geometryEqual=0;
 for(const [index,d] of R01.models.entries()){
  const graphs=revisions.map(m=>m.createClimbingStructure(d.id));
  const equal=signature(graphs[0])===signature(graphs[1]);supportEqual+=Number(equal);leafEqual+=Number(JSON.stringify(graphs[0].leaves)===JSON.stringify(graphs[1].leaves));
  const row={id:d.id,name:d.name,family:d.family,host:graphs[0].host,decision:'retain R01 historical; prefer R02 for approved live hosts',supportGraphEqual:equal,leaves:graphs.map(g=>g.leaves.length),stems:graphs.map(g=>g.stems.length),lods:lods.map(()=>[])};
  // Alternate the measured revision order by ID to reduce order bias.
  for(const v of index%2?[1,0]:[0,1]){
   const m=revisions[v],g=graphs[v];assert.deepEqual(m.createClimbingStructure(d.id),g);
   const branch=g.stems.find(s=>s.order>0);
   if(branch){
    const cut=m.pruneClimbingStructure(g,branch.id),state=m.serializeClimbingState(cut);
    assert.deepEqual(m.restoreClimbingState(JSON.parse(JSON.stringify(state))),cut);pruned[v]++;
   }
   for(const season of seasons)for(const lod of lods){
    const t=performance.now(),b=m.buildClimbingBuffers(g,lod,{season}),bufferMs=performance.now()-t,stats=bufferStats(b,d.id+':R0'+(v+1)+':'+season+':'+lod);cases[v]++;
    if(season==='summer'){
     const actual=allocate?allocationStats(m,g,lod,stats,warm[v].textures):null;
     const measured={...stats,bufferMs,...(actual??{})};row.lods[lod][v]=measured;
     for(const [key,value] of Object.entries(measured))if(Object.hasOwn(totals[v][lod],key))totals[v][lod][key]+=value;
    }
   }
  }
  if(equal&&lods.every(l=>JSON.stringify(R01.buildClimbingBuffers(graphs[0],l))===JSON.stringify(R02.buildClimbingBuffers(graphs[1],l))))geometryEqual++;
  for(const lod of lods){const [a,b]=row.lods[lod];if(a.triangles<b.triangles)cheaper[lod]++;else if(a.triangles>b.triangles)higher[lod]++;else same[lod]++;}
  rows.push(row);
 }
 return {threeRevision:T.REVISION,method:'All 80 matching default recipes, 4 seasons, 4 LODs each; summer per-ID geometry and draw submissions; alternating native allocation order with donor textures held warm; no GPU claim',warmup:warm.map(w=>({textureKeys:w.textures.size,coldWarmupMs:w.startupMs})),cases,pruned,supportEqual,leafEqual,geometryEqual,cheaper,higher,same,totals,allocate,rows};
 }finally{for(const h of leases)h.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=auditClimbingRevisions({allocate:true}),out='qa-artifacts/climbing-revisions';
 await mkdir(out,{recursive:true});await writeFile(out+'/comparison.json',JSON.stringify(result,null,2)+'\n');
 const headers=['id','family','name','host','supportGraphEqual','lod','r01Triangles','r02Triangles','r01Draws','r02Draws','r01GeometryBytes','r02GeometryBytes','r01AllocationMs','r02AllocationMs','decision'];
 const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
 const csv=result.rows.flatMap(r=>r.lods.map(([a,b],lod)=>[r.id,r.family,r.name,r.host,r.supportGraphEqual,lod,a.triangles,b.triangles,a.draws,b.draws,a.geometryBytes,b.geometryBytes,a.allocationMs.toFixed(3),b.allocationMs.toFixed(3),r.decision].map(quote).join(',')));
 await writeFile(out+'/comparison.csv',headers.join(',')+'\n'+csv.join('\n')+'\n');
 console.log('Climbing revision comparison',JSON.stringify({...result,rows:undefined}));
}
