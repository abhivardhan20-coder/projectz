/* Presentation only. The host owns session generation, loading, simulation,
 * resource cleanup, saves, and the decision that the initial frame is ready. */
import {createHostYield} from '../core/host-yield.mjs';
export function createLoadingPresentation(doc,observe=()=>{}){
 const layer=doc.getElementById('session-loading'),menu=doc.getElementById('menu'),status=doc.getElementById('status'),progress=doc.getElementById('loading-progress');
 const home=status.parentElement,heading=doc.getElementById('session-loading-heading'),art=doc.getElementById('session-loading-art'),brand=doc.getElementById('session-loading-wordmark'),fallback=doc.getElementById('session-loading-brand-fallback');
 const worldArt=doc.getElementById('session-loading-world-art'),continueArt=doc.getElementById('session-loading-continue-art'),locationLabel=doc.getElementById('session-loading-location');
 const nativeArt=doc.getElementById('session-loading-native-art'),info=doc.getElementById('session-loading-info'),progressSlot=doc.getElementById('session-loading-progress-slot'),statusSlot=doc.getElementById('session-loading-status-slot');
 const verifyNativeArt=()=>{nativeArt.hidden=!(nativeArt.naturalWidth===2048&&nativeArt.naturalHeight===1152);};
 const verifyArt=()=>{art.hidden=!(art.naturalWidth===2048&&art.naturalHeight===1152);};
 const verifyBrand=()=>{const ok=brand.naturalWidth===1064&&brand.naturalHeight===280;brand.hidden=!ok;fallback.hidden=ok;};
 for(const [image,verify] of [[art,verifyArt],[nativeArt,verifyNativeArt],[brand,verifyBrand],...[worldArt,continueArt].filter(Boolean).map(i=>[i,()=>{i.hidden=!(i.naturalWidth===2048&&i.naturalHeight===1152);}]) ]){image.addEventListener('load',verify);image.addEventListener('error',verify);verify();}
 const defaultBackground='assets/ui/loading-initial.webp',nativeBackground='assets/ui/loading-native-assets.webp';
 const screens=Object.freeze({initial:{title:'Initializing Hillview',statusFirst:false},'native-assets':{title:'Preparing the World',statusFirst:true},'world-streaming':{title:'Entering Hillview',statusFirst:true},'continue':{title:'Resuming Survival',statusFirst:false}});
 // Idle prefetch is optional: begin() can start immediately with the black
 // fallback while artwork is loading. No waiting on decode or external URLs.
 function prepare(){if(!art.getAttribute('src'))art.setAttribute('src',defaultBackground);}
 let active=null,priorInert=false;
 const current=id=>active!==null&&active===id;
 const count=doc.getElementById('loading-count');
 let event=null,serial=0;
 function emit(fields){
  event=Object.freeze({...fields,timestamp:performance.now()});
  observe(event);
 }
 function settle(id,status='completed',failure=null){
  if(!current(id)||!event||!['running','pending'].includes(event.status))return false;
  if(!['completed','cancelled','failed','skipped'].includes(status))throw Error('Invalid loading outcome');
  if(status==='completed'&&event.total!==null&&event.completed!==event.total)throw Error('Incomplete measured operation');
  emit({...event,status,failure});
  if(status==='failed'||status==='cancelled')progress.hidden=true;
  return true;
 }
 // A change of operation is a success boundary only for atomic work.
 // Measured operations need a full count, or an explicit non-success outcome.
 function stage(id,message,measurement=null,options={}){
  if(!current(id)||event?.status==='failed'||event?.status==='cancelled')return false;
  if(typeof message!=='string'||!message.trim())throw Error('Invalid loading stage');
  const {completed=null,total=null,label=null}=measurement??{};
  if(measurement!==null&&(!Number.isSafeInteger(completed)||!Number.isSafeInteger(total)||total<=0||completed<0||completed>total||typeof label!=='string'||!label.trim()))throw Error('Invalid scoped loading progress');
  const screen=options.screen??layer.getAttribute('data-screen'),phase=options.phase??screen;
  const operation=options.operation??message,resource=options.resource??null;
  const same=event?.operation===operation&&event.screen===screen&&event.phase===phase&&event.status==='running';
  if(same&&event.total!==null){
   if(total!==event.total||event.unit!==label||completed<event.completed)return false;
   if(completed===event.completed&&message===event.message)return true;
  }
  if(!same){
   settle(id,event?.total!=null&&event.completed!==event.total?'skipped':'completed');
   serial++;
  }
  emit({generation:id,screen,phase,operation,serial,message,status:options.pending?'pending':'running',completed,total,unit:label,resource,failure:null});
  if(total!==null){progress.max=total;progress.value=completed;progress.setAttribute('aria-label',label);}
  else{progress.removeAttribute('value');progress.removeAttribute('max');progress.setAttribute('aria-label',message);}
  if(count){count.hidden=total===null;count.textContent=total===null?'':label+' · '+completed+' / '+total;}
  if(status.textContent!==message)status.textContent=message;
  return true;
 }
 // One stage-specific layout and the same semantic status/progress nodes.
 // The native plate is requested only when the real registry stage starts;
 // the initial plate remains underneath during its decode or failure.
 function applyScreen(name,title){
  const config=screens[name];layer.setAttribute('data-screen',name);heading.textContent=title??config.title;
  info.append(heading,...(config.statusFirst?[statusSlot,progressSlot]:[progressSlot,statusSlot]));
  if(locationLabel){locationLabel.hidden=name!=='world-streaming';(name==='world-streaming'?info:layer).append(locationLabel);}
  for(const [stage,image,path] of [['world-streaming',worldArt,'assets/ui/loading-world-streaming.webp'],['continue',continueArt,'assets/ui/loading-continue.webp']])if(name===stage&&image&&!image.getAttribute('src'))image.setAttribute('src',path);
  if(name==='initial')prepare();
  if(name==='native-assets'&&!nativeArt.getAttribute('src'))nativeArt.setAttribute('src',nativeBackground);
 }
 function screen(id,name,message,measurement=null){
  if(!current(id))return false;
  if(!Object.hasOwn(screens,name))throw Error('Invalid loading screen');
  if(!stage(id,message,measurement,{screen:name}))return false;applyScreen(name);return true;
 }
 function begin(id,{title,message='Initializing native renderer…',background=defaultBackground,screen:screenName='initial'}={}){
  if(active!==null)return false;
  if(!Number.isSafeInteger(id)||id<0)throw Error('Invalid loading generation');
  // Backgrounds are supplied by trusted application code, not URL params.
  if(!/^assets\/ui\/[a-z0-9-]+\.webp$/.test(background))throw Error('Invalid loading artwork path');
  if(!Object.hasOwn(screens,screenName))throw Error('Invalid loading screen');
  active=id;event=null;serial=0;priorInert=menu.inert;menu.inert=true;if(locationLabel)locationLabel.textContent='Location: Hillview';applyScreen(screenName,title);
  if(screenName==='initial'&&art.getAttribute('src')!==background){art.hidden=true;art.setAttribute('src',background);}
  doc.getElementById('session-loading-progress-slot').append(progress);
  doc.getElementById('session-loading-status-slot').append(status);
  status.classList.remove('danger');progress.hidden=false;stage(id,message);layer.hidden=false;layer.focus({preventScroll:true});return true;
 }
 // The panel controller has relinquished its focus trap. Keep this same
 // generation mounted and restore the resulting menu state on exit.
 function reclaim(id){
  if(!current(id))return false;
  priorInert=menu.inert;menu.inert=true;layer.focus({preventScroll:true});return true;
 }
 function finish(id){
  if(!current(id))return false;
  settle(id,'cancelled');layer.hidden=true;active=null;progress.hidden=true;progress.removeAttribute('value');progress.removeAttribute('max');progress.setAttribute('aria-label','Loading game resources');home.append(status,progress);menu.inert=priorInert;return true;
 }
 function location(id,text){if(!current(id))return false;if(locationLabel&&locationLabel.textContent!==text)locationLabel.textContent=text;return true;}
 return {prepare,begin,screen,stage,settle,reclaim,finish,current,location,get latest(){return event;},get active(){return active;}};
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
