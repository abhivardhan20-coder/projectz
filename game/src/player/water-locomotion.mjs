import {movePlayer} from './navigation.mjs';

// True displacement is owned by the production player/collision controller.
// The wave-displaced surface is cosmetic here; mean depth drives mode changes.
export function waterMode(previous,sample){
 const depth=sample?.wet?sample.depth:0;
 if(depth>=(previous==='swim'?1.06:1.28))return 'swim';
 if(depth>=(previous==='wade'?.10:.16))return 'wade';
 return 'dry';
}

export function createWaterLocomotion(){
 let mode='dry',lastSample=null,floorVelocity=0;
 function advance(world,water,position,dx,dz,dt,{crouch=false,height=crouch?1.1:1.68}={}){
  const sample=(x,z)=>water?.sample(x,z),before=sample(position[0],position[2]);
  mode=waterMode(mode,before);
  const indoors=world.stream.activeBuildings().some(s=>s.bounds&&position[0]>=s.bounds.min.x&&position[0]<=s.bounds.max.x&&position[2]>=s.bounds.min.z&&position[2]<=s.bounds.max.z);
  const terrain=mode==='dry'&&!indoors?world.terrainTraversalAt?.(position[0],position[2]):null;
  const scale=mode==='swim'?.54:mode==='wade'?Math.max(.57,1-before.depth*.35):Math.max(.2,terrain?.movementMultiplier??1);
  const [fx=0,fz=0]=mode==='dry'?[]:before.flow??[];
  const drift=mode==='swim'?.85:mode==='wade'?.21:0;
  const horizontal=[dx*scale+fx*dt*drift,dz*scale+fz*dt*drift];
  const resolveY=(nx,nz,ground,prev)=>{
   const s=sample(nx,nz);
   if(waterMode(mode,s)!=='swim')return ground;
   return Math.max(ground,Math.min(prev+.30,s.meanSurface-1.08+.03*(s.verticalVelocity??0)));
  };
  let next=movePlayer(world,position,...horizontal,{height,resolveY:water?resolveY:null});
  const after=sample(next[0],next[2]);
  mode=waterMode(mode,after);
  if(mode==='swim'){
   const target=Math.max(after.ground,after.meanSurface-1.08);
   // A bounded spring approximates buoyancy and drag without a second physics engine.
   floorVelocity+=(target-next[1])*10*dt;
   floorVelocity*=Math.exp(-5.2*dt);
   const rise=Math.max(-.15,Math.min(.15,floorVelocity*dt));
   if(rise)next=movePlayer(world,next,0,0,{height,resolveY:(_x,_z,ground,y)=>Math.max(ground,y+rise),settle:true});
  }else floorVelocity=0;
  const distance=Math.hypot(next[0]-position[0],next[2]-position[2]);
  lastSample=after;
  return {position:next,mode,moving:distance>1e-5};
 }
 return {advance,reset(sample=null){mode=waterMode('dry',sample);lastSample=sample;floorVelocity=0;},get mode(){return mode;},get sample(){return lastSample;}};
}
