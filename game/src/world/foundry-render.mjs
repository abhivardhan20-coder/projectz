/* Shared Terrain Foundry PBR atlas. */
import * as T from '../vendor/three.mjs';
import {TerrainTextureGenerator,TerrainMaterialLibrary} from '../assets/environment/terrain-foundry-atlas.mjs';
import {makeCivilChunk,terrainFieldAt,terrainTypeAt,heightAt,normalAt} from './civil-mesh.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
const cache=new Map(),protectedBounds=[...sites.map(s=>s.bounds.map(v=>v*scale)),...roads.map(physicalRoadBounds)];
export function foundryAttributes(d){
 const key=d.id+':'+(d.lod??0);if(cache.has(key))return cache.get(key);
 const count=d.position.length/3,terrainMat0=new Float32Array(count*4),terrainMat1=new Float32Array(count*4),terrainMat2=new Float32Array(count*4),terrainAux=new Float32Array(count*4);
 for(let i=0;i<count;i++){const x=d.position[i*3],z=d.position[i*3+2],f=terrainFieldAt(x,z,true),k=i*4;terrainMat0.set(f.w.subarray(0,4),k);terrainMat1.set(f.w.subarray(4,8),k);terrainMat2.set(f.w.subarray(8,12),k);terrainAux.set([f.moisture,f.wear,f.veg,(d.lod??0)/3],k);}
 const out={terrainMat0,terrainMat1,terrainMat2,terrainAux};cache.set(key,out);return out;
}
// ANGLE's D3D11 compiler has had failures translating indexed temporary
// arrays and sampler-heavy functions. Preserve the donor's exact stable
// top-three ranking, but emit scalar component reads and initialized
// value-returning samples. No material, atlas, collision or layout changes.
const weightComponents=['vTer0.x','vTer0.y','vTer0.z','vTer0.w','vTer1.x','vTer1.y','vTer1.z','vTer1.w','vTer2.x','vTer2.y','vTer2.z','vTer2.w'];
export function scalarTerrainRanking(){
 return 'vec3 iw=vec3(0.),ww=vec3(-1.);\n'+weightComponents.map((component,i)=>`{float w=${component};if(w>ww.x){ww.z=ww.y;iw.z=iw.y;ww.y=ww.x;iw.y=iw.x;ww.x=w;iw.x=${i}.;}else if(w>ww.y){ww.z=ww.y;iw.z=iw.y;ww.y=w;iw.y=${i}.;}else if(w>ww.z){ww.z=w;iw.z=${i}.;}}`).join('\n');
}
function replaceShader(source,from,to){
 if(source.split(from).length!==2)throw Error('Terrain shader compatibility anchor missing: '+from.slice(0,80));
 return source.replace(from,to);
}
export function portableTerrainFragment(fragment){
 let f=fragment.replace(/\bpatch\b/g,'terrainPatch').replace(/dFd([xy])\(p\)/g,'dFd$1(world)*freq');
 const rankStart=f.indexOf('float weights[12];'),rankEnd=f.indexOf('ww=max(ww,vec3(0.));',rankStart);
 if(rankStart<0||rankEnd<rankStart||!f.slice(rankStart,rankEnd).includes('weights[ii]'))throw Error('Terrain ranking source changed');
 f=f.slice(0,rankStart)+scalarTerrainRanking()+'\n  '+f.slice(rankEnd);
 f=replaceShader(f,'void sampleTerrain(float id,vec2 world,out vec3 c,out vec3 d,out vec2 microNormal){',
  'struct PzTerrainSample { vec3 c; vec3 d; vec2 microNormal; };\n PzTerrainSample sampleTerrain(float id,vec2 world){');
 f=replaceShader(f,'c=textureGrad(uAtlas,uv,dx,dy).rgb;d=textureGrad(uDataAtlas,uv,dx,dy).rgb;microNormal=textureGrad(uNormalAtlas,uv,dx,dy).rg*2.-1.;',
  'vec3 c=textureGrad(uAtlas,uv,dx,dy).rgb;vec3 d=textureGrad(uDataAtlas,uv,dx,dy).rgb;vec2 microNormal=textureGrad(uNormalAtlas,uv,dx,dy).rg*2.-1.;');
 f=replaceShader(f,'c*=mix(.78,1.20,mac);d.y*=mix(.82,1.12,mac);','c*=mix(.78,1.20,mac);d.y*=mix(.82,1.12,mac);\n  return PzTerrainSample(c,d,microNormal);');
 f=replaceShader(f,'vec3 c0,d0,c1,d1,c2,d2;vec2 nm0,nm1,nm2;sampleTerrain(iw.x,vTerPos.xz,c0,d0,nm0);sampleTerrain(iw.y,vTerPos.xz,c1,d1,nm1);sampleTerrain(iw.z,vTerPos.xz,c2,d2,nm2);',
  'PzTerrainSample pz0=sampleTerrain(iw.x,vTerPos.xz);PzTerrainSample pz1=sampleTerrain(iw.y,vTerPos.xz);PzTerrainSample pz2=pz1;\n  if(uDetail>=0.5){pz2=sampleTerrain(iw.z,vTerPos.xz);}\n  vec3 c0=pz0.c,c1=pz1.c,c2=pz2.c,d0=pz0.d,d1=pz1.d,d2=pz2.d;vec2 nm0=pz0.microNormal,nm1=pz1.microNormal,nm2=pz2.microNormal;');
 f=replaceShader(f,'normal=perturbTerrain(-vViewPosition,normal,(td.y-.5)*.010*uDetail);','if(uDetail>=0.5)normal=perturbTerrain(-vViewPosition,normal,(td.y-.5)*.010*uDetail);');
 return f;
}

export function createFoundryGround({size=128,seed=482917,renderer=null}={}){
 const generator=new TerrainTextureGenerator(),library=new TerrainMaterialLibrary(generator),atlas=library.useAtlas(size,seed),material=library.terrain;
 const aniso=Math.min(8,renderer?.capabilities?.getMaxAnisotropy?.()??4);material.hillviewSamplingMaps=[atlas.color,atlas.packed,atlas.normal];for(const t of material.hillviewSamplingMaps){t.anisotropy=aniso;t.needsUpdate=true;}
 library.uniforms.uDetail.value=.65;material.name='Terrain Foundry shared PBR';
 // Differentiate position before applying the discrete atlas frequency.
 const donor=material.onBeforeCompile;
 material.onBeforeCompile=(shader,renderer)=>{donor(shader,renderer);shader.vertexShader=shader.vertexShader.replace(/\bmat0\b/g,'terrainMat0').replace(/\bmat1\b/g,'terrainMat1').replace(/\bmat2\b/g,'terrainMat2');
  shader.fragmentShader=portableTerrainFragment(shader.fragmentShader);
 };material.customProgramCacheKey=()=> 'hillview-foundry-pbr-v4-portable';
 return {material,stats:()=>({atlasBytes:atlas.bytes,textureSize:atlas.size,materials:1,textureChannels:3,fieldCells:cache.size,anisotropy:atlas.color.anisotropy}),setDetail(q){library.uniforms.uDetail.value=q==='low'?.35:q==='high'?1:.65;},dispose(){library.dispose();cache.clear();}};
}
export function createFoundryGeometry(T,i,j){const d=makeCivilChunk(i,j),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.position,3));g.setAttribute('normal',new T.BufferAttribute(d.normal,3));g.setAttribute('uv',new T.BufferAttribute(d.uv,2));for(const [name,v] of Object.entries(foundryAttributes(d)))g.setAttribute(name,new T.BufferAttribute(v,4));g.setIndex(new T.BufferAttribute(d.index,1));g.computeBoundingBox();g.computeBoundingSphere();return g;}
const natural=new Set(['grass','forest','slope','dry','vacant','transition','backyard']);
const intersects=(a,b)=>a[0]<b[2]+.2&&a[2]>b[0]-.2&&a[1]<b[3]+.2&&a[3]>b[1]-.2;
// Conservative coarse interior with the original outer edge samples, like
// the donor conforming edge strip. Protected corridors, pads, shore and
// drainage always use their full geometry. Only tested natural cells reduce.
export function foundryFarChunk(d){
 if(protectedBounds.some(b=>intersects(d.bounds,b)))return d;
 const nx=d.columns,nz=d.rows,p=d.position;
 for(let k=0;k<p.length;k+=3)if(!natural.has(terrainTypeAt(p[k],p[k+2])))return d;
 const at=(x,z)=>z*nx+x,ys=[],xs=[];for(let x=0;x<nx-1;x+=2)xs.push(x);xs.push(nx-1);for(let z=0;z<nz-1;z+=2)ys.push(z);ys.push(nz-1);
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){const x=xs[i],z=ys[j],X=xs[i+1],Z=ys[j+1],a=at(x,z)*3,b=at(X,z)*3,c=at(x,Z)*3,e=at(X,Z)*3;
  for(let zz=z;zz<=Z;zz++)for(let xx=x;xx<=X;xx++){const k=at(xx,zz)*3,u=(p[k]-p[a])/(p[b]-p[a]),v=(p[k+2]-p[a+2])/(p[c+2]-p[a+2]),h=u+v<=1?p[a+1]+(p[b+1]-p[a+1])*u+(p[c+1]-p[a+1])*v:p[e+1]+(p[c+1]-p[e+1])*(1-u)+(p[b+1]-p[e+1])*(1-v);if(Math.abs(h-p[k+1])>.04)return d;}
 }
 const pos=[...p],norm=[...d.normal],uv=[...d.uv],out=[];
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const x=xs[i],z=ys[j],X=xs[i+1],Z=ys[j+1],a=at(x,z),b=at(x,Z),c=at(X,Z),e=at(X,z),ring=[a];
  if(x===0)for(let k=z+1;k<Z;k++)ring.push(at(x,k));ring.push(b);
  if(Z===nz-1)for(let k=x+1;k<X;k++)ring.push(at(k,Z));ring.push(c);
  if(X===nx-1)for(let k=Z-1;k>z;k--)ring.push(at(X,k));ring.push(e);
  if(z===0)for(let k=X-1;k>x;k--)ring.push(at(k,z));
  if(ring.length===4){out.push(a,b,e,b,c,e);continue;}
  const xx=(p[a*3]+p[c*3])/2,zz=(p[a*3+2]+p[c*3+2])/2,center=pos.length/3;
  pos.push(xx,heightAt(xx,zz),zz);norm.push(...normalAt(xx,zz));uv.push(xx/4,zz/4);
  for(let k=0;k<ring.length;k++)out.push(center,ring[k],ring[(k+1)%ring.length]);
 }
 if(out.length>=d.index.length)return d;
 // Sample the actual coarse triangles (including edge fans), rather than
 // claiming the four-corner prefilter is a continuous error proof.
 let maxSampleError=0;
 for(let i=0;i<out.length;i+=3){const a=out[i]*3,b=out[i+1]*3,c=out[i+2]*3;
  for(let j=0;j<=6;j++)for(let k=0;k<=6-j;k++){const u=j/6,v=k/6,w=1-u-v,x=pos[a]*w+pos[b]*u+pos[c]*v,z=pos[a+2]*w+pos[b+2]*u+pos[c+2]*v,y=pos[a+1]*w+pos[b+1]*u+pos[c+1]*v;maxSampleError=Math.max(maxSampleError,Math.abs(heightAt(x,z)-y));}
 }
 if(maxSampleError>.05)return d;
 return {...d,lod:1,maxSampleError,position:new Float32Array(pos),normal:new Float32Array(norm),uv:new Float32Array(uv),index:new Uint32Array(out),groups:[{start:0,count:out.length,materialIndex:0}]};
}
