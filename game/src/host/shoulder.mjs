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
  const gather=shoulder*Math.sin(62*y-27*ax+11*z);
  part.position[i]+=side*(.004*arm*crease-.0045*shoulder+.0045*gather);
  part.position[i+1]-=.009*shoulder;
  part.position[i+2]+=Math.tanh(z*34)*(.0066*arm*crease+.0058*(1-arm)*hang+.0043*tension+.005*gather);
  const tone=1+.19*arm*crease+.14*(1-arm)*hang+.10*tension+.11*gather-.045*front*hem;
  for(let k=0;k<3;k++)part.color[i+k]*=tone;
 }
 return hoodie;
}
// Construction pieces are appended to the existing skin batches in bind
// space. None of these surfaces is a separate item or an extra draw.
export function tailor(outfit){
 const [hood,cargo,shoe]=outfit.garments;
 const pigment=new T.Color();
 function seam(part,bone,rows,hex,n=8){
  for(const [r,[x,y,z,w,d,shade=1]] of rows.entries()){
   pigment.setHex(hex).multiplyScalar(shade);
   const base=part.position.length/3;
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,k=base+j,h=base+(j+1)%n;
    part.position.push(x+Math.sin(a)*w,y,z+Math.cos(a)*d);
    part.color.push(pigment.r,pigment.g,pigment.b);
    part.uv.push(j/n,y+z);part.skinIndex.push(bone,0,0,0);part.skinWeight.push(1,0,0,0);
    if(r)part.index.push(k-n,h-n,k,k,h-n,h);
   }
  }
 }
 // Fleece is gathered at wrists and elbows. Shape each duplicate seam
 // vertex from the same bind coordinate to avoid cracks when it bends.
 for(const part of Object.values(hood.parts))for(let i=0;i<part.position.length;i+=3){
  const [x,y,z]=part.position.slice(i,i+3),s=Math.sign(x);
  const ax=Math.abs(x),u=T.MathUtils.smoothstep(ax,.17,.259);
  const center=.266-.044*T.MathUtils.smoothstep(y,1.08,1.42);
  const band=(h,spread)=>Math.exp(-(((y-h)/spread)**2));
  const fullness=.054*band(1.3,.075)-.19*band(.966,.047)-.085*band(1.14,.044);
  part.position[i]+=(x-s*center)*u*fullness-s*.016*band(1.384,.097)*u;
  part.position[i+2]+=u*(z-.007)*fullness;
  const waist=band(1.02,.14)*(1-u);
  part.position[i]*=1-.044*waist;
  part.position[i+2]+=.006*waist*Math.sin(59*y+12*x)*Math.sign(z);
 }
 for(const side of [-1,1]){
  const wrist=side<0?7:10,thigh=side<0?11:14,ankle=side<0?13:16;
  const a=side*.267,x=side*.106;
  // The native hoodie already has a skinned rib band. Fit that band
  // instead of surrounding it with a second rigid sleeve and raised ribs.
  const trim=hood.parts.trim;
  for(let i=0;i<trim.position.length;i+=3){
   const [px,y,z]=trim.position.slice(i,i+3);
   if(px*side<.215||y<.949||y>.999)continue;
   const angle=Math.atan2(z-.012,px-a),rib=.82+.11*Math.cos(angle*10);
   for(let k=0;k<3;k++)trim.color[i+k]*=rib;
  }
  // The turned inner facing bridges the open hem down to the wrist.
  // It mounts to the wrist just like the native end of the band.
  seam(trim,wrist,[[a,.952,.012,.028,.027],[a,.953,.012,.033,.032],[a,.956,.012,.037,.036]],0x45433e,18);
  // Gusseted bellows pocket with a nested turned edge and closure tab.
  seam(cargo.parts.panel,thigh,[[side*.177,.602,-.003,.006,.045],[side*.182,.614,-.003,.019,.058],[side*.185,.675,-.003,.023,.059],[side*.183,.718,-.003,.018,.056],[side*.179,.72,-.003,.011,.052]],0x655a46,12);
  seam(cargo.parts.panel,thigh,[[side*.202,.678,-.003,.008,.054],[side*.202,.683,-.003,.009,.061],[side*.190,.72,-.003,.015,.061],[side*.182,.727,-.003,.010,.057]],0x7c705a,12);
  // Bound pocket lip and reinforced vertical gusset on each thigh.
  seam(cargo.parts.trim,thigh,[[side*.207,.679,-.003,.004,.054],[side*.208,.684,-.003,.004,.055]],0x948263,10);
  for(const z of [-.049,.043])seam(cargo.parts.trim,thigh,[[side*.193,.612,z,.003,.003],[side*.199,.644,z,.003,.003],[side*.198,.678,z,.003,.003]],0x867453,5);
  for(const offset of [-.035,.035])seam(cargo.parts.trim,thigh,[[side*.211,.683,offset,.003,.009],[side*.212,.70,offset,.003,.009]],0x443b2c,6);
  // Worn rubber welt, padded collar, divided lacing over the instep.
  // Tint the actual asymmetric last. A second elliptical welt intersected
  // the forward rubber band and broke into black slivers during toe flex.
  const rim=shoe.parts.midsole;
  for(let i=0;i<rim.position.length;i+=3){
   const [u,v,w]=rim.position.slice(i,i+3);
   if(u*side<=0)continue;
   const dust=.77+.065*Math.cos(w*169+u*83)-.09*Math.exp(-(((v-.035)/.004)**2));
   rim.color[i]*=dust;rim.color[i+1]*=dust*.95;rim.color[i+2]*=dust*.82;
  }
  // Raised heel counter stitching stays clear of the plantar surface.
  seam(shoe.parts.trim,ankle,[[x,.067,-.069,.033,.009],[x,.073,-.071,.032,.009],[x,.102,-.06,.031,.008]],0x574b3d,10);
  seam(shoe.parts.trim,ankle,[[x,.106,-.012,.046,.057],[x,.126,-.012,.047,.058],[x,.138,-.012,.043,.055],[x,.139,-.012,.035,.046]],0x8d826c,16);
  for(let j=0;j<5;j++)for(const s of [-1,1]){
   const z=.036+j*.016,y=.134-j*.006;
   seam(shoe.parts.thread,ankle,[[x-s*.031,y-.009,z,.002,.002],[x,y+.003,z+.008,.0026,.0026],[x+s*.031,y-.013,z+.016,.002,.002]],0xb3a382,5);
  }
 }
 for(const g of outfit.garments)g.triangles=Object.values(g.parts).reduce((n,p)=>n+p.index.length/3,0);
}

export function createSurvivor(world,state){
 const rig=createRig(T),pool=createMaterialPool(T),root=rig.group,parts=[];
 root.name='Hillview survivor';
 try{
  const outfit=buildOutfit([{id:'HD-01',color:'#555551',hood:'down'},{id:'SH-02',color:'#60594b'},{id:'SN-02',color:'#685f50'}],{lod:1,condition:{dirt:.24,wear:.28}});
  const skin=generateMannequin(outfit.garments);
  finishBody(skin);
  drapeSurvivorHoodie(outfit.garments[0]);tailor(outfit);
  for(const m of [skin,...outfit.garments.map(batchGarment)])parts.push(createSkinnedAsset(T,m,rig,pool));
  parts.push(civilianFeatures(rig));
  const pack=world.wearables?.survivorPack(rig);if(pack)parts.push(pack);
  const eye=new T.Vector3(),delta=new T.Vector3();
  let reach=null,phase=0,clock=0,stride=0,duck=0,swim=0,hit=0,use=0,health=state.player.health;
  let drive=0,strafe=0,run=0;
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
   run+=(Number(sprinting)-run)*ease;
   const stepLength=.74+.33*run-.27*duck;
   phase+=speed*dt*Math.PI/stepLength;
   if(health>player.health)hit=1;health=player.health;
   if(melee)use=1;
   use=Math.max(0,use-dt*2.45);hit=Math.max(0,hit-dt*3);
   // Front-load the reach and return through guard. The old sine was still
   // nearly at full extension in the recorded recovery frame.
   const recoil=Math.sin(hit*Math.PI),action=Math.sin(Math.PI*(1-use*use)),s=Math.sin(phase);
   const direction=forward/Math.max(.01,speed),lateral=side/Math.max(.01,speed);
   drive+=(direction-drive)*ease;strafe+=(lateral-strafe)*ease;
   const swing=stride*(.47+.24*run),breath=Math.sin(clock*2.25);
   const transfer=stride*Math.cos(phase)*(1-swim);
   // Lower the pelvis by the loss of vertical reach at heel strike.
   // Sprint has a shorter stance interval, with both soles briefly clear.
   const half=stepLength*(.5-.15*run)*stride;
   const drop=.82-Math.sqrt(.82**2-(half*s)**2);
   const hip=.865-drop*(1-duck)+.003*breath-.323*duck+.21*swim;
   b[0].position.set(.022*transfer,hip,-.057*duck);
   b[0].rotation.set(.81*swim,.09*s*stride,-.043*transfer);
   b[1].rotation.x=.09+.14*stride+.39*duck-.23*recoil;
   b[2].rotation.set(.017*breath,-.20*s*stride+.45*action-.032*turn,.055*lateral*stride-.015*turn);
   b[4].rotation.set(-.06-.15*stride-.25*duck+.11*recoil,.065*s*stride+.055*turn,.016*breath);
   for(const [k,u,sign] of [[5,11,-1],[8,14,1]]){
    // Solve in the existing bind frame. The shin and thigh have
    // different lengths and the authored knee is 13 mm forward.
    const wave=sign*s,progress=((phase/(2*Math.PI)+(sign>0?.25:.75))%1);
    const support=.5-.15*run,flight=1-support;
    const t=Math.min(1,progress/flight),lift=Math.sin(Math.PI*t)**2*stride;
    const sweep=progress<flight?2*t*t*(3-2*t)-1:1-2*(progress-flight)/support;
    const z=half*sweep*drive-.019+.057*duck-.119*lift*run;
    const down=hip+.045-.095-lift*(.095+.136*run-.036*duck);
    const r2=z*z+down*down+(half*sweep*strafe)**2;
    const bend=Math.acos(clamp((r2-.4282**2-.3943**2)/(2*.4282*.3943),-.998,.993));
    const pitch=-Math.atan2(z,down)-Math.atan2(.3943*Math.sin(bend),.4282+.3943*Math.cos(bend))+.03036;
    const push=Math.max(0,-sweep)*lift*(1-duck)*(1-swim);
    b[u].rotation.set(pitch*(1-swim)-.4*wave*swim,0,Math.atan2(half*sweep*strafe,down));
    b[u+1].rotation.x=(bend-.1116)*(1-swim)+.52*lift*swim;
    b[u+2].rotation.x=-b[u].rotation.x-b[u+1].rotation.x+.26*push;
    b[u+2].rotation.z=-b[u].rotation.z;
    b[sign<0?17:18].rotation.x=-.18*push;
    b[k].rotation.set(wave*swing*.80*drive-.105-.03*breath*sign-.15*duck-(k===5?action*1.43:0)-swim*(1.2+.81*wave),0,sign*(.025+.05*stride+.22*swim));
    b[k+1].rotation.x=-.18-stride*(.21+.53*run)-.23*duck-.13*wave*stride-(k===5?.27*action:0);
    b[k+2].rotation.set(.09*wave*stride,.11*sign,-.095*sign);
   }
   pack?.sync(transfer,duck,swim);
  }
  function place(position,yaw,height){
   eye.copy(position);root.position.copy(eye);root.position.y-=height;root.rotation.y=yaw+Math.PI;
   // A standing legacy save may still have the bare terrain elevation.
   // Match the same road crown as navigation before the first displacement.
   const paved=world.modularRoads?.heightAt(eye.x,eye.z);
   if(Number.isFinite(paved)&&paved>root.position.y&&paved-root.position.y<=.32)root.position.y=paved;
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
