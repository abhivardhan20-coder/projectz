import {validateClimbingState} from './climbing-state.mjs';
import {validateShrubState} from './shrub-state.mjs';
import {clampVital as clamp,VITAL_TUNING as R} from './player-vitals.mjs';
export {damage} from './player-vitals.mjs';
import {assertPlainData} from '../core/plain-data.mjs';
import {validateCrocodileLedger} from './estuary-wildlife.mjs';
import {validateInfectedLedger} from './infected-state.mjs';
import {validateHenState,isHenEgg} from './hen-state.mjs';
import {portableWeight,validatePortableState,hasPortableHand} from './portable-light-state.mjs';
import {validateWearableState,wearableWeight,hasWearableHand} from './wearable-state.mjs';
import {validateMedicalFixtures} from './medical-state.mjs';
/* Versioned authoritative state for the first playable development integration. */
import {materialItems,RESOURCE_CAPS} from './resource-stock.mjs';
import {TOOL_ITEMS,isWorkshopItem,validToolContainer,dropId,validateWorkshopState,equipWorkshop,stopWorkshopCharge} from './workshop-state.mjs';
const immutableDefinitions=definitions=>Object.freeze(Object.fromEntries(Object.entries(definitions).map(([id,definition])=>[id,Object.freeze({...definition})])));
export const items=immutableDefinitions({...materialItems,...TOOL_ITEMS,cleaner:{name:'Household cleaner',weight:.55},detergent:{name:'Laundry detergent',weight:.8},medical_supplies:{name:'Medical supplies',weight:.12},shipping_case:{name:'Sealed shipping case',weight:4},rice_sack:{name:'Rice sack',weight:10},dry_goods_case:{name:'Dry goods case',weight:4},produce_crate:{name:'Produce crate',weight:3},flour_sack:{name:'Flour sack',weight:5},paper_goods:{name:'Paper goods',weight:.18},crackers:{name:'Crackers',weight:.13,food:10},juice:{name:'Apple drink',weight:.25,drink:16},soda:{name:'Soft drink',weight:.33,drink:14},yogurt:{name:'Yogurt',weight:.15,food:8},meal:{name:'Packaged meal',weight:.3,food:20},chips:{name:'Chips',weight:.09,food:8},chocolate:{name:'Chocolate bar',weight:.08,food:8},mints:{name:'Mints',weight:.05,food:2},lentils:{name:'Lentils',weight:.35,food:18},coffee:{name:'Cold brew',weight:.24,drink:12},cheese:{name:'Cheese',weight:.2,food:14},pickles:{name:'Pickles',weight:.35,food:8},toffee:{name:'Toffee',weight:.05,food:4},rice:{name:'Rice',weight:.4,food:18},lemon:{name:'Lemon',weight:.08,food:4},pear:{name:'Pear',weight:.15,food:9},tomato:{name:'Tomato',weight:.1,food:6},cucumber:{name:'Cucumber',weight:.16,food:6},pepper:{name:'Pepper',weight:.12,food:5},cabbage:{name:'Cabbage',weight:.25,food:7},broccoli:{name:'Broccoli',weight:.2,food:8},avocado:{name:'Avocado',weight:.17,food:12},cereal:{name:'Cereal box',weight:.35,food:21},milk:{name:'Milk carton',weight:.5,food:10,drink:15},jam:{name:'Fruit spread',weight:.32,food:18},pasta:{name:'Pasta or rice packet',weight:.42,food:20},bread:{name:'Bread',weight:.28,food:18},apple:{name:'Apple',weight:.14,food:9},orange:{name:'Orange',weight:.15,food:9,drink:4},banana:{name:'Banana',weight:.13,food:10},potato:{name:'Potato',weight:.15,food:8},onion:{name:'Onion',weight:.12,food:5},carrot:{name:'Carrot',weight:.1,food:7},lettuce:{name:'Lettuce',weight:.22,food:6},water:{name:'Water bottle',weight:.52,drink:28},beans:{name:'Canned beans',weight:.42,food:26},soup:{name:'Canned soup',weight:.42,food:22},tomatoes:{name:'Canned tomatoes',weight:.42,food:16},vegetables:{name:'Canned vegetables',weight:.4,food:18},fruit:{name:'Canned fruit',weight:.42,food:20},tuna:{name:'Canned tuna',weight:.14,food:19},meat:{name:'Canned meat',weight:.29,food:28},bandage:{name:'Bandage',weight:.06,heal:18},scrap:{name:'Metal scrap',weight:.35},wood:{name:'Wood',weight:.5},cloth:{name:'Cloth',weight:.08},tool:{name:'Workshop tool',weight:.8},egg:{name:'Egg',weight:.06,food:8},flashlight:{name:'Handheld flashlight',weight:.16},battery:{name:'AA battery',weight:.024},battery_aaa:{name:'AAA battery',weight:.012},battery_d:{name:'D battery',weight:.14}});
const recipe=(inputs,outputs)=>Object.freeze({inputs:Object.freeze(inputs),outputs:Object.freeze(outputs)});
export const recipes=Object.freeze({bandage:recipe({cloth:2},{bandage:1}),tool:recipe({scrap:3,wood:1},{tool:1})});
const safeId=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,100}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const copy=v=>structuredClone(v);
const record=o=>!!o&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
export function newGame(position){if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))throw Error('Invalid spawn');return {version:1,player:{position:[...position],yaw:0,health:100,hunger:100,thirst:100,stamina:100,fatigue:0,bleeding:0,inventory:{water:1,beans:1,bandage:1},capacity:16},world:{time:8*3600,power:true,containers:{},sites:{},actors:{}}};}
export function validateSave(v){const p=v?.player,w=v?.world;if(v?.version!==1||!p||!w||!Array.isArray(p.position)||p.position.length!==3||!p.position.every(Number.isFinite)||p.position[0]<0||p.position[0]>300||p.position[2]<0||p.position[2]>300||!Number.isFinite(p.yaw)||!Number.isFinite(p.capacity)||p.capacity<=0||p.capacity>200)throw Error('Invalid save');for(const k of ['health','hunger','thirst','stamina','fatigue','bleeding'])if(!Number.isFinite(p[k])||p[k]<0||p[k]>100)throw Error('Invalid player '+k);const checkInv=o=>{if(!record(o))throw Error('Invalid inventory');for(const [k,n] of Object.entries(o))if(!Object.hasOwn(items,k)||!Number.isSafeInteger(n)||n<0||n>10000)throw Error('Invalid item count '+k);};checkInv(p.inventory);if(p.meleeCooldown!==undefined&&(!Number.isFinite(p.meleeCooldown)||p.meleeCooldown<0||p.meleeCooldown>1))throw Error('Invalid melee cooldown');if(p.flashlight!==undefined&&(!p.flashlight||typeof p.flashlight.on!=='boolean'||!Number.isFinite(p.flashlight.charge)||p.flashlight.charge<0||p.flashlight.charge>100))throw Error('Invalid flashlight state');if(!Number.isFinite(w.time)||w.time<0||w.time>Number.MAX_SAFE_INTEGER||typeof w.power!=='boolean'||!record(w.containers)||!record(w.sites)||!record(w.actors))throw Error('Invalid world state');let nonfinite=false;assertPlainData(v,{maxValues:2000000,maxDepth:64,maxStringBytes:16*1024*1024,onNonfinite:()=>{nonfinite=true;}});for(const [id,o] of Object.entries(w.containers)){if(!safeId(id))throw Error('Invalid container ID');checkInv(o);}if(w.resourceStockRevision!==undefined){if(!w.resourceStockRevision||typeof w.resourceStockRevision!=='object'||Array.isArray(w.resourceStockRevision)||Object.entries(w.resourceStockRevision).some(([id,v])=>!Object.hasOwn(RESOURCE_CAPS,id)||v!==1))throw Error('Invalid resource stock migration');}if(w.waste!==undefined){if(!w.waste||typeof w.waste!=='object'||Array.isArray(w.waste))throw Error('Invalid waste state');for(const [id,s] of Object.entries(w.waste)){if(!['B:shared:waste:R05','C01:waste:R05','D01:waste:R05','E01:waste:DUMPSTER_LOOT'].includes(id)||!s||!['left','right'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1))throw Error('Invalid waste lid state '+id);}}validateWorkshopState(v);validateMedicalFixtures(v);validateWearableState(v);validatePortableState(v);validateHenState(v);validateCrocodileLedger(v);validateInfectedLedger(v);validateClimbingState(v);validateShrubState(v);if(nonfinite)throw Error('Nonfinite save data');return copy(v);}
export const inventoryWeight=inv=>Object.entries(inv).reduce((n,[k,c])=>n+(items[k]?.weight??0)*c,0);
export const carriedWeight=(state,inv=state.player.inventory)=>inventoryWeight(inv)+wearableWeight(state)+portableWeight(state);
function planTransfer(state,containerId,item,count,direction='take'){if(state.player.health<=0||!safeId(containerId)||!Object.hasOwn(items,item)||!Number.isSafeInteger(count)||count<=0||!['take','put'].includes(direction))return false;const c=state.world.containers[containerId];if(!Object.hasOwn(state.world.containers,containerId)||!record(c)||isHenEgg(containerId)&&(direction!=='take'||item!=='egg'||count!==1))return false;const p=state.player.inventory,[from,to]=direction==='take'?[c,p]:[p,c];if((from[item]??0)<count||(to[item]??0)+count>10000)return false;if(isWorkshopItem(item)&&(!validToolContainer(item,containerId)||count!==1||(to[item]??0)!==0||containerId===dropId(item)&&!state.world.workshopDrops?.[item]))return false;if(direction==='put'&&item==='duct_tape'&&containerId==='E01:BENCH_STORAGE'&&(to[item]??0)+count>1)return false;if(direction==='put'&&RESOURCE_CAPS[containerId]?.[item]!==undefined&&(to[item]??0)+count>RESOURCE_CAPS[containerId][item])return false;if(direction==='take'&&carriedWeight(state)+count*items[item].weight>state.player.capacity+1e-8)return false;return {from,to};}
export function canTransfer(state,containerId,item,count,direction='take'){return !!planTransfer(state,containerId,item,count,direction);}
export function transfer(state,containerId,item,count,direction='take'){const plan=planTransfer(state,containerId,item,count,direction);if(!plan)return false;const {from,to}=plan;from[item]-=count;if(!from[item])delete from[item];to[item]=(to[item]??0)+count;if(isWorkshopItem(item)){if(direction==='put'){if(item==='tool_drill')stopWorkshopCharge(state);if(state.player.equippedTool===item)equipWorkshop(state,null);}else if(containerId===dropId(item))delete state.world.workshopDrops[item];}return true;}
export function registerContainer(state,id,initial){if(!safeId(id))throw Error('Invalid container ID');if(Object.hasOwn(state.world.containers,id))return state.world.containers[id];if(!record(initial))throw Error('Invalid loot');for(const [k,n] of Object.entries(initial))if(!Object.hasOwn(items,k)||!Number.isSafeInteger(n)||n<0||n>10000)throw Error('Invalid loot');return state.world.containers[id]=copy(initial);}
export function consumptionAvailability(state,id){
 const p=state.player;
 if(p.health<=0)return {ok:false,reason:'player-unavailable'};
 if(!Object.hasOwn(items,id)||(!items[id].food&&!items[id].drink&&!items[id].heal))return {ok:false,reason:'not-consumable'};
 const count=p.inventory[id];if(!Number.isSafeInteger(count)||count<1||count>10000)return {ok:false,reason:'missing-item'};
 return {ok:true};
}
export function consume(state,id){
 if(!consumptionAvailability(state,id).ok)return false;
 const p=state.player,item=items[id];
 if(item.food)p.hunger=clamp(p.hunger+item.food);
 if(item.drink)p.thirst=clamp(p.thirst+item.drink);
 if(item.heal){p.health=clamp(p.health+item.heal);p.bleeding=clamp(p.bleeding-30);}
 if(--p.inventory[id]===0)delete p.inventory[id];return true;
}
// Prepare a prospective inventory without mutating ownership. Placement and
// cooking callers must validate their own approved catalog and destination.
export function planMaterialCosts(state,costs){
 const p=state.player;if(p.health<=0)return {ok:false,reason:'player-unavailable'};
 if(!record(costs)||!Object.keys(costs).length||!Object.entries(costs).every(([k,n])=>Object.hasOwn(items,k)&&Number.isSafeInteger(n)&&n>0&&n<=10000))return {ok:false,reason:'invalid-material-cost'};
 const inv={...p.inventory};
 for(const [k,n] of Object.entries(costs)){
  const available=inv[k]??0;
  if(available<n)return {ok:false,reason:'missing-ingredients',item:k,required:n,available};
  inv[k]-=n;if(!inv[k])delete inv[k];
 }
 return {ok:true,inv};
}
function planCraft(state,id){
 const p=state.player;if(p.health<=0)return {ok:false,reason:'player-unavailable'};
 if(!Object.hasOwn(recipes,id))return {ok:false,reason:'unknown-recipe'};
 const r=recipes[id],cost=planMaterialCosts(state,r.inputs);if(!cost.ok)return cost;
 const {inv}=cost;
 for(const [k,n] of Object.entries(r.outputs)){
  if((inv[k]??0)+n>10000)return {ok:false,reason:'output-stack-limit',item:k};
  inv[k]=(inv[k]??0)+n;
 }
 if(carriedWeight(state,inv)>p.capacity+1e-8)return {ok:false,reason:'carrying-limit'};
 return {ok:true,inv};
}
export function craftAvailability(state,id){
 const plan=planCraft(state,id);return plan.ok?{ok:true}:plan;
}
export function craft(state,id){
 const plan=planCraft(state,id);if(!plan.ok)return false;
 state.player.inventory=plan.inv;return true;
}
export function tickSurvival(state,dt,{moving=false,sprinting=false,resting=false,swimming=false}={}){
 if(!Number.isFinite(dt)||dt<0||dt>1)throw Error('Invalid simulation step');
 const p=state.player;if(p.health<=0)return;
 const exert=(moving&&sprinting)||swimming,canRest=resting&&!moving&&!swimming;
 if(moving&&exert)p.stamina=clamp(p.stamina-dt*(swimming?R.swimDrain:R.sprintDrain));
 else p.stamina=clamp(p.stamina+dt*(canRest?R.restRecovery:R.walkingRecovery));
 p.hunger=clamp(p.hunger-dt*(exert?R.exertionHunger:R.idleHunger));
 p.thirst=clamp(p.thirst-dt*(exert?R.exertionThirst:R.idleThirst));
 p.fatigue=clamp(p.fatigue+dt*(canRest?-R.restFatigueRecovery:exert?R.exertionFatigue:R.idleFatigue));
 if(!p.hunger||!p.thirst)p.health=clamp(p.health-dt*R.deprivationDamage);
 if(p.bleeding)p.health=clamp(p.health-dt*p.bleeding*R.bleedDamagePerUnit);
 state.world.time+=dt*R.gameSecondsPerSecond;
}

// One carried flashlight charge state. Older saves omit it and continue unchanged.
export function toggleFlashlight(state){const p=state.player;if(p.health<=0||!(p.inventory.flashlight>0)||(hasWearableHand(state)||hasPortableHand(state))&&!p.flashlight?.on)return false;p.flashlight??={on:false,charge:100};if(p.flashlight.charge<=0){p.flashlight.on=false;return false;}p.flashlight.on=!p.flashlight.on;return true;}
export function reloadFlashlight(state){const p=state.player;if(p.health<=0||!(p.inventory.flashlight>0)||!(p.inventory.battery>0))return false;p.flashlight??={on:false,charge:100};if(p.flashlight.charge>=99.9)return false;if(--p.inventory.battery===0)delete p.inventory.battery;p.flashlight.charge=100;return true;}
export function tickFlashlight(state,dt){const p=state.player,f=p.flashlight;if(!f)return;if(!(p.inventory.flashlight>0)){f.on=false;return;}if(f.on){f.charge=Math.max(0,f.charge-Math.max(0,dt)*.14);if(f.charge===0)f.on=false;}}
