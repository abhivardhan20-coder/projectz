// Host-owned geometry; the selected road donor stays byte-for-byte intact.
import * as THREE from '../vendor/three.mjs';

export function createRoadsideBladeGeometry(){
 const p=[],ix=[],c=[];
 // Three independently leaning leaves from tightly grouped roots. Unequal
 // heights and outward tips retain the nine-triangle clump budget.
 for(const [yaw,height,lean,tone] of [[.1,1,.92,1],[2.28,.83,1.12,.91],[4.59,.72,1.27,1.04]]){
  const dx=Math.cos(yaw),dz=Math.sin(yaw),ux=-dz,uz=dx,i=p.length/3;
  for(const [run,y,lateral] of [[.06,0,-.16],[.06,0,.16],[lean*.40,height*.58,-.34],[lean*.40,height*.58,.34],[lean,height,0]])
   p.push(dx*run+ux*lateral,y,dz*run+uz*lateral);
  ix.push(i,i+1,i+3,i,i+3,i+2,i+2,i+3,i+4);
  for(const value of [.48,.52,.72,.83,.98])c.push(value*tone,value*tone,value*(1-.08*(1-tone)));
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}

// Borrow the road material and shared host geometry. Only the instance buffers
// belong to this mesh; retirement of the shared geometry is the road's job.
export function createRoadsideVegetation(geometry,material,vegetation){
 const mesh=new THREE.InstancedMesh(geometry,material,vegetation.length);
 try{
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  for(const [i,v] of vegetation.entries()){
   dummy.position.set(...v.p);
   dummy.rotation.set(0,v.angle,0);
   dummy.scale.set(v.w*2.2,v.h,v.w*2.2);
   dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);
   mesh.setColorAt(i,color.setRGB(...v.color));
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  mesh.receiveShadow=true;
  mesh.castShadow=false;
  mesh.matrixAutoUpdate=false;
  mesh.name='batched vegetation';
  return mesh;
 }catch(error){
  mesh.dispose();
  throw error;
 }
}
