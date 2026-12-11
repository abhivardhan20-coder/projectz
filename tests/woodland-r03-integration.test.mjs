import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {variants,models,createWoodlandStructure,buildWoodlandBuffers,createBlueprintWoodlandTree,deriveWoodlandStump,selectWoodlandLOD,sampleWoodlandPlacements,createWoodlandStaticBatch} from '../game/src/assets/environment/vegetation/woodland-r03/index.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createTerrainDressing,dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {roads,physicalRoadBounds,sites,scale,size} from '../game/src/world/layout.mjs';
import {heightAt,terrainAllowsVegetation} from '../game/src/world/civil-mesh.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const seasons=['spring','summer','autumn','winter'];
const distance=(p,a,b)=>{const d=b.map((x,i)=>x-a[i]),m=d.reduce((n,x)=>n+x*x,0),f=m?Math.max(0,Math.min(1,d.reduce((n,x,i)=>n+x*(p[i]-a[i]),0)/m)):0;return Math.hypot(...p.map((x,i)=>x-a[i]-d[i]*f));};
function validate(b,id){let triangles=0;for(const k of ['wood','leaf','cut']){const p=b[k],n=p.position.length/3;assert.ok(Number.isInteger(n));for(const [a,width] of Object.entries({position:3,uv:2,color:3,flex:1,phase:1})){assert.equal(p[a].length,n*width,id+' '+k+' '+a);assert.ok(p[a].every(Number.isFinite));}assert.ok(p.index.every(x=>Number.isInteger(x)&&x>=0&&x<n));triangles+=p.index.length/3;}assert.equal(triangles,b.triangles);assert.ok(triangles>0);return triangles;}
test('all 60 deterministic woodland graphs retain stable IDs, species and physically attached botanical anchors',()=>{
 assert.equal(models,variants);assert.equal(variants.length,60);assert.deepEqual(Array.from({length:6},(_,i)=>variants.filter(v=>v.id.startsWith('T'+(i+1)+'-')).length),[12,12,10,10,8,8]);
 const ids=new Set();for(const v of variants){ids.add(v.id);const g=createWoodlandStructure(v.id);assert.equal(g.seed,v.seed);assert.deepEqual(g,createWoodlandStructure(v.id));
  for(const n of g.nodes.filter(n=>n.order>0)){const p=g.nodes[n.parent].points;assert.ok(Math.min(...p.slice(1).map((q,i)=>distance(n.points[0],p[i],q)))<1e-7,v.id);}
  for(const a of g.anchors){const p=g.nodes[a.branch].points;assert.ok(Math.min(...p.slice(1).map((q,i)=>distance(a.point,p[i],q)))<1e-7,v.id);}
  if(['dead','stump'].includes(g.family))assert.equal(g.anchors.length,0);
 }assert.equal(ids.size,60);assert.equal(createWoodlandStructure('T1-01').leafSpecies,'oak');assert.equal(createWoodlandStructure('T2-01').leafSpecies,'maple');assert.equal(createWoodlandStructure('T3-01').leafSpecies,'birch');
});
test('all 960 variant / LOD / season configurations and retained LOD1 spray support chains', {timeout:240000},()=>{
 const graphs=variants.map(v=>createWoodlandStructure(v.id)),report=[];
 const expected=[[13003553,17703441,15287113,4277313],[2229681,2694221,2455277,1364557],[97933,110149,103853,74493],[19070,24042,21434,9738]];
 for(let lod=0;lod<4;lod++)for(const [i,season] of seasons.entries()){let triangles=0,leaves=0,selected=0;const t=performance.now();for(const g of graphs){const b=buildWoodlandBuffers(g,lod,season);triangles+=validate(b,g.id);leaves+=b.leaf.index.length/3;
  if(season==='winter'||['dead','stump'].includes(g.family))assert.equal(b.leaf.index.length,0,g.id);
  if(lod===1){const actual=new Set(b.woodNodeIds);for(let k=0;k<g.anchors.length;k+=3){selected++;let n=g.nodes[g.anchors[k].branch];while(n){assert.ok(actual.has(n.id),g.id+' missing branch '+n.id);n=n.parent===null?null:g.nodes[n.parent];}}}
 }assert.equal(triangles,expected[lod][i]);if(lod===1)assert.equal(selected,11872);report.push({lod,season,triangles,leafTriangles:leaves,cpuMs:performance.now()-t,selected});}
 console.log('Woodland R03 catalog audit',JSON.stringify({configs:960,report}));
});
test('derived stumps retain parent seed, bark, cut position and original taper/flare profile',()=>{
 for(const v of variants.filter(v=>v.family!=='stump')){const g=createWoodlandStructure(v.id),cut=.5,s=deriveWoodlandStump(g,cut),n=g.nodes[0],t=cut/g.height;
  assert.equal(s.id,g.id+'-stump');assert.equal(s.seed,g.seed);assert.equal(s.barkSpecies,g.barkSpecies);assert.equal(s.diameter,g.diameter);assert.equal(s.height,cut);assert.equal(s.nodes[0].points.at(-1)[1],cut);
  assert.equal(s.sourceTrunk.height,g.height);assert.equal(s.sourceTrunk.r0,n.r0);assert.equal(s.sourceTrunk.r1,n.r1);assert.ok(Math.abs(s.nodes[0].r1-(n.r1+(n.r0-n.r1)*(1-t)**.82))<1e-10);
  const b=buildWoodlandBuffers(s,0,'summer');assert.ok(b.cut.index.length>0);assert.equal(b.leaf.index.length,0);validate(b,s.id);
 }
 assert.throws(()=>deriveWoodlandStump(createWoodlandStructure('T6-01')),/Invalid cut/);
});
test('season-qualified canonical geometry leases retain independent visible/depth uniforms and dispose on final release',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary(),handles=[];
 try{
  for(const season of seasons){const a=await lib.create('woodland-r03','T4-01',{lod:3,season}),b=await lib.create('woodland-r03','T4-01',{lod:3,season}),c=await lib.create('woodland-r03','T4-01',{lod:3,season,structure:createWoodlandStructure('T4-01')});handles.push(a,b,c);
   const ga=a.group.children[0],gb=b.group.children[0],gc=c.group.children[0];assert.equal(ga.geometry,gb.geometry);assert.notEqual(ga.geometry,gc.geometry);assert.notEqual(ga.material,gb.material);assert.equal(ga.material.map,gb.material.map);
   const shader=mat=>{const s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};mat.onBeforeCompile(s);return s;};
   const u=shader(ga.material),depth=shader(ga.customDepthMaterial),other=shader(gb.material);assert.equal(u.uniforms.uPzTime,depth.uniforms.uPzTime);assert.notEqual(u.uniforms.uPzTime,other.uniforms.uPzTime);a.handle.setTime(3);assert.equal(other.uniforms.uPzTime.value,0);
   const points=new T.Box3().setFromBufferAttribute(ga.geometry.attributes.position);assert.ok(ga.geometry.boundingBox.containsBox(points));let freed=0;ga.geometry.addEventListener('dispose',()=>freed++);
   a.dispose();a.dispose();assert.equal(freed,0);b.dispose();assert.equal(freed,1);c.dispose();
  }
  const a=await lib.create('woodland-r03','T4-01',{lod:3,season:'summer'}),b=await lib.create('woodland-r03','T4-01',{lod:3,season:'winter'});handles.push(a,b);assert.deepEqual(a.blocks,b.blocks);assert.notEqual(a.group.children[0].geometry,b.group.children[0].geometry);const transform=new T.Matrix4().makeRotationY(.73).setPosition(13,2,29),ab=a.handle.placementBounds(transform),bb=b.handle.placementBounds(transform);assert.deepEqual(ab.min.toArray(),bb.min.toArray());assert.deepEqual(ab.max.toArray(),bb.max.toArray());assert.equal(b.group.getObjectByName('VIS_Leaf_Crown'),undefined);
 }finally{for(const h of handles)h.dispose();await lib.close();reset();}
});
test('native woodland placement fixture is deterministic and far batches preserve hysteresis and shared resources',()=>{
 assert.equal(selectWoodlandLOD(14,0),0);assert.equal(selectWoodlandLOD(16,0),1);assert.equal(selectWoodlandLOD(12,1),1);assert.equal(selectWoodlandLOD(10,1),0);assert.equal(selectWoodlandLOD(100,0),3);
 const placements=sampleWoodlandPlacements({count:80,seed:840125});assert.deepEqual(placements,sampleWoodlandPlacements({count:80,seed:840125}));assert.equal(placements.length,80);
 for(let i=0;i<placements.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(placements[i].x-placements[j].x,placements[i].z-placements[j].z)>=3);
 const reset=installCanvasDouble(),rows=[{id:'a',variantId:'T4-01',x:1,y:0,z:1},{id:'b',variantId:'T4-01',x:4,y:0,z:4}],batch=createWoodlandStaticBatch(T,{placements:rows,season:'winter'});
 try{let s=batch.update({x:8,z:8});assert.equal(s.trees,2);assert.ok(s.triangles>0);const active=batch.group.children.filter(o=>o.visible);assert.ok(active.every(o=>o.isInstancedMesh&&o.count===2));s=batch.update({x:200,z:200});assert.equal(s.trees,0);assert.ok(batch.group.children.every(o=>!o.visible));s=batch.update({x:8,z:8});assert.equal(s.trees,2);
 }finally{batch.dispose();assert.equal(batch.group.children.length,0);reset();}
});
test('canonical woodland anchors and winter/summer streamed collisions remain stable across eviction',async()=>{
 assert.equal(size,100);assert.equal(scale,3);const bounds=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale)));let planned=0;
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){const id=x+':'+z,rows=dressingPlan(id);assert.deepEqual(rows,dressingPlan(id));for(const p of rows.filter(p=>p.key==='woodland-r03')){assert.ok(['T1-02','T2-03','T4-01'].includes(p.id));assert.equal(p.y,heightAt(p.x,p.z));assert.ok(terrainAllowsVegetation(p.x,p.z));assert.ok(bounds.every(([a,b,c,d])=>p.x+p.pad<=a||p.x-p.pad>=c||p.z+p.pad<=b||p.z-p.pad>=d));planned++;}}assert.ok(planned>0);
 const reset=installCanvasDouble(),results=[];
 try{for(const season of ['summer','winter']){const lib=createWaveLibrary(),errors=[],adapter={create:(key,id,opts)=>key==='woodland-r03'?lib.create(key,id,opts):Promise.resolve({group:new T.Group(),blocks:[],dispose(){}}),close:()=>lib.close()};
  const dressing=createTerrainDressing({interactive:false,library:adapter,grassDensity:0,woodlandSeason:season,paintBetweenAssets:false,onError:(...e)=>errors.push(e)});
  try{for(let i=0;i<2;i++){const tile={id:'0:3',group:new T.Group()};dressing.register(tile);dressing.tick([tile],1/60);await dressing.whenIdle();const h=tile.group.children.find(g=>g.userData.hillviewAsset?.key==='woodland-r03');assert.ok(h);const p=h.position.toArray();assert.ok(dressing.obstructs([tile],p,{radius:.3,height:1.7}));assert.equal(!!h.getObjectByName('VIS_Leaf_Crown'),season==='summer');results.push(p);
   let disposed=0;h.children[0].geometry.addEventListener('dispose',()=>disposed++);dressing.remove(tile.id);assert.equal(disposed,1);assert.equal(tile.group.children.length,0);
  }assert.deepEqual(errors,[]);}finally{await dressing.close();}
 }for(const p of results)assert.deepEqual(p,results[0]);}finally{reset();}
 assert.throws(()=>createTerrainDressing({woodlandSeason:'monsoon'}),/Invalid woodland season/);
 console.log('Canonical woodland planned anchors',planned);
});

test('all canonical planned woodland fits and collision ownership are independent of the four seasons',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary(),bounds=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale)));
 let planned=0,summerPreviouslyAccepted=0,allSeasonAccepted=0;
 const fits=b=>b.min.x>=0&&b.min.z>=0&&b.max.x<=300&&b.max.z<=300&&!bounds.some(([x0,z0,x1,z1])=>b.min.x<x1+.15&&b.max.x>x0-.15&&b.min.z<z1+.15&&b.max.z>z0-.15);
 const assets=new Map();
 try{
  for(const id of ['T1-02','T2-03','T4-01'])assets.set(id,await Promise.all(seasons.map(season=>lib.create('woodland-r03',id,{lod:3,season}))));
  for(let x=0;x<10;x++)for(let z=0;z<10;z++)for(const p of dressingPlan(x+':'+z).filter(p=>p.key==='woodland-r03')){
   planned++;const handles=assets.get(p.id),all=[];
   for(const h of handles){h.group.position.set(p.x,p.y,p.z);h.group.rotation.y=p.yaw;h.group.updateWorldMatrix(true,true);all.push(h.handle.placementBounds(h.group.matrixWorld));}
   const union=all[0];for(let i=0;i<handles.length;i++){assert.deepEqual(all[i].min.toArray(),union.min.toArray());assert.deepEqual(all[i].max.toArray(),union.max.toArray());assert.deepEqual(handles[i].blocks,handles[0].blocks);assert.ok(union.containsBox(new T.Box3().setFromObject(handles[i].group,true)));}
   if(fits(new T.Box3().setFromObject(handles[1].group,true)))summerPreviouslyAccepted++;if(fits(union))allSeasonAccepted++;
  }
  assert.ok(planned>0&&allSeasonAccepted>0);assert.ok(allSeasonAccepted<=summerPreviouslyAccepted);
  console.log('Woodland seasonal placement fit audit',JSON.stringify({planned,summerPreviouslyAccepted,allSeasonAccepted}));
 }finally{await lib.close();reset();}
});
