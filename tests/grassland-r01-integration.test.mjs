import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Botany,Field,Runtime,models} from '../game/src/assets/environment/vegetation/grassland/index.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createTerrainDressing,grassPatchPlan,dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {createInteractiveVegetation} from '../game/src/systems/vegetation/interactive-vegetation.mjs';
import {roads,physicalRoadBounds,sites,size,scale} from '../game/src/world/layout.mjs';
import {surfaceAt,terrainAllowsVegetation,heightAt} from '../game/src/world/civil-mesh.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

test('Grassland R01 retains 90 stable variants and all 21600 LOD, stage and state combinations',{timeout:120000},()=>{
 assert.equal(models,Botany.REGISTRY);assert.equal(models.length,90);assert.equal(new Set(models.map(v=>v.id)).size,90);
 assert.deepEqual(Botany.FAMILIES.map(f=>models.filter(v=>v.family===f.id).length),[12,12,12,10,12,10,10,12]);
 assert.equal(Object.keys(Botany.STAGES).length,6);assert.equal(Botany.STATES.length,10);
 const rows=[];let configs=0;
 for(let lod=0;lod<4;lod++){
  let triangles=0,matureNormalTriangles=0,maxVertices=0;const t=performance.now();
  for(const v of models)for(const stage of Object.keys(Botany.STAGES))for(const state of Botany.STATES){
   const b=Botany.makeBotanicalData(v.id,{lod,stage,state}),n=b.positions.length/3;
   assert.ok(n>0&&Number.isInteger(n));assert.equal(b.colors.length,n*3);assert.equal(b.uvs.length,n*2);assert.equal(b.bend.length,n);
   assert.ok([b.positions,b.colors,b.uvs,b.bend].every(a=>a.every(Number.isFinite)),v.id+' '+stage+' '+state);
   assert.ok(b.indices.length>0&&b.indices.length%3===0&&b.indices.every(i=>i<n));assert.ok(Number.isFinite(b.maxY)&&b.maxY>0);
   assert.equal(b.meta.id,v.id);assert.equal(b.meta.family,v.family);assert.equal(b.meta.stage,stage);assert.equal(b.meta.state,state);assert.equal(b.meta.harvestable,['G5','G6','G7'].includes(v.family));assert.equal(b.meta.harvestable,v.harvestable);
   triangles+=b.indices.length/3;maxVertices=Math.max(maxVertices,n);
   if(stage==='mature'&&state==='normal'){matureNormalTriangles+=b.indices.length/3;assert.deepEqual(b,Botany.makeBotanicalData(v.id,{lod,stage,state}));}
   configs++;
  }
  rows.push({lod,triangles,matureNormalTriangles,maxVertices,cpuMs:performance.now()-t});
 }
 assert.equal(configs,21600);assert.deepEqual(rows.map(r=>r.triangles),[2091298,425798,32400,21600]);assert.deepEqual(rows.map(r=>r.matureNormalTriangles),[49567,9692,540,360]);
 for(const opts of [{stage:'constructor'},{dryness:NaN},{flexibility:Infinity},{palette:['bad','#445566']},{lod:4}])assert.throws(()=>Botany.makeBotanicalData('G2-02',opts),/Invalid/);
 console.log('Grassland R01 complete native audit',JSON.stringify({configs,rows}));
});

test('inspection fixture is deterministic, excludes blocked regions and supports a genuinely empty density',()=>{
 const rows=Field.createPlacement(),other=Field.createPlacement(),counts={};
 assert.deepEqual(rows,other);assert.equal(rows.length,98);
 for(const c of rows)for(const p of c.points){assert.equal(Botany.getVariant(p.id).family,p.family);assert.equal(p.zone,Field.showcaseZone(p.x,p.z));assert.ok(p.zone!=='blocked');assert.ok(p.x>=-50&&p.x<=50&&p.z>=-50&&p.z<=50);counts[p.family]=(counts[p.family]??0)+1;}
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),28955);assert.deepEqual(Field.createPlacement({density:0}),[]);
 assert.throws(()=>Field.createPlacement({extent:Infinity}),/Invalid placement/);
 assert.deepEqual(Field.createPlacement({extent:10,zoneAt:()=> 'constructor'}),[]);
 console.log('Grassland R01 source fixture',JSON.stringify({chunks:rows.length,points:28955,counts}));
});

test('source field cut, trample and regrowth snapshots are validated atomically',()=>{
 const f=new Field.InteractionField({size:32,extent:8,origin:[0,0]});
 for(const kind of ['run','animal','vehicle','trample','cut'])f.stamp({x:4,z:4,radius:.85,strength:1,kind,dx:1,dt:.3});
 f.tick(0);const snapshot=f.snapshot(),pixels=f.data.slice();assert.ok(snapshot.cells.length>0&&snapshot.cells.length<64);assert.ok(snapshot.cells.some(([,c,u])=>c>0&&u<1));
 for(const bad of [{...snapshot,origin:[0]},{...snapshot,cells:[[0,0,1],null]},{...snapshot,cells:[[0,0,1],[0,0,1]]},{...snapshot,cells:[[0,1.2,0]]}]){
  assert.throws(()=>f.restore(bad),/Invalid|Incompatible/);assert.deepEqual(f.snapshot(),snapshot);assert.deepEqual(f.data,pixels);
 }
 const restored=new Field.InteractionField({size:32,extent:8,origin:[0,0]});restored.restore(snapshot);assert.deepEqual(restored.snapshot(),snapshot);
 for(let i=0;i<60;i++)restored.tick(.15);
 const original=new Map(snapshot.cells.map(([i,c,u])=>[i,[c,u]]));
 for(const [i,c,u] of restored.snapshot().cells){const prev=original.get(i);assert.ok(prev&&c<=prev[0]&&u>=prev[1]);}
 assert.ok(restored.snapshot().cells.some(([i,,u])=>u>original.get(i)[1]));
 const visual=new Field.InteractionField({size:32,extent:8,origin:[0,0]});visual.stamp({x:4,z:4,radius:.5,kind:'walk',dx:1,dt:0});assert.deepEqual(visual.snapshot().cells,[]);
 assert.throws(()=>new Field.InteractionField({origin:[0]}),/Invalid field/);
});

test('native wave grass preserves LOD3, shared atlas and external field ownership through every LOD',async()=>{
 const reset=installCanvasDouble(),ecology=createInteractiveVegetation({extent:300,size:32}),lib=createWaveLibrary({grassTrail:ecology.trail});
 const field=ecology.trail.texture;let released=0;field.addEventListener('dispose',()=>released++);
 const points=Array.from({length:12},(_,i)=>({x:20+i*.35,y:0,z:30,yaw:i*.3,size:.9+i*.01,tint:1}));
 try{
  const single=await lib.create('grassland','G6-02',{lod:3});assert.equal(single.group.geometry.index.count/3,4);assert.deepEqual(single.blocks,[]);
  const a=await lib.grassBatch('G6-02',points),b=await lib.grassBatch('G6-02',points);
  const matrix=a.group.instanceMatrix.array.slice();assert.equal(a.group.geometry,b.group.geometry);assert.equal(a.group.material.map,b.group.material.map);
  for(const lod of [0,1,2,3,2]){
   a.group.count=7;a.setLOD(lod);assert.equal(a.lod,lod);assert.equal(a.group.count,7);assert.deepEqual(a.group.instanceMatrix.array,matrix);assert.ok(a.group.boundingSphere.radius>0&&!a.group.boundingBox.isEmpty());
   const shader=mat=>{const s={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <alphatest_fragment>\n#include <opaque_fragment>'};mat.onBeforeCompile(s);return s;};
   const visible=shader(a.group.material),depth=shader(a.group.customDepthMaterial);assert.equal(visible.vertexShader,depth.vertexShader);assert.equal(visible.uniforms.vegField.value,field);assert.equal(depth.uniforms.vegField.value,field);assert.equal(a.group.material.map,a.group.customDepthMaterial.map);
   assert.match(depth.fragmentShader,/vVegCut<0/);assert.equal(!!a.group.material.map,lod>=2);
  }
  assert.equal(a.group.geometry,b.group.geometry);let disposed=0;a.group.addEventListener('dispose',()=>disposed++);a.dispose();a.dispose();assert.equal(disposed,1);
  single.dispose();b.dispose();await lib.close();assert.equal(released,0);
 }finally{await lib.close();ecology.close();reset();}
 assert.equal(released,1);
});

test('mixed habitat batch selection is deterministic, bounded, and switches real LODs for all quality presets',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary();
 const points=Array.from({length:144},(_,i)=>({x:(i%12)*1.3,z:Math.floor(i/12)*1.3,y:0,yaw:i*.3,size:1,tint:1,zone:['forest','meadow','roadside'][i%3]}));
 try{
  const a=await lib.grassBatches('0:3',points),b=await lib.grassBatches('0:3',points);
  assert.equal(a.count,144);assert.equal(a.parts.reduce((n,p)=>n+p.count,0),144);assert.ok(a.parts.length>=2&&a.parts.length<=6);
  assert.deepEqual(a.parts.map(p=>p.group.userData.hillviewAsset.id),b.parts.map(p=>p.group.userData.hillviewAsset.id));
  for(let i=0;i<a.parts.length;i++){assert.equal(a.parts[i].group.geometry,b.parts[i].group.geometry);assert.deepEqual(a.parts[i].group.instanceMatrix.array,b.parts[i].group.instanceMatrix.array);}
  const checks=[[0,'high',0],[13,'high',1],[30,'high',2],[50,'high',3]];
  for(const [distance,q,lod] of checks){a.setView(distance,q);assert.ok(a.group.visible);assert.ok(a.parts.every(p=>p.lod===lod));assert.ok(a.parts.every(p=>p.group.count<=p.count));const tris=a.parts.reduce((n,p)=>n+p.group.count*p.group.geometry.index.count/3,0);if(lod===0)assert.ok(tris<=12000);if(lod===1)assert.ok(tris<=16000);}
  a.setView(90,'high');assert.equal(a.group.visible,false);
  for(const [q,lod] of [['low',2],['medium',1],['high',0],['ultra',0]]){a.setView(0,q);assert.ok(a.group.visible&&a.parts.every(p=>p.lod===lod));}
  a.setView(0,'low');const near=a.parts.reduce((n,p)=>n+p.group.count,0);
  a.setView(17,'low');const mid=a.parts.reduce((n,p)=>n+p.group.count,0);
  assert.ok(near>mid,'woodland undergrowth gains a bounded near-camera density boost');
  assert.ok(a.parts.every(p=>p.group.count<=p.count));
  a.dispose();a.dispose();assert.equal(a.group.children.length,0);assert.ok(b.group.children.length>0);b.dispose();
 }finally{await lib.close();reset();}
});

test('canonical grass candidates retain surface, road, parcel and quality-prefix guarantees',()=>{
 assert.equal(size,100);assert.equal(scale,3);const boxes=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(v=>v*scale))),counts={};let low=0,rich=0;
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){
  const id=x+':'+z,a=grassPatchPlan(id),b=grassPatchPlan(id,144);assert.deepEqual(a,grassPatchPlan(id));assert.deepEqual(a.points,b.points.slice(0,a.points.length));low+=a.points.length;rich+=b.points.length;
  for(const p of b.points){assert.ok(terrainAllowsVegetation(p.x,p.z));assert.ok(['grass','woodland'].includes(surfaceAt(p.x,p.z)));assert.ok(Math.abs(p.y-heightAt(p.x,p.z)+.012)<1e-9);assert.ok(boxes.every(([x0,z0,x1,z1])=>p.x+1.2<=x0||p.x-1.2>=x1||p.z+1.2<=z0||p.z-1.2>=z1));assert.ok(['forest','roadside','meadow'].includes(p.zone));counts[p.zone]=(counts[p.zone]??0)+1;}
  assert.deepEqual(dressingPlan(id),dressingPlan(id));
 }
 assert.ok(low>2000&&rich>low*1.5);assert.ok(counts.forest>0&&counts.meadow>0&&counts.roadside>0);console.log('Grassland R01 canonical candidate zones',JSON.stringify({low,rich,counts}));
});

test('actual terrain owner excludes accepted trunks and releases mixed grass on repeated eviction',{timeout:120000},async()=>{
 const reset=installCanvasDouble(),errors=[],d=createTerrainDressing({grassDensity:64,paintBetweenAssets:false,onError:(...e)=>errors.push(e)});
 try{
  for(let i=0;i<2;i++){
   const tile={id:'0:3',group:new T.Group()};d.register(tile);
   d.tick([tile],1/60,{actorPosition:[13,2,106],actorVelocity:[1,0,0],quality:'high'});await d.whenIdle();
   const batch=tile.group.children.find(o=>o.name==='Hillview grass 0:3');assert.ok(batch&&batch.children.length>0);const matrix=new T.Matrix4(),pos=new T.Vector3();
   for(const m of batch.children){assert.ok(m.isInstancedMesh);for(let k=0;k<m.instanceMatrix.count;k++){m.getMatrixAt(k,matrix);pos.setFromMatrixPosition(matrix);assert.equal(d.obstructs([tile],pos.toArray(),{radius:.2,height:1}),false);}}
   d.tick([tile],1/60,{actorPosition:[13,2,106],camera:{position:new T.Vector3(13,3,106)},quality:'high'});let freed=0;batch.children[0].addEventListener('dispose',()=>freed++);
   d.remove(tile.id);assert.equal(freed,1);assert.equal(tile.group.children.length,0);assert.equal(d.count(),0);
  }
  assert.deepEqual(errors,[]);
 }finally{await d.close();reset();}
});
