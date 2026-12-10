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
