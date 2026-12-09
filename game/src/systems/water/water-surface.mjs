import * as T from '../../vendor/three.mjs';

/**
 * Existing Three renderer, lights and fog only. Vertices consume the CPU
 * surface and foam; no offscreen pass or visual simulation is authoritative.
 */
export function createWaterSurface(parent){
 const group=new T.Group();group.name='Hillview water surfaces';parent?.add(group);
 const patches=new Map();
 const deep=new T.Color(0x274d48),shallow=new T.Color(0x5e7862),froth=new T.Color(0xbfd4cd),color=new T.Color();
 const mat=new T.MeshStandardMaterial({transparent:true,opacity:.73,depthWrite:false,vertexColors:true,roughness:.31,metalness:.06});
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float pzFacing = clamp(dot(normalize(normal), normalize(vViewPosition)),0.0,1.0);
   float pzFresnel = .045 + .28 * pow(1.0-pzFacing, 4.0);
   outgoingLight = mix(outgoingLight, vec3(.36,.49,.53), pzFresnel);
   diffuseColor.a = min(.90, diffuseColor.a + pzFresnel * .58);
   #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'pz-water-fresnel-v1';
 function build({id,west,east,z0,z1,nx,nz,ground,level}){
  const p=new Float32Array((nx+1)*(nz+1)*3),rgb=new Float32Array(p.length),bed=new Float32Array(p.length/3),indices=[];
  for(let j=0;j<=nz;j++){
   const z=z0+(z1-z0)*j/nz,a=west(z);
   for(let i=0;i<=nx;i++){
    const x=a+(east-a)*i/nx,k=j*(nx+1)+i;
    bed[k]=ground(x,z);p.set([x,level,z],3*k);
    color.copy(shallow).lerp(deep,1-Math.exp(-Math.max(0,level-bed[k])*.76));
    rgb.set([color.r,color.g,color.b],3*k);
    if(i<nx&&j<nz){const b=k+nx+1;indices.push(k,b,k+1,k+1,b,b+1);}
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.35;
  const mesh=new T.Mesh(g,mat);mesh.name=id;mesh.renderOrder=1;group.add(mesh);
  return {mesh,geom:g,bed};
 }
 function present(descriptors,reading,animate){
  const wanted=new Set(descriptors.map(d=>d.id));
  for(const [id,p] of patches)if(!wanted.has(id)){p.mesh.removeFromParent();p.geom.dispose();patches.delete(id);}
  for(const d of descriptors){
   if(!patches.has(d.id))patches.set(d.id,build(d));
   const {geom,bed}=patches.get(d.id);
   if(!animate)continue;
   const pos=geom.attributes.position,colors=geom.attributes.color;
   for(let i=0;i<bed.length;i++){
    const w=reading(pos.getX(i),pos.getZ(i),bed[i]);
    pos.setY(i,w.wet?w.surface:d.level);
    color.copy(shallow).lerp(deep,1-Math.exp(-w.depth*.76));
    color.lerp(froth,Math.min(.78,(w.foam??0)*.62+Math.exp(-w.depth*11)*.075));
    colors.setXYZ(i,color.r,color.g,color.b);
   }
   pos.needsUpdate=true;colors.needsUpdate=true;geom.computeVertexNormals();
  }
 }
 return {present,dispose(){
  for(const {geom,mesh} of patches.values()){geom.dispose();mesh.removeFromParent();}
  patches.clear();mat.dispose();group.removeFromParent();
 }};
}
