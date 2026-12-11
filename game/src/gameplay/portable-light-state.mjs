import {canUsePoweredBench,chargedPercent} from './charging-policy.mjs';
/* HVR10 host-owned unique equipment ledger. No donor preview advancement. */
import {MODEL,STATE} from '../assets/equipment/portable-lighting.mjs';
export const LIGHT_DEFS=MODEL.CATALOG;
export const BATTERY_ITEMS=Object.freeze({AA:'battery',AAA:'battery_aaa',D:'battery_d',Pack:null});
export const LIGHT_MASS=Object.freeze(Object.fromEntries(Object.keys(LIGHT_DEFS).map((id,i)=>[id,[.16,.62,.055,.18,.32,.39,.75,.28][i]])));
const L='LIGHT_';
export const LIGHT_HOMES=Object.freeze({
 'light:A02:pocket':{site:'A02',asset:L+'PocketTorch',support:'bedside',charge:55,spares:1},
 'light:B01:emergency':{site:'B01',asset:L+'EmergencyLantern',support:'nightstand',charge:40,spares:2},
 'light:C01:emergency':{site:'C01',asset:L+'EmergencyLantern',support:'storage',charge:60},
 'light:D01:work':{site:'D01',asset:L+'RechargeableWorkLight',support:'staff',charge:42},
 'light:E01:work':{site:'E01',asset:L+'RechargeableWorkLight',support:'bench',charge:48},
 'light:E01:inspection':{site:'E01',asset:L+'InspectionLight',support:'shelf',charge:65},
 'light:F01:heavy':{site:'F01',asset:L+'HeavyDutyFlashlight',support:'cabinet',charge:50,spares:2},
 'light:G01-HOUSE:head':{site:'G01-HOUSE',asset:L+'Headlamp',support:'coffee-table',charge:65},
 'light:G01:camping':{site:'G01',asset:L+'CampingLantern',support:'shelf',charge:45}
});
const own=(o,k)=>Object.hasOwn(o??{},k),object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const posOK=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=300&&p[2]>=0&&p[2]<=300&&p[1]>=-10&&p[1]<=100;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stockId=id=>id.startsWith('light:legacy:');
const fresh=(asset,id,charge=100)=>{const s=STATE.newState(asset,id,{condition:'used',lod:1});s.cells.forEach(c=>c.charge=charge);return STATE.restoreState(s,s);};
export function makeLightRecord(id){if(!own(LIGHT_HOMES,id))throw Error('Unknown light home');const h=LIGHT_HOMES[id];return {version:1,origin:id,location:'home',container:null,position:null,mount:'stored',visual:fresh(h.asset,id,h.charge)};}
export function lightRecords(s){return Object.entries(s?.world?.portableLights??{});}
export function carriedLights(s){return lightRecords(s).filter(([,r])=>r.location==='carried');}
export function equippedLight(s){return carriedLights(s).find(([,r])=>r.mount!=='stored')??null;}
export const hasPortableHand=s=>equippedLight(s)?.[1].mount==='hand';
export function portableHudText(s){const lamp=equippedLight(s)?.[1]?.visual;if(!lamp)return '';const label=lamp.assetId==='LIGHT_HandheldFlashlight'?'Torch':LIGHT_DEFS[lamp.assetId].title;return '\n'+label+' '+Math.round(lamp.charge)+'% · '+lamp.mode;}
export function portableWeight(s){return carriedLights(s).reduce((n,[,r])=>n+LIGHT_MASS[r.visual.assetId],0);}
export function seedLight(s,id){const rows=s.world.portableLights??={};if(!own(rows,id))rows[id]=makeLightRecord(id);return rows[id];}
const canHand=s=>!s.player.equippedTool&&!Object.values(s.world.wearables??{}).some(r=>r.location==='carried'&&r.visual.mount==='hand')&&!s.player.flashlight?.on;
export function validatePortableState(s){
 const rows=s.world.portableLights;if(rows===undefined)return;
 if(!object(rows)||Object.keys(rows).length>2000)throw Error('Invalid lighting ledger');
 let equipped=0,charging=0;
 for(const [id,r] of Object.entries(rows)){
  if(!object(r)||r.version!==1||!['home','stock','carried','drop'].includes(r.location)||!['stored','hand','head'].includes(r.mount)||r.visual?.instanceId!==id)throw Error('Invalid light identity '+id);
  const h=LIGHT_HOMES[id],legacy=stockId(id)&&typeof r.origin==='string'&&id.startsWith('light:legacy:'+r.origin+':')&&/^\d+$/.test(id.slice(('light:legacy:'+r.origin+':').length));
  if(h?r.origin!==id||r.visual.assetId!==h.asset:!legacy||r.visual.assetId!==L+'HandheldFlashlight'||r.location==='home')throw Error('Invalid light origin '+id);
  const d=LIGHT_DEFS[r.visual.assetId];if(!d||!STATE.validState(r.visual,r.visual)||r.visual.charge!==STATE.powerCharge(r.visual)||r.visual.installed!==r.visual.cells.every(c=>c.installed))throw Error('Invalid portable charge');
  if(r.location==='stock'?!own(s.world.containers,r.container):r.container!==null)throw Error('Invalid light stock');
  if(r.location==='drop'?!posOK(r.position):r.position!==null)throw Error('Invalid light drop');
  if(r.mount!=='stored'){equipped++;if(r.location!=='carried'||r.mount==='head'&&d.id!==L+'Headlamp')throw Error('Invalid light mount');}
  if(r.visual.mode!=='off'&&r.mount==='stored'&&['carried','stock'].includes(r.location))throw Error('Dormant portable light active');
  if(r.visual.charging){charging++;if(r.location!=='carried'||r.mount!=='stored')throw Error('Invalid portable charging');}
 }
 if(equipped>1||charging>1||hasPortableHand(s)&&!canHand(s)||charging&&s.world.workshopCharging)throw Error('Conflicting light use');
}
function mutate(s,id,fn){const rows=s.world.portableLights;if(!own(rows,id)||s.player.health<=0)return false;const before=rows[id],r=structuredClone(before);try{if(fn(r)===false)return false;rows[id]=r;validatePortableState(s);return true;}catch{rows[id]=before;return false;}}
function command(r,c){const q=STATE.transition(r.visual,c);if(!q.ok)return false;r.visual=q.state;return true;}
function shut(r){r.mount='stored';command(r,{type:'setMode',mode:'off'});command(r,{type:'stopCharging'});}
export function migrateLegacyLights(s){
 const rows=s.world.portableLights??={};
 function convert(inv,origin,location){
  const n=inv.flashlight??0;if(!n)return;
  let index=0;for(let j=0;j<n;j++){while(own(rows,'light:legacy:'+origin+':'+index))index++;const id='light:legacy:'+origin+':'+index++;
   const visual=fresh(L+'HandheldFlashlight',id,location==='carried'&&j===0?(s.player.flashlight?.charge??100):100);
   const r={version:1,origin,location,container:location==='stock'?origin:null,position:null,mount:'stored',visual};rows[id]=r;
   if(location==='carried'&&j===0&&s.player.flashlight?.on&&visual.charge>0&&!equippedLight(s)&&!s.player.equippedTool&&!Object.values(s.world.wearables??{}).some(v=>v.location==='carried'&&v.visual.mount==='hand')){r.mount='hand';command(r,{type:'setMode',mode:'high'});}
  }
  delete inv.flashlight;
 }
 convert(s.player.inventory,'player','carried');delete s.player.flashlight;
 for(const [id,inv] of Object.entries(s.world.containers))convert(inv,id,'stock');
}
export function takeLight(s,id,kg){if(!Number.isFinite(kg)||kg<0)return false;return mutate(s,id,r=>{if(r.location==='carried'||kg+LIGHT_MASS[r.visual.assetId]>s.player.capacity+1e-8)return false;shut(r);r.location='carried';r.container=null;r.position=null;});}
export function storeLight(s,id,container){if(!own(s.world.containers,container))return false;return mutate(s,id,r=>{if(r.location!=='carried')return false;shut(r);r.location='stock';r.container=container;r.position=null;});}
export function dropLight(s,id,p){if(!posOK(p))return false;return mutate(s,id,r=>{if(r.location!=='carried')return false;shut(r);r.location='drop';r.container=null;r.position=p.slice();});}
export function mountLight(s,id,mount){return mutate(s,id,r=>{
 if(r.location!=='carried'||!['stored','hand','head'].includes(mount)||mount==='head'&&r.visual.assetId!==L+'Headlamp'||mount==='hand'&&!canHand(s))return false;
 if(mount!=='stored'&&equippedLight(s)&&equippedLight(s)[0]!==id)return false;
 shut(r);r.mount=mount;
 });}
const mechanical=new Set(['openBatteryCompartment','closeBatteryCompartment','setHeadlampTilt','setStrap','setStandAngle','setHandleAngle','setHookRotation','setPortFlap','setClip']);
export function controlLight(s,id,c){return mutate(s,id,r=>{if(r.location!=='carried'||!c||!mechanical.has(c.type)&&c.type!=='setMode'||c.type==='setMode'&&r.mount==='stored'&&c.mode!=='off')return false;return command(r,c);});}
export function controlPlacedLight(s,id,mode,near){if(!near)return false;return mutate(s,id,r=>['home','drop'].includes(r.location)&&command(r,{type:'setMode',mode}));}
export function switchLight(s){let e=equippedLight(s);if(!e){const candidate=carriedLights(s).find(([,r])=>r.visual.charge>0);if(!candidate||!mountLight(s,candidate[0],candidate[1].visual.assetId===L+'Headlamp'?'head':'hand'))return false;e=equippedLight(s);}return controlLight(s,e[0],{type:'setMode',mode:e[1].visual.mode==='off'?'high':'off'});}
export function replaceLightCells(s,id){
 const r=s.world.portableLights?.[id],d=LIGHT_DEFS[r?.visual?.assetId],item=BATTERY_ITEMS[d?.battery],inv=s.player.inventory;
 if(!r||r.location!=='carried'||!item||r.visual.door!==1||r.visual.charge>=99.9||(inv[item]??0)<d.count)return false;
 const ok=mutate(s,id,n=>{n.visual.cells.forEach(c=>{c.charge=100;c.installed=true;});n.visual=STATE.restoreState(n.visual,n.visual);return !!n.visual;});
 if(ok){inv[item]-=d.count;if(!inv[item])delete inv[item];}return ok;
}
export function chargeLight(s,id,allowed){if(!canUsePoweredBench(s,allowed)||s.world.workshopCharging)return false;
 return mutate(s,id,r=>{if(r.location!=='carried'||r.mount!=='stored'||lightRecords(s).some(([k,v])=>k!==id&&v.visual.charging))return false;return command(r,{type:'startCharging'});});}
export function stopLightCharge(s,id){return mutate(s,id,r=>command(r,{type:'stopCharging'}));}
export function tickPortableLights(s,dt,chargeAllowed=false,activePlaced=()=>false){
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const [id,r] of lightRecords(s)){
  const v=r.visual;if(v.charging){if(!canUsePoweredBench(s,chargeAllowed)||s.world.workshopCharging){command(r,{type:'stopCharging'});continue;}v.cells.forEach(c=>c.charge=chargedPercent(c.charge,dt));}
  else if(STATE.powerActive(v)){if(r.location!=='carried'&&!activePlaced(id)){command(r,{type:'setMode',mode:'off'});continue;}const drain=v.mode==='high'?.14:.045;v.cells.forEach(c=>c.charge=clamp(c.charge-dt*drain,0,100));}
  else continue;
  if(STATE.powerCharge(v)<=0)v.mode='off';if(STATE.powerCharge(v)>=100)v.charging=false;r.visual=STATE.restoreState(v,v);if(!r.visual)throw Error('Portable state advance invalid');
 }
}
