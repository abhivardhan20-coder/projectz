// Off-map woodland. Keep both the east shore and the playable boundary clear.
// Each section shares a single opaque batch, with a recessed soil profile
// under branching stems and scalloped crowns rather than a vertical curtain.
import * as T from '../vendor/three.mjs';
import {grade,scale,size} from './layout.mjs';
import {finishBatch} from './distant-sites.mjs';

export function treeLine(parent){
 const limit=size*scale,mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
 const meshes=[],color=new T.Color();
 let seed=21816;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const [dx,dz] of [[0,-1],[-1,0],[0,1]])for(let tile=-1;tile<=5;tile++){
  const p=[],c=[],ix=[];
  function point(t,d,y,tint,k){
   const x=dx?-d:t,z=dx?t:dz<0?-d:limit+d;
   p.push(x,grade(Math.max(0,x)/scale,Math.max(0,z)/scale)+y,z);
   color.setHex(tint).multiplyScalar(k);c.push(color.r,color.g,color.b);
   return p.length/3-1;
  }
  // Connect successive uneven rings without caps at hidden joins.
  function join(a,b,n){
   for(let j=0;j<n;j++){const k=(j+1)%n;ix.push(a+j,a+k,b+j,b+j,a+k,b+k);}
  }
  const ridge=t=>3.1*Math.sin(t*.043)+1.37*Math.sin(t*.099);
  for(let i=0;i<=20;i++){
   const t=tile*60+i*3,k=point(t,0,-.20,0x473d2f,.65);
   point(t,11,1.9+ridge(t)*.29,0x39462c,.76);
   point(t,37,14.5+ridge(t)*.73,0x364831,.68);
   point(t,53,20+ridge(t)*.73,0x43523e,.81);
   if(i)for(let j=k;j<k+3;j++)ix.push(j-4,j-3,j,j,j-3,j+1);
  }
  function ring(t,d,y,r,n,tint,k,angle){
   const start=p.length/3;
   for(let j=0;j<n;j++){
    const a=angle+Math.PI*2*j/n,R=r*(.77+random()*.48);
    point(t+R*Math.sin(a),d+R*Math.cos(a),y+r*(random()-.5)*.48,tint,k*(.72+random()*.45));
   }
   return start;
  }
  for(let layer=0;layer<2;layer++)for(let i=0;i<10;i++){
   const t=tile*60+i*6+random()*4,d=layer?36+random()*10:9+random()*7;
   const h=(layer?21:10)+ridge(t)*.73+random()*5,w=3.2+random()*2.5;
   const tint=(layer?[0x4a584d,0x3e4e40,0x566650]:[0x405233,0x4e5c32,0x6e7039,0x394e32])[Math.floor(random()*(layer?3:4))];
   const lean=random()*1.6-.8;
   join(ring(t,d,layer?7:0,layer?w*.93:.3,4,layer?tint:0x423426,.65,0),ring(t+lean,d,h-3,layer?w*.65:.12,4,layer?tint:0x514031,.9,.1),4);
   const a=ring(t+lean,d,layer?9:h-6,w*(layer?.89:.52),8,tint,.39,.04);
   const b=ring(t+lean,d,h-3,w,8,tint,.72,.27);
   const e=ring(t,d,h-.6,w*.66,8,tint,1.18,.03);
   join(a,b,8);join(b,e,8);
   const tip=point(t+lean*2,d,h+random()*1.5,tint,1.31);
   for(let j=0;j<8;j++)ix.push(e+j,e+(j+1)%8,tip);
   // A second, uneven whorl gives each silhouette a distinct shoulder.
   const side=i%2?1:-1,offset=w*.68*side;
   const lobe=ring(t+offset,d-1.5,h-3.2,w*.61,6,tint,.89,.12);
   const peak=point(t+offset,d-1.8,h+.7,tint,1.12);
   for(let j=0;j<6;j++)ix.push(lobe+j,lobe+(j+1)%6,peak);
  }
  const mesh=finishBatch('Distant woodland edge',p,c,ix,mat);mesh.receiveShadow=false;parent.add(mesh);meshes.push(mesh);
 }
 return {dispose(){for(const m of meshes){m.removeFromParent();m.geometry.dispose();}mat.dispose();}};
}
