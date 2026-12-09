import {createPreservedFoodKit} from './kit.mjs';
import {requireDefinition} from './definitions.mjs';
import {projectHostBeans} from './state.mjs';
// Optional bridge for the existing B06 PZ-FOOD-004 definition. Not automatically
// registered: the caller owns the model lifetime, while ItemStore owns gameplay.
// Call sync after the existing inventory engine accepts a food preparation or consume action.
export function createHostPreservedFoodBridge(T,options={}){
 const kit=createPreservedFoodKit(T,options),views=new Map(),d=requireDefinition('PRES_CannedBeans');
 return {supports(item){return item?.definitionId===d.hostDefinitionId;},sync(item,{lod=1,freshnessPercent=100}={}){const state=projectHostBeans(d,item,{freshnessPercent});let view=views.get(item.instanceId);if(!view){view=kit.create(d.id,{instanceId:item.instanceId,state,lod});views.set(item.instanceId,view);}else{view.setLOD(lod);if(JSON.stringify(view.state)!==JSON.stringify(state))view.restore(state);}return view.root;},release(instanceId){const v=views.get(instanceId);if(!v)return false;v.release();views.delete(instanceId);return true;},dispose(){kit.dispose();views.clear();},stats:kit.stats};}
