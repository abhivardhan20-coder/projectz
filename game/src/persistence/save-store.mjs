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
 async function transaction(mode,work){
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction('saves',mode);let value;
   tx.oncomplete=()=>resolve(value);
   tx.onabort=()=>reject(tx.error??Error('Save transaction aborted'));
   tx.onerror=()=>reject(tx.error??Error('Save transaction failed'));
   try{const request=work(tx.objectStore('saves'));if(request)request.onsuccess=()=>{value=request.result;};}
   catch(error){try{tx.abort();}catch{}reject(error);}
  });
 }
 return {async save(state){const v=validateSave(state);await transaction('readwrite',s=>s.put(v,'current'));return true;},async load(){const v=await transaction('readonly',s=>s.get('current'));return v==null?null:validateSave(v);},async clear(){await transaction('readwrite',s=>s.delete('current'));},async close(){const slot=connection;if(!slot)return;connection=null;if(slot.db)slot.db.close();else slot.reject(Error('Save store closed during database open'));}};
}
