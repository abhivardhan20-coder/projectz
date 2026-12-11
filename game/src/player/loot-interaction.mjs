/* Authoritative loot reach and action selection. Cheap distance checks precede
 * expensive collision, retail door and medical access checks. */
export function nearestFurnishingLoot(world,state,p,buildings=world.stream.activeBuildings()){
 let best;
 for(const a of buildings){
  let local;
  for(const f of a.furnishings??[]){
   if(!Object.keys(f.loot).length&&!Object.hasOwn(state.world.containers,f.id))continue;
   const reach=f.approach?1.25:1.8;
   let distance=Math.min(reach,best?.distance??Infinity),reachable=false;
   for(const approach of f.approaches??[f.approach??f.localPosition]){
    const q=a.localToWorld(approach),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
    if(d<distance){distance=d;reachable=true;}
   }
   if(!reachable)continue;
   if(f.officeStorage&&!a.officeControls?.canSearch(f.id,p,world))continue;
   if(world.medical?.owns(f.id)&&!world.medical.canSearch(f.id,p,world))continue;
   if(a.group.retail&&!a.group.retail.canLoot(f.id,local??=a.worldToLocal(p)))continue;
   if(a.group.utilityControls){const c=f.id.includes('DUMPSTER_LOOT')?a.group.utilityControls.find(c=>c.id==='waste:DUMPSTER_01'):null;if(c&&c.read().progress<.55)continue;}
   best={id:f.id,distance,label:f.id.split(':').at(-1),type:'container'};
  }
 }
 return best;
}
export function chooseInteraction(door,loot){
 return door?.kind==='equipment'?{...door,type:'door'}:loot&&(!door||loot.distance<door.distance)?loot:door?{...door,type:'door'}:null;
}
// Resolve on input, not on the slower HUD refresh. A cached prompt can refer
// to a departed chunk, a closed fixture, or a door whose target just changed.
export function dispatchInteraction(resolve,showContainer){
 const action=resolve();if(!action)return false;
 if(action.type==='door')return action.toggle();
 showContainer(action.id);return true;
}
