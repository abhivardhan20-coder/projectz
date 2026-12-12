/* First native infected character pass. The existing clothing kit's 19-joint
 * fitting body is explicitly an interim art asset; no GLB or external models. */
import * as T from '../vendor/three.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {buildOutfit,generateMannequin,createRig,createMaterialPool,createSkinnedAsset} from '../assets/characters/clothing/clothing-r01/index.mjs';
import {nearbyInfected,infectedLocalBudget,stepInfected,melee,INFECTED_STRIKE_TIMING} from '../gameplay/infected-state.mjs';
import {civilianFeatures,finishBody} from './civilian.mjs';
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
 finishBody(body,variant+1);
 // Keep the six authored outfits and textile maps. Differential wear is
 // concentrated at cuffs, shoulder creases, hem, knees and boots.
 for(const g of outfit.garments){
  const shirt=g.variant.family==='TF'||g.variant.family==='LS';
  const garmentHem=g.coverage.hem??0;
  for(const p of Object.values(g.parts))for(let i=0;i<p.position.length;i+=3){
   const [x,y,z]=p.position.slice(i,i+3),fray=Math.sin(y*113+variant)*Math.cos(x*98-z*53);
   const hem=Math.exp(-(((y-garmentHem)/.048)**2));
   const soil=Math.max(0,1-y/.38),wear=1-.32*soil-.18*hem+.054*fray;
   if(y>1&&Math.abs(x)>.169)p.position[i+1]-=.012*(x<0?1:.35);
   if(y>.88&&y<1.51){
    const chest=Math.max(0,1-Math.abs(x)/.245);
    const seam=shirt?Math.exp(-(((y-1.38+.25*Math.abs(x))/.050)**2))*chest:0;
    const dust=shirt?Math.max(0,Math.sin(27*x+9*y+variant)*Math.cos(46*z-14*y+variant)):0;
    const sleeve=T.MathUtils.smoothstep(Math.abs(x),.165,.232);
    const bias=Math.sin(48*y+28*z+Math.sign(x)*variant);
    const gather=sleeve*Math.exp(-(((y-1.244)/.118)**2))*bias;
    p.position[i]+=.0075*Math.sign(x)*gather;
    p.position[i+1]-=.007*seam+.004*gather;
    const foldShadow=1-.24*dust*chest-.19*seam+.17*gather;
    const strain=Math.exp(-(((y-1.01)/.12)**2))+.58*Math.exp(-(((y-1.27)/.07)**2));
    const fold=strain*Math.cos(102*y+8*Math.sin(x*13+variant)+3*z);
    p.position[i+2]+=.0074*Math.tanh(z*40)*fold;
    const textile=(1+.195*fold-.14*strain)*foldShadow,patina=dust*chest;
    p.color[i]*=textile*(1+.060*patina);
    p.color[i+1]*=textile*(1+.018*patina);
    p.color[i+2]*=textile*(1-.065*patina);
   }
   for(let j=0;j<3;j++)p.color[i+j]*=wear;
  }
 }
 const leases=[];
 try{for(const data of [body,...outfit.garments])leases.push(createSkinnedAsset(T,data,rig,pool));}
 catch(error){const errors=[error];for(const h of leases.reverse())try{h.dispose();}catch(e){errors.push(e);}try{rig.skeleton.dispose();}catch(e){errors.push(e);}rig.group.clear();if(errors.length>1)throw new AggregateError(errors,'Infected outfit rollback failed');throw error;}
 const root=rig.group,features=civilianFeatures(rig,variant+1);let disposed=false,triangles=features.triangles;
 root.traverse(o=>{if(o.isSkinnedMesh){triangles+=o.geometry.index.count/3;o.frustumCulled=false;o.castShadow=true;}});
 function pose(a){
  const b=rig.bones,walk=['walk','chase','investigate'].includes(a.mode),running=a.mode==='chase',t=a.phase*(running?7.3:4.5),s=Math.sin(t+.17*Math.sin(t*.5+variant)),stride=(running?.50:.29)*Math.min(1,.32+Math.max(0,a.elapsed??0)*3.5);
  for(const j of b)j.rotation.set(0,0,0);
  const weight=walk?Math.cos(t):0;
  b[0].position.set(.021*weight,.87+(walk?-.024*s*s:.004*Math.sin(t)),0);
  b[0].rotation.set(0,.067*s,.039*weight);
  const limp=.5+.5*Math.sin(t*.73+variant*1.72);
  b[1].rotation.x=.12+.09*limp;b[2].rotation.z=.043*Math.sin(t*.57)+.053*limp;
  b[2].rotation.y=(walk?.14*s:.032*Math.sin(t*.43))-.08*limp;
  b[4].rotation.set(.08+.10*limp,.11*Math.sin(t*.43+variant),.07+.041*Math.sin(t*.62));
  for(const [u,k,sign] of [[11,5,-1],[14,8,1]]){
   const bend=walk?Math.max(0,sign*weight)*(running?.96:.57)*(sign<0?.74:1):0;
   b[u].rotation.x=(walk?-sign*s*stride*(sign>0?1:.71+.24*limp):0)-bend*.42;
   b[u+1].rotation.x=bend;b[u+2].rotation.x=-b[u].rotation.x-bend*.78;
   b[k].rotation.x=-(running?.68:.25)+sign*(.19*limp+(walk?s*.28:0))+.084*Math.cos(t*.68+sign);
   b[k].rotation.z=sign*(.067+.05*limp);b[k+1].rotation.x=-.22-.11*Math.sin(t*.51+sign);
   b[k+2].rotation.set(.24+.12*limp,.08*weight,sign*.14*limp);
  }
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
