/* Read-only presentation of the authoritative map and saved-session selection. */
import {sites,districts,scale,size} from '../world/layout.mjs';
const inside=(x,z,b)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];
export function mapPixels(position,pixels=600){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(pixels)||pixels<=0)return null;
 const dim=size*scale,[x,,z]=position;
 if(x<0||z<0||x>dim||z>dim)return null;
 return [x*pixels/dim,z*pixels/dim];
}
export function fieldLocation(position){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return {id:'',name:'Hillview',district:null};
 const x=position[0]/scale,z=position[2]/scale,d=districts.find(v=>inside(x,z,v.bounds)),site=d&&sites.find(v=>v.district===d.id&&inside(x,z,v.bounds));
 return {id:site?.id??d?.id??'',name:d?.name??'Hillview',district:d?.id??null};
}
export function destinationLabel(position){const p=fieldLocation(position);return p.district?'District: '+p.district+' / '+p.name:'Location: Hillview';}
// inspect() owns the observed revision; never re-read it after accepting an
// unseen concurrent write. An invalid/dead snapshot cannot become New Game.
function playableHealth(snapshot){
 const health=snapshot?.player?.health;
 return Number.isFinite(health)&&health>0;
}
export async function requestSavedSession({inspect,confirm,verify,isCurrent,start}){
 const result=await inspect();if(!isCurrent())return {started:false,reason:'stale'};
 if(!result.state)return {started:false,reason:result.exists?'invalid':'empty'};
 if(!playableHealth(result.state))return {started:false,reason:'dead'};
 if(result.recovered&&!await confirm())return {started:false,reason:'cancelled'};
 if(!isCurrent())return {started:false,reason:'stale'};
 await verify();if(!isCurrent())return {started:false,reason:'stale'};
 await start(result.state);return {started:true,reason:'started'};
}
export function playableSaveMessage(result){
 if(playableHealth(result?.state))return result.recovered?'A previous valid save is available.':'The last successful save remains available.';
 return result?.exists?'No playable saved game or recovery snapshot.':'No saved game exists';
}

export function saveFailureMessage(error){
 if(error?.name==='SaveConflictError')return 'Save changed in another tab. Continue the latest save before trying again.';
 if(error?.name==='QuotaExceededError')return 'Browser storage is full. Your existing save is unchanged.';
 if(error?.name==='SecurityError'||error?.name==='NotAllowedError')return 'Browser storage is unavailable. Your existing save is unchanged.';
 return 'Could not save. Existing records are unchanged.';
}
export function craftRejection(availability,definitions){
 const label=Object.hasOwn(definitions,availability.item)?definitions[availability.item].name:'the required item';
 if(availability.reason==='missing-ingredients')return 'Cannot craft: need '+label+' × '+availability.required+'; you have '+availability.available+'.';
 if(availability.reason==='carrying-limit')return 'Cannot craft: the result would exceed your carrying limit.';
 if(availability.reason==='output-stack-limit')return 'Cannot craft: the output stack is full.';
 return 'Cannot craft: this action is unavailable.';
}
export function itemStackWeight(definition,count){return (definition.weight*count).toFixed(2)+' kg';}
export function updateFieldLocation(root,location,time){
 const label=(location.id?location.id+' / ':'')+location.name+' · '+time;if(root.dataset.label===label)return false;
 root.dataset.label=label;const id=root.ownerDocument.createElement('span'),name=root.ownerDocument.createElement('span');id.className='place-id';id.textContent=location.id?location.id+' / ':'';name.textContent=location.name+' · '+time;root.replaceChildren(id,name);return true;
}
export function bindTransferSelection({container,carried,take,put,selection={},remember=()=>{}}){
 const groups={take:container,put:carried},buttons={take,put};
 const entries=kind=>[...groups[kind].querySelectorAll('[data-transfer-key]')];
 const action=(entry)=>entry.querySelector('[data-transfer-action]');
 function select(kind,key){
  const rows=entries(kind),chosen=rows.find(r=>r.dataset.transferKey===key)??rows[0];selection[kind]=chosen?.dataset.transferKey??null;
  for(const r of rows){const selected=r===chosen;r.dataset.selected=String(selected);r.querySelector('[data-transfer-select]').setAttribute('aria-pressed',String(selected));}
  buttons[kind].disabled=!chosen||!action(chosen)||action(chosen).disabled||action(chosen).dataset.transferUnavailable==='true';remember({...selection});
 }
 for(const kind of ['take','put']){
  for(const r of entries(kind))r.querySelector('[data-transfer-select]').onclick=()=>select(kind,r.dataset.transferKey);
  buttons[kind].onclick=()=>{const r=entries(kind).find(x=>x.dataset.transferKey===selection[kind]);const trigger=r&&action(r);if(r?.isConnected&&trigger&&!buttons[kind].disabled&&!trigger.disabled&&trigger.dataset.transferUnavailable!=='true')trigger.click();};select(kind,selection[kind]);
 }
}
