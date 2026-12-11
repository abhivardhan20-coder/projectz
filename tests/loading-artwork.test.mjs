import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {approvedLoadingArtwork} from '../tools/build/loading-artwork.mjs';
const root=new URL('../',import.meta.url),manifest='game/data/assets/public-loading-ui.json';
const read=(name,limit)=>fs.readFile(new URL(name,root)).then(b=>{assert.ok(b.length<=limit);return b;});
test('approved loading plate and original source parts validate and only the clean plate is returned',async()=>{
 const r=await approvedLoadingArtwork(read);assert.equal(r.output,'assets/ui/loading-initial.webp');assert.equal(r.bytes.length,193394);assert.ok(r.bytes.length<=512*1024);
});
test('tampered provenance, source and runtime artwork are rejected',async()=>{
 for(const target of ['authoring/ui/loading/initial/provenance.json','authoring/ui/loading/initial/PZ-UI-004.png.part-01','public/assets/ui/loading-initial.webp'])await assert.rejects(approvedLoadingArtwork(async(n,l)=>{const b=await read(n,l);if(n===target)b[0]^=1;return b;}),/mismatch/);
});
test('manifest cannot authorize arbitrary asset paths even if the provenance copy agrees',async()=>{
 const m=JSON.parse(await read(manifest,8192));m.runtime.path='public/assets/ui/../private.webp';const bytes=Buffer.from(JSON.stringify(m));await assert.rejects(approvedLoadingArtwork(async(n,l)=>n===manifest||n.endsWith('/provenance.json')?bytes:read(n,l)),/invalid approved runtime/);
});
