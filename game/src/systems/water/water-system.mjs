import {districts,scale} from '../../world/layout.mjs';
import {terrainRegions} from '../../world/terrain-regions.mjs';
import {heightAt} from '../../world/civil-mesh.mjs';
import {createPhysicsCore,DEFAULT_SETTINGS} from './donor-v100.mjs';
import {createWaterSurface} from './water-surface.mjs';
import {createSplashPool} from './splash-pool.mjs';
import {createFloodDomain} from './flood-domain.mjs';
export {createFloodDomain} from './flood-domain.mjs';
export {displacedVolume,advanceBuoyantObject} from './buoyancy.mjs';

const [, ,east,zMax]=districts.find(d=>d.id==='I').bounds.map(v=>v*scale);
const west=districts.find(d=>d.id==='I').bounds[0]*scale;
export const HILLVIEW_WATER_BODIES=Object.freeze([Object.freeze({
 id:'I:estuary',west,east,z0:0,z1:zMax,level:.04,current:.13,direction:0
})]);
const outlets=terrainRegions.filter(r=>r.type==='drainage'&&r.variant==='outlet').map(r=>(r.bounds[1]+r.bounds[3])/2);
const DT=1/30, STRIDE=24, HALF=16, CENTER_X=(east+west)/2, SHORE_MIN=.018;
const PRESETS={low:[7,13,.115,66],medium:[12,22,.068,80],high:[16,28,.055,94],ultra:[19,34,.045,100]};
const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const smooth=(a,b,v)=>{const t=limit((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const donorOptions=Object.freeze({...DEFAULT_SETTINGS,amp:0,depth:1.45,speed:2.9,damping:.95,gravity:9.81});
const makeDry=ground=>({wet:false,bodyId:null,ground,depth:0,surface:ground,meanSurface:ground,flow:[0,0],verticalVelocity:0,foam:0});
const localKeys=z=>[Math.floor(z/STRIDE),Math.ceil(z/STRIDE)].filter((k,i,a)=>i===0||k!==a[0]);

export function createWaterSystem({parent=null,enabled=true,quality='medium',state=null,floodZones=[]}={}){
 const bodies=HILLVIEW_WATER_BODIES.map(b=>({...b})), body=bodies[0];
 const fields=new Map(),floods=new Map(),ctx={time:0},backgroundOpts={...donorOptions,amp:.027};
 const core=createPhysicsCore(backgroundOpts,()=>ctx), hydraulics=new Map();
 for(const zone of floodZones){
  if(floods.has(zone.id)||zone.id===body.id||!Array.isArray(zone.center)||zone.center.length!==2||
     !zone.center.every(Number.isFinite)||zone.center.some(v=>v<16||v>east-16)||
     zone.center[0]+16>=west||[...hydraulics.values()].some(([x,z])=>Math.abs(x-zone.center[0])<32&&Math.abs(z-zone.center[1])<32))
   throw Error('Hillview flood domains must be separate, explicitly authored land zones');
  floods.set(zone.id,zone);hydraulics.set(zone.id,[...zone.center]);
 }
 const render=enabled&&parent?createWaterSurface(parent):null;
 let phase=0,debt=0,renderTime=0,hydraulicTime=0,seed=0x725a58c3,disposed=false,splash=null;
 let loaded=false, frames=0, waveMs=0, hydraulicMs=0, renderMs=0;
 let stepTimer=0,rainTime=0,wasWet=false,wetMotion=0,shoreline=null;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const setQuality=q=>{quality=q==='auto'?'medium':Object.hasOwn(PRESETS,q)?q:'medium';};
 setQuality(quality);
 const staticOptions=()=>({...donorOptions,current:body.current,direction:body.direction});
 let numericalOptions=staticOptions();
 const isEstuary=(x,z)=>x>=body.west&&x<=body.east&&z>=body.z0&&z<=body.z1;
 function field(key){
  if(fields.has(key))return fields.get(key);
  const simulation=new core.WaterSimulation(64),cz=key*STRIDE, dry=[];
  simulation.cx=CENTER_X;simulation.cz=cz;
  for(let j=1;j<simulation.n-1;j++)for(let i=1;i<simulation.n-1;i++){
   const x=CENTER_X-HALF+i*simulation.dx,z=cz-HALF+j*simulation.dx;
   if(!isEstuary(x,z)||heightAt(x,z)>=body.level-SHORE_MIN)dry.push(j*simulation.n+i);
  }
  const f={simulation,cz,dry};fields.set(key,f);return f;
 }
 function sampleEstuary(x,z,ground){
  const depth=body.level-ground;if(depth<=SHORE_MIN)return makeDry(ground);
  let localHeight=0,localVelocity=0,foam=0;
  for(const k of localKeys(z)){
   const f=fields.get(k);if(!f)continue;
   const q=f.simulation,w=1-smooth(8,HALF,Math.abs(z-f.cz));
   if(w<=0)continue;
   localHeight+=w*q.sample(q.h,x,z);localVelocity+=w*q.sample(q.v,x,z);foam+=w*q.sample(q.foam,x,z);
  }
  const taper=smooth(SHORE_MIN,.32,depth);
  const wave=limit(taper*(localHeight+core.background(x,z,phase)),-depth*.55,depth*.55);
  const angle=body.direction*Math.PI/180;
  return {wet:true,bodyId:body.id,ground,depth,meanSurface:body.level,surface:body.level+wave,
   flow:[Math.sin(angle)*body.current*taper,Math.cos(angle)*body.current*taper],
   verticalVelocity:taper*(localVelocity+core.backgroundVelocity(x,z,phase)),foam:Math.min(1,foam*taper)};
 }
 const domains=new Map();
 function forFlood(id){
  if(!domains.has(id)){
   const zone=floods.get(id);if(!zone)throw Error('Unknown Hillview hydraulic domain: '+id);
   domains.set(id,createFloodDomain({...zone,terrain:heightAt}));
  }
  return domains.get(id);
 }
 function sample(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw Error('Invalid water position');
  const ground=heightAt(x,z);
  if(!enabled||disposed)return makeDry(ground);
  if(isEstuary(x,z))return sampleEstuary(x,z,ground);
  for(const d of domains.values()){const w=d.sample(x,z);if(w)return w;}
  return makeDry(ground);
 }
 function impulse(x,z,{radius=.42,strength=.36,foamGain=.06}={}){
  if(!finite(x,west,east)||!finite(z,0,zMax)||!finite(radius,.08,3)||!finite(strength,-4,4)||!finite(foamGain,0,1)||
     !enabled||disposed||body.level-heightAt(x,z)<=SHORE_MIN)return false;
  // One event fans into intersecting grids, whose query blends complementary
  // weights. Do not double strength at strip boundaries.
  for(const k of localKeys(z)){
   if(Math.abs(z-k*STRIDE)>=HALF)continue;
   field(k).simulation.addImpulse({x,z,radius,strength,foamGain});
  }
  return true;
 }
 function westAt(z){
  if(!shoreline)shoreline=new Map();
  if(shoreline.has(z))return shoreline.get(z);
  let left=west,right=east;
  for(let i=0;i<20;i++){const mid=(left+right)/2;if(heightAt(mid,z)>=body.level-SHORE_MIN)left=mid;else right=mid;}
  // Bias submerged by millimetres to avoid z-fighting at the dry line.
  const x=right+.015;shoreline.set(z,x);return x;
 }
 function display(z,viewHeight){
  const [nx,nz,,distance]=PRESETS[quality],descriptors=[];
  for(let z0=0;z0<zMax;z0+=30){
   if(z<z0-distance-viewHeight||z>z0+30+distance+viewHeight)continue;
   descriptors.push({id:body.id+':'+z0+':'+quality,west:westAt,east,z0,z1:Math.min(zMax,z0+30),nx,nz,ground:heightAt,level:body.level});
  }
  render.present(descriptors,sampleEstuary,true);loaded=true;
 }
 function spray(x,z,strength){
  if(!render||quality==='low')return;
  const w=sample(x,z);
  if(!w.wet)return;
  splash??=createSplashPool(parent);
  splash.emit(x,w.surface,z,strength,w.flow);
 }
 function physicsStep(actor,weather){
  phase+=DT;ctx.time=phase;
  const [x,,z]=actor.position??[];
  const windVector=Array.isArray(weather?.wind)?Math.hypot(...weather.wind):weather?.wind;
  const wind=limit(Number(weather?.windSpeed??windVector??1.5)||0,0,20);
  backgroundOpts.amp=.021+wind*.0035;
  const rain=limit(Number(weather?.rain??0)||0,0,1);
  const depth=Number.isFinite(x)&&Number.isFinite(z)&&isEstuary(x,z)?body.level-heightAt(x,z):0;
  const atWater=depth>SHORE_MIN;
  const v=actor.velocity??[0,0,0],speed=Math.min(12,Math.hypot(v[0],v[2]));
  stepTimer=Math.max(0,stepTimer-DT);
  if(atWater){
   if(!wasWet){
    impulse(x,z,{radius:.42,strength:.17+speed*.065});
    spray(x,z,.21+speed*.075);
    wetMotion=0;
   }
   if(speed>.18)wetMotion+=speed*DT;
   const stroke=depth>1.2;
   if(wetMotion>(stroke?.78:.54)&&stepTimer===0){
    impulse(x,z,{radius:stroke?.51:.32,strength:Math.min(.62,.07+speed*.11)});
    spray(x,z,Math.min(.58,.1+speed*.1));
    wetMotion=0;stepTimer=.18;
   }
  }
  wasWet=atWater;
  if(rain>0&&x>west-18&&Number.isFinite(z)){
   rainTime+=DT*rain;
   if(rainTime>.15){
    rainTime-=.15;
    for(const out of outlets)if(Math.abs(z-out)<40){
     impulse(westAt(out)+.58,out,{radius:.6,strength:.11*rain,foamGain:.08*rain});
    }
    for(let i=0;i<3;i++){
     const rz=limit(z+(random()-.5)*25,0,zMax),rx=westAt(rz)+.8+random()*Math.max(0,east-westAt(rz)-1.4);
     impulse(rx,rz,{radius:.16+random()*.14,strength:.03+random()*.045,foamGain:.006});
    }
   }
  }
  const now=performance.now();
  for(const [key,{simulation,dry,cz}] of fields){
   if(x<west-25||(Number.isFinite(z)&&Math.abs(z-cz)>82)){fields.delete(key);continue;}
   simulation.update(DT,numericalOptions);
   if(simulation.active)for(const k of dry)simulation.h[k]=simulation.v[k]=simulation.foam[k]=0;
   else fields.delete(key);
  }
  waveMs=performance.now()-now;
  hydraulicTime+=DT;
  if(hydraulicTime>=.1){
   const time=performance.now();
   for(const [id,[cx,cz]] of hydraulics){
    let d=domains.get(id);
    if(!d&&rain>0&&Math.hypot(x-cx,z-cz)<64)d=forFlood(id);
    if(d)d.step(.1,rain*85);
   }
   hydraulicMs=performance.now()-time;hydraulicTime-=.1;
  }
 }
 function tick(dt,actor={}){
  if(!enabled||disposed||!Number.isFinite(dt)||dt<=0)return;
  const delta=Math.min(.1,dt);
  debt+=delta;for(let step=0;debt+1e-9>=DT&&step<3;step++,debt-=DT)physicsStep(actor,actor.weather);
  debt=Math.max(0,debt);frames++;splash?.step(delta);
  if(!render)return;
  const [x,,z]=actor.position??[];
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  // Keep the physical observer unchanged. A high camera needs the full
  // length of the channel, even if the observer is west of the bank.
  const viewHeight=Math.max(0,(actor.camera?.position?.y??0)-24);
  if(x<west-80-viewHeight){
   if(loaded){render.present([],sampleEstuary,false);loaded=false;}
   return;
  }
  const w=actor.weather??{};
  render.climate(phase,Array.isArray(w.wind)?w.wind:[w.windSpeed??1,0],w.rain??0,w.daylight??1);
  renderTime+=delta;
  if(!loaded||renderTime>=PRESETS[quality][2]){
   const time=performance.now();display(z,viewHeight);renderMs=performance.now()-time;renderTime=0;
  }
 }
 function configure({level=body.level,current=body.current,direction=body.direction}={}){
  if(!finite(level,-1.2,.12)||!finite(current,0,1.2)||!finite(direction,-360,360))throw Error('Invalid Hillview water configuration');
  if(level!==body.level){fields.clear();shoreline=null;render?.present([],sampleEstuary,false);loaded=false;}
  Object.assign(body,{level,current,direction});numericalOptions=staticOptions();
 }
 function serialize(){
  return {version:1,bodies:bodies.map(({id,level,current,direction})=>({id,level,current,direction})),
   hydraulics:[...domains.values()].map(d=>d.serialize()).filter(Boolean)};
 }
 function restore(saved){
  if(saved==null)return;
  if(saved.version!==1||!Array.isArray(saved.bodies)||saved.bodies.length!==1||saved.bodies[0]?.id!==body.id||
    !['level','current','direction'].every(k=>typeof saved.bodies[0][k]==='number')||
    !Array.isArray(saved.hydraulics)||saved.hydraulics.length>floods.size||
    new Set(saved.hydraulics.map(d=>d?.id)).size!==saved.hydraulics.length||
    saved.hydraulics.some(d=>!floods.has(d?.id)))throw Error('Invalid saved Hillview water state');
  configure(saved.bodies[0]);for(const d of domains.values())d.restore(null);
  for(const d of saved.hydraulics)forFlood(d.id).restore(d);
  phase=ctx.time=debt=0;fields.clear();
 }
 if(state)try{restore(state);}catch(error){fields.clear();domains.clear();splash?.dispose();render?.dispose();throw error;}
 return {sample,tick,impulse,serialize,restore,setQuality,configure,floodDomain:forFlood,
  diagnostics:()=>({frames,waveFields:fields.size,floodZones:domains.size,waveMs,hydraulicMs,renderMs}),
  dispose(){if(disposed)return;disposed=true;fields.clear();domains.clear();splash?.dispose();render?.dispose();}};
}
