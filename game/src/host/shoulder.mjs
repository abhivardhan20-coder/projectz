import * as T from '../vendor/three.mjs';
import {canOccupy} from '../player/navigation.mjs';
import {heightAt} from '../world/civil-mesh.mjs';
import {buildOutfit,generateMannequin,createRig,createMaterialPool,createSkinnedAsset} from '../assets/characters/clothing/clothing-r01/index.mjs';
import {civilianFeatures,finishBody} from '../world/civilian.mjs';
import {equippedLight} from '../gameplay/portable-light-state.mjs';
import {equippedWearable} from '../gameplay/wearable-state.mjs';

const clamp=T.MathUtils.clamp,rad=Math.PI/180;
export const shoulderFov=aspect=>2*Math.atan(Math.tan(35*rad)/aspect)/rad;
// A swept camera volume. Do not cross an unloaded cell, furniture, a closed
// door or an occupied stair riser. Retract immediately and ease out slowly.
export function cameraReach(world,eye,delta){
 const length=delta.length(),steps=Math.ceil(length/.24),p=[0,0,0];
 for(let i=1;i<=steps;i++){
  const k=i/steps;
  p[0]=eye.x+delta.x*k;p[1]=eye.y+delta.y*k-.17;p[2]=eye.z+delta.z*k;
  if(p[1]<heightAt(p[0],p[2])||!canOccupy(world,p,{height:.34,radius:.18}))return Math.max(0,(i-1)/steps-.018);
 }
 return 1;
}
// The canonical hoodie, shorts and sneakers use identical fabric shaders
// for trim, lining and panels. Preserve disconnected vertices, UVs, weights,
// dye and hard seams. Keep metal, thread and rubber separate from fabric.
export function batchGarment(data){
 const parts={};
 for(const [key,source] of Object.entries(data.parts)){
  const id=({trim:'main',lining:'main',panel:'main',midsole:'sole'})[key]??key;
  const target=parts[id]??=Object.fromEntries(Object.keys(source).map(k=>[k,[]]));
  const offset=target.position.length/3;
  for(const [channel,values] of Object.entries(source)){
   target[channel]=target[channel].concat(channel==='index'?values.map(i=>i+offset):values);
  }
 }
 return {...data,parts};
}
// Shape the canonical fleece in its bind pose, before batching and normal
// generation. The same continuous field moves panels, folds and seam copies
// together; existing vertex weights and UVs still drive the original rig.
export function drapeSurvivorHoodie(hoodie){
 const band=(y,center,width)=>Math.exp(-(((y-center)/width)**2));
 const smooth=T.MathUtils.smoothstep;
 for(const part of Object.values(hoodie.parts))for(let i=0;i<part.position.length;i+=3){
  const x=part.position[i],y=part.position[i+1],z=part.position[i+2],side=Math.sign(x),ax=Math.abs(x);
  const arm=smooth(ax,.185,.289),back=smooth(-z,.035,.107),front=smooth(z,.04,.112);
  const elbow=band(y,1.148,.071),cuff=band(y,.996,.031),hem=band(y,.936,.073);
  const crease=elbow*Math.sin(106*(y+.31*z)+2.2*side)+cuff*.38*Math.sin(146*y+7*x);
  const hang=hem*(Math.sin(79*y+18*x)+.39*Math.sin(51*y-31*x+.6));
  const shoulder=band(y,1.391,.075)*band(ax,.197,.085);
  const tension=back*band(y,1.242,.12)*Math.sin(71*x+13*y);
  part.position[i]+=side*(.0025*arm*crease-.0045*shoulder);
  part.position[i+1]-=.009*shoulder;
  part.position[i+2]+=Math.tanh(z*34)*(.0044*arm*crease+.0032*(1-arm)*hang+.0024*tension);
  const tone=1+.11*arm*crease+.085*(1-arm)*hang+.065*tension-.045*front*hem;
  for(let k=0;k<3;k++)part.color[i+k]*=tone;
 }
 return hoodie;
}
export function createSurvivor(world,state){
 const rig=createRig(T),pool=createMaterialPool(T),root=rig.group,parts=[];
 root.name='Hillview survivor';
 try{
  const outfit=buildOutfit([{id:'HD-01',color:'#555551',hood:'down'},{id:'SH-02',color:'#60594b'},{id:'SN-02',color:'#685f50'}],{lod:1,condition:{dirt:.24,wear:.28}});
  const skin=generateMannequin(outfit.garments);
  finishBody(skin);
  drapeSurvivorHoodie(outfit.garments[0]);
  for(const m of [skin,...outfit.garments.map(batchGarment)])parts.push(createSkinnedAsset(T,m,rig,pool));
  parts.push(civilianFeatures(rig));
  const pack=world.wearables?.survivorPack(rig);if(pack)parts.push(pack);
  const eye=new T.Vector3(),delta=new T.Vector3();
  let reach=null,phase=0,clock=0,stride=0,duck=0,swim=0,hit=0,use=0,health=state.player.health;
  let closed=false,eyeView=false,turn=0,lastYaw=state.player.yaw??0;
  function step(player,{velocity=[0,0,0],crouched=false,swimming=false,sprinting=false,melee=false,dt=0}={}){
   const b=rig.bones,speed=Math.hypot(velocity[0],velocity[2]),yaw=player.yaw;
   const forward=-Math.sin(yaw)*velocity[0]-Math.cos(yaw)*velocity[2];
   const side=Math.cos(yaw)*velocity[0]-Math.sin(yaw)*velocity[2];
   const ease=dt?1-Math.exp(-dt*15):1;
   const dy=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));lastYaw=yaw;
   turn+=(clamp(dt?dy/dt:0,-3,3)-turn)*ease;
   clock+=dt;stride+=(Math.min(1,speed/.9)-stride)*ease;
   duck+=(Number(crouched)-duck)*ease;swim+=(Number(swimming)-swim)*ease;
   phase+=speed*dt*Math.PI/(sprinting?1.07:crouched?.47:.74);
   if(health>player.health)hit=1;health=player.health;
   if(melee)use=1;
   use=Math.max(0,use-dt*2.45);hit=Math.max(0,hit-dt*3);
   const recoil=Math.sin(hit*Math.PI),action=Math.sin(use*Math.PI),s=Math.sin(phase);
   const direction=forward/Math.max(.01,speed),lateral=side/Math.max(.01,speed);
   const swing=stride*(sprinting?.71:.47),breath=Math.sin(clock*2.25);
   b[0].position.y=.87+.023*Math.abs(s)*stride+.003*breath-.36*duck+.21*swim;
   b[0].rotation.set(.81*swim,.09*s*stride,.034*s*stride);
   b[1].rotation.x=.09+.14*stride+.39*duck-.23*recoil;
   b[2].rotation.set(.017*breath,-.20*s*stride+.45*action-.032*turn,.055*lateral*stride-.015*turn);
   b[4].rotation.set(-.06-.15*stride-.25*duck+.11*recoil,.065*s*stride+.055*turn,.016*breath);
   for(const [k,u,sign] of [[5,11,-1],[8,14,1]]){
    const wave=sign*s,lift=Math.max(0,sign*Math.cos(phase))*stride;
    b[u].rotation.set(-wave*swing*direction-.95*duck,0,wave*swing*lateral);
    b[u+1].rotation.x=.07+.76*lift+1.76*duck;
    b[u+2].rotation.x=-b[u].rotation.x-b[u+1].rotation.x*.78;
    b[k].rotation.set(wave*swing*.80*direction-.105-.03*breath*sign-.15*duck-(k===5?action*1.08:0)-swim*(1.2+.81*wave),0,sign*(.025+.05*stride+.22*swim));
    b[k+1].rotation.x=-.19-stride*(sprinting?.79:.23)-.23*duck-.055*wave*stride;
    b[k+2].rotation.set(.09*wave*stride,.11*sign,-.095*sign);
   }
   pack?.sync();
  }
  function place(position,yaw,height){
   eye.copy(position);root.position.copy(eye);root.position.y-=height;root.rotation.y=yaw+Math.PI;
  }
  function project(camera,pitch,yaw,dt=0){
   const p=state.player;
   const close=eyeView||p.flashlight?.on||p.equippedTool||equippedLight(state)||equippedWearable(state)?.[1].visual.mount==='hand';
   const tilt=clamp(pitch-.10,-1.48,1.36);
   delta.set(.56,-.13,2.62).applyEuler(new T.Euler(tilt,yaw,0,'YXZ'));
   const free=close?0:cameraReach(world,eye,delta);
   reach=reach===null||dt===0||free<reach?free:reach+(free-reach)*(1-Math.exp(-dt*7));
   const shoulder=reach>.35;
   root.visible=shoulder&&p.health>0;
   camera.position.copy(eye);
   if(shoulder)camera.position.addScaledVector(delta,reach);
   camera.rotation.set(shoulder?tilt:pitch,yaw,0,'YXZ');
   const fov=shoulder?shoulderFov(camera.aspect)+Math.max(0,.85-reach)*32:66;
   if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
  }
  function dispose(){if(closed)return;closed=true;release();}
  return {root,step,place,project,dispose,switchView(){eyeView=!eyeView;reach=null;},stats:()=>({profile:'civilian',eyeView,visible:root.visible,reach,bones:rig.bones.length})};
 }catch(e){release();throw e;}
 function release(){root.removeFromParent();for(const p of parts.reverse())p.dispose();rig.skeleton.dispose();pool.dispose();root.clear();}
}
