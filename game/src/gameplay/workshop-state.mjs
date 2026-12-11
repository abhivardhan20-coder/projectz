import {hasPortableHand} from './portable-light-state.mjs';
/* HVR09 R03 host ownership. One canonical item per collectible source tool.
 * Inventory counts live only in survival-state containers / player inventory.
 * Mechanical controls are a separate, versioned projection of the native kit. */
import {hasWearableHand} from './wearable-state.mjs';
import {W} from '../assets/equipment/workshop.mjs';
export const TOOL_ITEMS=Object.freeze({
 tool_hammer:{name:'Claw hammer',weight:.65,asset:'TOOL_ClawHammer',home:'E01:BENCH_STORAGE'},
 tool_wrench:{name:'Adjustable wrench',weight:.48,asset:'TOOL_AdjustableWrench',home:'E01:BENCH_STORAGE'},
 tool_ratchet:{name:'Ratchet wrench',weight:.52,asset:'TOOL_RatchetWrench',home:'E01:BENCH_STORAGE'},
 tool_drill:{name:'Cordless drill',weight:1.65,asset:'TOOL_CordlessDrill',home:'E01:BENCH_STORAGE'},
 tool_screwdriver:{name:'Flathead screwdriver',weight:.16,asset:'TOOL_FlatheadScrewdriver',home:'A01:F0_GARAGE:workbench'},
 tool_pliers:{name:'Combination pliers',weight:.28,asset:'TOOL_CombinationPliers',home:'A06:F0_GARAGE:workbench'},
 tool_shears:{name:'Garden shears',weight:1.1,asset:'TOOL_GardenShears',home:'G01:garden-shears'}
});
export const TOOL_ALIASES=Object.freeze({
 'PZ-TOOL-002':'tool_hammer','PZ-TOOL-003':'tool_screwdriver','PZ-TOOL-004':'tool_wrench',
 'PZ-MAT-005':'duct_tape',TOOL_RepairTapeRoll:'duct_tape',TOOL_Nail:'nail',TOOL_Screw:'screw'
});
export const FIXTURE_TOOLS=Object.freeze({'E01:toolbox':'TOOL_Toolbox'});
const migration=Object.freeze({
 'E01:BENCH_STORAGE':{legacy:['tool_hammer','tool_wrench'],additional:['tool_ratchet','tool_drill','duct_tape']},
 'A01:F0_GARAGE:workbench':{legacy:['tool_screwdriver'],additional:[]},
 'A06:F0_GARAGE:workbench':{legacy:['tool_pliers'],additional:[]},
 'G01:garden-shears':{legacy:['tool_shears'],additional:[]}
});
export const isWorkshopItem=item=>Object.hasOwn(TOOL_ITEMS,item);
export const hasRepairTool=inv=>(inv.tool??0)>0||Object.keys(TOOL_ITEMS).some(k=>(inv[k]??0)>0);
export const dropId=item=>'workshop:drop:'+item;
export const validToolContainer=(item,id)=>!isWorkshopItem(item)||id===TOOL_ITEMS[item].home||id===dropId(item);
export function migrateWorkshopStock(state,id){
 const plan=migration[id],inv=state.world.containers[id];if(!plan||!inv)return;
 const versions=state.world.workshopStockRevision??={};if(versions[id]===3)return;
 // A legacy save may already have removed some generic tools. Preserve that
 // depletion: convert only remaining generic pieces, never refill them.
 const exists=k=>(state.player.inventory[k]??0)>0||Object.values(state.world.containers).some(v=>(v[k]??0)>0);
 let remaining=inv.tool??0;for(const k of plan.legacy)if(remaining>0&&!exists(k)){inv[k]=1;remaining--;}
 if(remaining)inv.tool=remaining;else delete inv.tool;
 for(const k of plan.additional)if(k==='duct_tape'?!Object.hasOwn(inv,k):!exists(k))inv[k]=1;
 versions[id]=3;
}
export function mechanicalAsset(key){return TOOL_ITEMS[key]?.asset??FIXTURE_TOOLS[key]??null;}
export function workshopChannels(key){return W.catalog[mechanicalAsset(key)]?.controls??{};}
export const mechanicalDefaults=key=>{
 const asset=mechanicalAsset(key);if(!asset)throw Error('Unknown workshop state '+key);
 const base=W.defaults(asset);
 if(key==='E01:toolbox')return {...base,latchL:1,latchR:1,lid:70,stock:0};
 if(key==='tool_drill')return {...base,bit:1,charge:72,trigger:0,speed:160};
 if(key==='tool_ratchet')return {...base,socket:13,spin:0};
 return base;
};
export function controlsFor(state,key){
 const asset=mechanicalAsset(key);if(!asset)return null;
 const m=state.world.workshopControls??={};
 return m[key]??=(mechanicalDefaults(key));
}
export function setWorkshopControl(state,key,control,value){
 if(state.player.health<=0)return {ok:false,reason:'Player unavailable'};
 const asset=mechanicalAsset(key);
 if(!asset||control==='charge'||(key==='E01:toolbox'&&control==='stock'))return {ok:false,reason:'Host-owned state'};
 if(isWorkshopItem(key)&&state.player.equippedTool!==key)return {ok:false,reason:'Equip this tool first'};
 if(key==='tool_drill'&&control==='battery')return {ok:false,reason:'Battery stays with the drill assembly'};
 if(key==='tool_drill'&&state.world.workshopCharging&&['trigger','speed','bit','reverse','torque'].includes(control))return {ok:false,reason:'Stop charging first'};
 const current=state.world.workshopControls?.[key]??mechanicalDefaults(key);
 // Source command wrapper also enforces the organizer/lid closing interlock.
 if(asset==='TOOL_Toolbox'&&control==='lid'&&value<50&&!current.tray)return {ok:false,reason:'Reinsert the organizer before closing'};
 const result=W.transition(asset,current,control,value);if(result.ok)(state.world.workshopControls??={})[key]=result.state;
 return result;
}
export function equipWorkshop(state,item){
 if(item===null){const old=state.player.equippedTool;if(old==='tool_drill')controlsFor(state,old).trigger=0;if(old==='tool_ratchet')controlsFor(state,old).spin=0;delete state.player.equippedTool;return true;}
 if(state.player.health<=0||!isWorkshopItem(item)||(state.player.inventory[item]??0)!==1||hasWearableHand(state)||hasPortableHand(state))return false;
 equipWorkshop(state,null);state.player.equippedTool=item;return true;
}
export function stopWorkshopCharge(state){
 if(!state.world.workshopCharging)return;
 const drill=controlsFor(state,'tool_drill');drill.battery=1;drill.trigger=0;delete state.world.workshopCharging;
}
export function validateWorkshopState(state){
 const {player:p,world:w}=state,revision=w.workshopStockRevision??{},mechanics=w.workshopControls??{},drops=w.workshopDrops??{};
 for(const o of [revision,mechanics,drops])if(!o||typeof o!=='object'||Array.isArray(o))throw Error('Invalid workshop state');
 for(const [id,v] of Object.entries(revision))if(!Object.hasOwn(migration,id)||v!==3)throw Error('Invalid workshop migration');
 for(const [key,s] of Object.entries(mechanics)){
  const asset=mechanicalAsset(key),d=W.catalog[asset];if(!d||!s||typeof s!=='object'||Array.isArray(s))throw Error('Unknown workshop mechanics');
  if(Object.keys(s).length!==Object.keys(d.controls).length)throw Error('Invalid workshop channel count');
  for(const [k,v] of Object.entries(s)){const c=d.controls[k];if(!c||!Number.isFinite(v)||(c.type==='select'?!c.options.includes(v):v<c.min||v>c.max))throw Error('Invalid workshop channel '+key+':'+k);}
  if(asset==='TOOL_Toolbox'&&(s.lid>0&&(!s.latchL||!s.latchR)||!s.tray&&s.lid<50))throw Error('Invalid workshop mechanical configuration');
  if(key==='E01:toolbox'&&s.stock!==0)throw Error('Toolbox contents are host-owned');
 }
 for(const item of Object.keys(TOOL_ITEMS)){
  let n=p.inventory[item]??0;for(const [id,inv] of Object.entries(w.containers)){if((inv[item]??0)>0&&!validToolContainer(item,id))throw Error('Invalid tool storage '+id);n+=inv[item]??0;}
  if(n>1)throw Error('Duplicate workshop tool '+item);
  const dp=drops[item],stock=w.containers[dropId(item)]?.[item]??0;
  if(!!dp!==!!stock)throw Error('Invalid workshop drop ownership');
 }
 for(const [item,dp] of Object.entries(drops))if(!isWorkshopItem(item)||!Array.isArray(dp)||dp.length!==3||!dp.every(Number.isFinite)||dp[0]<0||dp[0]>300||dp[2]<0||dp[2]>300||dp[1]<-10||dp[1]>40)throw Error('Invalid workshop drop position');
 if(p.equippedTool!==undefined&&(!isWorkshopItem(p.equippedTool)||p.inventory[p.equippedTool]!==1))throw Error('Invalid equipped tool');
 if(w.workshopCharging!==undefined&&(w.workshopCharging!==true||p.inventory.tool_drill!==1||mechanics.tool_drill?.battery!==0))throw Error('Invalid charging state');
 return state;
}
