/* Inactive without approved first-party media. Gameplay remains authoritative
 * and Web Audio is lazy, bounded and owned by a single presentation session. */
const safeAsset=p=>typeof p==='string'&&/^assets\/audio\/[a-z0-9][a-z0-9_/-]*\.(ogg|wav|mp3)$/.test(p)&&!p.includes('//');
const cap=(v,n)=>Number.isSafeInteger(v)&&v>0&&v<=32?v:n;
export function createAudioLifecycle({assets={},makeContext,fetchAsset=fetch,maxVoices=8,maxDecoded=8}={}){
 const clips=new Map(Object.entries(assets).filter(([,d])=>d?.rights==='cleared'&&safeAsset(d.path)));
 const buffers=new Map(),pending=new Map(),voices=new Set(),cancel=new AbortController();
 const voiceLimit=cap(maxVoices,8),cacheLimit=cap(maxDecoded,8);
 let context=null,closed=false,enabled=false;
 async function unlock(){if(closed||!clips.size||typeof makeContext!=='function')return false;
  try{context??=makeContext();await context.resume();if(!closed)enabled=context.state==='running';}
  catch{enabled=false;}return !closed&&enabled;
 }
 async function buffer(id){
  if(buffers.has(id))return buffers.get(id);
  if(pending.has(id))return pending.get(id);
  if(pending.size>=cacheLimit)return null;
  const task=Promise.resolve().then(async()=>{
   try{const reply=await fetchAsset(clips.get(id).path,{signal:cancel.signal});if(!reply.ok||closed)return null;
    const bytes=await reply.arrayBuffer();if(closed||bytes.byteLength>8*1024*1024)return null;
    const result=await context.decodeAudioData(bytes);if(closed)return null;
    if(buffers.size>=cacheLimit)buffers.delete(buffers.keys().next().value);buffers.set(id,result);return result;
   }catch{return null;}finally{pending.delete(id);}
  });pending.set(id,task);return task;
 }
 function retire(voice){if(!voices.delete(voice))return;voice.source.onended=null;voice.source.disconnect();voice.gain.disconnect();}
 async function play(id,{gain=1}={}){
  if(!enabled||closed||!clips.has(id)||voices.size>=voiceLimit||!Number.isFinite(gain))return false;
  const decoded=await buffer(id);
  if(!decoded||!enabled||closed||voices.size>=voiceLimit)return false;
  const source=context.createBufferSource(),level=context.createGain(),voice={source,gain:level};
  source.buffer=decoded;level.gain.value=Math.min(1,Math.max(0,gain));source.connect(level);level.connect(context.destination);
  voices.add(voice);source.onended=()=>retire(voice);
  try{source.start();return true;}catch{retire(voice);return false;}
 }
 async function suspend(){enabled=false;if(context&&!closed)await context.suspend();}
 async function close(){
  if(closed)return;closed=true;enabled=false;cancel.abort();pending.clear();buffers.clear();
  for(const voice of voices){try{voice.source.stop();}catch{}retire(voice);}
  const old=context;context=null;if(old)await old.close();
 }
 return {unlock,play,suspend,close,stats:()=>({assets:clips.size,pending:pending.size,decoded:buffers.size,voices:voices.size,enabled})};
}
