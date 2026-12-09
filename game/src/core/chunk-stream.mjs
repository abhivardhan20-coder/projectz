/* One ownership ledger; deterministic eviction, bounded construction, abort-safe async loading. */
export class ChunkStream {
 #entries=new Map();#pending=new Map();#epoch=0;#closed=false;
 constructor({load,unload,onError=()=>{},maxNew=2,cacheLimit=16}){if(typeof load!=='function'||typeof unload!=='function')throw Error('Missing chunk services');this.load=load;this.unload=unload;this.onError=onError;this.maxNew=maxNew;this.cacheLimit=cacheLimit;}
 async update(wanted){if(this.#closed)throw Error('stream closed');const epoch=++this.#epoch,ids=new Set(wanted);for(const [id,e] of this.#entries){if(ids.has(id)){e.state='active';e.last=epoch;}else if(e.state==='active')e.state='cached';}
 for(const [id,p] of this.#pending)if(!ids.has(id))p.controller.abort();
 const candidates=[...ids].filter(id=>!this.#entries.has(id)&&!this.#pending.has(id)).slice(0,this.maxNew);await Promise.all(candidates.map(async id=>{const controller=new AbortController();const p={controller};this.#pending.set(id,p);try{const value=await this.load(id,controller.signal);if(controller.signal.aborted||this.#closed){await this.unload(id,value);return}this.#entries.set(id,{state:'active',last:epoch,value});}catch(e){if(!controller.signal.aborted)this.onError(id,e);}finally{if(this.#pending.get(id)===p)this.#pending.delete(id);}}));
 if(epoch!==this.#epoch)return this.snapshot();const cached=[...this.#entries].filter(([,e])=>e.state==='cached').sort((a,b)=>a[1].last-b[1].last);for(const [id,e] of cached.slice(0,Math.max(0,cached.length-this.cacheLimit))){this.#entries.delete(id);await this.unload(id,e.value);}return this.snapshot();}
 snapshot(){return {active:[...this.#entries].filter(([,v])=>v.state==='active').map(([id])=>id),cached:[...this.#entries].filter(([,v])=>v.state==='cached').map(([id])=>id),pending:[...this.#pending.keys()]};}
 async close(){this.#closed=true;this.#epoch++;for(const p of this.#pending.values())p.controller.abort();for(const [id,e] of this.#entries){this.#entries.delete(id);await this.unload(id,e.value);}}
}
