/* Reserve ownership immediately after acquisition, before bounds/placement. */
export function releaseFurnishingSteps(steps){
 const errors=[];for(const step of steps)try{step();}catch(error){errors.push(error);}
 if(errors.length)throw new AggregateError(errors,'Furnishing cleanup failed');
}
export function createFurnishingScope(){
 const pending=new Set();let closed=false;
 function own(root,dispose){
  if(closed)throw Error('Furnishing scope closed');
  let active=true;
  const release=()=>{if(!active)return;active=false;pending.delete(release);releaseFurnishingSteps([()=>root?.removeFromParent(),dispose]);};
  pending.add(release);return release;
 }
 function close(){if(closed)return;closed=true;releaseFurnishingSteps([...pending].reverse());}
 return {own,close};
}
