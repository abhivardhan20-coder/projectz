/* Small procedural atmospheric dome, no additional network dependency or postprocess. */
import * as T from '../vendor/three.mjs';
import {createRain} from './rain.mjs';
import {daylightAngle} from '../systems/environment/weather.mjs';
const vertex=`varying vec3 direction;
void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*.999999;}`;
const fragment=`varying vec3 direction;uniform vec3 horizon,zenith,sunColor,sunDirection;uniform float daylight,overcast;uniform sampler2D cloudMap;uniform vec2 drift;
void main(){vec3 d=normalize(direction);float altitude=max(0.,d.y);
float lit=clamp(daylight*2.4,0.,1.);
float breaks=lit*(1.-smoothstep(.46,.82,overcast));
float t=pow(smoothstep(0.,.88,altitude),mix(.65,.46,breaks));vec3 col=mix(horizon,zenith,t);
float sunward=max(dot(d,sunDirection),0.);float glow=pow(sunward,16.);float disc=smoothstep(.9992,.99985,sunward);col+=sunColor*(glow*.13+disc*1.1)*daylight*(1.-overcast*.8);
// Coherent cloud banks with a billow-warped octave. Retain the existing
// three filtered samples, horizon haze and weather ownership.
vec2 uv=d.xz/(altitude+.17)*mix(.095,.168,breaks)+drift;
float bank=texture2D(cloudMap,uv).r;
float billow=texture2D(cloudMap,uv*3.71+(bank-.5)*vec2(.44,-.26)*breaks).r;
float wisps=texture2D(cloudMap,uv*9.33).r;
float n=bank*.67+billow*.24+wisps*.09;
float lo=.425-.16*overcast,hi=.63-.12*overcast;
float cover=smoothstep(lo+breaks*.050,hi-breaks*.018,n)*smoothstep(.0,.12,d.y);
vec3 cloud=mix(vec3(.024,.034,.05),mix(vec3(.84,.82,.77),vec3(.24,.30,.37),smoothstep(.46,.74,n+overcast*.11)),lit);
cloud+=sunColor*lit*(1.-overcast)*glow*(1.-smoothstep(.48,.59,n))*.6;
float underside=smoothstep(.49,.70,n+billow*.09);
vec3 bankColor=mix(vec3(.79,.81,.81),vec3(.25,.31,.39),underside);
float rim=1.-smoothstep(.03,.17,abs(n-lo-.06));
bankColor+=sunColor*rim*(.045+sunward*.105)*daylight;
cloud=mix(cloud,bankColor,breaks*.76);
float mantle=smoothstep(.56,.98,overcast)*smoothstep(.012,.24,altitude);
col=mix(col,cloud,max(cover*.91,.87*mantle));
col+=vec3(.24,.115,.032)*lit*(1.-daylight)*(1.-overcast)*exp(-6.*altitude);
gl_FragColor=vec4(col,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function makeCloudMap(){const n=128,data=new Uint8Array(n*n*4);const hash=(x,y,s)=>{let v=Math.imul(x+s*71,374761393)+Math.imul(y+s*29,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};function noise(x,y,k){const u=x*k/n,v=y*k/n,a=Math.floor(u),b=Math.floor(v),t=u-a,q=v-b,f=t*t*(3-2*t),g=q*q*(3-2*q),h=(i,j)=>hash((i+k)%k,(j+k)%k,k);return (h(a,b)*(1-f)+h(a+1,b)*f)*(1-g)+(h(a,b+1)*(1-f)+h(a+1,b+1)*f)*g;}for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=Math.round(255*(noise(x,y,4)*.57+noise(x,y,8)*.28+noise(x,y,16)*.15)),i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=c;data[i+3]=255;}const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;}
export function createAtmosphere(scene){
 const cloudMap=makeCloudMap();
 const u={drift:{value:new T.Vector2()},cloudMap:{value:cloudMap},horizon:{value:new T.Color(0xc6d2d0)},zenith:{value:new T.Color(0x6799ba)},sunColor:{value:new T.Color(0xffd2a0)},sunDirection:{value:new T.Vector3(-.45,.65,-.28).normalize()},daylight:{value:.8},overcast:{value:0}};
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.BackSide,depthTest:false,depthWrite:false});
 const geo=new T.SphereGeometry(75,24,12),mesh=new T.Mesh(geo,material);mesh.name='Hillview atmosphere';mesh.renderOrder=-10000;mesh.frustumCulled=false;scene.add(mesh);
 const dayH=new T.Color(0xb3c1cc),dayZ=new T.Color(0x3c638f),nightH=new T.Color(0x384853),nightZ=new T.Color(0x142638),rainH=new T.Color(0xa3b2b7),rainZ=new T.Color(0x7d8e98);
 const drops=createRain(scene);
 function update(camera,hour,weather={},seconds=0,active=[]){const angle=daylightAngle(hour),day=Math.max(.035,Math.sin(angle)),rain=Math.max(0,Math.min(1,weather.rain??0));u.daylight.value=day;u.overcast.value=weather.cloudCover??weather.visualOvercast??rain;u.horizon.value.copy(nightH).lerp(dayH,Math.min(1,day*2)).lerp(rainH,rain*day*.75);u.zenith.value.copy(nightZ).lerp(dayZ,Math.min(1,day*2)).lerp(rainZ,rain*day*.8);const veil=T.MathUtils.smoothstep(u.overcast.value,.48,.96);
  u.zenith.value.lerp(rainZ,day*veil*.81);
  u.horizon.value.lerp(rainH,day*veil*.65);
  const lowSun=day*(1-day)*(1-u.overcast.value);
  u.horizon.value.r+=lowSun*.29;u.horizon.value.g+=lowSun*.079;
  u.sunDirection.value.set(Math.cos(angle),Math.sin(angle),.42).normalize();u.drift.value.set(.50+hour*.028,.37+hour*.012);
  drops.update(camera,weather,day,seconds,active);
  mesh.position.copy(camera.position);
  if(scene.fog){
   scene.fog.color.copy(u.horizon.value).multiplyScalar(.70+.045*day);
   scene.fog.near=22-9*rain-5*veil;
   scene.fog.far=252-87*rain-28*veil-29*(1-day)+43*day*(1-veil)*(1-rain);
  }}
 return {update,dispose(){drops.dispose();mesh.removeFromParent();geo.dispose();material.dispose();cloudMap.dispose();}};
}
