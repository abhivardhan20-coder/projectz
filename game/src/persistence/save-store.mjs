import {validateSave} from '../gameplay/survival-state.mjs';
export function createSaveStore({indexedDB=globalThis.indexedDB,name='projectz-hillview-alpha-v1'}={}){
 let connection=null;
 function open(){
  if(!indexedDB)return Promise.reject(Error('IndexedDB unavailable'));
  if(connection)return connection.promise;
  let resolve,reject;const slot={db:null,promise:new Promise((yes,no)=>{resolve=yes;reject=no;}),reject:null};
  connection=slot;
  const fail=error=>{if(connection===slot)connection=null;reject(error);};slot.reject=fail;
  try{
   const request=indexedDB.open(name,1);
   request.onupgradeneeded=()=>{
    if(connection!==slot){request.transaction?.abort();return;}
    if(!request.result.objectStoreNames.contains('saves'))request.result.createObjectStore('saves');
   };
   request.onsuccess=()=>{
    const db=request.result;
    // An abandoned blocked request can still succeed much later. Close it
    // rather than leaking a connection or replacing a newer retry.
    if(connection!==slot){db.close();return;}
    slot.db=db;
    db.onversionchange=()=>{if(connection===slot)connection=null;db.close();};
    db.onclose=()=>{if(connection===slot)connection=null;};
    resolve(db);
   };
   request.onerror=()=>fail(request.error??Error('Database open failed'));
   request.onblocked=()=>fail(Error('Save database blocked; close other game tabs and retry'));
  }catch(error){fail(error);}
  return slot.promise;
 }
 // The current key intentionally retains the original version-one payload.
 // A separate revision and previous known-good payload are committed in the
 // same transaction; no database upgrade or destructive migration is needed.
 let observed=null,recovered=false;
 const keys=['current','previous','revision'];
 const valid=value=>{try{return value==null?null:validateSave(value);}catch{return null;}};
 // IndexedDB clones these JSON-shaped records. Compare raw values as well
 // as revision to detect older clients that write only the current key.
 function equal(a,b,seen=new Map()){
  if(Object.is(a,b))return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
  if(Array.isArray(a)&&a.length!==b.length)return false;
  if(seen.has(a))return seen.get(a)===b;seen.set(a,b);
  if(!Array.isArray(a)&&Object.getPrototypeOf(a)!==Object.prototype&&Object.getPrototypeOf(a)!==null)return false;
  const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k],seen));
 }
 const conflict=()=>Object.assign(Error('Save changed in another tab or session. Continue the latest save before writing again.'),{name:'SaveConflictError'});
 function revision(raw){if(raw===undefined)return 0;if(!Number.isSafeInteger(raw)||raw<0||raw>Number.MAX_SAFE_INTEGER)throw Error('Invalid save revision; existing records preserved');return raw;}
 async function transaction(mode,work){
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction('saves',mode);let value,failure=null;
   tx.oncomplete=()=>resolve(value);
   tx.onabort=()=>reject(failure??tx.error??Error('Save transaction aborted'));
   tx.onerror=()=>{failure??=tx.error;};
   const abort=error=>{failure=error;try{tx.abort();}catch{reject(error);}};
   try{
    const store=tx.objectStore('saves'),raw={};let pending=keys.length;
    for(const key of keys){const request=store.get(key);request.onsuccess=()=>{
     raw[key]=request.result;if(--pending)return;
     // All writes are issued synchronously inside the last request callback
     // while the readwrite transaction still owns the object store lock.
     try{value=work(store,raw);}catch(error){abort(error);}
    };}
   }catch(error){abort(error);}
  });
 }
 async function inspect(onStage){
  onStage?.('Reading saved session…');
  const raw=await transaction('readonly',(_store,raw)=>raw);
  observed=raw;
  onStage?.('Validating saved session…');
  const current=valid(raw.current);
  if(!current&&raw.previous!==undefined)onStage?.('Checking previous snapshot…');
  const previous=current?null:valid(raw.previous);
  recovered=!current&&!!previous;
  return {exists:raw.current!==undefined||raw.previous!==undefined,state:current??previous,recovered,malformed:raw.current!==undefined&&!current};
 }
 function check(raw,expected){
  if(expected?!equal(raw,expected):raw.current!==undefined||raw.previous!==undefined||raw.revision!==undefined)throw conflict();
  return revision(raw.revision);
 }
 function nextRevision(raw,expected){
  const current=check(raw,expected);
  if(current===Number.MAX_SAFE_INTEGER)throw Error('Save revision exhausted; existing records preserved');
  return current+1;
 }
 return {
  inspect,
  async assertUnchanged(){
   const expected=observed;
   if(!expected)throw Error('Save must be inspected before starting a new session');
   await transaction('readonly',(_store,raw)=>{check(raw,expected);});
  },
  async load(){const result=await inspect();if(result.exists&&!result.state)throw Error('No valid saved game or recovery snapshot; existing records preserved');return result.state;},
  get recovered(){return recovered;},
  async save(state){
   const v=validateSave(state),expected=observed;
   const next=await transaction('readwrite',(store,raw)=>{
    const rev=nextRevision(raw,expected),backup=valid(raw.current)??valid(raw.previous);
    if(backup)store.put(backup,'previous');
    store.put(v,'current');store.put(rev,'revision');
    return {current:v,previous:backup??raw.previous,revision:rev};
   });
   observed=next;recovered=false;return true;
  },
  async clear(){
   const expected=observed;
   if(!expected)throw Error('Save must be inspected before clearing');
   const next=await transaction('readwrite',(store,raw)=>{const rev=nextRevision(raw,expected);store.delete('current');store.delete('previous');store.put(rev,'revision');return {current:undefined,previous:undefined,revision:rev};});
   observed=next;recovered=false;
  },
  async close(){const slot=connection;if(!slot)return;connection=null;if(slot.db)slot.db.close();else slot.reject(Error('Save store closed during database open'));}
 };
}
