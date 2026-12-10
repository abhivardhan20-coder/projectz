/* Shared native Terrain Foundry atlas, single ground material, safe far LOD. */
import * as T from '../vendor/three.mjs';
import {TerrainTextureGenerator,TerrainMaterialLibrary} from '../assets/environment/terrain-foundry-atlas.mjs';
import {makeCivilChunk,terrainFieldAt,terrainTypeAt,heightAt,normalAt} from './civil-mesh.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
const cache=new Map(),protectedBounds=[...sites.map(s=>s.bounds.map(v=>v*scale)),...roads.map(physicalRoadBounds)];
export function foundryAttributes(d){
 const key=d.id+':'+(d.lod??0);if(cache.has(key))return cache.get(key);
 const count=d.position.length/3,terrainMat0=new Float32Array(count*4),terrainMat1=new Float32Array(count*4),terrainMat2=new Float32Array(count*4),terrainAux=new Float32Array(count*4);
 for(let i=0;i<count;i++){const x=d.position[i*3],z=d.position[i*3+2],f=terrainFieldAt(x,z),k=i*4;terrainMat0.set(f.w.subarray(0,4),k);terrainMat1.set(f.w.subarray(4,8),k);terrainMat2.set(f.w.subarray(8,12),k);terrainAux.set([f.moisture,f.wear,f.veg,(d.lod??0)/3],k);}
 const out={terrainMat0,terrainMat1,terrainMat2,terrainAux};cache.set(key,out);return out;
}
export function createFoundryGround({size=128,seed=482917,renderer=null}={}){
 const generator=new TerrainTextureGenerator(),library=new TerrainMaterialLibrary(generator),atlas=library.useAtlas(size,seed),material=library.terrain;
 const aniso=Math.min(8,renderer?.capabilities?.getMaxAnisotropy?.()??4);for(const t of [atlas.color,atlas.packed,atlas.normal]){t.anisotropy=aniso;t.needsUpdate=true;}
 library.uniforms.uDetail.value=.65;material.name='Terrain Foundry shared PBR';
 // Keep the donor shader and atlas. In sustained low-detail mode, skip the
 // third material lookup and the derivative height perturbation only.
 const donor=material.onBeforeCompile;
 material.onBeforeCompile=(shader,renderer)=>{donor(shader,renderer);shader.vertexShader=shader.vertexShader.replace(/\bmat0\b/g,'terrainMat0').replace(/\bmat1\b/g,'terrainMat1').replace(/\bmat2\b/g,'terrainMat2');const f=shader.fragmentShader.replace(/\bpatch\b/g,'terrainPatch');
  shader.fragmentShader=f.replace('sampleTerrain(iw.z,vTerPos.xz,c2,d2,nm2);','if(uDetail>=0.5){sampleTerrain(iw.z,vTerPos.xz,c2,d2,nm2);}else{c2=c1;d2=d1;nm2=nm1;}').replace('normal=perturbTerrain(-vViewPosition,normal,(td.y-.5)*.010*uDetail);','if(uDetail>=0.5)normal=perturbTerrain(-vViewPosition,normal,(td.y-.5)*.010*uDetail);');
 };material.customProgramCacheKey=()=> 'hillview-foundry-pbr-v1';
 return {material,stats:()=>({atlasBytes:atlas.bytes,textureSize:atlas.size,materials:1,textureChannels:3,fieldCells:cache.size,anisotropy:aniso}),setDetail(q){library.uniforms.uDetail.value=q==='low'?.35:q==='high'?1:.65;},dispose(){library.dispose();cache.clear();}};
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
