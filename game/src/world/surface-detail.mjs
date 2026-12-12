/* Shared, deterministic surface textures and distant civil terrain. No external image or model requests. */
import * as T from '../vendor/three.mjs';
import {MATERIALS,makeCivilChunk,heightAt} from './civil-mesh.mjs';
import {roads,scale,roadNodes} from './layout.mjs';
const spec={grass:[[108,126,75],33,9],woodland:[[77,94,55],33,12],asphalt:[[63,66,65],12,4],verge:[[116,123,79],24,7],sidewalk:[[157,151,136],10,4],shore:[[142,125,98],21,8],'estuary-bed':[[83,98,92],16,7],soil:[[108,82,56],43,14],clinicFloor:[[180,181,172],13,5],clinicCeiling:[[216,219,212],5,2]};
const hash=(x,y,seed=0)=>{let a=Math.imul(x+seed*173,374761393)+Math.imul(y+seed*31,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;};
// PZ_REF_004 / 012 / 025: periodic, coverage-smoothed panel joints, subtle slab variation.
function surfacePanelDetail(name,x,y,n,hash){
 const panels=name==='sidewalk'?[2,4,1.25,15,5]:name==='clinicFloor'?[1,1,.65,10,3]:name==='clinicCeiling'?[1,1,.8,20,2]:null;
 if(!panels)return 0;
 const [nx,ny,width,depth,variation]=panels;
 const wrap=(v,m)=>((v%m)+m)%m;
 const px=wrap(x+.5,n)/n*nx,py=wrap(y+.5,n)/n*ny;
 const u=px-Math.floor(px),w=py-Math.floor(py);
 const distance=Math.min(Math.min(u,1-u)*128/nx,Math.min(w,1-w)*128/ny);
 const aa=Math.max(1.2,128/n);
 const t=Math.max(0,Math.min(1,(distance-width*.5)/aa));
 const grout=1-t*t*(3-2*t);
 const panel=(hash(Math.floor(px),Math.floor(py),43)-.5)*variation*2;
 const edgeWear=name==='sidewalk'?(hash(wrap(Math.floor((x+.5)*128/n),128),wrap(Math.floor((y+.5)*128/n),128),61)-.5)*4*grout:0;
 return panel*(1-grout)-depth*grout+edgeWear;
}
export function makeSurfaceTexture(name,n=128){
 const [base,grain,macro]=spec[name],data=new Uint8Array(n*n*4);
 function smoothNoise(x,y,s){const x0=Math.floor(x/s),y0=Math.floor(y/s),u=x/s-x0,v=y/s-y0,m=n/s;
 const h=(i,j)=>hash((i+m)%m,(j+m)%m,5),a=h(x0,y0)*(1-u)+h(x0+1,y0)*u,b=h(x0,y0+1)*(1-u)+h(x0+1,y0+1)*u;return a*(1-v)+b*v;}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const fine=(hash(x,y,3)-.5)*grain,variation=(smoothNoise(x,y,16)-.5)*macro*3+(smoothNoise(x,y,4)-.5)*macro*1.7;
  const turf=name==='grass'||name==='woodland'||name==='verge',blade=turf?(hash(Math.floor(x/2),y,17)>.83?9:-2):0;
  const joint=surfacePanelDetail(name,x,y,n,hash);
  const p=(y*n+x)*4;for(let k=0;k<3;k++)data[p+k]=Math.max(0,Math.min(255,base[k]+fine+variation+joint+blade*(k===1?1.2:k===0?.9:.4)));data[p+3]=255;
 }
 const texture=new T.DataTexture(data,n,n,T.RGBAFormat);texture.name='Hillview:'+name;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
export function createGroundMaterials(){
 const materials=MATERIALS.map(name=>new T.MeshStandardMaterial({name,map:makeSurfaceTexture(name),color:0xffffff,roughness:name==='asphalt'?.87:.98}));
 return {materials,dispose(){for(const m of materials){m.map.dispose();m.dispose();}}};
}
// The far terrain exactly follows the canonical 100 cells, behind streamed terrain by 7cm.
// It removes the blank sky at the edge of active chunks with seven material groups.
export function createFarGround(materials){
 const p=[],n=[],uv=[],batches=MATERIALS.map(()=>[]);
 for(let j=0;j<10;j++)for(let i=0;i<10;i++){const d=makeCivilChunk(i,j),offset=p.length/3;
  for(let k=0;k<d.position.length;k+=3)p.push(d.position[k],d.position[k+1]-.07,d.position[k+2]);
  for(const a of d.normal)n.push(a);for(const a of d.uv)uv.push(a);
  for(const group of d.groups)for(let k=group.start;k<group.start+group.count;k++)batches[group.materialIndex].push(d.index[k]+offset);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(batches.flat());let start=0;for(let i=0;i<batches.length;i++){g.addGroup(start,batches[i].length,i);start+=batches[i].length;}g.computeBoundingSphere();const mesh=new T.Mesh(g,materials);mesh.name='Continuous distant terrain';mesh.receiveShadow=true;return mesh;
}
const nodes=Object.values(roadNodes).map(a=>a.map(v=>v*scale));
export function markingPlan(cell){
 const [i,j]=cell.split(':').map(Number),x0=i*30,z0=j*30,x1=x0+30,z1=z0+30,out=[];
 function add(a,b,w,type){const horizontal=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1]),v=horizontal?a[1]:a[0];if(v<(horizontal?z0:x0)||v>=(horizontal?z1:x1))return;let lo=Math.max(horizontal?Math.min(a[0],b[0]):Math.min(a[1],b[1]),horizontal?x0:z0),hi=Math.min(horizontal?Math.max(a[0],b[0]):Math.max(a[1],b[1]),horizontal?x1:z1);if(hi-lo<.02)return;out.push({a:horizontal?[lo,v]:[v,lo],b:horizontal?[hi,v]:[v,hi],w,type});}
 for(const r of roads){const a=r.from.map(v=>v*scale),b=r.to.map(v=>v*scale),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,point=(t,side)=>[a[0]+t*ux-uz*side,a[1]+t*uz+ux*side];
  const gap=6.9;for(let t=gap;t<l-gap;t+=6){for(const side of [-.10,.10])add(point(t,side),point(Math.min(t+3,l-gap),side),.09,'yellow');}
  for(const side of [-3.05,3.05])if(l>2*gap)add(point(gap,side),point(l-gap,side),.08,'white');
  for(const side of [-1,1]){const t=side<0?gap:l-gap;if(l<2*gap+1)continue;const x=point(t,0);if(nodes.some(n=>Math.hypot(x[0]-n[0],x[1]-n[1])<8)){add(point(t,-2.95),point(t,-.25),.23,'white');add(point(t,.25),point(t,2.95),.23,'white');}}
 }
 return out;
}
export function createMarkingLayer(cell,materials){
 const g=new T.Group();g.name='Worn lane and stop markings';
 const rows=markingPlan(cell);for(const key of ['yellow','white']){
  const p=[],idx=[];for(const r of rows.filter(r=>r.type===key)){const [x,z]=r.a,dx=r.b[0]-x,dz=r.b[1]-z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,steps=Math.max(1,Math.ceil(l/.7));for(let s=0;s<steps;s++){
   const start=s/steps*l,end=(s+1)/steps*l,k=p.length/3;for(const [t,v] of [[start,-1],[start,1],[end,-1],[end,1]]){const xx=x+ux*t-uz*r.w/2*v,zz=z+uz*t+ux*r.w/2*v;p.push(xx,heightAt(xx,zz)+.045,zz);}idx.push(k,k+2,k+1,k+1,k+2,k+3);
  }}
  if(!p.length)continue;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new T.Mesh(geo,materials[key]);g.add(mesh);
 }return g;
}
