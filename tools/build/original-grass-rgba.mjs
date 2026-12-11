// Independent, immutable pre-LZ reference: original packed atlas at
// dab2a386aa46dd6f62bee12beaf54bb2992de91d, git blob c09028d417385a9392a1f2ca14236f968373527b.
import {ATLAS_64_PACKED,ATLAS_64_RGBA_SHA256} from '../../authoring/environment-labs/grassland/atlas-64-original.mjs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const PINNED_GRASS_RGBA_SHA256='cfc9d0bebdc1e72098677b6bfd23f0670e9cdb6098b081281f3c3c4a97ec4ea4';
export function originalGrassRGBA(){
 const p=Buffer.from(ATLAS_64_PACKED,'base64'),rgba=Buffer.alloc(256*128*4);let i=0,j=0;
 while(i<p.length){const tag=p[i++],n=((tag&127)+1)*4,body=tag>=128?4:n;
  assert.ok(i+body<=p.length&&j+n<=rgba.length,'Invalid original grass packet');
  if(tag>=128){for(let k=0;k<n;k++)rgba[j++]=p[i+k%4];}
  else{p.copy(rgba,j,i,i+n);j+=n;}i+=body;
 }
 assert.equal(j,rgba.length);assert.equal(ATLAS_64_RGBA_SHA256,PINNED_GRASS_RGBA_SHA256);
 assert.equal(createHash('sha256').update(rgba).digest('hex'),PINNED_GRASS_RGBA_SHA256);return rgba;
}
