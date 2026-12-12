import {validJob} from './terrain-jobs.mjs';
import {acceleration} from './runtime.mjs';
import {terrainHeightfield} from '../world/civil-mesh.mjs';
const ready=acceleration.start(['terrain']);
self.onmessage=async({data})=>{
 if(!validJob(data))return;
 await ready;
 const before=acceleration.stats().calls;
 const {values}=terrainHeightfield(data.i,data.j,data.resolution);
 const backend=acceleration.stats().calls>before?'wasm':'js';
 self.postMessage({...data,values,backend},[values.buffer]);
};
