import * as T from '../vendor/three.mjs';
// World-anchored drops in a camera-relative volume. Recycle on a 24 m grid,
// keep their travel tied to saved time and let opaque geometry occlude them.
export function createRain(parent){
 const count=1650,p=new Float32Array(count*6),along=new Float32Array(count*2);
 let seed=412;
 for(let i=0;i<count;i++){
  for(let c=0;c<3;c++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   p[i*6+c]=p[i*6+3+c]=24*seed/4294967296;
  }
  along[i*2+1]=1;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('along',new T.BufferAttribute(along,1));
 const uniforms={clock:{value:0},speed:{value:new T.Vector3()},strength:{value:0}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`attribute float along;uniform float clock;uniform vec3 speed;varying float fade;
  void main(){
   vec3 offset=mod(position+speed*clock-cameraPosition+12.,24.)-12.;
   fade=(.18+.82*along)*smoothstep(.8,2.,length(offset))*(1.-smoothstep(8.,12.,length(offset)));
   gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+offset+speed*along*.023,1.);
  }`,
  fragmentShader:`uniform float strength;varying float fade;
  void main(){
   gl_FragColor=vec4(.62,.71,.79,fade*strength);
   #include <colorspace_fragment>
  }`});
 const lines=new T.LineSegments(g,m);lines.name='Wind-driven precipitation';lines.frustumCulled=false;lines.visible=false;parent.add(lines);
 return {update(camera,weather,day,seconds,active){
  const rain=weather.rain??0;
  lines.visible=rain>.005&&!active.some(a=>!['G01','F01'].includes(a.id)&&a.bounds.containsPoint(camera.position));
  if(!lines.visible)return;
  const [x,z]=weather.wind??[0,0];
  uniforms.speed.value.set(x*.43,-9.6,z*.43);
  uniforms.clock.value=seconds;uniforms.strength.value=Math.min(.41,rain*1.4)*(.18+.82*day);
  g.setDrawRange(0,2*Math.ceil(count*rain));
 },dispose(){lines.removeFromParent();g.dispose();m.dispose();}};
}
