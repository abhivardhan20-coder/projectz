import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {originalGrassRGBA,PINNED_GRASS_RGBA_SHA256} from '../tools/build/original-grass-rgba.mjs';
import * as T from '../game/src/vendor/three.mjs';
import {ATLAS_64_RGBA_SHA256} from '../game/src/assets/environment/vegetation/grassland/atlas-64-data.mjs';
import {buildRuntimeGrassAtlas,decodeRuntimeGrassAtlas} from '../game/src/assets/environment/vegetation/grassland/atlas-64.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';

test('packed grass atlas decodes to the exact fixed-size authored RGBA bytes',()=>{
 const rgba=decodeRuntimeGrassAtlas();assert.equal(rgba.length,256*128*4);
 assert.equal(ATLAS_64_RGBA_SHA256,PINNED_GRASS_RGBA_SHA256);assert.deepEqual(Buffer.from(rgba),originalGrassRGBA());
 assert.equal(createHash('sha256').update(rgba).digest('hex'),ATLAS_64_RGBA_SHA256);
 assert.ok(rgba.some((v,i)=>i%4===3&&v===0)&&rgba.some((v,i)=>i%4===3&&v===255));
 rgba.fill(0);assert.equal(createHash('sha256').update(decodeRuntimeGrassAtlas()).digest('hex'),ATLAS_64_RGBA_SHA256);
});

test('streamed cards share one baked atlas and preserve the native sampler and disposal',async()=>{
 const original=globalThis.document;
 let allocations=0,paint=0,owned;
 globalThis.document={createElement(name){
  assert.equal(name,'canvas');allocations++;
  return {getContext(type){
   assert.equal(type,'2d');
   return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(image,x,y){
    assert.deepEqual([x,y],[0,0]);assert.equal(createHash('sha256').update(image.data).digest('hex'),ATLAS_64_RGBA_SHA256);paint++;
   }};
  }};
 }};
 const library=createWaveLibrary();
 try{
  const a=await library.create('grassland','G2-02'),b=await library.grassBatch('G2-02',[{x:1,y:0,z:1,yaw:0,size:1,tint:1}]);
  owned=a.group.material.map;
  assert.equal(owned,b.group.material.map);assert.deepEqual([owned.image.width,owned.image.height],[256,128]);
  assert.equal(owned.colorSpace,T.SRGBColorSpace);assert.equal(owned.minFilter,T.LinearMipmapLinearFilter);assert.equal(owned.magFilter,T.LinearFilter);
  assert.equal(owned.flipY,true);assert.equal(owned.generateMipmaps,true);assert.equal(owned.anisotropy,4);
  assert.equal(a.group.material.alphaTest,.38);assert.equal(b.group.customDepthMaterial.map,owned);
  assert.equal(allocations,1);assert.equal(paint,1);
  let released=0;owned.addEventListener('dispose',()=>released++);
  a.dispose();assert.equal(released,0);await library.close();assert.equal(released,1);
 }finally{try{await library.close();}finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}}
});
