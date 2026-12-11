/* UI preferences are deliberately separate from authoritative save data. */
export const preferenceKey='projectz-presentation-v1';
export const movementDefaults=Object.freeze({KeyW:'KeyW',KeyS:'KeyS',KeyA:'KeyA',KeyD:'KeyD'});
export const movementChoices=Object.freeze(['KeyW','KeyS','KeyA','KeyD','KeyZ','KeyX','KeyV','KeyJ','KeyU','KeyN','KeyY','Numpad8','Numpad2','Numpad4','Numpad6']);
export function normalizePreferences(raw={},reducedMotion=false){
 const bindings={...movementDefaults};
 if(raw?.bindings&&Object.keys(bindings).every(k=>movementChoices.includes(raw.bindings[k]))&&new Set(Object.keys(bindings).map(k=>raw.bindings[k])).size===4)
  for(const k of Object.keys(bindings))bindings[k]=raw.bindings[k];
 return {version:1,quality:['auto','low','high'].includes(raw?.quality)?raw.quality:'auto',
  sensitivity:typeof raw?.sensitivity==='number'&&Number.isFinite(raw.sensitivity)?Math.round(Math.max(.5,Math.min(2,raw.sensitivity))*10)/10:1,
  reducedMotion:typeof raw?.reducedMotion==='boolean'?raw.reducedMotion:!!reducedMotion,bindings};
}
export function readPreferences(storage,reducedMotion=false){
 try{return normalizePreferences(JSON.parse(storage?.getItem(preferenceKey)??'null'),reducedMotion);}
 catch{return normalizePreferences(null,reducedMotion);}
}
export function persistPreferences(storage,value){
 try{if(!storage)return false;storage.setItem(preferenceKey,JSON.stringify(normalizePreferences(value)));return true;}catch{return false;}
}
export function bindMovement(preferences,action,code){
 if(!Object.hasOwn(movementDefaults,action)||!movementChoices.includes(code))return null;
 const p=normalizePreferences(preferences),owner=Object.keys(p.bindings).find(k=>p.bindings[k]===code);
 if(owner&&owner!==action)return null;
 p.bindings[action]=code;return p;
}
export function movementCode(code,bindings){
 return Object.keys(movementDefaults).find(k=>bindings[k]===code)??(Object.hasOwn(movementDefaults,code)?null:code);
}
export const keyLabel=code=>code.startsWith('Key')?code.slice(3):code.replace('Numpad','Num ');

const heldGameplayControls=new Set([...Object.keys(movementDefaults),'ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','KeyC','KeyR']);
export const isHeldGameplayControl=code=>heldGameplayControls.has(code);
