import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {variants,models,createBambooStructure,buildBambooBuffers,createBambooAsset,cutCulm} from '../game/src/assets/environment/vegetation/bamboo-r01/index.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createTerrainDressing,dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {roads,physicalRoadBounds,sites,scale,size} from '../game/src/world/layout.mjs';
import {terrainAllowsVegetation} from '../game/src/world/civil-mesh.mjs';
import {createVegetationMotion} from '../game/src/systems/vegetation/interactive-vegetation.mjs';

test('90 stable bamboo variants across all four LODs preserve finite deterministic botanical graphs and buffers',()=>{
 assert.equal(models,variants);assert.equal(variants.length,90);assert.equal(new Set(models.map(x=>x.id)).size,90);
 assert.deepEqual(Array.from({length:8},(_,i)=>models.filter(x=>x.family==='B'+(i+1)).length),[10,10,12,12,12,10,14,10]);
 const totals=[],cpuMs=[];
 for(let lod=0;lod<4;lod++){
  const t=performance.now();let sum=0;
  for(const v of models){
   const g=createBambooStructure(v.id);if(lod===0){assert.deepEqual(g,createBambooStructure(v.id));assert.equal(g.seed,v.seed);}
   const b=buildBambooBuffers(g,lod);assert.ok(b.stats.triangles>0);let n=0;
   for(const [key,p] of Object.entries(b)){if(key==='stats')continue;const count=p.position.length/3;assert.ok(Number.isInteger(count));assert.ok(p.position.every(Number.isFinite));
    for(const [attr,k] of Object.entries({color:3,uv:2,flex:1,phase:1,base:3,height:1})){assert.equal(p[attr].length,count*k,v.id+' '+key+' '+attr);assert.ok(p[attr].every(Number.isFinite));}
    assert.ok(p.index.every(x=>Number.isInteger(x)&&x>=0&&x<count));n+=p.index.length/3;
   }
   assert.equal(n,b.stats.triangles);sum+=n;
  }
  totals.push(sum);cpuMs.push(performance.now()-t);
 }
 assert.deepEqual(totals,[3959464,690566,89634,33115]);
 console.log('Bamboo R01 full catalog audit',JSON.stringify({variants:90,configurations:360,totals,cpuMs}));
});
test('same-recipe native handles share immutable geometry but retain independent deformation and leases',async()=>{
 const lib=createWaveLibrary();
 try{
  for(const v of models){const h=await lib.create('bamboo-r01',v.id,{lod:2});try{assert.ok(h.group.children.length>0);assert.equal(h.handle.structure.id,v.id);}finally{h.dispose();}}
  for(const lod of [0,1,2,3]){
   const a=await lib.create('bamboo-r01','B4-02',{lod}),b=await lib.create('bamboo-r01','B4-02',{lod}),c=await lib.create('bamboo-r01','B4-02',{lod,structure:createBambooStructure('B4-02')});
   const ga=a.group.children[0],gb=b.group.children[0],gc=c.group.children[0];assert.equal(ga.geometry,gb.geometry);assert.notEqual(ga.geometry,gc.geometry);assert.notEqual(ga.material,gb.material);
   assert.equal(ga.material.map,gb.material.map);let disposed=0;ga.geometry.addEventListener('dispose',()=>disposed++);
   const shaders=[];for(const mesh of [ga,gb])for(const mat of [mesh.material,mesh.customDepthMaterial]){const s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};mat.onBeforeCompile(s);assert.match(s.vertexShader,/pzBambooMotion\(transformed\)/);shaders.push(s);}
   a.handle.setWind(1.3,.25);a.handle.gust();a.handle.interact(new T.Vector3(0,1,0),new T.Vector3(.3,0,0));a.update(.05);
   assert.equal(shaders[0].uniforms.uBTime,shaders[1].uniforms.uBTime);assert.notEqual(shaders[0].uniforms.uBTime,shaders[2].uniforms.uBTime);assert.equal(shaders[2].uniforms.uBTime.value,0);
   a.dispose();a.dispose();assert.equal(disposed,0);b.dispose();assert.equal(disposed,1);c.dispose();
  }
 }finally{await lib.close();}
});
test('nested cuts never recover missing material, clipping preserves one branch owner and hollow ring dimensions',async()=>{
 const g=createBambooStructure('B2-04'),c=g.culms[0],t=(c.nodes[3].t+c.nodes[4].t)/2,cut=cutCulm(g,c.id,t);
 assert.deepEqual(cut.lower.range,[0,t]);assert.deepEqual(cut.upper.range,[t,1]);assert.equal(cut.lower.culms[0].seed,c.seed);assert.equal(cut.upper.culms[0].seed,c.seed);
 const low=buildBambooBuffers(cut.lower),high=buildBambooBuffers(cut.upper);assert.ok(low.sheath.position.length>0);assert.equal(high.sheath.position.length,0);assert.ok(low.inside.index.length>0&&high.inside.index.length>0&&low.cut.index.length>0&&high.cut.index.length>0);
 assert.throws(()=>cutCulm(cut.upper,c.id,t/2),/Invalid cut/);const again=cutCulm(cut.upper,c.id,(1+t)/2);assert.equal(again.lower.range[0],t);assert.equal(again.upper.range[1],1);
 assert.throws(()=>buildBambooBuffers(g,0,{t0:NaN}),/Invalid detail/);
 const branched=createBambooStructure('B4-02'),culm=branched.culms[0],node=culm.nodes.find(x=>x.attachments.length),atNode=cutCulm(branched,culm.id,node.t);
 assert.ok(Math.abs(atNode.diameter-node.outerRadius*2)<1e-12);assert.ok(Math.abs(atNode.wall-node.wall)<1e-12);
 for(let lod=0;lod<4;lod++)assert.equal(buildBambooBuffers(atNode.lower,lod).stats.leafCount+buildBambooBuffers(atNode.upper,lod).stats.leafCount,buildBambooBuffers(branched,lod).stats.leafCount);
 const lib=createWaveLibrary();try{const a=await lib.create('bamboo-r01','B2-04',{structure:cut.upper,lod:1});assert.equal(a.handle.colliders[0].inspectionOnly,true);assert.ok(a.handle.colliders[0].height<c.height);assert.deepEqual(a.blocks,[]);a.dispose();const b=await lib.create('bamboo-r01','B8-01');assert.deepEqual(b.blocks,[]);b.dispose();}finally{await lib.close();}
});
test('existing canonical bamboo plans remain on eligible dry terrain and clear roads and parcels',()=>{
 assert.equal(size,100);assert.equal(scale,3);const boxes=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale)));let n=0;
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){const id=x+':'+z,rows=dressingPlan(id);assert.deepEqual(rows,dressingPlan(id));for(const p of rows.filter(p=>p.key==='bamboo-r01')){assert.ok(['B4-02','B2-02'].includes(p.id));assert.ok(terrainAllowsVegetation(p.x,p.z));assert.ok(boxes.every(([a,b,c,d])=>p.x+p.pad<=a||p.x-p.pad>=c||p.z+p.pad<=b||p.z-p.pad>=d));n++;}}
 assert.ok(n>0);console.log('Canonical bamboo planned anchors',n);
});
test('real terrain dressing mounts existing bamboo, preserves interaction and retires geometry on repeated cell eviction',async()=>{
 const lib=createWaveLibrary(),errors=[];
 // Retain the actual bamboo factory, canonical planner, owner scheduler and
 // collision code; unrelated vegetation factories use empty fixture groups.
 const adapter={create:(key,id,opts)=>key==='bamboo-r01'?lib.create(key,id,opts):Promise.resolve({group:new T.Group(),blocks:[],dispose(){}}),close:()=>lib.close()};
 const dressing=createTerrainDressing({interactive:true,library:adapter,grassDensity:0,onError:(...e)=>errors.push(e),paintBetweenAssets:false});
 try{
  let chosen=null;
  for(let x=8;x<=9&&!chosen;x++)for(let z=0;z<10&&!chosen;z++){
   const tile={id:x+':'+z,group:new T.Group()};dressing.register(tile);dressing.tick([tile],1/60,{actorPosition:[x*30+15,1,z*30+15]});await dressing.whenIdle();
   const h=tile.group.children.find(o=>o.userData.hillviewAsset?.key==='bamboo-r01');if(h){chosen={id:tile.id,pos:h.position.toArray()};}dressing.remove(tile.id);
  }
  assert.ok(chosen,'No accepted bamboo anchor in the existing eastern cells');
  for(let i=0;i<3;i++){const tile={id:chosen.id,group:new T.Group()};dressing.register(tile);dressing.tick([tile],1/60,{actorPosition:chosen.pos});await dressing.whenIdle();const h=tile.group.children.find(o=>o.userData.hillviewAsset?.key==='bamboo-r01');assert.ok(h);assert.deepEqual(h.position.toArray(),chosen.pos);assert.ok(dressing.obstructs([tile],chosen.pos,{radius:.3,height:1.7}));
   const mesh=h.children[0];let freed=0;mesh.geometry.addEventListener('dispose',()=>freed++);dressing.remove(tile.id);assert.equal(freed,1);assert.equal(tile.group.children.length,0);assert.equal(dressing.count(),0);
  }
  assert.deepEqual(errors,[]);
 }finally{await dressing.close();}
});
