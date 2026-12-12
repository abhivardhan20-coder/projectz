import {acceleration} from '../../wasm/runtime.mjs';
/** Bind V100's conservative 65×65 LandFlow grid to one authored 32m zone. */
import {createPhysicsCore} from './donor-v100.mjs';
const {LandFlow,landN:N,landDx:DX,landArea:A}=createPhysicsCore();
const keys=['depth','qx','qz','vx','vz','sediment','deposit'];
const counters=['initial','added','removed','infiltrated','sedimentAdded','sedimentRemoved','structureTotal'];
const finite=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;

export function createFloodDomain({id,center,terrain,foundation=()=>false,pervious=()=>true,drains=[],drainRate=.12,infiltration=3}){
 if(typeof id!=='string'||!id||!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||
    typeof terrain!=='function'||typeof foundation!=='function'||typeof pervious!=='function'||!Array.isArray(drains)||
    !finite(drainRate,0,4)||!finite(infiltration,0,100))throw Error('Invalid Hillview flood domain');
 const [cx,cz]=center,land=new LandFlow('flood'),blocked=new Uint8Array(N*N),soakMask=new Uint8Array(N*N);
 const contains=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x-cx)<=16&&Math.abs(z-cz)<=16;
 land.depth.fill(0);land.initial=0;land.source=0;land.drainRate=drainRate;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=j*N+i,x=cx+i*DX-16,z=cz+j*DX-16,g=terrain(x,z);
  if(!Number.isFinite(g)||g< -100||g>100)throw Error('Invalid flood terrain sample');
  blocked[k]=foundation(x,z)?1:0;soakMask[k]=!blocked[k]&&pervious(x,z)?1:0;
  land.ground[k]=blocked[k]?1024:g;land.roughness2[k]=(soakMask[k]?.052:.016)**2;
 }
 land.drainCells=Int32Array.from(new Set(drains.map(([x,z])=>{
  if(!contains(x,z)||blocked[land.index(x-cx,z-cz)])throw Error('Drain must be inside the exposed flood zone');
  return land.index(x-cx,z-cz);
 })));
 land.drain=Boolean(land.drainCells.length);
 let lastVolume=0;
 function step(dt,rain=0){
  if(!finite(dt,0,.1)||!finite(rain,0,500))throw Error('Invalid flood timestep or rain rate');
  if(!dt||(!rain&&!lastVolume))return;
  // V100's source/soil policy was demo-specific. Apply precipitation and
  // infiltration to authored exposed cells and leave its face solver intact.
  const deposited=rain*dt/3600000,capacity=infiltration*dt/3600000;
  const n=land.depth.length;
  const applied=!land.sedimentActive&&acceleration.enabled(5)&&acceleration.batch(5,4+n*3,n+2,data=>{
   data.set([land.added,land.infiltrated,deposited,capacity]);
   data.set(land.depth,4);data.set(blocked,4+n);data.set(soakMask,4+2*n);
  },(data,k)=>{
   for(let i=0;i<n;i++)if(data[k+i]<0||data[k+i]>5000||(blocked[i]&&data[k+i]!==0))return false;
   if(data[k+n]<land.added||data[k+n+1]<land.infiltrated)return false;
   land.depth.set(data.subarray(k,k+n));land.added=data[k+n];land.infiltrated=data[k+n+1];return true;
  });
  if(!applied)for(let i=0;i<land.depth.length;i++){
   if(blocked[i])continue;
   const soak=soakMask[i]?Math.min(land.depth[i]+deposited,capacity):0;
   land.depth[i]+=deposited;land.removeSediment(i,soak,true);land.depth[i]-=soak;
   land.added+=deposited*A;land.infiltrated+=soak*A;
  }
  land.step(dt);
  lastVolume=land.volume();
 }
 function sample(x,z){
  if(!contains(x,z)||foundation(x,z))return null;
  const dx=x-cx,dz=z-cz,depth=land.waterDepth(dx,dz);
  if(depth<.018)return null;
  const [vx,,vz]=land.flow(dx,dz),ground=terrain(x,z);
  return {bodyId:id,wet:true,depth,ground,surface:ground+depth,meanSurface:ground+depth,flow:[vx,vz],verticalVelocity:0,sediment:land.sedimentAt(dx,dz)};
 }
 function inject(x,z,volume){
  if(!contains(x,z)||!finite(volume,0,250))throw Error('Invalid flood injection');
  // Use one actual receiving cell so no part of an injection enters a wall.
  const i=land.index(x-cx,z-cz);if(blocked[i])return false;
  if(land.depth[i]+volume/A>20)throw Error('Flood input exceeds the supported local cell head');
  land.depth[i]+=volume/A;land.added+=volume;lastVolume+=volume;return true;
 }
 function serialize(){
  return lastVolume?{id,version:1,arrays:Object.fromEntries(keys.map(k=>[k,Array.from(land[k])])),counters:Object.fromEntries(counters.map(k=>[k,land[k]]))}:null;
 }
 function validArray(snapshot,k){
  const values=snapshot.arrays?.[k];
  if(!Array.isArray(values)||values.length!==N*N)return false;
  for(let i=0;i<values.length;i++){
   const v=values[i];
   if(!Object.hasOwn(values,i)||!finite(v,k==='depth'||k==='sediment'||k==='deposit'?0:-5000,5000)||
      (blocked[i]&&k!=='qx'&&k!=='qz'&&v!==0))return false;
  }
  return true;
 }
 function restore(snapshot){
  if(snapshot!==null){
   if(snapshot?.version!==1||snapshot.id!==id||!keys.every(k=>validArray(snapshot,k))||
      !counters.every(k=>finite(snapshot.counters?.[k],k==='structureTotal'?-1e9:0,1e9)))throw Error('Invalid saved flood domain');
  }
  for(const k of keys){if(snapshot)land[k].set(snapshot.arrays[k]);else land[k].fill(0);}
  for(const k of counters)land[k]=snapshot?.counters[k]??0;
  land.sedimentActive=land.sedimentAdded>0;lastVolume=land.volume();
 }
 return {id,contains,sample,step,inject,serialize,restore,metrics:()=>land.metrics(),
  injectSediment(x,z,kg){if(!contains(x,z)||foundation(x,z))throw Error('Cannot inject into a blocked domain');return land.injectSediment(x-cx,z-cz,kg);},
  section(z){return land.section(z-cz);},
  get active(){return lastVolume>0;}};
}
