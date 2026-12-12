import * as T from '../vendor/three.mjs';
import {heightAt,terrainAllowsVegetation,terrainTypeAt} from './civil-mesh.mjs';
import {scale,chunkSize} from './layout.mjs';
import {finishBatch} from './distant-sites.mjs';

// One rooted, flexible batch per resident edge cell. Short pinnae follow
// each curving fern stem. Wet banks use tapering sedge leaves instead.
export function undergrowth(tile,trees=[]){
 const [col,row]=tile.id.split(':').map(Number),wet=col===9;
 if(col!==0&&!wet)return null;
 let seed=1981+col*779+row*11;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const p=[],ix=[],c=[],span=scale*chunkSize;
 function vertex(x,y,z,v){
  p.push(x,y,z);c.push(v*.59,v,v*.29);return p.length/3-1;
 }
 const segments=wet?5:4;
 for(let j=0;j<(wet?15:6);j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),h=.38+.37*rand(),l=wet?.12+.24*rand():.31+.23*rand();
  let previous;
  for(let k=0;k<=segments;k++){
   const t=k/segments,r=l*(.37*t+.63*t*t),x=dx*r,z=dz*r,y=h*(wet?t*(1.2-.20*t):t*(1.44-1.08*t));
   const w=(wet?.013:.006)*(1-.94*t),tone=.21+.69*t;
   const v=vertex(x-w*dz,y,z+w*dx,tone);vertex(x+w*dz,y,z-w*dx,tone*.87);
   if(k){
    ix.push(previous,v,previous+1,previous+1,v,v+1);
    if(!wet&&k<segments)for(const s of [-1,1]){
     // A tapered, swept leaflet rather than a tall triangular flag.
     // Two facets share its darker folded edge, without adding a mesh.
     const a=(1-t*.64)*s*(.105+.016*Math.sin(j*2.1+k*.7+s));
     const base=s<0?v+1:v;
     const b=vertex(x-dz*a*.49+dx*.025,y+.012,z+dx*a*.49+dz*.025,tone*.85);
     const u=vertex(x-dz*a+dx*.073,y+.019-.014*t,z+dx*a+dz*.073,tone*.88);
     const c=vertex(x-dz*a*.37+dx*.064,y-.009,z+dx*a*.37+dz*.064,tone*.66);
     ix.push(base,b,u,base,u,c);
    }
   }
   previous=v;
  }
 }
 // Retain the legacy per-cell placement stream after removing one outer frond.
 if(!wet){rand();rand();}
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
 // Additional clumps follow moist pockets and the woodland trail margin.
 // Preserve the seeded fern matrices above. Infill alternates high and
 // low stands so leaves do not form a hedge of uniform height.
 for(let j=0;j<44;j++){
  const z=row*span+1+rand()*(span-2),patch=Math.sin(z*.66+Math.cos(z*.27));
  const x=wet?274.42+patch*1.31+rand()*.83:j%2?12.8+rand():18.7+rand()*1.71;
  if(wet&&rand()>.6+.35*patch)continue;
  const h=wet?.55+rand()*1.78:1.19+rand()*.87;
  for(let k=0;k<5;k++){
   const u=x+rand()*.94-.47,v=z+rand()*1.38-.69,y=heightAt(u,v);
   if(wet?(y<-.11||/ditch|drainage/.test(terrainTypeAt(u,v))):!terrainAllowsVegetation(u,v))continue;
   d.position.set(u,y-.026,v);d.rotation.set(.12*patch,rand()*6.28,.13*rand());
   d.scale.set(h*.84,h*(.56+.52*rand()),h*.92);d.updateMatrix();
   matrices.push(d.matrix.clone());colors.push(a.setHex(wet?(k%2?0xbba559:0x93a358):0x9cb953).multiplyScalar(.46+rand()*.49).clone());
  }
 }
 // Keep each prefix spatially representative across quality levels.
 for(let i=matrices.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));
  [matrices[i],matrices[j]]=[matrices[j],matrices[i]];
  [colors[i],colors[j]]=[colors[j],colors[i]];
 }

 let near=false,limit=matrices.length;
 const mesh=new T.InstancedMesh(g,mat,matrices.length);
 for(let i=0;i<matrices.length;i++){mesh.setMatrixAt(i,matrices[i]);mesh.setColorAt(i,colors[i]);}
 mesh.name=wet?'Estuary sedges':'Woodland fronds';mesh.receiveShadow=true;mesh.computeBoundingSphere();tile.group.add(mesh);
 // Evaluate the seeded density prefix, never the previous frame's compacted list.
 // Wind displaces a blade in the local plane before the instance transform.
 // For a rotation with diagonal scale, projecting into and back out of
 // the blade's local XZ plane costs at most the square of its largest
 // scale. Store that bound per clump. The swing factor is in [-.28,1].
 g.computeBoundingBox();
 const drift=Math.max(Math.abs(g.boundingBox.min.y),Math.abs(g.boundingBox.max.y))**2;
 const cull=createVistaCuller([mesh]);
 const floor=floorDetail(tile,wet,row*span,span,rand,trees);
 return {prepareCamera(camera){
  if(mesh.visible)cull(camera,limit,drift*Math.hypot(wind.value.x,wind.value.y));
 },tick(env,time){
  const [x,z]=Array.isArray(env?.wind)?env.wind:[0,0];wind.value.set(x*.044,z*.044,time*2.15);
  mat.roughness=.88-.24*(env?.wetness??0);
  const eye=env?.camera?.position;
  const distance=eye?Math.hypot(eye.x-(wet?274:(col+.5)*span),eye.z-(row+.5)*span):Infinity;
  near=distance<(near?26:23);
  const low=env?.quality==='low';
  // Cull the contact pass beyond the near ring and retire distant pinnae
  // before promoting the next cell. This does not change any colliders.
  floor.visible=near;floor.material.roughness=(wet?.67:.89)-.28*(env?.wetness??0);
  limit=mesh.count=Math.min(matrices.length,near?(low?(wet?57:52):matrices.length):(low?16:69));
  mesh.visible=distance<70;
 },dispose(){floor.removeFromParent();floor.geometry.dispose();floor.material.dispose();mesh.removeFromParent();mesh.dispose();g.dispose();mat.dispose();}};
}

// Contact geometry stays in one local batch. Every stem base, stone and
// buttress follows the sampled bed. The shallow edge is still solver-owned.
function floorDetail(tile,wet,origin,span,rand,trees){
 const p=[],c=[],ix=[],tone=new T.Color();
 function vertex(x,y,z,tint,gain=1){
  tone.setHex(tint).multiplyScalar(gain);p.push(x,y,z);c.push(tone.r,tone.g,tone.b);
  return p.length/3-1;
 }
 const protectedBank=(x,z)=>/outlet|ditch|drainage/.test(terrainTypeAt(x,z));
 function branch(x,z,angle,len,r,bark){
  // A crooked, tapering section with the underside embedded in the soil.
  let prev;
  for(let k=0;k<5;k++){
   const f=k*.25,a=angle+.22*Math.sin(k*2.1+angle),width=r*(1-.84*f);
   const u=x+len*f*Math.cos(a),v=z+len*f*Math.sin(a);
   if(u<.1||u>=300||v<.1||v>=300||wet&&protectedBank(u,v))break;
   const y=heightAt(u,v)-.018,dx=width*Math.sin(a),dz=width*Math.cos(a);
   const i=vertex(u+dx,y,v-dz,bark,.64);
   vertex(u,y+width*(1.5+.36*Math.sin(k)),v,bark,1.32);
   vertex(u-dx,y,v+dz,bark,.76);
   if(k)for(let j=0;j<2;j++)ix.push(prev+j,prev+j+1,i+j,i+j,prev+j+1,i+j+1);
   prev=i;
  }
 }
 function stone(x,z,r){
  const y=heightAt(x,z),angle=rand()*6.28,h=.28+rand()*.49;
  const tint=[0x8d8270,0x625a51,0x423f37,0x535149,0x695b48][Math.floor(rand()*5)];
  const top=vertex(x+.15*r,y+r*h,z-.15*r,tint,1.23);
  for(let k=0;k<6;k++){
   const a=angle+k*Math.PI/3,l=r*(.74+.31*rand()),dx=Math.cos(a)*l,dz=Math.sin(a)*l*.73;
   const i=vertex(x+dx*.65,y+h*r*(.46+.42*rand()),z+dz*.65,tint);
   vertex(x+dx,y-.032,z+dz,tint,.55);
   const j=k===5?top+1:i+2;
   ix.push(top,j,i,i,j,j+1,i,j+1,i+1);
  }
 }
 if(wet){
  // Scour leaves broken fans of gravel, exposed wood and silt pockets,
  // rather than a continuous line parallel to the edge of the water.
  for(let j=0;j<13;j++){
   const z=origin+1+j*2.26+rand(),x=274.67+1.06*Math.sin(z*.87)+rand()*1.59;
   if(protectedBank(x,z))continue;
   if(j%3===0){
    const a=.8+rand()*1.45;
    branch(x,z,a,1.2+rand()*.82,.107,0x574331);
    branch(x,z,a-.71,.84,.057,0x695741);
    branch(x,z,a+2.74,.48,.078,0x594633);
   }
   for(let k=0;k<9;k++){
    const u=x+rand()*1.93-.97,v=z+rand()*1.62-.81;
    if(!protectedBank(u,v)&&heightAt(u,v)>-.29)stone(u,v,k===0?.18+rand()*.2:.029+.125*rand()**2);
   }
  }
 }else{
  for(const {x,z,key} of trees)if(['woodland-r03','conifer-r02'].includes(key))
   for(let j=0;j<7;j++)branch(x,z,j*.9,1.1+rand()*1.38,.105+rand()*.078,0x503e2a);
  // Overlapping rosettes of broad understory leaves flank the footpath.
  for(let j=0;j<35;j++){
   const x=j%2?9.5+rand()*4.24:18.7+rand()*4.7,z=origin+.3+rand()*(span-.6);
   if(!terrainAllowsVegetation(x,z))continue;
   const h=.35+.72*rand(),y=heightAt(x,z)-.038;
   for(let k=0;k<10;k++){
    const a=k*2.4+z,t=.35+.64*rand(),dx=Math.cos(a)*t,dz=Math.sin(a)*t;
    const tint=[0x768339,0x5a722d,0x3b541f,0x828444,0x445722][(j+k)%5];
    // Narrow, arched blades with a rolled edge. Two triangles meet
    // across each interval, following a common continuous midrib.
    let prev;
    for(let n=0;n<6;n++){
     const f=n/5,d=f*(.46+.54*f),w=.006+.075*Math.sin(f*Math.PI);
     const u=x+d*dx,v=z+d*dz,lift=h*f*(1.7-.48*t-.96*f);
     const a=vertex(u-dz*w,y+lift,v+dx*w,tint,.43+.56*f);
     vertex(u+dz*w,y+lift+w*.28,v-dx*w,tint,.58+.61*f);
     if(n)ix.push(prev,prev+1,a,prev+1,a+1,a);
     prev=a;
    }
   }
  }
  for(let j=0;j<183;j++){
   const x=12+rand()*9,z=origin+rand()*span,y=heightAt(x,z)+.014;
   if(rand()<.24){stone(x,z,.032+rand()*.111);continue;}
   const t=rand()*6.28,dx=.093*Math.cos(t),dz=.093*Math.sin(t);
   const tint=[0x947334,0x876139,0x6c5728,0x684628][j%4];
   const i=vertex(x-dx,y,z-dz,tint);
   vertex(x+dz*.43,y+.023,z-dx*.43,tint,.75);
   vertex(x-dz*.43,y+.025,z+dx*.43,tint,1.06);
   vertex(x+dx,y,z+dz,tint,.8);ix.push(i,i+1,i+2,i+2,i+1,i+3);
  }
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:wet?.67:.89,side:T.DoubleSide});
 const mesh=finishBatch(wet?'Intertidal gravel and driftwood':'Woodland roots and leaf litter',p,c,ix,mat);
 tile.group.add(mesh);
 return mesh;
}

// Keep one draw per native species part. The original matrices and collision
// index never change. Before Three uploads the instance buffer, compact just
// the visible rows, using a padded world-space sphere for each actual part.
export function createVistaCuller(meshes){
 const clip=new T.Matrix4(),frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere();
 const batches=meshes.map(mesh=>{
  const source=mesh.instanceMatrix.array.slice(),n=mesh.count;
  const colors=mesh.instanceColor?.array.slice();
  mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
  const scaleSquared=new Float64Array(n);
  const ids=Int32Array.from({length:n},(_,i)=>i);
  mesh.geometry.computeBoundingSphere();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const bounds=Array.from({length:n},(_,i)=>{
   mesh.getMatrixAt(i,matrix);
   scaleSquared[i]=matrix.getMaxScaleOnAxis()**2;
   const b=mesh.geometry.boundingSphere.clone().applyMatrix4(matrix);
   b.radius+=.65;return b;
  });
  return {mesh,source,colors,bounds,ids,scaleSquared};
 });
 return (camera,limit=Infinity,windMargin=0)=>{
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {mesh,source,colors,bounds,ids,scaleSquared} of batches){
   let count=0,dirty=false;
   const n=Math.min(bounds.length,limit);
   for(let i=0;i<n;i++){
    sphere.copy(bounds[i]);sphere.radius+=windMargin*scaleSquared[i];
    if(!frustum.intersectsSphere(sphere.applyMatrix4(mesh.matrixWorld)))continue;
    if(ids[count]!==i){
     mesh.instanceMatrix.array.set(source.subarray(i*16,i*16+16),count*16);
     if(colors)mesh.instanceColor.array.set(colors.subarray(i*3,i*3+3),count*3);
     ids[count]=i;dirty=true;
    }
    count++;
   }
   if(dirty){mesh.instanceMatrix.needsUpdate=true;if(colors)mesh.instanceColor.needsUpdate=true;}
   mesh.count=count;
  }
 };
}
