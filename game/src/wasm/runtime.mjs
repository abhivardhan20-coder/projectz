import {readBoundedBytes} from '../assets/native/native-security.mjs';

const operations={collision:[1],sight:[2],terrain:[3,4],rain:[5]};
const url=new URL('./hillview_bg.wasm',import.meta.url);
const maxBytes=16384, maxMemory=4194304, capacity=100000;

export async function loadKernels(signal,fetcher=fetch){
 const binding=await import('./hillview.mjs');
 const response=await fetcher(url,{mode:'same-origin',redirect:'error',signal});
 if(!response.ok)throw Error('Kernel response unavailable');
 const bytes=await readBoundedBytes(response,maxBytes);
 if(bytes.length!==binding.size)throw Error('Kernel size mismatch');
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==binding.digest)
  throw Error('Kernel digest mismatch');
 signal.throwIfAborted();
 // Only compile authenticated bytes. Use the byte path for legacy MIME servers.
 const mime=response.headers.get('content-type')?.split(';')[0];
 const module=WebAssembly.compileStreaming&&mime==='application/wasm'
  ?await WebAssembly.compileStreaming(new Response(bytes,{headers:{'Content-Type':mime}}))
  :await WebAssembly.compile(bytes);
 signal.throwIfAborted();
 return binding.instantiate(module);
}

export function createRuntime(){
 let generation=0,state='disabled',reason='',api=null,view=null,controller=null;
 let allocations=0,calls=0,peak=0,busy=false;
 const selected=new Set();
 function release(){
  controller?.abort();controller=null;
  api=view=null;selected.clear();
 }
 function dispose(){generation++;release();state='disabled';reason='';}
 function scratch(){
  const buffer=api.memory.buffer,base=api.address();
  if(!Number.isSafeInteger(base)||base<=0||base%8||buffer.byteLength>maxMemory||
     base+capacity*8>buffer.byteLength)throw Error('Invalid scratch range');
  if(view?.buffer!==buffer||view.byteOffset!==base){
   view=new Float64Array(buffer,base,capacity);allocations++;
  }
  return view;
 }
 function degrade(error){
  release();state='degraded';reason=String(error?.message??error).slice(0,128);
 }
 async function start(names=[],{load=loadKernels,timeout=3000,supported=!!globalThis.WebAssembly?.compile}={}){
  dispose();
  const token=generation;
  for(const name of names)for(const op of operations[name]??[])selected.add(op);
  if(!selected.size)return false;
  if(!supported){state='unavailable';return false;}
  state='loading';
  const {signal}=controller=new AbortController();
  let timer;
  try{
   const cancelled=new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
    timer=setTimeout(()=>controller?.abort(Error('Initialization timeout')),timeout);
   });
   const instance=await Promise.race([load(signal),cancelled]);
   if(token!==generation||signal.aborted)return false;
   if(instance.abi()!==1||instance.capacity()!==capacity||typeof instance.execute!=='function')
    throw Error('Incompatible kernel ABI');
   api=instance;scratch();state='ready';return true;
  }catch(error){
   if(token===generation)degrade(error);
   return false;
  }finally{clearTimeout(timer);}
 }
 function enabled(op){return state==='ready'&&selected.has(op)&&!busy;}
 // Synchronous internal callbacks only. No view may escape to gameplay state.
 function batch(op,len,count,pack,consume){
  if(!enabled(op)||!Number.isSafeInteger(len)||!Number.isSafeInteger(count)||
     len<=0||count<=0||len+count>capacity)return null;
  const token=generation;
  busy=true;
  try{
   const memory=scratch();
   const packed=pack(memory);
   if(packed===false||token!==generation)return null;
   if(packed!==undefined){
    if(!Number.isSafeInteger(packed)||packed<=0||packed>len)return null;
    len=packed;
   }
   const written=api.execute(op,len);
   if(token!==generation)return null;
   if(!written)return null; // Rust declined this input.
   if(written!==count)throw Error('Invalid result length');
   const data=scratch();
   for(let i=len;i<len+count;i++){
    if(!Number.isFinite(data[i])||Math.abs(data[i])>1e9)throw Error('Invalid result');
   }
   calls++;peak=Math.max(peak,(len+count)*8);
   return consume(data,len);
  }catch(error){
   if(token===generation)degrade(error);
   return null;
  }finally{busy=false;}
 }
 const stats=()=>({generation,state,reason,allocations,calls,peak,bytes:api?.memory.buffer.byteLength??0});
 return {start,dispose,batch,enabled,stats};
}
export const acceleration=createRuntime();
