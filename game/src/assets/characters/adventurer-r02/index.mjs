import {loadAdventurerTemplate} from './character-factory.mjs';
import {createAdventurerAnimation} from './animation-controller.mjs';
export {createAdventurerTemplate,loadAdventurerTemplate} from './character-factory.mjs';
export {createAdventurerAnimation,chooseLocomotion} from './animation-controller.mjs';
// A single local player presentation. No inventory grants, controller,
// camera, collision, renderer or independent animation loop.
export async function createPlayableAdventurer({firstPerson=true}={}){
 const template=await loadAdventurerTemplate();let instance,animation;
 try{
  instance=template.instantiate({firstPerson});animation=createAdventurerAnimation(instance);let health=null,done=false;
  function place(position,yaw,eye=0){instance.root.position.set(position[0]??position.x,(position[1]??position.y)-eye,position[2]??position.z);instance.root.rotation.y=yaw+Math.PI;}
  function step(player,{velocity=[0,0,0],sprinting=false,crouched=false,swimming=false,melee=false,dt=0}={}){
   const yaw=player.yaw,dx=velocity[0],dz=velocity[2],speed=Math.hypot(dx,dz);
   place(player.position,yaw);
   // No crouch/swim source clips or verified first-person arms yet. Avoid
   // showing an incorrect standing rig through the lower camera/water.
   instance.setVisible(!crouched&&!swimming&&player.health>0);
   if(health!==null&&player.health<health&&player.health>0)animation.trigger('HitRecieve');
   if(melee)animation.trigger(player.equippedTool?'Sword_Slash':'Punch_Right');
   health=player.health;animation.update(dt,{forward:-Math.sin(yaw)*dx-Math.cos(yaw)*dz,side:Math.cos(yaw)*dx-Math.sin(yaw)*dz,speed,sprinting,dead:player.health<=0});
  }
  return {root:instance.root,step,place,stats:()=>({...instance.stats(),animation:animation.stats()}),dispose(){if(done)return;done=true;animation.dispose();instance.dispose();template.dispose();}};
 }catch(error){animation?.dispose();instance?.dispose();template.dispose();throw error;}
}
