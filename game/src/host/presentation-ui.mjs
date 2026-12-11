import {sites,districts,scale} from '../world/layout.mjs';
import {bindMovement,keyLabel,movementChoices,movementDefaults,normalizePreferences} from './presentation-settings.mjs';
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
export const sectionTitle=text=>el('h3',text,'section-title');
const field=(label,input,hint)=>{const row=el('div',undefined,'setting-field'),title=el('label',label);title.htmlFor=input.id;row.append(title,input);if(hint){const p=el('p',hint,'hint');p.id=input.id+'-hint';input.setAttribute('aria-describedby',p.id);row.append(p);}return row;};
const option=(value,label)=>{const o=el('option',label);o.value=value;return o;};
export function renderSettings(content,preferences,{update,reset,compatibility=false}){
 content.append(el('p','Changes apply immediately. Preferences are stored on this browser, separately from your saved game.','hint'),sectionTitle('Graphics & camera'));
 const quality=el('select');quality.id='setting-quality';quality.append(option('auto','Adaptive (recommended)'),option('low','Low (reduced resolution)'),option('high','High'));quality.value=preferences.quality;
 quality.onchange=()=>update({...preferences,quality:quality.value});
 content.append(field('Graphics quality',quality,compatibility?'2D compatibility mode is active; this setting applies to native 3D when available.':'Adaptive preserves display-pixel clarity within GPU limits and adjusts scene detail. Low reduces resolution; High may enable directional shadows.'));
 const sensitivity=el('input');sensitivity.id='setting-sensitivity';sensitivity.type='range';sensitivity.min='.5';sensitivity.max='2';sensitivity.step='.1';sensitivity.value=preferences.sensitivity;
 const readout=el('output',preferences.sensitivity.toFixed(1)+'×');readout.htmlFor=sensitivity.id;sensitivity.oninput=()=>readout.textContent=Number(sensitivity.value).toFixed(1)+'×';sensitivity.onchange=()=>update({...preferences,sensitivity:Number(sensitivity.value)});
 const sensitivityField=field('Mouse sensitivity',sensitivity,'Changes mouse-look speed, not player movement or simulation.');sensitivityField.append(readout);content.append(sensitivityField);
 const motion=el('input');motion.type='checkbox';motion.id='setting-motion';motion.checked=preferences.reducedMotion;motion.onchange=()=>update({...preferences,reducedMotion:motion.checked});
 content.append(field('Reduced motion',motion,'Disables UI transitions and vertical camera damping. World simulation continues normally.'),sectionTitle('Movement bindings'));
 for(const [action,label] of Object.entries({KeyW:'Move forward',KeyS:'Move backward',KeyA:'Strafe left',KeyD:'Strafe right'})){
  const select=el('select');select.id='binding-'+action;for(const code of movementChoices){const o=option(code,keyLabel(code));o.disabled=Object.keys(movementDefaults).some(k=>k!==action&&preferences.bindings[k]===code);select.append(o);}select.value=preferences.bindings[action];
  select.onchange=()=>{const p=bindMovement(preferences,action,select.value);if(p)update(p);};content.append(field(label,select));
 }
 content.append(el('p','Arrow Up / Down also move; Left / Right turn. Interaction and safety controls keep their fixed keys.','hint'),sectionTitle('Controls'));
 const list=el('dl',undefined,'controls-list');for(const [key,action] of [['Shift','Sprint'],['C','Crouch'],['Mouse','Look (click world to capture)'],['E','Interact'],['R','Search / hold to rest away from loot'],['Q','Melee'],['F / L','Flashlight / portable lighting'],['I / B','Inventory / wearable storage'],['H / T','Medical / tool mechanics'],['P / K','Power / kitchen control where available'],['M / Esc','Map / pause']]){list.append(el('dt',key),el('dd',action));}content.append(list);
 const restore=el('button','Reset preferences');restore.type='button';restore.onclick=reset;content.append(restore,el('p','Desktop keyboard and mouse required for gameplay. Touch controls are not implemented.','hint'));
}
export function createPanelNavigation({overlay,menu,hud,heading,content}){
 let lastKey=null,returnFocus=null,revision=0;
 const controls=()=>[...overlay.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[href],[tabindex="0"]')].filter(n=>!n.hidden&&n.getClientRects().length);
 function begin(key){
  const active=document.activeElement,same=!overlay.hidden&&key===lastKey,prior=controls(),index=same?prior.indexOf(active):-1,scroll=same?content.scrollTop:0;
  if(overlay.hidden)returnFocus=active;
  lastKey=key;const id=++revision;overlay.hidden=false;menu.inert=true;hud.inert=true;
  queueMicrotask(()=>{if(id!==revision||overlay.hidden)return;content.scrollTop=scroll;const next=controls();(index>=0?next[Math.min(index,next.length-1)]??heading:heading).focus({preventScroll:true});});
 }
 function end({restore=true}={}){++revision;overlay.hidden=true;menu.inert=false;hud.inert=false;lastKey=null;if(restore&&returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus({preventScroll:true});returnFocus=null;}
 function trap(event){
  if(overlay.hidden||event.key!=='Tab'||overlay.inert)return;
  const all=controls();if(!all.length){event.preventDefault();heading.focus();return;}
  const active=document.activeElement;if(!all.includes(active)||event.shiftKey&&active===all[0]||!event.shiftKey&&active===all.at(-1)){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus();}
 }
 document.addEventListener('keydown',trap);
 return {begin,end};
}
export function createVitals(root){
 const stats=[['health','Health'],['hunger','Hunger'],['thirst','Thirst'],['stamina','Stamina'],['fatigue','Fatigue'],['bleeding','Bleeding']];
 const rows=stats.map(([key,label])=>{const row=el('div',undefined,'vital'),name=el('span',label+' ','vital-name'),value=el('span','—','vital-value'),track=el('span',undefined,'vital-track'),fill=el('span',undefined,'vital-fill');track.setAttribute('aria-hidden','true');track.append(fill);row.append(name,value,track);root.append(row);return {key,row,value,fill,last:-1};});
 const notes=el('div','','hud-notes');root.append(notes);
 return (player,message='')=>{for(const r of rows){const n=Math.round(player[r.key]);if(n===r.last)continue;r.last=n;r.value.textContent=String(n).padStart(3,'0');r.fill.style.width=n+'%';r.row.dataset.alert=String(r.key==='bleeding'?n>0:r.key==='fatigue'?n>=75:n<=25);}if(notes.textContent!==message)notes.textContent=message;};
}

// Resolve labels from the canonical logical map, not the decorative UI art.
export function fieldLocation(position){
 const valid=Array.isArray(position)&&position.length===3&&position.every(Number.isFinite);
 if(!valid)return {id:'',name:'Hillview'};
 const x=position[0]/scale,z=position[2]/scale,contains=b=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];
 const district=districts.find(d=>contains(d.bounds));
 if(!district)return {id:'',name:'Hillview'};
 const site=sites.find(s=>s.district===district.id&&contains(s.bounds));
 return {id:site?.id??district.id,name:district.name};
}
export function createFieldLocation(root){
 const doc=root.ownerDocument,code=doc.createElement('span'),name=doc.createElement('span'),time=doc.createElement('small');
 code.className='place-id';time.className='place-time';root.replaceChildren(code,name,time);
 return (position,worldTime)=>{
  const p=fieldLocation(position),id=p.id?p.id+' / ':'',clock=String(Math.floor(worldTime/3600)%24).padStart(2,'0')+':'+String(Math.floor(worldTime/60)%60).padStart(2,'0');
  if(code.textContent!==id)code.textContent=id;if(name.textContent!==p.name)name.textContent=p.name;if(time.textContent!==clock)time.textContent=clock;
 };
}
