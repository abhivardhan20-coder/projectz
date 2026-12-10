import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Textures} from '../game/src/assets/environment/natural-clutter/ground-clutter/index.mjs';

const types=['albedo','normal','roughness'];
const sha=data=>createHash('sha256').update(data).digest();
test('all 22 natural ground clutter materials and packed atlases match their original RGBA',()=>{
 const all=createHash('sha256');
 assert.equal(Textures.MATERIAL_KEYS.length,22);
 for(const key of Textures.MATERIAL_KEYS){
  const maps=Textures.materialPixels(key);
  assert.equal(Textures.materialPixels(key),maps);
  for(const type of types){
   const {width,height,data}=maps[type];
   assert.deepEqual([width,height,data.length],[256,256,256*256*4]);
   all.update(key+':'+type);all.update(sha(data));
  }
 }
 assert.equal(all.digest('hex'),'61ead81b9fab873489f452d0bae79a9c8357d2831bde14c0096de7b19c5648eb');
 const atlas=Textures.buildMaterialAtlas();
 assert.equal(Textures.buildMaterialAtlas(),atlas);
 const expected={
  albedo:'803b8e357f6f71fc6cfb4c0544238436bf94dd521cb70e107411307c56b04f55',
  normal:'bccf9894bbb3d9d691f46c94a83ad93ed57b99b4243a14fe511fb9deeae8c6d0',
  roughness:'3f3ac38e39a02a33d604affb032fe2d7b7f75ee730d0bc35fcadfc838cbdbeed',
 };
 for(const type of types){
  const {width,height,wrap,data}=atlas[type];
  assert.deepEqual([width,height,wrap],[2048,1024,false]);
  assert.equal(sha(data).toString('hex'),expected[type],type);
 }
});
