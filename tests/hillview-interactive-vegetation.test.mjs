import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createBambooLeaves} from '../game/src/systems/vegetation/bamboo-leaves.mjs';
import {createInteractiveVegetation,createVegetationMotion,stepPlantSpring} from '../game/src/systems/vegetation/interactive-vegetation.mjs';
import {grassPatchPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {sites,scale,roads,physicalRoadBounds} from '../game/src/world/layout.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const env=(actorPosition,actorVelocity=[1.8,0,0])=>({actorPosition,actorVelocity,wind:[.58,-.25],rain:.4});
test('grass patch plans are stable, pooled and exclude pavement, buildings and water',()=>{
 const bounds=roads.map(physicalRoadBounds).concat(sites.map(s=>s.bounds.map(n=>n*scale)));
 const kinds=new Set(),found=[];
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){
  const id=x+':'+z,p=grassPatchPlan(id);
  assert.deepEqual(grassPatchPlan(id),p);assert.ok(p.points.length<=64);kinds.add(p.id);
  for(const a of p.points){
   found.push(a);
   assert.ok(['grass','woodland'].includes(surfaceAt(a.x,a.z)),id);
   assert.ok(bounds.every(([x0,z0,x1,z1])=>a.x+1.2<=x0||a.x-1.2>=x1||a.z+1.2<=z0||a.z-1.2>=z1),id);
  }
 }
 assert.ok(found.length>2000);assert.equal(kinds.size,3);
});
test('original trail maps world XZ into RGBA, recovers and does not stamp wet actors',()=>{
 const a=createInteractiveVegetation(),library={advanceGrass(...v){this.last=v;}};
 try{
  for(let i=0;i<120;i++)a.advance(1/60,env([29+(i/60)*1.8,2,231]),[],library);
  assert.ok(a.stats().activeTrails>3);
  const n=a.trail.size,x=Math.floor(31.5/300*n),z=Math.floor(231/300*n);
  assert.ok(a.trail.data[((z*n+x)*4)+2]>0,'world-to-texture XZ stays continuous across terrain chunks');
  assert.ok(Math.abs(library.last[1]-.631)<.01);assert.ok(library.last[2]<0);
  for(let i=0;i<480;i++)a.advance(1/60,{...env([51,0,51]),waterDepth:.21},[],library);
  assert.equal(a.stats().activeTrails,0);
  assert.equal(a.trail.data[((z*n+x)*4)+2],0);
 }finally{a.close();}
});
test('springs dissipate for woodland, pine and bamboo without changing rest position',()=>{
 for(const k of ['woodland','pine','bamboo']){
  const d=new T.Vector3(),v=new T.Vector3(.65,0,.3),t=new T.Vector3(),w=new T.Vector3();
  for(let i=0;i<15;i++)stepPlantSpring(k,1/60,d,v,t,w);
  assert.ok(d.length()>.02,k);
  for(let i=0;i<480;i++)stepPlantSpring(k,1/60,d,v,t,w);
  assert.ok(d.length()<.0001,k);
 }
});
test('native trees bind reviewed shaders while staged culms and foliage share elastic controls',async()=>{
 const reset=installCanvasDouble(),lib=createWaveLibrary(),ecology=createInteractiveVegetation();
 const tests=[['woodland-r03','T4-01','bendTree'],['conifer-r02','C1-02','pineMove'],['bamboo-r01','B2-02','pzBambooMotion']];
 try{
  for(const [key,id,needle] of tests){
   const a=await lib.create(key,id,{lod:2});a.group.position.set(42,2,53);a.group.rotation.y=1.1;
   const m=createVegetationMotion(a,key);
   try{
    const shaders=[];
    a.group.traverse(o=>{if(o.isMesh)for(const mat of [o.material,o.customDepthMaterial]){
     const s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};
     mat.onBeforeCompile(s);shaders.push(s);
    }});
    assert.ok(shaders.length>=2);assert.ok(shaders.every(s=>s.vertexShader.includes(needle)),key);
    const pos=a.blocks[0]?.base??[0,0,0],w=a.group.localToWorld(new T.Vector3(...pos)).toArray();w[0]+=.45;
    for(let i=0;i<20;i++)ecology.advance(1/60,env(w),[{motion:[m]}],lib);
    assert.equal(m.sample().near,true,key);
    assert.ok(Math.hypot(...m.sample().push)>.015,key);
    for(let i=0;i<300;i++)ecology.advance(1/60,env([145,0,180],[0,0,0]),[{motion:[m]}],lib);
    assert.ok(Math.hypot(...m.sample().push)<.01,key);
   }finally{m.dispose();a.dispose();}
  }
 }finally{await lib.close();ecology.close();reset();}
});
test('fixed-step vegetation reaches the same spring state at 30 and 60 frame cadences',()=>{
 const make=()=>{
  const a=createInteractiveVegetation(),d=new T.Vector3(),v=new T.Vector3(),t=new T.Vector3(1,0,0),w=new T.Vector3();
  const cells=[{motion:[{update(dt){stepPlantSpring('pine',dt,d,v,t,w);}}]}];
  return {a,d,cells};
 };
 const one=make(),two=make();
 try{
  for(let i=0;i<90;i++)one.a.advance(1/60,env([1,0,1]),one.cells);
  for(let i=0;i<45;i++)two.a.advance(1/30,env([1,0,1]),two.cells);
  assert.deepEqual(one.d.toArray(),two.d.toArray());
  assert.equal(one.a.stats().time,two.a.stats().time);
 }finally{one.a.close();two.a.close();}
});
test('bamboo leaf pool caps visual particles and returns them when they settle',()=>{
 const root=new T.Group(),tile=new T.Group(),group=new T.Group();root.add(tile);tile.add(group);
 group.position.set(7,1,11);group.rotation.y=Math.PI/3;
 const plant={asset:{group,handle:{structure:{culms:[{height:4,base:[0,0,0]}]}}}};
 const leaves=createBambooLeaves(()=>1,{capacity:4});
 const weather={angle:.4,speed:1,gust:.4};
 try{
  assert.equal(leaves.count,0);
  for(let i=0;i<4;i++)assert.equal(leaves.emit(plant),true);
  assert.equal(leaves.emit(plant),false);
  leaves.tick(1/60,1/60,weather,null);
  assert.equal(leaves.count,4);
  assert.ok(root.children.find(o=>o.name==='Hillview bamboo leaf drift'));
  for(let i=1;i<600;i++)leaves.tick(1/60,i/60,weather,null);
  assert.equal(leaves.count,0);
 }finally{leaves.dispose();}
 assert.deepEqual(root.children,[tile]);
});
