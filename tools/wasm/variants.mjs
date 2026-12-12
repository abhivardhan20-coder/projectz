// Pass experimental binaries explicitly, only for local evaluation.
import {readFile} from 'node:fs/promises';
import {acceleration} from '../../game/src/wasm/runtime.mjs';
import {makeCivilChunk} from '../../game/src/world/civil-mesh.mjs';
import assert from 'node:assert/strict';
const chunks=()=>Array.from({length:100},(_,k)=>makeCivilChunk(k%10,Math.floor(k/10)));
const reference=chunks();
for(const path of ['game/src/wasm/hillview_bg.wasm',...process.argv.slice(2)]){
 const bytes=await readFile(path);
 const load=async()=>(await WebAssembly.instantiate(bytes,{})).instance.exports;
 assert.ok(await acceleration.start(['terrain'],{load}));
 assert.deepEqual(chunks(),reference);
 const ms=[];
 for(let pass=0;pass<15;pass++){
  const start=performance.now();chunks();
  if(pass>=4)ms.push(performance.now()-start);
 }
 assert.equal(acceleration.stats().state,'ready');
 console.log(path,bytes.length,ms.sort((a,b)=>a-b)[5]);
 acceleration.dispose();
}
