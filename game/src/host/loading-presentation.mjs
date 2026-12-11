/* Presentation only. The host owns session generation, loading, simulation,
 * resource cleanup, saves, and the decision that the initial frame is ready. */
import {createHostYield} from '../core/host-yield.mjs';
export function createLoadingPresentation(doc){
 const layer=doc.getElementById('session-loading'),menu=doc.getElementById('menu'),status=doc.getElementById('status'),progress=doc.getElementById('loading-progress');
 const home=status.parentElement,heading=doc.getElementById('session-loading-heading'),art=doc.getElementById('session-loading-art'),brand=doc.getElementById('session-loading-wordmark'),fallback=doc.getElementById('session-loading-brand-fallback');
 const verifyArt=()=>{art.hidden=!(art.naturalWidth===2048&&art.naturalHeight===1152);};
 const verifyBrand=()=>{const ok=brand.naturalWidth===500&&brand.naturalHeight===182;brand.hidden=!ok;fallback.hidden=ok;};
 for(const [image,verify] of [[art,verifyArt],[brand,verifyBrand]]){image.addEventListener('load',verify);image.addEventListener('error',verify);verify();}
 const defaultBackground='assets/ui/loading-initial.webp';
 // Idle prefetch is optional: begin() can start immediately with the black
 // fallback while artwork is loading. No waiting on decode or external URLs.
 function prepare(){if(!art.getAttribute('src'))art.setAttribute('src',defaultBackground);}
 let active=null,priorInert=false;
 const current=id=>active===id;
 function stage(id,message,measurement=null){
  if(!current(id))return false;
  if(typeof message!=='string'||!message.trim())throw Error('Invalid loading stage');
  if(measurement!==null){const {completed,total,label}=measurement;if(!Number.isSafeInteger(completed)||!Number.isSafeInteger(total)||total<=0||completed<0||completed>total||typeof label!=='string'||!label.trim())throw Error('Invalid scoped loading progress');progress.max=total;progress.value=completed;progress.setAttribute('aria-label',label);}
  else{progress.removeAttribute('value');progress.removeAttribute('max');progress.setAttribute('aria-label','Loading game resources');}
  if(status.textContent!==message)status.textContent=message;
  return true;
 }
 function begin(id,{title='Initializing Hillview',message='Initializing native renderer…',background=defaultBackground}={}){
  if(active!==null)return false;
  if(!Number.isSafeInteger(id)||id<0)throw Error('Invalid loading generation');
  // Backgrounds are supplied by trusted application code, not URL params.
  if(!/^assets\/ui\/[a-z0-9-]+\.webp$/.test(background))throw Error('Invalid loading artwork path');
  active=id;priorInert=menu.inert;menu.inert=true;heading.textContent=title;
  if(art.getAttribute('src')!==background){art.hidden=true;art.setAttribute('src',background);}
  doc.getElementById('session-loading-progress-slot').append(progress);
  doc.getElementById('session-loading-status-slot').append(status);
  status.classList.remove('danger');progress.hidden=false;stage(id,message);layer.hidden=false;layer.focus({preventScroll:true});return true;
 }
 function finish(id){
  if(!current(id))return false;
  layer.hidden=true;active=null;progress.hidden=true;progress.removeAttribute('value');progress.removeAttribute('max');progress.setAttribute('aria-label','Loading game resources');home.append(status,progress);menu.inert=priorInert;return true;
 }
 return {prepare,begin,stage,finish,current,get active(){return active;}};
}

// A visible document gets a paint opportunity before synchronous startup
// work. If visibility changes, cancel the suspended frame and yield a task
// instead of indefinitely blocking background-tab initialization.
export async function yieldLoadingPaint(doc,wait=createHostYield()){
 const abort=new AbortController();
 const visibility=()=>{if(doc.hidden)abort.abort();};
 doc.addEventListener('visibilitychange',visibility);
 try{if(doc.hidden)await wait();else if(!await wait(abort.signal,{afterPaint:true}))await wait();}
 finally{doc.removeEventListener('visibilitychange',visibility);}
}

// The host invokes this only after validating required world/simulation state.
// Do not reveal the HUD on a stale generation or a lost/empty WebGL frame.
export async function submitInitialFrame({isCurrent,paint,render}){
 await paint();if(!isCurrent())throw Error('Startup superseded');
 await render();if(!isCurrent())throw Error('Startup superseded');
}
