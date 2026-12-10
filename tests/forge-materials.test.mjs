import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../game/src/vendor/three.mjs';
import {bakeForgeMaterial,createForgeMaterialPool,forgeMaterialIds,forgeMaterialSpecs} from '../game/src/assets/materials/forge-pbr.mjs';

test('L66 covers the scripted material brief with explicit physical tile sizes',()=>{
 const required='asphalt concrete brick plaster drywall ceramic hardwood plywood galvanized_steel painted_steel rusted_metal rubber clear_glass frosted_glass soil mud gravel bark grass leather denim canvas plastic plastic_charcoal'.split(' ');
 assert.deepEqual(forgeMaterialIds,required);
 for(const s of Object.values(forgeMaterialSpecs)){
  assert.equal(s.tileMetres.length,2);
  assert.ok(s.tileMetres.every(n=>Number.isFinite(n)&&n>0));
  assert.equal(Object.isFrozen(s.color),true);
 }
 assert.notDeepEqual(forgeMaterialSpecs.hardwood.tileMetres,forgeMaterialSpecs.plywood.tileMetres);
});
test('portable tiles are deterministic, varied, bounded and contain positive tangent normals',()=>{
 const digests=new Set();
 const hash=b=>createHash('sha256').update(b).digest('hex');
 for(const id of forgeMaterialIds){
  const a=bakeForgeMaterial(id,{size:32});
  if(id==='clear_glass'){assert.equal(a,null);continue;}
  const b=bakeForgeMaterial(id,{size:32});
  assert.equal(hash(a.base),hash(b.base)); assert.equal(hash(a.normal),hash(b.normal));
  assert.notEqual(hash(a.base),hash(bakeForgeMaterial(id,{size:32,seed:198}).base));
  digests.add(hash(a.base));assert.equal(a.size,32);
  assert.equal(a.base.length,32*32*4);
  for(let k=0;k<a.base.length;k+=4){
   assert.equal(a.base[k+3],255);assert.equal(a.packed[k+3],255);assert.equal(a.normal[k+3],255);
   assert.ok(a.packed[k+1]>0);assert.ok(a.normal[k+2]>127);
  }
 }
 assert.equal(digests.size,forgeMaterialIds.length-1);
});
test('clamped material variants share map ownership but do not mutate an existing leased material',()=>{
 const pool=createForgeMaterialPool(T,{size:32,idleLimit:0});
 const dry=pool.acquire('asphalt'),again=pool.acquire('asphalt',{wetness:.1}),wet=pool.acquire('asphalt',{wetness:2}),reduced=pool.acquire('asphalt',{detail:'reduced'}),flat=pool.acquire('asphalt',{detail:'flat'});
 assert.strictEqual(dry.material,again.material);
 assert.notStrictEqual(dry.material,wet.material);
 assert.strictEqual(dry.material.map,wet.material.map);
 assert.strictEqual(dry.material.map,reduced.material.map);
 assert.equal(dry.material.map.colorSpace,T.SRGBColorSpace);
 assert.equal(dry.material.roughnessMap.colorSpace,T.NoColorSpace);
 assert.equal(dry.material.normalMap.colorSpace,T.NoColorSpace);
 assert.equal(reduced.material.normalMap,null);assert.equal(flat.material.map,null);
 assert.ok(wet.material.roughness<dry.material.roughness && wet.material.color.r<dry.material.color.r);
 assert.equal(dry.material.userData.forge.wetness,0);
 assert.deepEqual(pool.stats(),{materials:4,textures:3,leases:5,estimatedTextureBytes:16386,disposed:false});
 let m=0,t=0;dry.material.addEventListener('dispose',()=>m++);dry.material.map.addEventListener('dispose',()=>t++);
 dry.release();dry.release();assert.equal(m,0);
 again.release();assert.equal(m,1);assert.equal(t,0);
 wet.release();reduced.release();assert.equal(t,1);
 flat.release();pool.dispose();pool.dispose();assert.equal(pool.stats().textures,0);
 assert.throws(()=>pool.acquire('mud'),/closed/);
});
test('idle eviction is bounded, clear glass has no fake texture and validation rejects unknown input',()=>{
 const pool=createForgeMaterialPool(T,{size:32,idleLimit:2});
 for(const m of ['concrete','asphalt','brick','plastic'])pool.acquire(m).release();
 assert.equal(pool.stats().materials,2);assert.equal(pool.stats().textures,6);
 const c=pool.acquire('clear_glass'),f=pool.acquire('frosted_glass');
 assert.equal(c.material.map,null);assert.equal(c.material.transparent,true);assert.equal(c.material.depthWrite,false);
 assert.ok(f.material.opacity>c.material.opacity);
 assert.throws(()=>pool.acquire('constructor'),/Unknown/);
 assert.throws(()=>pool.acquire('soil',{detail:'largest'}),/Unknown/);
 assert.throws(()=>bakeForgeMaterial('soil',{size:70}),/Unsupported/);
 assert.throws(()=>createForgeMaterialPool(T,{seed:NaN}),/Invalid/);
 pool.dispose();c.release();f.release();
 assert.equal(pool.stats().materials,0);
});
