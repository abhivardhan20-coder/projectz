/* Presentation only: consume accepted movement and existing action events.
 * Retain all original clips; no new combat/movement capability is granted. */
import * as T from '../../../vendor/three.mjs';
const priorities={Interact:1,Punch_Left:2,Punch_Right:2,Sword_Slash:2,HitRecieve:3,HitRecieve_2:3,Death:4};
export function chooseLocomotion({forward=0,side=0,speed=0,sprinting=false}={}){
 if(speed<.06)return {name:'Idle_Neutral',rate:1};
 // Directional run clips are authored. Walk has no separate strafe/backward
 // variant; keep the actual Walk clip, not a fabricated missing animation.
 if(!sprinting)return {name:'Walk',rate:Math.max(.55,Math.min(1.8,speed/2.6))};
 const name=Math.abs(side)>Math.abs(forward)?(side<0?'Run_Left':'Run_Right'):forward<0?'Run_Back':'Run';
 return {name,rate:Math.max(.65,Math.min(1.5,speed/4.8))};
}
export function createAdventurerAnimation(instance,{fade=.16}={}){
 const mixer=new T.AnimationMixer(instance.root),actions=new Map([...instance.byName].map(([name,clip])=>[name,mixer.clipAction(clip)]));
 const retiring=new Map();let current=null,oneShot=null,priority=0,dead=false,disposed=false,motion={name:'Idle_Neutral',rate:1};
 function play(name,once,rate=1){
  const action=actions.get(name);if(!action)throw Error('Missing source animation '+name);
  if(current===action&&!once){action.setEffectiveTimeScale(rate);return;}
  retiring.delete(action);const previous=current;
  action.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
  action.clampWhenFinished=once;action.play();
  if(previous&&previous!==action){if(fade>0){action.crossFadeFrom(previous,fade,false);retiring.set(previous,fade);}else previous.stop();}
  current=action;
 }
 const finished=e=>{if(e.action!==current||!oneShot||dead)return;oneShot=null;priority=0;play(motion.name,false,motion.rate);};
 mixer.addEventListener('finished',finished);play(motion.name,false);
 function trigger(name){
  const next=priorities[name];if(disposed||dead||!next||next<priority)return false;
  oneShot=name;priority=next;dead=name==='Death';play(name,true);return true;
 }
 function update(dt,frame={}){
  if(disposed||frame.paused)return;
  motion=chooseLocomotion(frame);
  if(frame.dead&&!dead)trigger('Death');
  if(!oneShot)play(motion.name,false,motion.rate);
  const elapsed=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
  mixer.update(elapsed);
  for(const [action,left] of retiring){const t=left-elapsed;if(t<=0){if(action!==current)action.stop();retiring.delete(action);}else retiring.set(action,t);}
  // Nonlocal character consumers update skinned bounds after animation.
  instance.refreshBounds();
 }
 return {trigger,update,stats:()=>({clip:current?.getClip().name.split('|').at(-1),oneShot,dead,time:current?.time??0}),dispose(){if(disposed)return;disposed=true;mixer.removeEventListener('finished',finished);mixer.stopAllAction();mixer.uncacheRoot(instance.root);retiring.clear();}};
}
