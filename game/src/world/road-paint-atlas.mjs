/* Coverage-filtered road markings, independent of the asphalt maps.
 * Rasterize the authored triangles, not invented line placement. Premultiplied
 * linear RGB + coverage survive both bilinear interpolation and GPU mipmaps.
 * One fixed sampler; no sampler arrays, dynamic indexing or extra draw calls. */
import * as T from '../vendor/three.mjs';
import {roadSection} from './layout.mjs';
const CELL=256,PAD=8,CORE=CELL-2*PAD,SS=4;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const quant=n=>Math.round(n*1e6)/1e6;
export function roadPaintUV(q,x,z){
 const dx=x-q.x,dz=z-q.z,c=Math.cos(q.rotation),s=Math.sin(q.rotation);
 return [quant((dx*c-dz*s)/roadSection.total+.5),quant((dx*s+dz*c)/q.length+.5)];
}
export function appendPaintTriangles(record,q,key,p,indices){
 const target=key==='yellow2'?record.yellow:record.white;
 for(let i=0;i<indices.length;i+=3){
  const tri=indices.slice(i,i+3).flatMap(k=>roadPaintUV(q,p[k*3],p[k*3+2]));
  if(tri.some(v=>v<-.00001||v>1.00001))throw Error('Road marking outside module '+q.id);
  target.push(tri.map(v=>clamp(v,0,1)));
 }
}
const edge=(a,b,c,d,x,y)=>(c-a)*(y-b)-(d-b)*(x-a);
const popcount=n=>{n-=(n>>>1)&0x5555;n=(n&0x3333)+((n>>>2)&0x3333);n=(n+(n>>>4))&0x0f0f;return (n+(n>>>8))&31;};
export function rasterPaintCoverage(triangles,size=CORE){
 const bits=new Uint16Array(size*size);
 for(const tri of triangles){
  const [a,b,c,d,e,f]=tri,area=edge(a,b,c,d,e,f);if(Math.abs(area)<1e-12)continue;
  const sign=Math.sign(area),x0=clamp(Math.floor(Math.min(a,c,e)*size),0,size-1),x1=clamp(Math.floor(Math.max(a,c,e)*size),0,size-1),y0=clamp(Math.floor(Math.min(b,d,f)*size),0,size-1),y1=clamp(Math.floor(Math.max(b,d,f)*size),0,size-1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=y*size+x;if(bits[k]===65535)continue;
   for(let sy=0;sy<SS;sy++)for(let sx=0;sx<SS;sx++){
    const mask=1<<(sy*SS+sx);if(bits[k]&mask)continue;
    const u=(x+(sx+.5)/SS)/size,v=(y+(sy+.5)/SS)/size;
    if(sign*edge(a,b,c,d,u,v)>=-1e-10&&sign*edge(c,d,e,f,u,v)>=-1e-10&&sign*edge(e,f,a,b,u,v)>=-1e-10)bits[k]|=mask;
   }
  }
 }
 return bits;
}
const srgb=v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const yellow=[190,146,42].map(srgb),white=[195,191,176].map(srgb);
export function createRoadPaintAtlas(...args){
 const jobs=buildRoadPaintAtlas(...args);
 let step;
 do{step=jobs.next();}while(!step.done);
 return step.value;
}
export function* buildRoadPaintAtlas(records,maxAnisotropy=1){
 const patterns=new Map(),regions=new Map();
 for(const record of records){
  const key=JSON.stringify([record.yellow,record.white]);
  let pattern=patterns.get(key);if(!pattern){pattern={...record,index:patterns.size};patterns.set(key,pattern);}
  regions.set(record.id,pattern.index);
 }
 if(!patterns.size||patterns.size>64)throw Error('Unexpected road paint atlas pattern count '+patterns.size);
 // The final mip of a packed atlas averages all patterns, even with padding.
 // A single WebGL2 array texture filters each pattern independently to 1x1.
 const width=CELL,height=CELL,depth=patterns.size,bytes=new Uint8Array(width*height*depth*4);
 let partialTexels=0,coveredTexels=0;
 for(const pattern of patterns.values()){
  const Y=rasterPaintCoverage(pattern.yellow),W=rasterPaintCoverage(pattern.white),oy=pattern.index*CELL;
  for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
   // Replicate edge texels into the gutter so adjacent modules can share
   // continuous lines without atlas bleeding at their common port.
   const sx=clamp(x-PAD,0,CORE-1),sy=clamp(y-PAD,0,CORE-1),i=sy*CORE+sx,nw=popcount(W[i]),ny=popcount(Y[i]&~W[i]),n=nw+ny,k=((oy+y)*width+x)*4;
   if(x>=PAD&&x<CELL-PAD&&y>=PAD&&y<CELL-PAD){if(n>0)coveredTexels++;if(n>0&&n<16)partialTexels++;}
   for(let c=0;c<3;c++)bytes[k+c]=Math.round((ny*yellow[c]+nw*white[c])*255/16);
   bytes[k+3]=Math.round(n*255/16);
  }
  yield {message:'Filtering authored road markings…',measurement:{label:'Paint patterns',completed:pattern.index+1,total:patterns.size}};
 }
 const texture=new T.DataArrayTexture(bytes,width,height,depth);
 texture.name='Hillview road paint coverage atlas';texture.colorSpace=T.NoColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.anisotropy=clamp(maxAnisotropy,1,16);texture.needsUpdate=true;
 function uv(id,u,v){const slot=regions.get(id);if(slot===undefined)throw Error('Missing road paint atlas region '+id);return [(PAD+u*CORE)/width,(PAD+v*CORE)/height,slot];}
 return {texture,uv,stats:()=>({mode:'mipmapped-coverage',patterns:patterns.size,modules:regions.size,width,height,depth,bytes:bytes.byteLength,partialTexels,coveredTexels,anisotropy:texture.anisotropy}),dispose:()=>texture.dispose()};
}
export function installRoadPaintLayer(material,atlas){
 const donor=material.onBeforeCompile;
 atlas.texture.userData.hillviewRoadSampling=true;
 material.hillviewSamplingMaps=[atlas.texture];
 material.onBeforeCompile=(shader,renderer)=>{
  donor.call(material,shader,renderer);
  shader.uniforms.pzRoadPaint={value:atlas.texture};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 roadPaintUV; varying vec3 vRoadPaintUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRoadPaintUV=roadPaintUV;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform highp sampler2DArray pzRoadPaint; varying vec3 vRoadPaintUV;').replace('#include <map_fragment>','#include <map_fragment>\nvec4 pzPaint=texture(pzRoadPaint,vRoadPaintUV); diffuseColor.rgb=diffuseColor.rgb*(1.0-pzPaint.a)+pzPaint.rgb;');
 };
 material.customProgramCacheKey=()=> 'hillview-road-coverage-layers-v2';material.needsUpdate=true;
}
// Horizontal surfaces use metric XZ; vertical faces must use horizontal
// distance and elevation rather than a collapsed horizontal-only UV.
export function roadSurfaceUV(x,y,z,nx,ny,nz){
 if(Math.abs(ny)>=.35)return [x,z];
 return Math.abs(nx)>Math.abs(nz)?[z,y]:[x,y];
}
