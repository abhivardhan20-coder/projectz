import * as T from '../vendor/three.mjs';
import {heightAt,terrainAllowsVegetation,terrainTypeAt} from './civil-mesh.mjs';
import {scale,chunkSize} from './layout.mjs';
import {finishBatch} from './distant-sites.mjs';

// One rooted, flexible batch per resident edge cell. Short pinnae follow
// each curving fern stem. Wet banks use tapering sedge leaves instead.
export function undergrowth(tile){
 const [col,row]=tile.id.split(':').map(Number),wet=col===9;
 if(col!==0&&!wet)return null;
 let seed=1981+col*779+row*11;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const p=[],ix=[],c=[],span=scale*chunkSize;
 function vertex(x,y,z,v){
  p.push(x,y,z);c.push(v*.59,v,v*.29);return p.length/3-1;
 }
 for(let j=0;j<(wet?15:7);j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),h=.38+.37*rand(),l=wet?.12+.24*rand():.31+.23*rand();
  let previous;
  for(let k=0;k<=5;k++){
   const t=k/5,r=l*(.37*t+.63*t*t),x=dx*r,z=dz*r,y=h*(wet?t*(1.2-.20*t):t*(1.44-1.08*t));
   const w=(wet?.013:.006)*(1-.94*t),tone=.21+.69*t;
   const v=vertex(x-w*dz,y,z+w*dx,tone);vertex(x+w*dz,y,z-w*dx,tone*.87);
   if(k){
    ix.push(previous,v,previous+1,previous+1,v,v+1);
    if(!wet&&k<5)for(const s of [-1,1]){
     const a=(1-t*.7)*s*.12;
     const u=vertex(x-a*dz+dx*.06,y+.04,z+a*dx+dz*.06,tone);
     ix.push(v,u,vertex(x+dx*.049,y+.005,z+dz*.049,tone*.8));
    }
   }
   previous=v;
  }
 }
 const wind={value:new T.Vector3()},mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88});
 mat.onBeforeCompile=s=>{
  s.uniforms.pzBreeze=wind;s.vertexShader='uniform vec3 pzBreeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float t=pzBreeze.z+dot(instanceMatrix[3].xz,vec2(.4,.18));
   transformed.xz+=position.y*position.y*(.36+.64*sin(t))*vec2(dot(instanceMatrix[0].xz,pzBreeze.xy),dot(instanceMatrix[2].xz,pzBreeze.xy));
  `);
 };
 const g=finishBatch('Edge plant',p,c,ix,mat).geometry;
 const matrices=[],d=new T.Object3D(),a=new T.Color(),colors=[];
 for(let j=0;j<65;j++){
  const x=col*span+.6+rand()*(wet?9:span-1.2),z=row*span+.5+rand()*(span-1);
  for(let k=0;k<5;k++){
   const u=x+rand()*2-1,v=z+rand()*2-1;
   if(u<col*span+.45||u>(col+1)*span-.45||v<row*span+.4||v>(row+1)*span-.4)continue;
   const y=heightAt(u,v);
   if(wet?(y<-.035||y>.38||/outlet|drainage|ditch/.test(terrainTypeAt(u,v))):!terrainAllowsVegetation(u,v))continue;
   d.position.set(u,y-.021,v);const yaw=rand()*6.28,height=.58+rand()*.78;
   const patch=.5+.5*Math.sin(u*1.7+Math.sin(v*.92)*3.9);
   d.rotation.set(.15*Math.cos(v),yaw,.11*Math.sin(u+v));
   d.scale.set(height*(.8+.42*patch),height*(.66+.5*patch),height*(1.22-.41*patch));d.updateMatrix();
   matrices.push(d.matrix.clone());colors.push(a.setHex(wet?(patch>.76?0xc6a365:0xb1b67a):(patch>.83?0xc2a266:0x97b875)).multiplyScalar(.43+rand()*.68).clone());
  }
 }
 const mesh=new T.InstancedMesh(g,mat,matrices.length);
 for(let i=0;i<matrices.length;i++){mesh.setMatrixAt(i,matrices[i]);mesh.setColorAt(i,colors[i]);}
 mesh.name=wet?'Estuary sedges':'Woodland fronds';mesh.receiveShadow=true;mesh.computeBoundingSphere();tile.group.add(mesh);
 return {tick(env,time){
  const [x,z]=Array.isArray(env?.wind)?env.wind:[0,0];wind.value.set(x*.044,z*.044,time*2.15);
  mat.roughness=.88-.24*(env?.wetness??0);
  const eye=env?.camera?.position;
  const near=eye&&Math.hypot(eye.x-(col+.5)*span,eye.z-(row+.5)*span)<25;
  mesh.count=Math.ceil(matrices.length*(near&&env.quality!=='low'?1:.28));
 },dispose(){mesh.removeFromParent();mesh.dispose();g.dispose();mat.dispose();}};
}
