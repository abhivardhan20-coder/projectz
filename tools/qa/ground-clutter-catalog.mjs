import {mkdir,writeFile} from 'node:fs/promises';
import * as T from '../../game/src/vendor/three.mjs';
import {models,Geometry,Runtime} from '../../game/src/assets/environment/natural-clutter/ground-clutter/index.mjs';
import {naturalClutterPlan,naturalClutterDetail} from '../../game/src/world/natural-ground-clutter.mjs';
import {dressingPlan} from '../../game/src/world/hillview-terrain-dressing.mjs';
import {createGroundClutterChunk} from '../../game/src/assets/environment/natural-clutter/ground-clutter/chunk.mjs';
import {createTownDressing} from '../../game/src/world/town-dressing.mjs';
import assert from 'node:assert/strict';
const rows=models.map(d=>({id:d.id,name:d.name,family:d.family,resource:d.resource,collision:d.collision,lods:[0,1,2,3].map(lod=>({lod,...Geometry.stats(Geometry.createMesh(d.id,lod))}))})),totals=[0,1,2,3].map(lod=>({lod,...Object.fromEntries(['triangles','vertices','drawCalls'].map(k=>[k,rows.reduce((n,r)=>n+r.lods[lod][k],0)]))}));
const town=createTownDressing({naturalClutter:true,modularRoads:true}),lib=new Runtime.ClutterLibrary(T),cells=[],benchmarks=[];
try{
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  const id=i+':'+j,base=dressingPlan(id),trees=base.filter(p=>['woodland-r03','conifer-r02'].includes(p.key)).map(p=>({...p,radius:.3})),reserved=await town.naturalClutterReservations(id),start=performance.now(),p=naturalClutterPlan(id,{base,trees,reserved});
  cells.push({id,rows:p,planMs:performance.now()-start,habitats:[...new Set(p.flatMap(r=>Object.keys(r.habitat).filter(k=>r.habitat[k])))],obstacles:p.filter(r=>r.solid).length});
 }
 for(const [name,cell] of [['woodland',cells.filter(c=>c.id.startsWith('0:')).sort((a,b)=>b.rows.length-a.rows.length)[0]],['roadside',cells.filter(c=>!c.id.startsWith('0:')).sort((a,b)=>b.rows.filter(r=>r.habitat.roadside).length-a.rows.filter(r=>r.habitat.roadside).length)[0]]]){
  const p=cell.rows,[i,j]=cell.id.split(':').map(Number),actor=[i*30+15,0,j*30+15];
  for(const quality of ['high','low']){const d=naturalClutterDetail(p,cell.id,actor,quality),selected=p.filter((r,i)=>r.solid||i<d.limit);let t=performance.now(),individual=selected.map(r=>lib.create(r.asset,d.lod,{condition:r.condition})),individualMs=performance.now()-t;const baseline={draws:individual.reduce((n,r)=>n+r.stats.drawCalls,0),triangles:individual.reduce((n,r)=>n+r.stats.triangles,0),constructionMs:individualMs};t=performance.now();const batch=createGroundClutterChunk(T,lib,p,d);const batched={...batch.stats(),constructionMs:performance.now()-t};assert.equal(baseline.triangles,batched.triangles);assert.ok(batched.draws<=baseline.draws);batch.dispose();for(const r of individual)r.dispose();benchmarks.push({name,cell:cell.id,quality,baseline,batched});}
 }
}finally{await town.close();lib.dispose();}
const out='qa-artifacts/natural-ground-clutter';await mkdir(out,{recursive:true});const report={method:'Native CPU generation and mesh submissions; not GPU timing. Map positions use the canonical civil heightfield, existing town reservations and seeded local tree anchors.',threeRevision:T.REVISION,totals,rows,cells,benchmarks};
await writeFile(out+'/catalog-and-placement.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({assets:rows.length,totals,planned:cells.reduce((n,c)=>n+c.rows.length,0),obstacles:cells.reduce((n,c)=>n+c.obstacles,0),benchmarks},null,2));
