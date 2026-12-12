import {readFile} from 'node:fs/promises';
import {loadKernels,acceleration} from '../../game/src/wasm/runtime.mjs';
export const all=['collision','sight','terrain','rain'];
export const load=signal=>loadKernels(signal,async url=>new Response(await readFile(url),{headers:{'Content-Type':'application/wasm'}}));
export const enable=()=>acceleration.start(all,{load});
