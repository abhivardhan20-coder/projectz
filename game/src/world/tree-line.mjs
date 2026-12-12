// Distant, non-traversable woodland margin beyond the surveyed rectangle.
// Leave the estuary open. No change to terrain, world limits or cell queries.
import * as T from '../vendor/three.mjs';
import {grade,scale,size} from './layout.mjs';
import {finishBatch} from './distant-sites.mjs';

export function treeLine(parent){
 const limit=size*scale,mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
 const meshes=[],color=new T.Color();
 let seed=21816;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // Two irregular belts with a closed, undulating canopy. Short sections
 // let the camera frustum reject entire stands before vertex processing.
 for(const [dx,dz] of [[0,-1],[-1,0],[0,1]])for(let tile=-1;tile<=5;tile++){
  const p=[],c=[],ix=[];
  for(let layer=0;layer<2;layer++){
   const distance=layer?41:8;
   for(let i=0;i<=120;i++){
    const t=tile*60+i*.5;
    const x=dx?-distance:t,z=dx?t:dz<0?-distance:limit+distance;
    const base=grade(Math.max(0,x)/scale,Math.max(0,z)/scale);
    const index=p.length/3;
    const hill=Math.sin(t*.043+layer)*3.8+Math.sin(t*.099-layer)*1.5;
    const crown=(layer?23:11)+hill+1.18*Math.sin(t*.67)+.58*Math.sin(t*1.19);
    const tone=layer?0x4c5e50:0x445331;
    for(let j=0;j<4;j++){
     const border=i===0||i===120;
     const spread=border?0:random()-.5;
     const d=[-2,-4,0,4][j]+spread*2.7;
     const y=[-12,crown*.53,crown+spread*2.86,crown*.83][j];
     p.push(x+dx*d,base+y,z+dz*d);
     color.setHex(tone).multiplyScalar([.37,.61,1.15,.84][j]*(1+spread*.62));
     c.push(color.r,color.g,color.b);
     if(i&&j){const k=index+j;ix.push(k-5,k-1,k,k-5,k,k-4);}
    }
   }
  }
  const mesh=finishBatch('Distant woodland edge',p,c,ix,mat);mesh.receiveShadow=false;parent.add(mesh);meshes.push(mesh);
 }
 return {dispose(){for(const m of meshes){m.removeFromParent();m.geometry.dispose();}mat.dispose();}};
}
