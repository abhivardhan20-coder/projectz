// Render-only exterior LOD, one colour batch per parcel. The stream is the
// only authority for residency, interactive geometry, floors and collisions.
import * as T from '../vendor/three.mjs';
import {sites,scale,grade} from './layout.mjs';
import {UTILITY_SITE_PLAN} from './utility-hillview.mjs';

// Surveyed local shell dimensions and lot-centering offsets in metres.
// Parcel centers, entry bearings, grades and storeys always come from layout.
const house={
 H01:[14,.07,0xc7c0ac,0x424442],H02:[14,.07,0xdad6c8,0x3f4144],
 H03:[14,-.70,0x9eaeb3,0x34373c],H04:[16,-.07,0xd1c4ac,0x504943],
 H05:[14,.93,0xb7b9b4,0x383b3e],H06:[16,.70,0xa8ad96,0x41463d]
};
const yaw={S:Math.PI,N:0,E:-Math.PI/2,W:Math.PI/2};
const glass=0x3e5158,ivory=0xbeb7a6,rim=0x696a64;
export function finishBatch(name,positions,colors,indices,material){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 const mesh=new T.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;
 return mesh;
}
export function masonryBatch(){
 const positions=[],colors=[],indices=[],color=new T.Color();
 function face(tint,...points){
  const i=positions.length/3;
  color.setHex(tint);
  for(const p of points){positions.push(...p);colors.push(color.r,color.g,color.b);}
  indices.push(i,i+1,i+2);if(points.length===4)indices.push(i,i+2,i+3);
 }
 function block(x,y,z,w,h,d,tint){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,f=y+h;
  face(tint,[a,y,c],[a,f,c],[b,f,c],[b,y,c]);
  face(tint,[a,y,e],[b,y,e],[b,f,e],[a,f,e]);
  face(tint,[a,f,c],[a,f,e],[b,f,e],[b,f,c]);
  face(tint,[a,y,c],[a,y,e],[a,f,e],[a,f,c]);
  face(tint,[b,y,c],[b,f,c],[b,f,e],[b,y,e]);
  face(tint,[a,y,c],[b,y,c],[b,y,e],[a,y,e]);
 }
 function roof(w,h,d,rise,tint,end,hip=0){
  const a=w/2,b=d/2,r=h+rise;
  face(tint,[-a,h,-b],[-a+hip,r,0],[a-hip,r,0],[a,h,-b]);
  face(tint,[-a,h,b],[a,h,b],[a-hip,r,0],[-a+hip,r,0]);
  face(end,[-a,h,-b],[-a,h,b],[-a+hip,r,0]);
  face(end,[a,h,-b],[a-hip,r,0],[a,h,b]);
 }
 return {block,roof,face,mesh:(name,mat)=>finishBatch(name,positions,colors,indices,mat)};
}
function exterior(s,mat){
 const b=masonryBatch(),{block,roof}=b,n=s.storeys;
 // Shallow window reveals and returns remain in the parcel batch.
 // A darker opening, overhanging lintel and a pale sill survive at distance.
 function windowBay(x,y,z,w,h,side){
  const edge=z+side*.079;
  block(x,y,z,w,h,.13,glass);
  block(x,y-.065,edge,w+.21,.072,.19,ivory);
  block(x,y+h,edge,w+.17,.083,.16,0x615a4f);
  block(x,y,edge,.062,h,.054,rim);
  block(x,y+h*.65,edge,w,.052,.06,ivory);
  for(const sign of [-1,1])block(x+sign*(w/2+.035),y,edge,.072,h,.12,ivory);
 }
 let dz=0;
 if(s.family==='house'){
  const [w,offset,paint,tile]=house[s.variant],h=n*2.8+.30;
  dz=s.district==='G'?-.70:offset;
  block(0,-.12,0,w,h+.12,10,paint);
  block(0,0,0,w+.07,.53,10.07,0x775041);
  roof(w+1.2,h,11.2,2.21,tile,s.variant==='H05'?tile:paint,s.variant==='H05'?4:0);
  for(const side of [-1,1]){
   block(0,h-.16,side*5.06,w+.22,.14,.18,ivory);
   for(let f=0;f<n;f++)for(const x of [-w*.27,w*.27]){
    if(s.variant==='H04'&&x>0&&side<0)continue;
    windowBay(x,1.13+f*2.8,side*5.02,2,.99,side);
   }
   for(const z of [-2.6,2.6]){
    block(side*(w/2+.02),1.13,z,.07,1.14,1.4,glass);
    block(side*(w/2+.08),1.04,z,.19,.094,1.61,ivory);
    block(side*(w/2+.06),1.13,z,.08,1.14,.073,ivory);
   }
   block(side*(w/2-.17),.08,-5.09,.108,h-.15,.117,rim);
   block(0,h-.04,side*5.53,w+1.19,.122,.128,rim);
  }
  block(0,.3,-5.035,1,2.13,.1,0x5e4234);
  if(s.variant==='H04'||s.variant==='H06')block(w/2-2,.08,-5.04,3.1,2.35,.12,0xb9b7ab);
 }else if(s.family==='apartment'){
  const h=3*n+.38;block(0,-.15,0,31.7,h+.15,15.7,0xb3a899);
  block(0,h,0,32.4,.41,16.3,rim);
  for(const side of [-1,1]){
   for(let i=0;i<n;i++){
    for(const x of [-13,-9,-5,5,9,13]){
     // Keep all panes on one material. The centre piers break up long runs.
     block(x,i*3+1.03,side*7.88,1.83,1.46,.13,glass);
     // The soffit and rebated header read at street distance.
     block(x,i*3+2.49,side*7.99,2.06,.109,.318,0x66594d);
     block(x,i*3+.93,side*7.97,2.05,.1,.24,ivory);
     block(x,i*3+1.03,side*7.971,.084,1.46,.084,ivory);
    }
    block(0,i*3+.18,side*7.935,31.8,.16,.17,0x8e7f6e);
    for(const z of [-4.5,4.5]){
     block(side*15.89,i*3+.89,z,.12,1.58,2.15,glass);
     block(side*16.68,i*3+.21,z,1.73,.21,4,ivory);
     block(side*17.48,i*3+.42,z,.118,.45,4,0x746755);
     block(side*17.48,i*3+1.34,z,.087,.074,4,0x3c403f);
     for(let j=-2;j<=2;j++)block(side*17.48,i*3+.87,z+j*.97,.066,.47,.062,rim);
    }
   }
   block(0,.26,side*7.89,2.8,h-.3,.17,glass);
   for(const x of [-7.07,7.07])block(x,.19,side*7.944,1.8,h-.19,.29,0x805644);
  }
 }else if(s.id==='C01'||s.id==='D01'){
  const market=s.id==='D01',w=market?36:18,d=market?24:9.6,h=market?6.2:3.3;
  dz=market?-1.05:0;
  block(0,-.12,0,w,h+.12,d,ivory);block(0,h,0,w+.27,.23,d+.27,rim);
  block(0,h-.63,-d/2-.44,market?32:4,.29,1.36,market?0x763227:rim);
  for(const x of [-.34,0,.34])windowBay(x*w,.5,-d/2-.03,w*.14,market?2.7:1.8,-1);
  block(0,.015,0,w+.07,.35,d+.08,0x847e73);
  if(!market){block(0,h-.29,-d/2-.11,.18,.57,.15,0x933831);block(0,h-.09,-d/2-.11,.58,.18,.17,0x933831);}
 }else if(s.id==='E01'){
  const {width:w,depth:d,wallHeight:h,pitch}=UTILITY_SITE_PLAN.E01;
  block(0,0,0,w,h,d,rim);roof(w+.4,h,d+.4,pitch,0x484c4f,rim);
  for(const x of [8.4,2.35])block(x,0,-d/2-.05,4.1,2.85,.13,glass);
 }else if(s.id==='F01'){
  const {enclosure:[x,y,z],cabinets}=UTILITY_SITE_PLAN.F01;
  block(x,y,z,2.2,1.8,1.5,rim);
  for(const [u,v,w] of cabinets)block(u,v,w,2,2,1.3,ivory);
  block(6.5,0,10,.22,10,.22,rim);block(6.5,9,10,2,.12,.14,rim);
 }else{
  const {shed:[x,y,z],width,depth}=UTILITY_SITE_PLAN.G01;
  block(x,y,z,width,2.4,depth,0x805b3e);block(x,2.43,z,width+.28,.23,depth+.3,rim);
 }
 const mesh=b.mesh('Distant exterior '+s.id,mat);
 mesh.position.set(s.center[0]*scale,grade(...s.center),s.center[1]*scale+dz);
 mesh.rotation.y=yaw[s.entry];mesh.matrixAutoUpdate=false;mesh.updateMatrix();
 return mesh;
}
export function distantSites(parent){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
 const models=new Map(sites.map(s=>[s.id,exterior(s,mat)]));
 for(const mesh of models.values())parent.add(mesh);
 let previous;
 return {sync(active){
  if(previous===active)return;
  previous=active;
  for(const [id,m] of models)m.visible=!active.some(a=>a.id===id);
 },dispose(){
  for(const m of models.values()){m.removeFromParent();m.geometry.dispose();}
  models.clear();mat.dispose();previous=null;
 }};
}
