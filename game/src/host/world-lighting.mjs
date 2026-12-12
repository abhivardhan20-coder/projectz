/* Shared day/night lighting and bounded, opt-in directional shadow map. */
import * as T from '../vendor/three.mjs';
import {daylightAngle} from '../systems/environment/weather.mjs';
function projectDaylight(hour,rain,out){
 const angle=daylightAngle(hour),s=Math.sin(angle),day=Math.max(0,s),wet=Number.isFinite(rain)?Math.max(0,Math.min(1,rain)):0;
 out.sunDirection.set(Math.cos(angle),Math.max(.12,s),.42).normalize();
 out.day=day;out.direct=(.07+Math.pow(day,.60)*3.05)*(1-wet*.79);out.ambient=.28+Math.sqrt(day)*1.04+wet*.12+.32*(1-Math.min(1,day*6));out.warm=Math.min(1,Math.max(0,1-day*1.18));
 return out;
}
export function daylightAt(hour,rain=0){return projectDaylight(hour,rain,{sunDirection:new T.Vector3()});}
// The Windows ANGLE D3D11 backend has been observed to crash the GPU
// process during dynamic pixel shader compilation. Until a hardware gate
// validates its shadow variant, retain existing native contact shading and
// direct sunlight without allocating the optional PCF shadow pipeline.
export function lightingShaderProfile(renderer){
 let backend='';
 try{const gl=renderer?.getContext?.();if(gl){const info=gl.getExtension?.('WEBGL_debug_renderer_info');backend=String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)??'');}}catch{}
 const d3d11=/Direct3D\s*11|\bD3D11\b/i.test(backend);
 return {backend:backend||'unknown',profile:d3d11?'angle-d3d11-compatible':'standard',dynamicShadows:!d3d11};
}
export function createWorldLighting(scene,renderer,sun,hemi){
 const target=sun.target;scene.add(target);sun.shadow.mapSize.set(1024,1024);const c=sun.shadow.camera;c.left=-30;c.right=30;c.top=30;c.bottom=-30;c.near=.5;c.far=145;c.updateProjectionMatrix();sun.shadow.bias=-.00025;sun.shadow.normalBias=.021;sun.shadow.radius=2;
 const warm=new T.Color(0xffcb96),neutral=new T.Color(0xfff4db),night=new T.Color(0x809fc8),daySky=new T.Color(0xe1edff),nightSky=new T.Color(0x9baec2);
 const daylightScratch={sunDirection:new T.Vector3()};
 let enabled=false,lastUpdate=-Infinity,lastKey='',stableSince=null,autoShadows=false,shaderProfile=lightingShaderProfile(renderer);
 function update(camera,hour,weather={},quality='auto',now=0,budget=null){
  const v=projectDaylight(hour,weather.rain??0,daylightScratch);sun.intensity=v.direct;sun.color.copy(neutral).lerp(warm,v.warm*.65).lerp(night,1-Math.min(1,v.day*6));hemi.intensity=v.ambient;
  const diffuseDay=Math.min(1,v.day*3),cloud=weather.cloudCover??weather.visualOvercast??0;
  hemi.groundColor?.setRGB(.22,.20,.16);
  // Reuse the directional source for raking moonlight below twilight.
  // Shield it with rain and cloud. No added light, exposure or shadows.
  const lunar=T.MathUtils.smoothstep(-Math.sin(daylightAngle(hour)),.02,.39);
  if(lunar){
   v.sunDirection.set(v.sunDirection.x-.72*lunar,.12+.48*lunar,.42+.13*lunar).normalize();
   sun.intensity+=.53*lunar*(1-.86*cloud)*(1-.72*(weather.rain??0));
   hemi.groundColor.setRGB(.22-.073*lunar,.20-.033*lunar,.16+.056*lunar);
  }
  // Restrained exposure compensation as daylight fades. Cloud extinguishes
  // direct light while increasing diffuse sky irradiance.
  const cover=T.MathUtils.smoothstep(cloud,.49,.98);
  sun.intensity*=1-.16*cloud-.63*cover;
  // At low daytime sun, keep warm light directional rather than tinting
  // the entire image. The effect falls away at noon, night and under a front.
  const lowSun=(1-cover)*diffuseDay*(1-T.MathUtils.smoothstep(v.day,.26,.94));
  sun.color.lerp(warm,.27*lowSun);
  sun.intensity*=1+.24*lowSun;
  hemi.groundColor.lerp(daySky,.045*lowSun);
  hemi.intensity*=1+diffuseDay*(.045+.24*cloud+.16*cover-.09*lowSun);
  renderer.toneMappingExposure=1.03+.22*(1-v.day)*diffuseDay+.07*cloud;
  hemi.color.copy(nightSky).lerp(daySky,Math.min(1,v.day*3));
  // Real sunlight on devices with demonstrated headroom, not every software
  // renderer. Require sustained good frame times, back off rapidly when slow.
  const fast=budget?.averageFrameMs>0&&budget.averageFrameMs<21&&budget.ratio>=.85;
  if(quality!=='auto'||!budget||budget.averageFrameMs>37||budget.ratio<.78){autoShadows=false;stableSince=null;}
  else if(fast){stableSince??=now;if(now-stableSince>=4000)autoShadows=true;}
  else if(!autoShadows)stableSince=null;
  const high=shaderProfile.dynamicShadows&&(quality==='high'||(quality==='auto'&&autoShadows))&&v.day>.04;
  if(high!==enabled){enabled=high;sun.castShadow=enabled;renderer.shadowMap.enabled=enabled;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.needsUpdate=enabled;lastUpdate=-Infinity;}
  // The light direction follows the same solar angle as the sky. The shadow box
  // follows the player in 4 m increments instead of rendering the whole map.
  const x=Math.round(camera.position.x/4)*4,z=Math.round(camera.position.z/4)*4,y=Math.round(camera.position.y/4)*4;
  target.position.set(x,y,z);sun.position.copy(target.position).addScaledVector(v.sunDirection,68);
  const key=x+':'+y+':'+z+':'+Math.floor(hour*12);
  if(enabled&&(now-lastUpdate>=(quality==='high'?100:500)||key!==lastKey)){renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;lastUpdate=now;lastKey=key;}
  return v;
 }
 function rebind(next){
  // Release shadow targets owned by the retired renderer; preserve lights.
  sun.shadow.dispose();sun.shadow.map=null;sun.shadow.mapPass=null;
  renderer=next;shaderProfile=lightingShaderProfile(next);enabled=false;autoShadows=false;stableSince=null;lastUpdate=-Infinity;lastKey='';
  sun.castShadow=false;renderer.shadowMap.enabled=false;renderer.shadowMap.needsUpdate=false;
 }
 return {update,rebind,stats:()=>({directionalShadows:enabled,shadowMapSize:enabled?1024:0,shaderProfile:shaderProfile.profile,backend:shaderProfile.backend}),dispose(){target.removeFromParent();sun.shadow.dispose();sun.castShadow=false;renderer.shadowMap.enabled=false;}};
}
