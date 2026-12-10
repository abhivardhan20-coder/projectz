import {hasPortableHand} from './portable-light-state.mjs';
/* R05 wearable ownership. A shell is a unique item, not a stack or a
 * container. No capacity is granted: the existing player kg limit applies.
 * Empty-shell masses below are explicit host balance rules, NOT donor data.
 * Compartment volume/nesting are intentionally unsupported in this alpha. */
import {BAG_DEFINITIONS,requireBag,initialBagState,validateBagState,reduceBagState} from '../assets/equipment/wearable.mjs';
import {materialItems} from './resource-stock.mjs';
export const WEARABLE_RULES=Object.freeze(Object.fromEntries(BAG_DEFINITIONS.map((d,i)=>[d.id,Object.freeze({asset:d.id,canonical:d.hostCandidate,mass:[.35,.5,1.1,1.7,.65,.45,.2,.5][i],capacity:null})])));
export const WEARABLE_HOMES=Object.freeze({
 'wearable:A01:entry':{site:'A01',asset:'BAG_SmallCivilianBackpack',seed:42},
 'wearable:A02:bedroom':{site:'A02',asset:'BAG_SchoolBackpack',seed:42},
 'wearable:A04:bedroom':{site:'A04',asset:'BAG_WaistPouch',seed:42},
 'wearable:A05:bedroom':{site:'A05',asset:'BAG_DuffelBag',seed:42},
 'wearable:B01:unit':{site:'B01',asset:'BAG_SchoolBackpack',seed:42},
 'wearable:B02:unit':{site:'B02',asset:'BAG_DuffelBag',seed:42},
 'wearable:C01:staff':{site:'C01',asset:'BAG_MedicalShoulderBag',seed:42},
 'wearable:E01:storage':{site:'E01',asset:'BAG_UtilityBelt',seed:42},
 'wearable:F01:service':{site:'F01',asset:'BAG_WaistPouch',seed:42},
 'wearable:G01-HOUSE:storage':{site:'G01-HOUSE',asset:'BAG_HikingBackpack',seed:42},
 'wearable:G01:shed':{site:'G01',asset:'BAG_ExpeditionBackpack',seed:42}
});
const own=(o,k)=>Object.hasOwn(o??{},k),clone=v=>structuredClone(v),object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const posOK=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=300&&p[2]>=0&&p[2]<=300&&p[1]>=-10&&p[1]<=100;
export function makeWearableRecord(id){
 const spec=WEARABLE_HOMES[id];if(!own(WEARABLE_HOMES,id))throw Error('Unknown wearable identity');
 const d=requireBag(spec.asset),visual=initialBagState(d,{instanceId:id,seed:spec.seed,fullness:0,wear:.25,durability:75});
 for(const p of Object.values(visual.pouches))p.fullness=0;
 return {version:1,location:'home',drop:null,visual,detached:{}};
}
export function seedWearable(state,id){
 const rows=state.world.wearables??={};if(!own(rows,id))rows[id]=makeWearableRecord(id);return rows[id];
}
export function wearableRecords(state){return Object.entries(state?.world?.wearables??{});}
export function carriedWearables(state){return wearableRecords(state).filter(([,r])=>r.location==='carried');}
export function wearableMass(r){return WEARABLE_RULES[r.visual.assetId].mass+(r.visual.equipment.front?materialItems.rope.weight:0);}
export function wearableWeight(state){return carriedWearables(state).reduce((n,[,r])=>n+wearableMass(r),0);}
export function equippedWearable(state){return carriedWearables(state).find(([,r])=>r.visual.mount!=='stored')??null;}
export function hasWearableHand(state){return equippedWearable(state)?.[1].visual.mount==='hand';}
export function validateWearableState(state){
 const rows=state.world.wearables;if(rows===undefined)return;
 if(!object(rows)||Object.keys(rows).length>Object.keys(WEARABLE_HOMES).length)throw Error('Invalid wearable ledger');
 let equipped=0;
 for(const [id,r] of Object.entries(rows)){
  const home=WEARABLE_HOMES[id];if(!own(WEARABLE_HOMES,id)||!object(r)||r.version!==1||!['home','carried','drop'].includes(r.location)||!object(r.detached))throw Error('Invalid wearable record '+id);
  const d=requireBag(home.asset),s=validateBagState(d,r.visual);
  if(s.instanceId!==id||s.seed!==home.seed||s.fullness!==0||s.mount!=='stored'&&r.location!=='carried')throw Error('Invalid wearable ownership '+id);
  if(r.location==='drop'?!posOK(r.drop):r.drop!==null)throw Error('Invalid wearable position');
  if(s.mount!=='stored')equipped++;
  const gear=Object.entries(s.equipment);
  if(gear.some(([k,e])=>k!=='front'||e.assetId!=='SURV_RopeCoil'||e.instanceId!==id+':rope'))throw Error('Unsupported attachment');
  const parts=[...Object.entries(s.pouches),...Object.entries(r.detached)],expected=makeWearableRecord(id).visual.pouches;
  if(parts.length!==Object.keys(expected).length||new Set(parts.map(([k])=>k)).size!==parts.length||parts.some(([k,p])=>!own(expected,k)||p?.id!==expected[k].id||p.type!==expected[k].type||p.fullness!==0))throw Error('Invalid belt part ownership');
 }
 if(equipped>1||hasWearableHand(state)&&(state.player.equippedTool||state.player.flashlight?.on||hasPortableHand(state)))throw Error('Conflicting wearable mount');
}
function commit(state,id,change){
 const rows=state.world.wearables;if(!own(rows,id))return false;
 const old=rows[id],next=clone(old);try{if(change(next)===false)return false;rows[id]=next;validateWearableState(state);return true;}catch{rows[id]=old;return false;}
}
export function takeWearable(state,id,carriedKg){
 if(!Number.isFinite(carriedKg)||carriedKg<0||state.player.health<=0)return false;
 return commit(state,id,r=>{if(r.location==='carried'||carriedKg+wearableMass(r)>state.player.capacity+1e-8)return false;r.location='carried';r.drop=null;});
}
export function dropWearable(state,id,p){if(!posOK(p)||state.player.health<=0)return false;return commit(state,id,r=>{if(r.location!=='carried')return false;r.visual=reduceBagState(requireBag(r.visual.assetId),r.visual,{type:'setMount',mount:'stored'});r.location='drop';r.drop=p.slice();});}
export function equipWearable(state,id,mount){
 if(state.player.health<=0)return false;
 return commit(state,id,r=>{if(r.location!=='carried'||mount!=='stored'&&equippedWearable(state)?.[0]!==undefined&&equippedWearable(state)[0]!==id)return false;
  r.visual=reduceBagState(requireBag(r.visual.assetId),r.visual,{type:'setMount',mount});});
}
export function adjustWearable(state,id,cmd,{near=false}={}){
 if(state.player.health<=0||!cmd||!['openCompartment','closeCompartment','setZipperProgress','setCompression','adjustShoulderStrap','adjustSternumStrap','adjustHipBelt','adjustWaistCircumference','detachPouch','attachPouch'].includes(cmd.type))return false;
 return commit(state,id,r=>{
  if(r.location!=='carried'&&!near)return false;const d=requireBag(r.visual.assetId);
  if(cmd.type==='detachPouch'){if(!own(r.visual.pouches,cmd.slot))return false;r.detached[cmd.slot]=clone(r.visual.pouches[cmd.slot]);}
  if(cmd.type==='attachPouch'){const p=r.detached[cmd.slot];if(!own(r.detached,cmd.slot))return false;cmd={type:'attachPouch',slot:cmd.slot,id:p.id,pouchType:p.type,fullness:p.fullness};delete r.detached[cmd.slot];}
  r.visual=reduceBagState(d,r.visual,cmd);
 });
}
// One existing rope unit is reserved in the bag's attachment record. Its
// weight remains carried and it cannot simultaneously be crafted or stored.
export function ropeAttachment(state,id,attach){
 if(state.player.health<=0)return false;const old=state.world.wearables?.[id];if(!old||old.location!=='carried'||!['hiking','expedition'].includes(requireBag(old.visual.assetId).family))return false;
 const inv=state.player.inventory,n=inv.rope??0;
 if(attach?(n<1||!!old.visual.equipment.front):(!old.visual.equipment.front||n>=10000))return false;
 const ok=commit(state,id,r=>{r.visual=reduceBagState(requireBag(r.visual.assetId),r.visual,attach?{type:'attachEquipment',slot:'front',assetId:'SURV_RopeCoil',instanceId:id+':rope'}:{type:'detachEquipment',slot:'front'});});
 if(ok){const count=n+(attach?-1:1);if(count)inv.rope=count;else delete inv.rope;}return ok;
}
