// Off-map woodland. Keep both the east shore and the playable boundary clear.
// Each section shares a single opaque batch, with a recessed soil profile
// under branching stems and scalloped crowns rather than a vertical curtain.
import * as T from '../vendor/three.mjs';
import {grade,scale,size} from './layout.mjs';
import {finishBatch} from './distant-sites.mjs';

// One metre-scaled, mip-filtered albedo multiplier. Soft clumps survive the
// horizon LOD without adding per-leaf meshes or an alpha overdraw pass.
export function crownDetail(){
 const n=64,bytes=new Uint8Array(n*n*4);
 const mix=(a,b,t)=>a+(b-a)*t;
 function value(x,y,period){return ((Math.imul(x%period,217645177)^Math.imul(y%period,99661339)^0x1534a750)>>>0)%1021/1020;}
 function field(x,y,period){
  const a=x*period/n,b=y*period/n,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  const s=u*u*(3-2*u),t=v*v*(3-2*v);
  return mix(mix(value(i,j,period),value(i+1,j,period),s),mix(value(i,j+1,period),value(i+1,j+1,period),s),t);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,cluster=field(x,y,5)*.52+field(x,y,12)*.31+field(x,y,24)*.17;
  const k=Math.round(98+157*cluster);
  bytes[i]=bytes[i+1]=bytes[i+2]=k;
  // Filter canopy openings along with the colour signal to reduce
  // distant sparkle. Stems and soil sample the opaque neutral texel.
  bytes[i+3]=cluster<.397?0:255;
 }
 // Non-foliage vertices use this neutral texel, with zero UV derivatives.
 bytes[0]=bytes[1]=bytes[2]=bytes[3]=255;
 const map=new T.DataTexture(bytes,n,n);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
export function treeLine(parent){
 const limit=size*scale,map=crownDetail(),mat=new T.MeshStandardMaterial({map,alphaTest:.49,vertexColors:true,side:T.DoubleSide,roughness:1});
 const meshes=[],color=new T.Color();
 let seed=21816;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const [dx,dz] of [[0,-1],[-1,0],[0,1]])for(let tile=-1;tile<=5;tile++){
  const p=[],c=[],ix=[],uv=[];let foliage=false;
  function point(t,d,y,tint,k){
   const x=dx?-d:t,z=dx?t:dz<0?-d:limit+d;
   p.push(x,grade(Math.max(0,x)/scale,Math.max(0,z)/scale)+y,z);
   color.setHex(tint).multiplyScalar(k);c.push(color.r,color.g,color.b);
   uv.push(...(foliage?[(t+.34*d)/5.8,(y+.41*d)/5.8]:[1/128,1/128]));
   return p.length/3-1;
  }
  // Connect successive uneven rings without caps at hidden joins.
  function join(a,b,n){
   for(let j=0;j<n;j++){const k=(j+1)%n;ix.push(a+j,a+k,b+j,b+j,a+k,b+k);}
  }
  const ridge=t=>3.1*Math.sin(t*.043)+1.37*Math.sin(t*.099);
  for(let i=0;i<=20;i++){
   const t=tile*60+i*3,k=point(t,0,-.20,0x473d2f,.65);
   point(t,11,1.9+ridge(t)*.29,0x53653c,.89);
   point(t,37,14.5+ridge(t)*.73,0x4a6037,.79);
   point(t,53,20+ridge(t)*.73,0x556949,.82);
   if(i)for(let j=k;j<k+3;j++)ix.push(j-4,j-3,j,j,j-3,j+1);
  }
  function ring(t,d,y,r,n,tint,k,angle){
   const start=p.length/3;
   for(let j=0;j<n;j++){
    const a=angle+Math.PI*2*j/n,R=r*(.68+random()*.66);
    point(t+R*Math.sin(a),d+R*Math.cos(a),y+r*(random()-.5)*(foliage?.72:.48),tint,k*(.72+random()*.45));
   }
   return start;
  }
  for(let layer=0;layer<2;layer++)for(let i=0;i<10;i++){
   const t=tile*60+i*6+random()*4,d=layer?36+random()*10:9+random()*7;
   const h=(layer?20:9)+ridge(t)*.73+random()*6.6,w=3.65+random()*2.85;
   const tint=(layer?[0x4a584d,0x3e4e40,0x566650]:[0x405233,0x4e5c32,0x6e7039,0x394e32])[Math.floor(random()*(layer?3:4))];
   const lean=random()*1.6-.8;
   foliage=false;
   const bore=layer?.32:.25;
   join(ring(t,d,0,bore,4,0x423426,.60,0),ring(t+lean,d,h-4,bore*.55,4,0x514031,.86,.1),4);
   // Taper to the branch junction instead of extending a full-width foliage
   // column from the soil. Keep the existing placement and upper height.
   foliage=true;
   const a=ring(t+lean,d,h-(layer?8.0:5.7),w*(layer?.35:.43),8,tint,.48,.04);
   const b=ring(t+lean*.7,d,h-3.35,w,8,tint,.89,.27);
   const e=ring(t-lean*.25,d,h-(layer?1.7:1.0),w*(layer?.78:.58),8,tint,1.18,.03);
   join(a,b,8);join(b,e,8);
   const variation=random(),side=i%2?1:-1;
   function crownRim(t0,d0,y,r,n,theta,k,ripple){
    const start=p.length/3;
    for(let j=0;j<n;j++){
     const angle=theta+Math.PI*2*j/n;
     const bulge=1+.21*Math.sin(3*angle+i)+.13*Math.cos(5*angle+layer);
     point(t0+r*bulge*Math.sin(angle),d0+r*bulge*Math.cos(angle),y+ripple*Math.sin(3*angle+i),tint,k*(.97+.08*Math.cos(angle)));
    }
    return start;
   }
   if(layer){
    // A scalloped, connected crest instead of detached top triangles.
    const crest=crownRim(t-lean*.56,d-.14,h+.12+variation*.35,w*(.36+.12*variation),8,.22,1.27,1.03);
    join(e,crest,8);
    const top=point(t-lean*.48,d-.20,h+.66+variation*.35,tint,1.34);
    for(let j=0;j<8;j++)ix.push(crest+j,crest+(j+1)%8,top);
    // Keep subsequent tree offsets byte-stable with the original seeded
    // budget: the old rear shoulder consumed these six ring samples.
    for(let j=0;j<18;j++)random();
   }else{
    const top=point(t-lean*.42,d-.12,h+.23+variation*.36,tint,1.24);
    for(let j=0;j<8;j++)ix.push(e+j,e+(j+1)%8,top);
    const offset=w*.51*side;
    const branch=ring(t+offset,d-.56,h-3.05,w*.56,6,tint,.88,.12);
    const shoulder=crownRim(t+offset*.94,d-.70,h-1.43,w*.37,6,.34,1.06,.17);
    join(branch,shoulder,6);
    const cap=point(t+offset*.90,d-.75,h-1.02,tint,1.14);
    for(let j=0;j<6;j++)ix.push(shoulder+j,shoulder+(j+1)%6,cap);
   }
  }
  const mesh=finishBatch('Distant woodland edge',p,c,ix,mat);mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.receiveShadow=false;parent.add(mesh);meshes.push(mesh);
 }
 let disposed=false;
 return {dispose(){if(disposed)return;disposed=true;for(const m of meshes){m.removeFromParent();m.geometry.dispose();}map.dispose();mat.dispose();}};
}
