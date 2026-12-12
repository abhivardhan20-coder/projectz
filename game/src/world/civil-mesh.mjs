import {acceleration} from '../wasm/runtime.mjs';
/* Deterministic civil surface mesh. All public positions here are physical metres. */
import {size,scale,chunkSize,sites,roads} from './layout.mjs';
import {foundryRelief,foundryFieldAt,terrainTypeFor,fieldTraversal,terrainRegions} from './terrain-regions.mjs';
export const WORLD_METRES=size*scale, CELL_METRES=chunkSize*scale;
export const MATERIALS=Object.freeze(['grass','woodland','asphalt','verge','sidewalk','shore','estuary-bed']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>v*v*(3-2*v);
const baseGrade=x=>clamp(8*(1-x/(92*scale)),0,8);
const plots=sites.map(s=>({bounds:s.bounds.map(n=>n*scale),h:baseGrade(s.center[0]*scale)}));
const sections=roads.map(r=>({vertical:r.from[0]===r.to[0],x0:Math.min(r.from[0],r.to[0])*scale,x1:Math.max(r.from[0],r.to[0])*scale,z0:Math.min(r.from[1],r.to[1])*scale,z1:Math.max(r.from[1],r.to[1])*scale,a:r.asphalt/2,v:r.asphalt/2+r.verge,w:r.total/2}));
// Keep candidates in authored order: overlapping pads can return early and their blend is order-sensitive.
const PLOT_FADE=6, BIN_METRES=15, BIN_SIDE=Math.floor(WORLD_METRES/BIN_METRES)+1;
function indexBounds(items,getBounds){
  const bins=Array.from({length:BIN_SIDE*BIN_SIDE},()=>[]);
  for(const item of items){
    const [x0,z0,x1,z1]=getBounds(item);
    const c0=Math.max(0,Math.floor(x0/BIN_METRES)),c1=Math.min(BIN_SIDE-1,Math.floor(x1/BIN_METRES));
    const r0=Math.max(0,Math.floor(z0/BIN_METRES)),r1=Math.min(BIN_SIDE-1,Math.floor(z1/BIN_METRES));
    for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++)bins[row*BIN_SIDE+col].push(item);
  }
  return (x,z)=>x>=0&&x<=WORLD_METRES&&z>=0&&z<=WORLD_METRES
    ?bins[Math.floor(z/BIN_METRES)*BIN_SIDE+Math.floor(x/BIN_METRES)]:items;
}
const plotsNear=indexBounds(plots,({bounds:[x0,z0,x1,z1]})=>
  [x0-PLOT_FADE,z0-PLOT_FADE,x1+PLOT_FADE,z1+PLOT_FADE]);
// Bounds only reject impossible sections. The existing classifier still decides edges and intersections.
const sectionsNear=indexBounds(sections,r=>r.vertical
  ?[r.x0-r.w,r.z0,r.x0+r.w,r.z1]:[r.x0,r.z0-r.w,r.x1,r.z0+r.w]);
export const shorelineAt=z=>275.5+2.2*Math.sin(z/25)+1.7*Math.sin(z/10.7+.4);
function baseHeightAt(x,z){
  const base=baseGrade(x);let sum=base,weights=1;
  for(const {bounds:[x0,z0,x1,z1],h} of plotsNear(x,z)){
    const d=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
    if(d===0)return h;
    if(d<PLOT_FADE){const q=smooth(1-d/PLOT_FADE),w=q/Math.max(1-q,1e-12);sum+=h*w;weights+=w;}
  }
  const land=sum/weights;
  const shore=shorelineAt(z),water=clamp((x-shore)/12,0,1);
  return land*(1-smooth(water))-2.8*smooth(water);
}
export function surfaceAt(x,z){
  let road=-1;
  for(const r of sectionsNear(x,z)){
    if(r.vertical?(z<r.z0||z>r.z1):(x<r.x0||x>r.x1))continue;
    const d=r.vertical?Math.abs(x-r.x0):Math.abs(z-r.z0);
    const tier=d<r.a?2:d<r.v?3:d<r.w?4:-1;
    if(tier>=0&&(road<0||tier<road))road=tier;
  }
  if(road>=0)return MATERIALS[road];
  const shore=shorelineAt(z);
  return x>=shore?'estuary-bed':x>=shore-3?'shore':x<10*scale?'woodland':'grass';
}
// Global cut positions are shared by all chunks, including intersection boundaries.
function cuts(axis){
  const set=new Set();const add=v=>{if(v>=0&&v<=WORLD_METRES)set.add(Math.round(v*1e6)/1e6);};
  for(let i=0;i<=size;i++)add(i*scale);
  for(const p of plots){const a=axis==='x'?0:1;for(const n of [p.bounds[a],p.bounds[a+2]]){add(n);add(n-6);add(n+6);}}
  for(const r of sections){
    const cross=r.vertical?(axis==='x'):(axis==='z');
    const lo=axis==='x'?r.x0:r.z0,hi=axis==='x'?r.x1:r.z1;
    add(lo);add(hi);
    if(cross)for(const d of [r.a,r.v,r.w]){add(lo-d);add(lo+d);}
  }
  for(const r of terrainRegions.filter(r=>['ditch','drainage'].includes(r.type))){const a=axis==='x'?0:1,b=r.bounds;for(const n of [b[a],(b[a]+b[a+2])/2,b[a+2]])add(n);}
  return [...set].sort((a,b)=>a-b);
}
const X=cuts('x'),Z=cuts('z'),heights=new Float64Array(X.length*Z.length),valid=new Uint8Array(heights.length);
const bracket=(a,v)=>{let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m]<=v)l=m;else r=m;}return l;};
function node(i,j){const k=j*X.length+i;if(!valid[k]){const x=X[i],z=Z[j];heights[k]=baseHeightAt(x,z)+foundryRelief(x,z,surfaceAt(x,z));valid[k]=1;}return heights[k];}
// The exact triangulated heightfield drives terrain, physics, road bases and water.
export function heightAt(x,z){
 x=clamp(x,0,WORLD_METRES);z=clamp(z,0,WORLD_METRES);const i=bracket(X,x),j=bracket(Z,z),u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]);
 const a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
export const meshHeightAt=heightAt;
export function normalAt(x,z){const h=.03,dx=(heightAt(x+h,z)-heightAt(x-h,z))/(2*h),dz=(heightAt(x,z+h)-heightAt(x,z-h))/(2*h),n=Math.hypot(dx,1,dz);return [-dx/n,1/n,-dz/n];}
export function terrainTypeAt(x,z){return terrainTypeFor(x,z,surfaceAt(x,z));}
export function terrainFieldAt(x,z,visual){return foundryFieldAt(x,z,surfaceAt(x,z),visual);}
export function terrainSampleAt(x,z,{water=null,roads=null}={}){
 const normal=normalAt(x,z),slope=Math.acos(clamp(normal[1],-1,1))*180/Math.PI,field=terrainFieldAt(x,z),wet=water?.sample?.(x,z),waterDepth=wet?.wet?Math.max(0,wet.depth):0,paved=roads?.heightAt(x,z);
 return {terrainType:terrainTypeAt(x,z),height:Number.isFinite(paved)?Math.max(heightAt(x,z),paved):heightAt(x,z),normal,...fieldTraversal(field,slope,waterDepth),vegetation:field.veg};
}
export function terrainAllowsVegetation(x,z){const surface=surfaceAt(x,z),type=terrainTypeAt(x,z);return ['grass','woodland','verge'].includes(surface)&&!['parking','sidewalk','road','gravel','mud','ditch','drainage','dirt'].includes(type);}
// Transfer a small window of the authoritative lattice. Include the next
// cut at an exact boundary to preserve heightAt's right-hand tie breaking.
function terrainBatch(op,xs,zs,consume){
 const r=op===3?.03:0;
 const window=(axis,t)=>{
  const start=bracket(axis,Math.max(0,t[0]-r));
  const end=bracket(axis,Math.min(WORLD_METRES,t.at(-1)+r))+2;
  return [start,end-start];
 };
 const [i,w]=window(X,xs),[j,h]=window(Z,zs);
 const len=4+w+h+w*h+xs.length+zs.length;
 return acceleration.batch(op,len,xs.length*zs.length*(op===3?3:1),data=>{
  data.set([w,h,xs.length,zs.length]);let k=4;
  for(let a=0;a<w;a++)data[k++]=X[i+a];
  for(let b=0;b<h;b++)data[k++]=Z[j+b];
  for(let b=0;b<h;b++)for(let a=0;a<w;a++)data[k++]=node(i+a,j+b);
  data.set(xs,k);data.set(zs,k+xs.length);
 },consume);
}
export function terrainHeightfield(i,j,resolution=32){
 if(!Number.isInteger(resolution)||resolution<1||resolution>256||!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=size/chunkSize||j>=size/chunkSize)throw Error('Invalid terrain heightfield');
 const origin=[i*CELL_METRES,j*CELL_METRES],spacing=CELL_METRES/resolution,values=new Float32Array((resolution+1)**2);
 let filled=false;
 if(acceleration.enabled(4)){
  const axis=start=>Float64Array.from({length:resolution+1},(_,k)=>start+k*spacing);
  filled=terrainBatch(4,axis(origin[0]),axis(origin[1]),(data,k)=>{
   values.set(data.subarray(k,k+values.length));return true;
  });
 }
 if(!filled)for(let z=0;z<=resolution;z++)for(let x=0;x<=resolution;x++)values[z*(resolution+1)+x]=heightAt(origin[0]+x*spacing,origin[1]+z*spacing);
 return {origin,spacing,resolution,values};
}
export function makeCivilChunk(i,j){
  const count=size/chunkSize;if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=count||j>=count)throw Error('Invalid civil chunk');
  const x0=i*CELL_METRES,z0=j*CELL_METRES,x1=x0+CELL_METRES,z1=z0+CELL_METRES;
  const xs=X.filter(x=>x>=x0&&x<=x1),zs=Z.filter(z=>z>=z0&&z<=z1),w=xs.length;
  const position=new Float32Array(w*zs.length*3),normal=new Float32Array(position.length),uv=new Float32Array(w*zs.length*2);
  const filled=acceleration.enabled(3)&&terrainBatch(3,xs,zs,(data,offset)=>{
   for(let j=0;j<zs.length;j++)for(let i=0;i<w;i++){
    const k=j*w+i,x=xs[i],z=zs[j],p=offset+k*3;
    const dx=data[p+1],dz=data[p+2],n=Math.hypot(dx,1,dz);
    position.set([x,data[p],z],k*3);normal.set([-dx/n,1/n,-dz/n],k*3);uv.set([x/4,z/4],k*2);
   }
   return true;
  });
  if(!filled)for(let j=0;j<zs.length;j++)for(let i=0;i<w;i++){const k=j*w+i,x=xs[i],z=zs[j];position.set([x,heightAt(x,z),z],k*3);normal.set(normalAt(x,z),k*3);uv.set([x/4,z/4],k*2);}
  const batches=MATERIALS.map(()=>[]);
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){
    const a=j*w+i,b=a+1,c=a+w,d=c+1,mat=MATERIALS.indexOf(surfaceAt((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2));
    batches[mat].push(a,c,b,b,c,d);
  }
  const index=new Uint32Array(batches.reduce((n,b)=>n+b.length,0)),groups=[];let cursor=0;
  for(let mat=0;mat<batches.length;mat++){const b=batches[mat];if(!b.length)continue;index.set(b,cursor);groups.push({start:cursor,count:b.length,materialIndex:mat});cursor+=b.length;}
  return {id:`${i}:${j}`,bounds:[x0,z0,x1,z1],position,normal,uv,index,groups,columns:xs.length,rows:zs.length};
}
export function createCivilGeometry(T,i,j){const d=makeCivilChunk(i,j),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.position,3));g.setAttribute('normal',new T.BufferAttribute(d.normal,3));g.setAttribute('uv',new T.BufferAttribute(d.uv,2));g.setIndex(new T.BufferAttribute(d.index,1));for(const v of d.groups)g.addGroup(v.start,v.count,v.materialIndex);g.computeBoundingBox();g.computeBoundingSphere();return g;}
