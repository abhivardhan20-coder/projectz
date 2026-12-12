// Optional high-resolution sampling for non-blocking consumers. It never
// changes the ready set. No worker exists until an explicit request.
export function validJob(j){
 return j?.version===1&&j.operation==='heightfield'&&
  ['id','generation','revision','tick','i','j','resolution'].every(k=>Number.isSafeInteger(j[k])&&j[k]>=0)&&
  j.i<10&&j.j<10&&j.resolution>=1&&j.resolution<=256;
}
export function createTerrainJobs({current,timeout=5000,
 spawn=()=>new Worker(new URL('./terrain-worker.mjs',import.meta.url),{type:'module'})}){
 let worker=null,pending=null,closed=false,nextId=0;
 function finish(result,stop=false){
  const job=pending;pending=null;
  if(stop){worker?.terminate();worker=null;}
  if(!job)return;
  clearTimeout(job.timer);
  job.resolve(result);
 }
 function cancel(){finish(null,true);}
 function close(){closed=true;cancel();}
 function request({generation,revision,tick,i,j,resolution}){
  if(closed||pending)return Promise.resolve(null);
  const job={version:1,operation:'heightfield',id:++nextId,generation,revision,tick,i,j,resolution};
  if(!validJob(job)||!current(job))return Promise.resolve(null);
  return new Promise(resolve=>{
   pending={resolve,timer:setTimeout(cancel,timeout)};
   try{
    const w=worker??=spawn();
    w.onerror=w.onmessageerror=()=>{if(w===worker)cancel();};
    w.onmessage=({data})=>{
     if(worker!==w||!pending||data?.id!==job.id)return;
     if(!current(job)||!Object.keys(job).every(k=>job[k]===data[k])||
        !(data.values instanceof Float32Array)||data.values.buffer.byteLength!==(resolution+1)**2*4||
        data.values.byteLength!==data.values.buffer.byteLength||
        !data.values.every(v=>Number.isFinite(v)&&Math.abs(v)<1024))return cancel();
     finish({job,values:data.values,backend:data.backend});
    };
    w.postMessage(job);
   }catch{cancel();}
  });
 }
 return {request,cancel,close};
}
