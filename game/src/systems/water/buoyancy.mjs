/** V100's sampled displaced volume and added-mass/drag model, with game queries. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>x*x*(3-2*x);
const gravity=9.81,density=1000;

export function displacedVolume(object,sample){
 const [x,y,z]=object.position,[sx,sy,sz]=object.size;
 if(object.shape!=='box'){
  const w=sample(x,z);if(!w.wet)return {fraction:0,torqueX:0,torqueZ:0};
  const low=y-sy*.5,a=clamp((w.surface-low)/sy,0,1),b=clamp((w.ground-low)/sy,0,1);
  return {fraction:Math.max(0,object.shape==='sphere'?smooth(a)-smooth(b):a-b),torqueX:0,torqueZ:0};
 }
 const [ax,,az]=object.angle??[0,0,0],cx=Math.cos(ax),rx=Math.sin(ax),cz=Math.cos(az),rz=Math.sin(az);
 const height=Math.max(.025,Math.abs(cz*cx)*sy);
 let fraction=0,torqueX=0,torqueZ=0;
 for(const i of [-.288675,.288675])for(const j of [-.288675,.288675]){
  const dx=cz*sx*i+rz*rx*sz*j,dy=rz*sx*i-cz*rx*sz*j,dz=cx*sz*j;
  const w=sample(x+dx,z+dz);if(!w.wet)continue;
  const bottom=y+dy-height*.5,sub=.25*clamp((Math.min(bottom+height,w.surface)-Math.max(bottom,w.ground))/height,0,1);
  fraction+=sub;torqueX-=dz*sub;torqueZ+=dx*sub;
 }
 return {fraction,torqueX,torqueZ};
}

/** Return a new kinematic state. The host owns object/entity collision and identity. */
export function advanceBuoyantObject(o,sample,dt){
 if(!Number.isFinite(dt)||dt<0||dt>1/30||!o?.position?.every(Number.isFinite)||
    o.position.length!==3||!o?.size?.every(v=>Number.isFinite(v)&&v>0)||
    o.size.length!==3||!o?.velocity?.every(Number.isFinite)||o.velocity.length!==3||
    !Number.isFinite(o.mass)||o.mass<=0||!Number.isFinite(o.volume)||o.volume<=0)throw Error('Invalid buoyant body');
 const wet=sample(o.position[0],o.position[2]),{fraction,torqueX,torqueZ}=displacedVolume(o,sample);
 const fluid=wet.wet?[wet.flow[0],wet.verticalVelocity,wet.flow[1]]:[0,0,0];
 const relative=o.velocity.map((v,i)=>v-fluid[i]),area=o.size[0]*o.size[2]*.7,addedMass=o.mass+.45*density*o.volume*fraction;
 const drag=-.5*density*(o.drag??1)*area*fraction*Math.hypot(...relative);
 const heave=-relative[1]*density*area*.24*fraction,buoyancy=density*gravity*o.volume*fraction;
 const vy=buoyancy-o.mass*gravity+heave;
 const velocity=o.velocity.map((v,i)=>v+dt*clamp((drag*relative[i]+(i===1?vy:0))/addedMass,-45,45));
 const position=o.position.map((v,i)=>v+velocity[i]*dt),ground=sample(position[0],position[2]).ground+o.size[1]*.5;
 if(position[1]<ground){position[1]=ground;velocity[1]=Math.max(0,-velocity[1]*.12);velocity[0]*=.88;velocity[2]*=.88;}
 const angle=[...(o.angle??[0,0,0])],angularVelocity=[...(o.angularVelocity??[0,0,0])];
 const [sx,sy,sz]=o.size;
 for(const [axis,torque,inertia] of [[0,torqueX,addedMass*(sy*sy+sz*sz)/12],[2,torqueZ,addedMass*(sx*sx+sy*sy)/12]]){
  angularVelocity[axis]=clamp(angularVelocity[axis]+dt*(clamp(density*gravity*o.volume*torque/Math.max(.001,inertia),-18,18)-angularVelocity[axis]*3.5),-2.5,2.5);
  angle[axis]+=dt*angularVelocity[axis];
 }
 return {...o,position,velocity,angle,angularVelocity,fraction,buoyancy};
}
