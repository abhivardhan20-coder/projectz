/* One lightweight title layer per document; independent of session/renderer. */
import {readPreferences} from './presentation-settings.mjs';

export function createTitleIntro(doc,win){
 const title=doc.getElementById('title-screen'),menu=doc.getElementById('menu');
 if(!title||!menu)return {ready(){},fail(){},dismiss(){return false;}};
 const art=doc.getElementById('title-art'),fallback=doc.getElementById('title-fallback');
 const lockup=doc.getElementById('title-lockup'),brand=doc.getElementById('title-wordmark'),activity=doc.getElementById('title-activity');
 function stage(message){if(activity&&!finished)activity.textContent=message;}
 const lifetime=new win.AbortController(),options={signal:lifetime.signal};
 let ready=false,finished=false,timer=null;
 let storage;try{storage=win.localStorage;}catch{}
 const systemMotion=()=>win.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 const reduced=()=>systemMotion()||readPreferences(storage,systemMotion()).reducedMotion;
 const listen=(target,type,fn,extra={})=>target.addEventListener(type,fn,{...options,...extra});
 function finish(focus=false,restoreFocus=true){
  if(finished)return;finished=true;
  if(timer!==null)win.clearTimeout(timer);
  const restore=restoreFocus&&(focus||title.contains(doc.activeElement));
  lifetime.abort();title.remove();if(!ready)menu.inert=false;
  if(restore&&!menu.inert)doc.getElementById('game-title')?.focus({preventScroll:true});
 }
 // A real menu action owns the next surface. Remove the outgoing compositor
 // layer before starting expensive work, without stealing its focus or lock.
 function dismiss(){if(!ready||finished)return false;finish(false,false);return true;}
 function artwork(loaded){
  if(finished)return;
  title.dataset.art=loaded?'ready':'failed';
  art.hidden=!loaded;
  const branded=loaded&&(!brand||brand.naturalWidth===1064&&brand.naturalHeight===280);
  if(lockup)lockup.hidden=!branded;
  fallback.hidden=branded;
 }
 function menuReady(){
  if(finished||ready)return;ready=true;menu.inert=false;
  // Never hold up a ready application for slow artwork or reduced motion.
  if(reduced()||title.dataset.art==='pending'){finish();return;}
  stage('Main menu ready.');
  title.classList.add('leaving');
  // Transition events normally complete this; a bounded cleanup guard also
  // handles disabled CSS transitions, canceled animation or background tabs.
  timer=win.setTimeout(()=>finish(),450);
 }
 function fail(){
  if(finished||ready)return;
  const status=doc.getElementById('status');status.textContent='Game initialization failed. Reload to try again; existing saves are unchanged.';status.classList.add('danger');
  for(const id of ['continue','new','settings'])doc.getElementById(id).disabled=true;
  const retry=doc.createElement('button');retry.type='button';retry.textContent='Reload game';retry.onclick=()=>win.location.reload();status.parentElement.append(retry);
  finish();
 }
 stage('Loading game modules…');
 if(brand){
  const refresh=()=>artwork(art.naturalWidth===2048&&art.naturalHeight===1152);
  listen(brand,'load',refresh);listen(brand,'error',refresh);
 }
 menu.inert=true;title.dataset.reducedMotion=String(reduced());
 listen(art,'load',()=>artwork(art.naturalWidth===2048&&art.naturalHeight===1152));
 listen(art,'error',()=>artwork(false));
 if(art.complete)artwork(art.naturalWidth===2048&&art.naturalHeight===1152);
 listen(title,'transitionend',event=>{if(ready&&event.target===title&&event.propertyName==='opacity')finish();});
 listen(title,'transitioncancel',event=>{if(ready&&event.target===title&&event.propertyName==='opacity')finish();});
 listen(title,'click',event=>{event.preventDefault();event.stopImmediatePropagation();if(ready)finish();});
 listen(doc,'keydown',event=>{
  if(ready&&event.target!==doc&&menu.contains(event.target)){dismiss();return;}
  if(!['Escape','Enter','Space'].includes(event.code))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(ready&&!event.repeat)finish(true);
 },{capture:true});
 // The existing game entry remains a normal deferred module, so its full
 // graph completes before DOMContentLoaded. A failed graph must reveal a
 // recovery UI, not keep a static title blocking the page.
 listen(doc,'DOMContentLoaded',()=>{if(!ready)fail();},{once:true});
 title.focus({preventScroll:true});
 return {ready:menuReady,fail,stage,dismiss};
}
const intro=typeof document==='undefined'?null:createTitleIntro(document,window);
export function markMenuReady(){intro?.ready();}
export function titleActivity(message){intro?.stage(message);}

export function dismissReadyTitle(){return intro?.dismiss()??false;}
