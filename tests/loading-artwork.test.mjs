import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {approvedLoadingArtwork,approvedNativeLoadingArtwork} from '../tools/build/loading-artwork.mjs';
const root=new URL('../',import.meta.url),manifest='game/data/assets/public-loading-ui.json';
const read=(name,limit)=>fs.readFile(new URL(name,root)).then(b=>{assert.ok(b.length<=limit);return b;});
test('approved loading plate and original source parts validate and only the clean plate is returned',async()=>{
 const r=await approvedLoadingArtwork(read);assert.equal(r.output,'assets/ui/loading-initial.webp');assert.equal(r.bytes.length,194692);assert.ok(r.bytes.length<=512*1024);
});
test('tampered provenance, source and runtime artwork are rejected',async()=>{
 for(const target of ['authoring/ui/loading/initial/provenance.json','authoring/ui/loading/initial/PZ-UI-004.png.part-01','public/assets/ui/loading-initial.webp'])await assert.rejects(approvedLoadingArtwork(async(n,l)=>{const b=await read(n,l);if(n===target)b[0]^=1;return b;}),/mismatch/);
});
test('manifest cannot authorize arbitrary asset paths even if the provenance copy agrees',async()=>{
 const m=JSON.parse(await read(manifest,8192));m.runtime.path='public/assets/ui/../private.webp';const bytes=Buffer.from(JSON.stringify(m));await assert.rejects(approvedLoadingArtwork(async(n,l)=>n===manifest||n.endsWith('/provenance.json')?bytes:read(n,l)),/invalid approved runtime/);
});

test('approved native loading image preserves the exact source and uses a distinct fixed public path',async()=>{
 const r=await approvedNativeLoadingArtwork(read),m=JSON.parse(await read('game/data/assets/public-native-loading-ui.json',8192));assert.equal(r.output,'assets/ui/loading-native-assets.webp');assert.equal(r.bytes.length,m.runtime.bytes);assert.ok(r.bytes.length>=200000&&r.bytes.length<=400000);assert.notDeepEqual(r.bytes,(await approvedLoadingArtwork(read)).bytes);
});
test('native loading source parts, provenance, runtime and authorization are independently enforced',async()=>{
 for(const target of ['authoring/ui/loading/native-assets/provenance.json','authoring/ui/loading/native-assets/PZ-UI-005.png.part-00','authoring/ui/loading/native-assets/PZ-UI-005.png.part-01','public/assets/ui/loading-native-assets.webp'])await assert.rejects(approvedNativeLoadingArtwork(async(n,l)=>{const b=await read(n,l);if(n===target)b[0]^=1;return b;}),/mismatch/);
 const name='game/data/assets/public-native-loading-ui.json',record=JSON.parse(await read(name,8192));record.rights='unapproved';const raw=Buffer.from(JSON.stringify(record));await assert.rejects(approvedNativeLoadingArtwork(async(n,l)=>n===name||n.endsWith('/provenance.json')?raw:read(n,l)),/publication authorization/);
});
test('native loading manifest cannot redirect approved paths or masquerade as PZ-UI-004',async()=>{
 const name='game/data/assets/public-native-loading-ui.json';for(const change of [m=>m.id='PZ-UI-004',m=>m.runtime.path='public/assets/ui/loading-initial.webp',m=>m.source.parts[0].path='authoring/ui/loading/initial/PZ-UI-004.png.part-00']){
  const m=JSON.parse(await read(name,8192));change(m);const raw=Buffer.from(JSON.stringify(m));await assert.rejects(approvedNativeLoadingArtwork(async(n,l)=>n===name||n.endsWith('/provenance.json')?raw:read(n,l)),/publication authorization|invalid approved runtime|invalid source part/);
 }
});
