/* Small procedural atmospheric dome, no additional network dependency or postprocess. */
import * as T from '../vendor/three.mjs';
const vertex=`varying vec3 direction;
void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*.999999;}`;
const fragment=`varying vec3 direction;uniform vec3 horizon,zenith,sunColor,sunDirection;uniform float daylight,overcast;
void main(){vec3 d=normalize(direction);float altitude=max(0.,d.y);float t=pow(smoothstep(0.,.88,altitude),.65);vec3 col=mix(horizon,zenith,t);
float glow=pow(max(dot(d,normalize(sunDirection)),0.),16.);float disc=smoothstep(.9992,.99985,dot(d,normalize(sunDirection)));col+=sunColor*(glow*.13+disc*1.1)*daylight*(1.-overcast*.8);
gl_FragColor=vec4(col,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function createAtmosphere(scene){
 const u={horizon:{value:new T.Color(0xc6d2d0)},zenith:{value:new T.Color(0x6799ba)},sunColor:{value:new T.Color(0xffd2a0)},sunDirection:{value:new T.Vector3(-.45,.65,-.28).normalize()},daylight:{value:.8},overcast:{value:0}};
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.BackSide,depthTest:false,depthWrite:false});
 const geo=new T.SphereGeometry(75,24,12),mesh=new T.Mesh(geo,material);mesh.name='Hillview atmosphere';mesh.renderOrder=-10000;mesh.frustumCulled=false;scene.add(mesh);
 const dayH=new T.Color(0xc6d2d0),dayZ=new T.Color(0x6597ba),nightH=new T.Color(0x384853),nightZ=new T.Color(0x142638),rainH=new T.Color(0xa3b2b7),rainZ=new T.Color(0x7d8e98);
 function update(camera,hour,weather={}){const angle=(hour-6)*Math.PI/12,day=Math.max(.035,Math.sin(angle)),rain=Math.max(0,Math.min(1,weather.rain??0));u.daylight.value=day;u.overcast.value=rain;u.horizon.value.copy(nightH).lerp(dayH,Math.min(1,day*2)).lerp(rainH,rain*day*.75);u.zenith.value.copy(nightZ).lerp(dayZ,Math.min(1,day*2)).lerp(rainZ,rain*day*.8);u.sunDirection.value.set(-Math.cos(angle),Math.sin(angle),-.42).normalize();mesh.position.copy(camera.position);scene.fog?.color.copy(u.horizon.value);}
 return {update,dispose(){mesh.removeFromParent();geo.dispose();material.dispose();}};
}
