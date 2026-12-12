/* The existing session controller owns save inspection and initialization.
 * This small native HTML dialog only obtains one explicit decision. */
export function createNewGameConfirmation(doc,{dialogId='new-game-confirmation',yesId='confirm-new-game',noId='cancel-new-game',brandId='confirmation-wordmark',fallbackId='confirmation-brand-fallback'}={}){
 const dialog=doc.getElementById(dialogId),yes=doc.getElementById(yesId),no=doc.getElementById(noId);
 const brand=doc.getElementById(brandId),fallback=doc.getElementById(fallbackId);
 if(brand&&fallback){const art=()=>{const ok=brand.naturalWidth===1064&&brand.naturalHeight===280;brand.hidden=!ok;fallback.hidden=ok;};brand.addEventListener('load',art);brand.addEventListener('error',art);art();}
 let pending=null,acceptedHold=null;
 // Keep the accepted cinematic frame visible while the existing controller
 // verifies the observed save revision. Release in the same task that opens
 // loading (or in the failure/cancel cleanup), never briefly reveal the menu.
 function releaseAccepted(){
  if(!acceptedHold)return false;
  acceptedHold.abort();acceptedHold=null;yes.disabled=no.disabled=false;
  dialog.removeAttribute('aria-busy');if(dialog.open)dialog.close();return true;
 }
 function ask({retainAccepted=false}={}){
  if(pending||dialog.open)return Promise.resolve(false);
  return new Promise((resolve,reject)=>{
   const lifetime=new AbortController();
   const token={resolve,lifetime};pending=token;
   const listen=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:lifetime.signal});
   const finish=accepted=>{
    if(pending!==token)return;
    pending=null;lifetime.abort();
    if(accepted&&retainAccepted){
     acceptedHold=new AbortController();yes.disabled=no.disabled=true;dialog.setAttribute('aria-busy','true');
     dialog.addEventListener('cancel',event=>event.preventDefault(),{signal:acceptedHold.signal});
     dialog.addEventListener('close',()=>{if(!dialog.open)releaseAccepted();},{signal:acceptedHold.signal});
    }else if(dialog.open)dialog.close();
    resolve(accepted);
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
 return {ask,releaseAccepted,get active(){return pending!==null;},get acceptedPending(){return acceptedHold!==null&&dialog.open;}};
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
