/* First native infected character pass. The existing clothing kit's 19-joint
 * fitting body is explicitly an interim art asset; no GLB or external models. */
import * as T from '../vendor/three.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {buildOutfit,generateMannequin,createRig,createMaterialPool,createSkinnedAsset} from '../assets/characters/clothing/clothing-r01/index.mjs';
import {nearbyInfected,infectedLocalBudget,stepInfected,melee,INFECTED_STRIKE_TIMING} from '../gameplay/infected-state.mjs';
import {civilianFeatures} from './civilian.mjs';
import {mixAngle} from '../host/smooth-presentation.mjs';
const outfits=[['TF-05','JN-04','SN-03'],['LS-04','TR-04','BT-02'],['HD-02','JN-02','SN-05'],['DJ-03','JN-03','BT-01'],['RJ-02','TR-05','BT-04'],['TF-03','SH-02','SN-02']];
export function infectedStrikePose(elapsed){
 const t=Math.max(0,Math.min(INFECTED_STRIKE_TIMING.end,elapsed));
 const blend=v=>v*v*(3-2*v);
 return t<=INFECTED_STRIKE_TIMING.impact?blend(t/INFECTED_STRIKE_TIMING.impact):blend((INFECTED_STRIKE_TIMING.end-t)/(INFECTED_STRIKE_TIMING.end-INFECTED_STRIKE_TIMING.impact));
}
export function makeInfectedModel(variant,pool){
 if(!Number.isInteger(variant)||!outfits[variant])throw new RangeError('Unknown infected outfit');
 const outfit=buildOutfit(outfits[variant],{lod:2,condition:{dirt:.88,wear:.85,wetness:.12}}),rig=createRig(T),body=generateMannequin(outfit.garments);
 // Muted, mottled skin on the supplied anatomical form. No claims of a final face sculpt.
 for(const part of Object.values(body.parts))for(let i=0;i<part.color.length;i+=3){const y=part.position[i+1],v=.86+.12*Math.sin(i*1.23+y*13);part.color[i]=.39*v;part.color[i+1]=.43*v;part.color[i+2]=.35*v;}
 const leases=[];
 try{for(const data of [body,...outfit.garments])leases.push(createSkinnedAsset(T,data,rig,pool));}
 catch(error){const errors=[error];for(const h of leases.reverse())try{h.dispose();}catch(e){errors.push(e);}try{rig.skeleton.dispose();}catch(e){errors.push(e);}rig.group.clear();if(errors.length>1)throw new AggregateError(errors,'Infected outfit rollback failed');throw error;}
 const root=rig.group,features=civilianFeatures(rig,variant+1);let disposed=false,triangles=features.triangles;
 root.traverse(o=>{if(o.isSkinnedMesh){triangles+=o.geometry.index.count/3;o.frustumCulled=false;o.castShadow=true;}});
 function pose(a){
  const b=rig.bones,walk=['walk','chase','investigate'].includes(a.mode),running=a.mode==='chase',t=a.phase*(running?7.3:4.5),s=Math.sin(t),stride=running?.50:.29;
  for(const j of b)j.rotation.set(0,0,0);
  b[0].position.set(0,.87+(walk?.018*Math.abs(s):.004*Math.sin(t)),0);
  const limp=.5+.5*Math.sin(t*.73+variant*1.72);
  b[1].rotation.x=.12+.09*limp;b[2].rotation.z=.043*Math.sin(t*.57)+.04*limp;
  b[4].rotation.set(.08+.10*limp,.11*Math.sin(t*.43+variant),.07+.041*Math.sin(t*.62));
  for(const [u,k,sign] of [[11,5,-1],[14,8,1]]){b[u].rotation.x=walk?sign*s*stride*(sign>0?1:.71+.24*limp):0;b[u+1].rotation.x=walk?Math.max(0,-sign*s)*.5:0;b[u+2].rotation.x=-b[u].rotation.x-b[u+1].rotation.x*.6;b[k].rotation.x=-(running?.72:.38)+(walk?sign*s*.10:0);b[k].rotation.z=sign*.09;b[k+1].rotation.x=-.22;}
  if(a.mode==='strike'){const swing=infectedStrikePose(a.elapsed);b[5].rotation.x=-.65-swing*.9;b[8].rotation.x=-.72-swing*.8;b[1].rotation.x=.12+swing*.23;}
  if(a.mode==='stagger')b[1].rotation.x=-.18*Math.sin(Math.PI*Math.min(1,a.elapsed/.55));
  root.position.fromArray(a.position);root.rotation.set(0,a.yaw,0);
  if(a.mode==='dead'){root.rotation.x=-Math.PI/2;root.position.y+=.19;}
 }
 return {root,rig,pose,triangles,dispose(){if(disposed)return;disposed=true;root.removeFromParent();features.dispose();for(const h of leases)h.dispose();rig.skeleton.dispose();root.clear();}};
}
export function createInfectedSystem({parent,onError=()=>{}}={}){
 const group=new T.Group();group.name='Native infected patrols';parent?.add(group);const pool=createMaterialPool(T),live=new Map(),failed=new Set(),engaged=new Set();let closed=false,acc=0,stateRef=null,notice='',noticeTime=0;
 function remove(id){const o=live.get(id);if(o){o.releaseWearable?.();o.model.dispose();live.delete(id);}}
 function tick(state,world,dt,noise){
  if(closed||!Number.isFinite(dt)||dt<=0||dt>.25)return;stateRef=state;noticeTime=Math.max(0,noticeTime-dt);acc+=dt;
  const elapsed=infectedLocalBudget.stepSeconds;
  if(acc<elapsed-1e-9)return;acc=Math.max(0,acc-elapsed);
  const candidates=nearbyInfected(state);
  const wanted=new Set(candidates.map(v=>v.site.id));
  for(const id of engaged)if(!wanted.has(id))engaged.delete(id);
  for(const id of live.keys())if(!wanted.has(id))remove(id);
  let created=false;for(const {site:s,actor:a,d} of candidates){
   if(!engaged.has(s.id)&&d<infectedLocalBudget.mountWithin&&canOccupy(world,a.position,{radius:.28,height:1.68}))engaged.add(s.id);
   if(!engaged.has(s.id))continue;
   if(!created&&!live.has(s.id)&&d<infectedLocalBudget.mountWithin&&!failed.has(s.id)){
    let model,releaseWearable;
    try{
     model=makeInfectedModel(s.variant,pool);releaseWearable=world.wearables?.mountActor(s.id,model.rig);
     model.pose(a);group.add(model.root);live.set(s.id,{model,site:s,releaseWearable});created=true;
    }catch(error){
     failed.add(s.id);const errors=[error];
     for(const undo of [()=>releaseWearable?.(),()=>model?.dispose()])try{undo();}catch(e){errors.push(e);}
     onError('infected',s.id,errors.length===1?error:new AggregateError(errors,'Infected mount rollback failed'));
    }
   }
   const o=live.get(s.id);if(o)o.previous={position:a.position.slice(),yaw:a.yaw,phase:a.phase,elapsed:a.elapsed,mode:a.mode};
   // Resource mounting isn't simulation authority. Impact is withheld only
   // when required warning presentation cannot exist, preserving fairness.
   stepInfected(state,world,s,elapsed,{noise,canStrike:!!o});
  }
 }
 function render(residual=0){if(!stateRef)return;const t=Math.max(0,Math.min(1,(acc+residual)/infectedLocalBudget.stepSeconds));for(const [id,o] of live){const a=stateRef.world.actors[id];if(!a)continue;const p=o.previous??a,phaseDelta=(a.phase-p.phase+10000)%10000;const same=p.mode===a.mode;o.model.pose({...a,position:a.position.map((v,i)=>p.position[i]+(v-p.position[i])*t),yaw:mixAngle(p.yaw,a.yaw,t),phase:(p.phase+phaseDelta*t)%10000,elapsed:same?p.elapsed+(a.elapsed-p.elapsed)*t:a.elapsed});}}
 function attack(state,world){const result=melee(state,world,[...live.keys()].map(id=>state.world.actors[id]).filter(Boolean));notice=result.reason;noticeTime=1.35;return result;}
 function markers(){const actual=stateRef?.world.actors;return [...live.keys()].flatMap(id=>{const a=actual?.[id];return a?[{id,x:a.position[0],z:a.position[2],yaw:a.yaw,health:a.health,mode:a.mode}]:[];});}
 return {tick,render,attack,markers,warning:()=>noticeTime>0?notice:[...live.keys()].some(id=>['chase','strike'].includes(stateRef?.world.actors[id]?.mode))?'Infected nearby':'',stats:()=>({active:live.size,simulated:engaged.size,triangles:[...live.values()].reduce((n,o)=>n+o.model.triangles,0),actors:markers()}),close(){if(closed)return;closed=true;for(const id of [...live.keys()])remove(id);engaged.clear();failed.clear();stateRef=null;pool.dispose();group.removeFromParent();group.clear();}};
}
