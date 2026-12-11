import {fieldLocation as resolveFieldLocation} from './field-presentation.mjs';
import {bindMovement,keyLabel,movementChoices,movementDefaults,normalizePreferences} from './presentation-settings.mjs';
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
export const sectionTitle=text=>el('h3',text,'section-title');
const field=(label,input,hint)=>{const row=el('div',undefined,'setting-field'),title=el('label',label);title.htmlFor=input.id;row.append(title,input);if(hint){const p=el('p',hint,'hint');p.id=input.id+'-hint';input.setAttribute('aria-describedby',p.id);row.append(p);}return row;};
const option=(value,label)=>{const o=el('option',label);o.value=value;return o;};
export function renderSettings(content,preferences,{update,reset}){
 const grid=el('div',undefined,'field-settings-grid'),settings=el('section',undefined,'field-settings-column'),controls=el('section',undefined,'field-settings-column');grid.append(settings,controls);content.append(grid);
 settings.append(sectionTitle('Settings'));
 const quality=el('fieldset',undefined,'setting-field quality-field');quality.id='setting-quality';quality.append(el('legend','Graphics quality'));
 const segments=el('div',undefined,'field-segments');for(const [value,label] of [['auto','Adaptive'],['low','Low'],['high','High']]){
  const choice=el('label',undefined,'field-segment'),radio=el('input');radio.type='radio';radio.name='setting-quality';radio.id='setting-quality-'+value;radio.value=value;radio.checked=preferences.quality===value;radio.onchange=()=>{if(radio.checked)update({...preferences,quality:value});};choice.append(radio,el('span',label));segments.append(choice);
 }quality.append(segments);settings.append(quality,el('p','All presets render native 1920 × 1080. Adaptive adjusts scene detail; Low reduces scene complexity; High enables detailed lighting.','hint'));
 const sensitivity=el('input');sensitivity.id='setting-sensitivity';sensitivity.type='range';sensitivity.min='.5';sensitivity.max='2';sensitivity.step='.1';sensitivity.value=preferences.sensitivity;
 const readout=el('output',preferences.sensitivity.toFixed(2));readout.htmlFor=sensitivity.id;sensitivity.oninput=()=>readout.textContent=Number(sensitivity.value).toFixed(2);sensitivity.onchange=()=>update({...preferences,sensitivity:Number(sensitivity.value)});
 const sensitivityField=field('Mouse sensitivity',sensitivity,'Mouse-look speed, not movement or simulation.');sensitivityField.append(readout);settings.append(sensitivityField);
 const motion=el('input');motion.type='checkbox';motion.id='setting-motion';motion.setAttribute('aria-label','Reduced motion');motion.checked=preferences.reducedMotion;motion.onchange=()=>update({...preferences,reducedMotion:motion.checked});
 const toggle=el('label',undefined,'field-motion');toggle.id='setting-motion-control';toggle.append(motion,el('span','Off'),el('span','On'));const motionField=field('Reduced motion',toggle,'Minimize UI transitions and vertical camera damping.');motionField.firstChild.htmlFor=motion.id;motion.setAttribute('aria-describedby','setting-motion-control-hint');settings.append(motionField);
 const restore=el('button','Reset preferences');restore.type='button';restore.onclick=reset;restore.className='field-reset';settings.append(restore,el('p','Preferences apply immediately and are stored separately from your saved game.','hint'));
 controls.append(sectionTitle('Controls'),el('h4','Movement key bindings','field-subheading'));
 for(const [action,label] of Object.entries({KeyW:'Move forward',KeyS:'Move backward',KeyA:'Strafe left',KeyD:'Strafe right'})){
  const select=el('select');select.id='binding-'+action;for(const code of movementChoices){const o=option(code,keyLabel(code));o.disabled=Object.keys(movementDefaults).some(k=>k!==action&&preferences.bindings[k]===code);select.append(o);}select.value=preferences.bindings[action];select.onchange=()=>{const p=bindMovement(preferences,action,select.value);if(p)update(p);};controls.append(field(label,select));
 }
 controls.append(el('h4','Control reference','field-subheading'));
 const list=el('dl',undefined,'controls-list');for(const [key,action] of [['Shift','Sprint'],['C','Crouch'],['Mouse','Look · click world to capture'],['E','Interact'],['R','Search / hold to rest away from loot'],['Q','Melee'],['F / L','Flashlight / portable lighting'],['I / B','Inventory / wearable storage'],['H / T','Medical / tool mechanics'],['P / K','Power / kitchen control where available'],['M / Esc','Map / pause'],['↑ ↓ / ← →','Additional movement / turn']]){list.append(el('dt',key),el('dd',action));}controls.append(list);
 content.append(el('p','Desktop keyboard and mouse required for gameplay. Touch controls are not implemented.','field-device-note'));
}
export function isAvailableFocusTarget(node){
 return !!(node?.isConnected&&!node.disabled&&!node.closest('[hidden],[inert]'));
}
export function createPanelNavigation({overlay,menu,hud,heading,content}){
 let lastKey=null,returnFocus=null,revision=0;
 const controls=()=>[...overlay.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[href],[tabindex="0"]')].filter(n=>isAvailableFocusTarget(n)&&n.getClientRects().length&&(n.type!=='radio'||n.checked));
 function begin(key){
  const active=document.activeElement,same=!overlay.hidden&&key===lastKey,prior=controls(),index=same?prior.indexOf(active):-1,focusKey=same&&(active?.dataset?.focusKey??active?.id),scroll=same?content.scrollTop:0;
  if(overlay.hidden)returnFocus=active;
  lastKey=key;overlay.dataset.panel=key.split(':')[0];overlay.dataset.origin=key.startsWith('settings:')?key.slice(9):'game';const id=++revision;overlay.hidden=false;menu.inert=true;hud.inert=true;
  queueMicrotask(()=>{if(id!==revision||overlay.hidden)return;content.scrollTop=scroll;const next=controls();(focusKey&&next.find(n=>(n.dataset.focusKey??n.id)===focusKey)|| (index>=0?next[Math.min(index,next.length-1)]??heading:heading)).focus({preventScroll:true});});
 }
 function end({restore=true}={}){++revision;overlay.hidden=true;delete overlay.dataset.panel;delete overlay.dataset.origin;menu.inert=false;hud.inert=false;lastKey=null;if(restore&&isAvailableFocusTarget(returnFocus))returnFocus.focus({preventScroll:true});returnFocus=null;}
 function trap(event){
  if(overlay.hidden||event.key!=='Tab'||overlay.inert)return;
  const all=controls();if(!all.length){event.preventDefault();heading.focus();return;}
  const active=document.activeElement;if(!all.includes(active)||event.shiftKey&&active===all[0]||!event.shiftKey&&active===all.at(-1)){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus();}
 }
 document.addEventListener('keydown',trap);
 return {begin,end};
}
export function contextualPrompt(parts){
 return parts.filter(part=>typeof part==='string'&&part.trim()).join(' · ');
}
export function createVitals(root){
 const stats=[['health','Health'],['hunger','Hunger'],['thirst','Thirst'],['stamina','Stamina'],['fatigue','Fatigue'],['bleeding','Bleeding']];
 const rows=stats.map(([key,label])=>{const row=el('div',undefined,'vital'),name=el('span',label+' ','vital-name'),value=el('span','—','vital-value'),track=el('span',undefined,'vital-track'),fill=el('span',undefined,'vital-fill');track.setAttribute('aria-hidden','true');track.append(fill);row.append(name,value,track);root.append(row);return {key,row,value,fill,last:-1};});
 const notes=el('div','','hud-notes');root.append(notes);
 return (player,message='')=>{for(const r of rows){const n=Math.round(player[r.key]);if(n===r.last)continue;r.last=n;r.value.textContent=String(n).padStart(3,'0');r.fill.style.width=n+'%';r.row.dataset.alert=String(r.key==='bleeding'?n>0:r.key==='fatigue'?n>=75:n<=25);}if(notes.textContent!==message)notes.textContent=message;};
}

// Resolve labels from the canonical logical map, not the decorative UI art.
export function fieldLocation(position){
 const {id,name}=resolveFieldLocation(position);return {id,name};
}
export function createFieldLocation(root){
 const doc=root.ownerDocument,code=doc.createElement('span'),name=doc.createElement('span'),time=doc.createElement('small');
 code.className='place-id';time.className='place-time';root.replaceChildren(code,name,time);
 return (position,worldTime)=>{
  const p=fieldLocation(position),id=p.id?p.id+' / ':'',clock=String(Math.floor(worldTime/3600)%24).padStart(2,'0')+':'+String(Math.floor(worldTime/60)%60).padStart(2,'0');
  if(code.textContent!==id)code.textContent=id;if(name.textContent!==p.name)name.textContent=p.name;if(time.textContent!==clock)time.textContent=clock;
 };
}
