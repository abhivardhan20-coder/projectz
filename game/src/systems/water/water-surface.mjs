import * as T from '../../vendor/three.mjs';

/**
 * Existing Three renderer, lights and fog only. Vertices consume the CPU
 * surface and foam; no offscreen pass or visual simulation is authoritative.
 */
export function createWaterSurface(parent){
 const group=new T.Group();group.name='Hillview water surfaces';parent?.add(group);
 const patches=new Map();
 const deep=new T.Color(0x213e40),shallow=new T.Color(0x736546),froth=new T.Color(0xbfd4cd),color=new T.Color();
 const mat=new T.MeshStandardMaterial({transparent:true,opacity:.73,depthWrite:false,vertexColors:true,roughness:.31,metalness:0});
 const uniforms={rainRate:{value:0},waveTime:{value:0},chop:{value:.4},skyLight:{value:.8},flow:{value:new T.Vector2(1,.3)}};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 estuaryPoint;varying float foamMass;attribute float localFoam;attribute float bedHeight;varying float column;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   estuaryPoint=position;foamMass=localFoam;column=max(0.,position.y-bedHeight);
  `);
  s.fragmentShader='varying vec3 estuaryPoint;varying float foamMass,column;uniform float rainRate,waveTime,chop,skyLight;uniform vec2 flow;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 xy=estuaryPoint.xz;
   float reach=(1.-smoothstep(18.,70.,length(vViewPosition)))*smoothstep(.01,.32,column);
   vec2 side=vec2(-flow.y,flow.x);
   vec2 wave=vec2(dot(xy,flow),dot(xy,side));
   // Oblique wave trains break up the repeated straight ripples.
   vec2 eddy=vec2(sin(xy.x*.81+xy.y*.4+waveTime*.51),cos(xy.y*.67-xy.x*.29-waveTime*.39));
   wave+=.18*eddy+.061*sin(wave.yx*2.17+eddy.yx);
   float swell=sin(wave.x*8.+wave.y*2.3-waveTime*2.9);
   float ripple=cos(wave.y*16.-wave.x*19.+waveTime*4.9+.93*swell);
   vec2 dd=flow*(.64*swell+.32*ripple)+side*.43*cos(wave.x*24.+wave.y*5.2-waveTime*4.);
   // The solver supplies displacement and foam. Fine rain dimples
   // occupy wavelengths smaller than a hydraulic cell.
   if(rainRate>0.&&reach>.01){
    vec2 cell=floor(xy*3.6);
    vec2 phase=fract(sin(vec2(dot(cell,vec2(12.7,53.1)),dot(cell,vec2(31.7,27.3))))*7919.41);
    vec2 local=fract(xy*3.6)-.28-.44*phase;
    float age=fract(waveTime*2.43+phase.x);
    float arc=length(local)-age*.28;
    dd+=local*exp(-480.*arc*arc)*sin(arc*74.)*rainRate*18.*(1.-age);
   }
   normal=normalize(normal+mat3(viewMatrix)*vec3(dd.x,0.,dd.y)*(.025+chop*.09)*reach);
   roughnessFactor=.15+.21*chop;
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float pzFacing = clamp(dot(normalize(normal), normalize(vViewPosition)),0.0,1.0);
   float pzFresnel=.021+.86*pow(1.-pzFacing,5.);
   vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec3 refracted=refract(-normalize(vViewPosition),normal,1./1.333);
   float attenuation=1.-exp(-column*1.45/max(.25,abs(dot(normal,refracted))));
   float bedNoise=.5+.25*cos(dot(xy,vec2(13.2,8.3))+swell*1.9)+.25*sin(dot(xy,vec2(-7.1,21.3))+ripple);
   // Bed deposits are fixed in world space. Only the fine suspended
   // component follows the waves, and neither term creates foam.
   float bars=.5+.27*sin(xy.x*3.6+sin(xy.y*2.7)+.91*cos(xy.y*.93))+.23*cos(xy.x*8.23-xy.y*4.17);
   float sediment=(1.-smoothstep(.055,.79,column))*(.71*bars+.29*bedNoise);
   vec3 deposit=mix(vec3(.024,.042,.028),vec3(.168,.111,.048),bars);
   float lace=smoothstep(.06,.68,foamMass*(1.5+bedNoise*2.4));
   float horizon=smoothstep(-.02,.22,reflected.y);
   vec3 sky=mix(vec3(.085,.122,.096),vec3(.65,.74,.81),horizon)*skyLight;
   outgoingLight=mix(outgoingLight+skyLight*deposit*sediment,sky,pzFresnel);
   outgoingLight=mix(outgoingLight,skyLight*vec3(.72,.79,.73),lace*.69);
   diffuseColor.a=mix(.22,.87,attenuation)+pzFresnel*(.66-.56*attenuation);
   diffuseColor.a=mix(diffuseColor.a,.98,lace)*smoothstep(.001,.075,column);
   #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'pz-estuary-wind-depth-v3';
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
  g.setAttribute('localFoam',new T.BufferAttribute(new Float32Array(bed.length),1).setUsage(T.DynamicDrawUsage));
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
    geom.attributes.localFoam.setX(i,w.wet?w.foam??0:0);
    color.copy(shallow).lerp(deep,1-Math.exp(-w.depth*.76));
    color.lerp(froth,Math.min(.78,(w.foam??0)*.62+Math.exp(-w.depth*11)*.075));
    colors.setXYZ(i,color.r,color.g,color.b);
   }
   geom.attributes.localFoam.needsUpdate=true;pos.needsUpdate=true;colors.needsUpdate=true;geom.computeVertexNormals();
  }
 }
 function climate(t,wind,rain,day){
  uniforms.rainRate.value=rain;uniforms.waveTime.value=t;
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
