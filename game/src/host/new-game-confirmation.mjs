/* The existing session controller owns save inspection and initialization.
 * This small native HTML dialog only obtains one explicit decision. */
export function createNewGameConfirmation(doc){
 const dialog=doc.getElementById('new-game-confirmation'),yes=doc.getElementById('confirm-new-game'),no=doc.getElementById('cancel-new-game');
 const brand=doc.getElementById('confirmation-wordmark'),fallback=doc.getElementById('confirmation-brand-fallback');
 const art=()=>{const ok=brand.naturalWidth===500&&brand.naturalHeight===182;brand.hidden=!ok;fallback.hidden=ok;};
 brand.addEventListener('load',art);brand.addEventListener('error',art);art();
 let pending=null;
 function ask(){
  if(pending||dialog.open)return Promise.resolve(false);
  return new Promise((resolve,reject)=>{
   const lifetime=new AbortController();
   const token={resolve,lifetime};pending=token;
   const listen=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:lifetime.signal});
   const finish=accepted=>{
    if(pending!==token)return;
    pending=null;lifetime.abort();
    if(dialog.open)dialog.close();resolve(accepted);
   };
   listen(yes,'click',()=>finish(true));listen(no,'click',()=>finish(false));
   listen(dialog,'cancel',event=>{event.preventDefault();finish(false);});
   listen(dialog,'close',()=>{if(!dialog.open)finish(false);});
   // A native modal already blocks background pointer and focus input. The
   // existing gameplay overlay also has a document-level Tab handler; keep
   // modal keys from reaching it while the death screen is underneath.
   listen(doc,'keydown',event=>{
    if(!dialog.open)return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)finish(false);return;}
    if(event.key==='Tab'){event.preventDefault();event.stopImmediatePropagation();(doc.activeElement===yes?no:yes).focus();return;}
    if(event.key==='Enter'||event.key===' '){event.stopImmediatePropagation();if(event.repeat||![yes,no].includes(doc.activeElement))event.preventDefault();return;}
    event.stopImmediatePropagation();
   },{capture:true});
   listen(doc,'keyup',event=>{if(dialog.open&&['Enter',' ','Escape'].includes(event.key))event.stopImmediatePropagation();},{capture:true});
   listen(doc,'visibilitychange',()=>{if(doc.hidden)finish(false);});
   listen(doc.defaultView,'pagehide',()=>finish(false));
   try{dialog.showModal();no.focus({preventScroll:true});}
   catch(error){pending=null;lifetime.abort();reject(error);}
  });
 }
 return {ask,get active(){return pending!==null;}};
}

// Keep the observed revision from the original inspection across the user's
// decision. In particular, do not re-inspect and accept an unseen tab write.
export async function requestNewSession({inspect,confirm,verify,isCurrent,start}){
 const existing=await inspect();
 if(!isCurrent())return false;
 if(existing.exists&&!await confirm())return false;
 if(!isCurrent())return false;
 await verify();
 if(!isCurrent())return false;
 await start();return true;
}
