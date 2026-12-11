/* One bounded import/constructor operation per subsystem per session.
 * The owner supplies its generation check and keeps disposal ownership.
 * A failed import never permanently occupies the pending slot. */
export function createSessionActivation({load,activate,isCurrent,onError=()=>{},now=()=>performance.now(),maxAttempts=3,retryDelay=1000}){
 let pending=null,value=null,attempts=0,retryAt=0,error=null;
 function request(){
  if(!isCurrent())return Promise.resolve(null);
  if(value)return Promise.resolve(value);
  if(pending)return pending;
  if(attempts>=maxAttempts||now()<retryAt)return Promise.resolve(null);
  attempts++;
  pending=Promise.resolve().then(load).then(module=>{
   if(!isCurrent())return null;
   value=activate(module);error=null;return value;
  }).catch(reason=>{
   if(isCurrent()){error=reason;retryAt=now()+retryDelay;onError(reason,attempts);}
   return null;
  }).finally(()=>{pending=null;});
  return pending;
 }
 return {request,get exhausted(){return !value&&!pending&&attempts>=maxAttempts;},get error(){return error;},get pending(){return pending;}};
}
