/* One ownership ledger; bounded async construction and deterministic retirement. */
export class ChunkStream {
 #entries=new Map();#pending=new Map();#retiring=new Map();#wanted=new Set();#epoch=0;#closed=false;#closeJob=null;
 constructor({load,unload,onError=()=>{},maxNew=2,cacheLimit=16}){if(typeof load!=='function'||typeof unload!=='function')throw Error('Missing chunk services');if(!Number.isInteger(maxNew)||maxNew<1||!Number.isInteger(cacheLimit)||cacheLimit<0)throw Error('Invalid chunk budgets');this.load=load;this.unload=unload;this.onError=onError;this.maxNew=maxNew;this.cacheLimit=cacheLimit;}
 #retire(id,value){const job=Promise.resolve().then(()=>this.unload(id,value)).finally(()=>this.#retiring.delete(id));this.#retiring.set(id,job);return job;}
 #start(id){const controller=new AbortController(),p={controller,task:null};this.#pending.set(id,p);p.task=(async()=>{
  try{let value;try{value=await this.load(id,controller.signal);}catch(e){if(!controller.signal.aborted)this.onError(id,e);return;}
   if(controller.signal.aborted||this.#closed||!this.#wanted.has(id)){await this.#retire(id,value);return;}
   this.#entries.set(id,{state:'active',last:this.#epoch,value});
  }finally{if(this.#pending.get(id)===p)this.#pending.delete(id);}
 })();return p.task;}
 async update(wanted,report){if(this.#closed)throw Error('stream closed');const epoch=++this.#epoch,ids=this.#wanted=new Set(wanted);
  for(const [id,e] of this.#entries){if(ids.has(id)){e.state='active';e.last=epoch;}else if(e.state==='active')e.state='cached';}
  for(const [id,p] of this.#pending)if(!ids.has(id))p.controller.abort();
  const available=Math.max(0,this.maxNew-this.#pending.size),candidates=[...ids].filter(id=>!this.#entries.has(id)&&!this.#pending.has(id)&&!this.#retiring.has(id)).slice(0,available);
  // Only the bounded batch actually admitted by the scheduler is measurable.
  // Retirement, aborts and failed loaders never contribute a ready unit.
  let ready=0;
  if(report&&candidates.length)report(ready,candidates.length);
  const loads=await Promise.allSettled(candidates.map(id=>{
   const task=this.#start(id);
   return report?task.then(()=>{if(epoch===this.#epoch&&!this.#closed&&this.#entries.get(id)?.state==='active')report(++ready,candidates.length,id);}):task;
  }));const errors=loads.filter(r=>r.status==='rejected').map(r=>r.reason);
  if(epoch===this.#epoch&&!this.#closed){const cached=[...this.#entries].filter(([,e])=>e.state==='cached').sort((a,b)=>a[1].last-b[1].last);const jobs=[];
   for(const [id,e] of cached.slice(0,Math.max(0,cached.length-this.cacheLimit))){this.#entries.delete(id);jobs.push(this.#retire(id,e.value));}
   for(const r of await Promise.allSettled(jobs))if(r.status==='rejected')errors.push(r.reason);
  }
  if(errors.length)throw new AggregateError(errors,'Chunk streaming cleanup failed');return this.snapshot();}
 snapshot(){return {active:[...this.#entries].filter(([,v])=>v.state==='active').map(([id])=>id),cached:[...this.#entries].filter(([,v])=>v.state==='cached').map(([id])=>id),pending:[...this.#pending.keys()]};}
 close(){if(this.#closeJob)return this.#closeJob;this.#closed=true;this.#epoch++;this.#wanted.clear();for(const p of this.#pending.values())p.controller.abort();
  const jobs=[...new Set([...this.#pending.values()].map(p=>p.task).concat([...this.#retiring.values()]))];for(const [id,e] of this.#entries){this.#entries.delete(id);jobs.push(this.#retire(id,e.value));}
  this.#closeJob=Promise.allSettled(jobs).then(results=>{const errors=results.filter(r=>r.status==='rejected').map(r=>r.reason);if(errors.length)throw new AggregateError(errors,'Chunk stream close failed');});return this.#closeJob;}
}
