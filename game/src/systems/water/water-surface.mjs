import * as T from '../../vendor/three.mjs';
import {crownDetail} from '../../world/tree-line.mjs';

// The simulation stops at the surveyed east edge. A distant, non-walkable
// bank beyond it prevents looking under the sky dome from the waterline.
// All folds, trunks and crown rings share one opaque, fogged submission.
function oppositeBank(east){
 const xyz=[],rgb=[],index=[],uv=[],tone=new T.Color();
 let seed=22461;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const crest=z=>3.5+1.4*Math.sin(.076*z)+.92*Math.sin(.155*z)+.48*Math.sin(.31*z);
 function point(x,y,z,color,gain,crown=false){
  uv.push(...(crown?[(z+.67*x)/4.7,(y+.28*x)/4.7]:[1/128,1/128]));
  xyz.push(east+x,y,z);
  tone.setHex(color).multiplyScalar(gain);rgb.push(tone.r,tone.g,tone.b);
  return xyz.length/3-1;
 }
 for(let i=0;i<=204;i++){
  const z=i*2-54,h=crest(z);
  const bar=.5+.5*Math.sin(.127*z+Math.cos(z*.32));
  const a=point(0,-1.55,z,0x403929,.58);
  point(.09+bar*1.12+rand()*.38,.07+rand()*.31,z,bar>.52?0x927957:0x433e31,.7+rand()*.44);
  point(1.62+bar+rand(),.38+.76*rand(),z,bar>.55?0x8a784b:0x465337,.65+rand()*.44);
  point(5+rand()*2,.8+h*.19,z,bar>.5?0x656931:0x344533,.72+rand()*.39);
  point(14,h,z,0x394d35,.8+rand()*.25);
  point(30,4.4+h*1.29+.7*Math.sin(z*.6),z,0x455c49,1);
  if(i)for(let b=a;b<a+5;b++)index.push(b-6,b-5,b,b,b-5,b+1);
 }
 const palette=[0x475431,0x4f6638,0x5f6b3a,0x2f4a36,0x647142,0x3e5c43];
 for(let j=0;j<232;j++){
  const z=-50+400*rand(),far=j%3===0;
  // Let some of the near stands grow as spreading riparian scrub.
  // Keep the same seeded root positions, far skyline, rings and draw.
  const scrub=!far&&Math.sin(.285*z+j*.41)>.03;
  const x=far?17+rand()*10:6+rand()*8,top=crest(z)*.7+(far?6:2.2)+rand()*(far?6:4);
  const h=scrub?1.93+.27*top:top;
  const w=1.58+rand()*2.86,tint=palette[Math.floor(rand()*palette.length)];
  const sway=rand()*1.76-.88;
  // A low spreading willow profile alternates with taller narrow crowns.
  // All branches keep the original footprint outside the playable edge.
  const spread=scrub?.96:.5+.5*Math.sin(j*2.39996),skirt=Math.min(h-1.05,1.9+spread*2.1);
  for(let k=0;k<5;k++){
   const r=[.14,.095,w*(.38+.32*spread),w*(.71+.32*spread),w*(.19+.35*spread)][k];
   const y=[.15,h-skirt-.08,h-skirt,h-.67,h+2.44-2.09*spread][k];
   const base=xyz.length/3;
   for(let n=0;n<7;n++){
    const a=n*2*Math.PI/7+.23*k,l=r*(.66+.65*rand());
    const fold=(scrub?.52:1)*(.46*Math.cos(a*3.+j)+.29*Math.cos(a*2.-j));
    const v=point(x+l*Math.cos(a),y+(k<2?0:rand()*.84+fold),z+l*Math.sin(a)+sway*k*.25,k<2?0x544536:tint,(.28+k*.219)*(.71+rand()*.62),k>=2);
    const next=base+(n+1)%7;
    if(k)index.push(v-7,v,next,next,next-7,v-7);
    if(k===4&&n>1)index.push(base,v,v-1);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:crownDetail(),alphaTest:.49,vertexColors:true,roughness:1,side:T.DoubleSide}));
 mesh.name='Beyond the east bank';return mesh;
}

/**
 * Existing Three renderer, lights and fog only. Vertices consume the CPU
 * surface and foam; no offscreen pass or visual simulation is authoritative.
 */
export function createWaterSurface(parent){
 const group=new T.Group();group.name='Hillview water surfaces';parent?.add(group);
 const patches=new Map();let bank=null;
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
   wave+=.29*eddy+.086*sin(wave.yx*2.17+eddy.yx)+.28*vec2(sin(xy.y*.53),cos(xy.x*.46));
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
   // Suppress the screen-space grid of specular peaks at a grazing angle.
   // Preserve near-field wave normals, positions and transported foam.
   float distant=smoothstep(6.,26.,length(vViewPosition));
   vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
   float grazing=1.-smoothstep(.07,.32,abs(dot(normalize(vViewPosition),up)));
   float unresolved=max(distant,.84*grazing*smoothstep(4.,11.,length(vViewPosition)));
   float capillary=.70+.30*sin(wave.x*.52+wave.y*1.12+1.67*eddy.x);
   vec3 lowPass=mix(normal,up,.91*unresolved);
   float resolved=reach*(1.-.72*unresolved);
   normal=normalize(lowPass+mat3(viewMatrix)*vec3(dd.x,0.,dd.y)*(.027+chop*.10)*resolved*capillary);
   roughnessFactor=.15+.21*chop+.12*unresolved;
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
   float bars=.5+.27*sin(dot(xy,vec2(1.84,.97))+1.64*sin(xy.y*1.83)+.91*cos(xy.y*.63))+.23*cos(dot(xy,vec2(5.23,-3.17)));
   float sediment=(1.-smoothstep(.055,.79,column))*(.71*bars+.29*bedNoise);
   vec3 deposit=mix(vec3(.024,.042,.028),vec3(.168,.111,.048),bars);
   float lace=smoothstep(.06,.68,foamMass*(1.5+bedNoise*2.4));
   // Grazing rays sample the dark opposite tree belt. Broken wave
   // normals expose slivers of sky between the reflected banks.
   float skyline=.107+.034*sin(reflected.z*18.)+.026*cos(reflected.z*47.);
   float horizon=smoothstep(skyline-.05,skyline+.09,reflected.y);
   vec3 sky=mix(vec3(.085,.122,.096),vec3(.65,.74,.81),horizon)*skyLight;
   outgoingLight=mix(outgoingLight+skyLight*deposit*sediment,sky,pzFresnel);
   outgoingLight=mix(outgoingLight,skyLight*vec3(.72,.79,.73),lace*.69);
   diffuseColor.a=mix(.22,.87,attenuation)+pzFresnel*(.66-.56*attenuation);
   diffuseColor.a=mix(diffuseColor.a,.98,lace)*smoothstep(.001,.075,column);
   #include <opaque_fragment>
  `);
 };
 mat.customProgramCacheKey=()=> 'pz-estuary-wind-depth-v6';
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
  const estuary=descriptors.find(d=>d.id.startsWith('I:estuary:'));
  if(estuary&&!bank){bank=oppositeBank(estuary.east);parent?.add(bank);}
  if(bank)bank.visible=!!estuary;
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
  if(bank){bank.removeFromParent();bank.geometry.dispose();bank.material.map.dispose();bank.material.dispose();bank=null;}
  patches.clear();mat.dispose();group.removeFromParent();
 }};
}
