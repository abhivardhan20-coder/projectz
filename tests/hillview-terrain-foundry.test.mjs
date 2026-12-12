import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {TYPES,TerrainMapBuilder,TerrainCollisionSystem} from '../game/src/assets/environment/terrain-foundry-core.mjs';
import {TERRAIN_BLUEPRINT,terrainRegions} from '../game/src/world/terrain-regions.mjs';
import {terrainTypeAt,terrainFieldAt,terrainSampleAt,terrainHeightfield,heightAt,meshHeightAt,makeCivilChunk,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {sites,roads,scale,grade} from '../game/src/world/layout.mjs';
const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e;
test('exact donor and immutable manifest preserve metric world lock',()=>{
 const raw=fs.readFileSync(new URL('../authoring/terrain-foundry/source/modular_terrain_tile_kit.html',import.meta.url));assert.equal(createHash('sha256').update(raw).digest('hex'),TERRAIN_BLUEPRINT.sourceSHA256);assert.equal(raw.length,118977);assert.equal(TERRAIN_BLUEPRINT.metresPerLogical,3);assert.deepEqual(TERRAIN_BLUEPRINT.logical,[100,100]);assert.deepEqual(TERRAIN_BLUEPRINT.sites,sites);assert.deepEqual(TERRAIN_BLUEPRINT.roads,roads);assert.ok(Object.isFrozen(TERRAIN_BLUEPRINT.sites[0].bounds));assert.equal(TYPES.length,16);
 const donor=new TerrainMapBuilder('world',482917),c=new TerrainCollisionSystem(donor),h=c.heightfield(donor.tiles[55],16);assert.equal(h.values.length,289);
});
test('all 16 source types occur; fields, traversal, building pads and roads are valid',()=>{
 const counts={};for(let z=.5;z<300;z++)for(let x=.5;x<300;x++){const t=terrainTypeAt(x,z);counts[t]=(counts[t]??0)+1;if(Math.floor(x)%10===0&&Math.floor(z)%10===0){const f=terrainFieldAt(x,z),s=terrainSampleAt(x,z);assert.ok(near(f.w.reduce((a,b)=>a+b,0),1));assert.ok(f.w.every(n=>n>=0&&Number.isFinite(n)));assert.ok(Number.isFinite(s.height+s.slope+s.friction+s.movementMultiplier+s.moisture));assert.ok(s.footstepType);}}
 assert.deepEqual(Object.keys(counts).sort(),TYPES.map(t=>t.type).sort());console.log('Terrain types by sampled square metre',counts);
 for(const r of roads){const x=(r.from[0]+r.to[0])*scale/2,z=(r.from[1]+r.to[1])*scale/2,s=terrainSampleAt(x,z);assert.equal(s.type,'asphalt');assert.equal(s.terrainType,'road');assert.equal(s.vegetation,0);assert.equal(s.waterDepth,0);}
 for(const s of sites){const [x0,z0,x1,z1]=s.bounds.map(v=>v*scale);for(const [x,z] of [[x0,z0],[x1,z1],[x0,z1],[x1,z0],s.center.map(v=>v*scale)])assert.ok(near(heightAt(x,z),grade(...s.center),1e-8));}
 const wet=terrainSampleAt(290,150,{water:{sample:()=>({wet:true,depth:1.4})}});assert.equal(wet.waterDepth,1.4);assert.equal(wet.traversable,false);
});
test('180 adjacent 30m chunk heightfield edges share 65 exact samples',()=>{
 let seams=0,points=0;const f=[];for(let z=0;z<10;z++)for(let x=0;x<10;x++)f.push(terrainHeightfield(x,z,64));
 for(let z=0;z<10;z++)for(let x=0;x<10;x++){const h=f[z*10+x].values;if(x<9){const e=f[z*10+x+1].values;for(let k=0;k<=64;k++){assert.equal(h[k*65+64],e[k*65]);points++;}seams++;}if(z<9){const s=f[(z+1)*10+x].values;for(let k=0;k<=64;k++){assert.equal(h[64*65+k],s[k]);points++;}seams++;}}
 assert.equal(seams,180);assert.equal(points,11700);
 for(let z=0;z<=300;z+=.83)for(let x=0;x<=300;x+=3.1)assert.equal(heightAt(x,z),meshHeightAt(x,z));
 console.log('Shared collision edge samples',points);
});

import * as T from '../game/src/vendor/three.mjs';
import {createFoundryGround,createFoundryGeometry,foundryFarChunk,scalarTerrainRanking} from '../game/src/world/foundry-render.mjs';
import {createTiledFarGround} from '../game/src/world/far-ground-tiles.mjs';
test('source PBR channels, one draw per terrain sector and active-cell exclusion',()=>{
 const g=createFoundryGround({size:64}),mats=Array.from({length:7},()=>new T.MeshBasicMaterial());let far,nearGeo;
 try{assert.equal(g.stats().materials,1);assert.equal(g.stats().textureChannels,3);assert.equal(g.stats().atlasBytes,64*64*12*4*3);nearGeo=createFoundryGeometry(T,4,3);for(const k of ['terrainMat0','terrainMat1','terrainMat2','terrainAux'])assert.equal(nearGeo.attributes[k].count,nearGeo.attributes.position.count);
 far=createTiledFarGround(mats,{foundry:g});const before=far.stats().triangles;far.setActiveCells(['4:3']);assert.equal(before-far.stats().triangles,foundryFarChunk(makeCivilChunk(4,3)).index.length/3);assert.ok(far.group.children.every(m=>m.material===g.material&&m.geometry.groups.length<=1));far.setActiveCells([]);assert.equal(far.stats().triangles,before);console.log('Foundry far terrain',far.stats());
 }finally{nearGeo?.dispose();far?.dispose();g.dispose();for(const m of mats)m.dispose();}
});
test('coarse natural terrain retains every fine boundary sample and positive triangle area',()=>{
 let reduced=0;for(let z=0;z<10;z++)for(let x=0;x<10;x++){const d=makeCivilChunk(x,z),f=foundryFarChunk(d);if(f===d)continue;reduced++;const used=new Set(f.index),nx=d.columns,nz=d.rows;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(!i||!j||i===nx-1||j===nz-1)assert.ok(used.has(j*nx+i));
 let area=0;for(let k=0;k<f.index.length;k+=3){const a=f.index[k]*3,b=f.index[k+1]*3,c=f.index[k+2]*3,p=f.position,s=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))/2;assert.ok(s>0);area+=s;}assert.ok(near(area,900,.02));assert.ok(f.maxSampleError<=.05);}
 assert.ok(reduced>0,'natural LOD must actually reduce triangles');console.log('Bounded natural far LOD cells',reduced);
});

test('donor shader adapter avoids GLSL reserved identifiers without changing archived source',()=>{const g=createFoundryGround({size:32});try{const s={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>'};g.material.onBeforeCompile(s);assert.match(s.vertexShader,/attribute vec4 terrainMat2/);assert.doesNotMatch(s.vertexShader,/attribute vec4 mat2\b/);assert.match(s.fragmentShader,/float terrainPatch=/);assert.doesNotMatch(s.fragmentShader,/\bfloat patch\b/);assert.match(s.fragmentShader,/textureGrad/);assert.match(s.fragmentShader,/dFdx\(world\)\*freq/);assert.match(s.fragmentShader,/dFdy\(world\)\*freq/);assert.doesNotMatch(s.fragmentShader,/dFd[xy]\(p\)/);}finally{g.dispose();}});

test('woodland path feather is confined to the shared native render material',()=>{
 const path=terrainRegions.find(r=>r.id==='H-path').bounds;
 for(const [x,z] of [[70,80],[270,90],[294,90]])
  assert.deepEqual(terrainFieldAt(x,z,true),terrainFieldAt(x,z));
 assert.ok([4,7,10,13,16,19,22].some(z=>terrainFieldAt(6,z,true).w[8]>terrainFieldAt(6,z).w[8]),'moss mottles the existing forest floor');
 const baseline=terrainSampleAt(15,135),physical=terrainFieldAt(15,135);
 const visual=terrainFieldAt(15,135,true);
 assert.equal(baseline.terrainType,'dirt');
 assert.ok(visual.w[1]<physical.w[1],'less exposed soil near the trail edge');
 assert.ok(near(visual.w.reduce((a,b)=>a+b,0),1));
 assert.ok(visual.w.every(n=>n>=0&&Number.isFinite(n)));
 assert.deepEqual(terrainSampleAt(15,135),baseline);
 const geometry=createFoundryGeometry(T,0,4);
 try{
  const {position,terrainMat0}=geometry.attributes;
  const i=Array.from({length:position.count},(_,i)=>i).find(i=>position.getX(i)===15&&position.getZ(i)===135);
  assert.equal(position.getY(i),Math.fround(baseline.height));
  assert.equal(terrainMat0.getY(i),visual.w[1]);
 }finally{geometry.dispose();}
});

import {TerrainTextureGenerator} from '../game/src/assets/environment/terrain-foundry-atlas.mjs';
test('woodland surface atlas is seeded and wraps color, material and normal gutters',()=>{
 const first=new TerrainTextureGenerator(),second=new TerrainTextureGenerator();
 const size=128,pad=8,span=size-2*pad,a=first.generate(size,482917),b=second.generate(size,482917);
 try{
  assert.equal(first.generate(size,482917),a);
  const digest=(bytes)=>createHash('sha256').update(bytes).digest('hex');
  // Lock the exact pre-optimization bytes, including every gutter texel.
  assert.deepEqual(['color','packed','normal'].map(channel=>digest(a[channel].image.data)),[
   '27fbb03311436351b9ac3073a7d5b52d21cf0fc903e97fde13356fe9b124574e',
   '11a390a8e5a8d26cc2aa0bec6c5ebf3201cab5d628ddfc8984691e4652c0a66b',
   'a78782bfbb05aabe9288ba0b0c04e2d6433594210897d96b316f9aa27dfb20f4',
  ]);
  const digests=new Set();
  for(const id of [1,5,8,11]){
   const x=id%4*size,y=Math.floor(id/4)*size;
   const pixel=(data,u,v)=>{const i=((y+v)*a.dim+x+u)*4;return data.subarray(i,i+4);};
   for(const channel of ['color','packed','normal']){
    const {data}=a[channel].image;
    assert.deepEqual(data,b[channel].image.data);
    for(let n=0;n<size;n++){
     assert.deepEqual(pixel(data,pad-1,n),pixel(data,pad-1+span,n));
     assert.deepEqual(pixel(data,n,pad-1),pixel(data,n,pad-1+span));
    }
    assert.ok(new Set(Array.from({length:span},(_,i)=>pixel(data,pad+i,51).join(","))).size>8);
    if(channel==='color')digests.add(digest(Buffer.concat(Array.from({length:span},(_,i)=>pixel(data,pad+i,51)))));
   }
  }
  assert.equal(digests.size,4);
  assert.equal(a.bytes,128*128*12*4*3);
 }finally{first.dispose();second.dispose();}
});

test('portable terrain shader retains three real atlas channels and removes indirect temporary array indexing',()=>{
 const g=createFoundryGround({size:32});
 try{
  const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  g.material.onBeforeCompile(s);
  assert.doesNotMatch(s.fragmentShader,/float weights\[|weights\[ii\]|out vec[23] (c|d|microNormal)\b/);
  assert.match(s.fragmentShader,/PzTerrainSample pz2=pz1;/);
  assert.match(s.fragmentShader,/return PzTerrainSample\(c,d,microNormal\)/);
  assert.match(s.fragmentShader,/textureGrad\(uAtlas,uv,dx,dy\)/);
  assert.match(s.fragmentShader,/textureGrad\(uDataAtlas,uv,dx,dy\)/);
  assert.match(s.fragmentShader,/textureGrad\(uNormalAtlas,uv,dx,dy\)/);
  assert.equal(s.uniforms.uAtlas.value.isTexture,true);
  assert.match(g.material.customProgramCacheKey(),/portable/);
 }finally{g.dispose();}
});
test('fixed terrain ranking preserves donor strict tie order and all 12 material weights',()=>{
 // Interpret the deliberately small scalar GLSL ranking block as JS.
 // Only syntax changes: vec3 constructors and scalar declarations.
 const ranking=scalarTerrainRanking();
 assert.equal((ranking.match(/float w=vTer[012]\.[xyzw]/g)??[]).length,12);
 const js=ranking.replace('vec3 iw=vec3(0.),ww=vec3(-1.);','const iw={x:0,y:0,z:0},ww={x:-1,y:-1,z:-1};').replaceAll('float w=','const w=');
 const rank=new Function('vTer0','vTer1','vTer2',js+'return [iw.x,iw.y,iw.z,ww.x,ww.y,ww.z];');
 const vectors=w=>[0,4,8].map(i=>({x:w[i],y:w[i+1],z:w[i+2],w:w[i+3]}));
 for(let i=0;i<300;i++){
  const w=Array.from({length:12},(_,j)=>i<12?Number(i===j):((i*(j+3)+j*j)%7)/7);
  const top=w.map((value,id)=>({value,id})).sort((a,b)=>b.value-a.value||a.id-b.id).slice(0,3);
  assert.deepEqual(rank(...vectors(w)),[...top.map(t=>t.id),...top.map(t=>t.value)]);
 }
});
