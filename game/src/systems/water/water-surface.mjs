import * as T from '../../vendor/three.mjs';

/**
 * Existing Three renderer, lights and fog only. Vertices consume the CPU
 * surface and foam; no offscreen pass or visual simulation is authoritative.
 */
export function createWaterSurface(parent){
 const group=new T.Group();group.name='Hillview water surfaces';parent?.add(group);
 const patches=new Map();
 const deep=new T.Color(0x274d48),shallow=new T.Color(0x5e7862),froth=new T.Color(0xbfd4cd),color=new T.Color();
 const mat=new T.MeshStandardMaterial({transparent:true,opacity:.73,depthWrite:false,vertexColors:true,roughness:.31,metalness:0});
 const uniforms={waveTime:{value:0},chop:{value:.4},skyLight:{value:.8},flow:{value:new T.Vector2(1,.3)}};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 estuaryPoint;attribute float bedHeight;varying float column;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   estuaryPoint=position;column=max(0.,position.y-bedHeight);
  `);
  s.fragmentShader='varying vec3 estuaryPoint;varying float column;uniform float waveTime,chop,skyLight;uniform vec2 flow;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 xy=estuaryPoint.xz;
   float reach=(1.-smoothstep(18.,70.,length(vViewPosition)))*smoothstep(.01,.32,column);
   vec2 side=vec2(-flow.y,flow.x);
   vec2 wave=vec2(dot(xy,flow),dot(xy,side));
   float swell=sin(wave.x*8.+wave.y*2.3-waveTime*2.9);
   float ripple=cos(wave.y*16.-wave.x*19.+waveTime*4.9+.93*swell);
   vec2 dd=flow*(.64*swell+.32*ripple)+side*.43*cos(wave.x*24.+wave.y*5.2-waveTime*4.);
   normal=normalize(normal+mat3(viewMatrix)*vec3(dd.x,0.,dd.y)*(.025+chop*.09)*reach);
   roughnessFactor=.15+.21*chop;
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float pzFacing = clamp(dot(normalize(normal), normalize(vViewPosition)),0.0,1.0);
   float pzFresnel=.021+.86*pow(1.-pzFacing,5.);
   vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec3 refracted=refract(-normalize(vViewPosition),normal,1./1.333);
   float attenuation=1.-exp(-column*1.45/max(.25,abs(dot(normal,refracted))));
   float horizon=smoothstep(-.02,.22,reflected.y);
   vec3 sky=mix(vec3(.085,.122,.096),vec3(.65,.74,.81),horizon)*skyLight;
   outgoingLight=mix(outgoingLight+skyLight*vec3(.043,.032,.019)*(1.-attenuation),sky,pzFresnel);
   diffuseColor.a=mix(.22,.87,attenuation)+pzFresnel*(.66-.56*attenuation);
   #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'pz-estuary-wind-depth-v2';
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
  g.setAttribute('bedHeight',new T.BufferAttribute(bed,1));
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
 function climate(t,wind,rain,day){
  uniforms.waveTime.value=t;
  const d=uniforms.flow.value.fromArray(wind);
  uniforms.chop.value=Math.min(1,.11+d.length()*.082+rain*.38);
  if(d.lengthSq()>.0001)d.normalize();else d.set(1,0);
  uniforms.skyLight.value=(.028+Math.sqrt(Math.max(0,day))*.92)*(1-rain*.44);
 }
 return {present,climate,dispose(){
  for(const {geom,mesh} of patches.values()){geom.dispose();mesh.removeFromParent();}
  patches.clear();mat.dispose();group.removeFromParent();
 }};
}
