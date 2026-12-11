import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {approvedTitleArtwork,titleManifest,titleSource,titleOutput} from '../tools/build/title-artwork.mjs';
import {regularFile} from '../tools/build/public-policy.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=(name,limit)=>regularFile(root,name,limit);
const manifest=JSON.parse(await read(titleManifest,8192));
const mock=(change,damage)=>async(name,limit)=>{
 if(name===titleManifest)return Buffer.from(JSON.stringify(change(structuredClone(manifest))));
 const bytes=await read(name,limit);if(name===damage)bytes[bytes.length-1]^=1;return bytes;
};
test('official title source and optimized derivative satisfy pinned integrity and dimensions',async()=>{
 const out=await approvedTitleArtwork(read);
 assert.equal(out.output,titleOutput);assert.equal(out.bytes.length,manifest.runtime.bytes);
 assert.deepEqual(out.bytes,await read('public/'+titleOutput,512*1024));
 assert.ok(out.bytes.length<manifest.source.bytes);
});
test('tampered source and runtime artwork fail validation',async()=>{
 for(const name of [titleSource,'public/'+titleOutput])await assert.rejects(approvedTitleArtwork(mock(x=>x,name)),/SHA-256/);
});
test('unsafe paths, missing publication authorization and excessive size fail closed',async()=>{
 await assert.rejects(approvedTitleArtwork(mock(x=>({...x,source:{...x.source,path:'../secret.png'}}))),/invalid approved paths/);
 await assert.rejects(approvedTitleArtwork(mock(x=>({...x,rights:'unapproved'}))),/publication authorization/);
 await assert.rejects(approvedTitleArtwork(mock(x=>({...x,runtime:{...x.runtime,bytes:900000}}))),/invalid integrity record/);
});
test('title HTML and runtime allowlist reference only the derivative and existing menu',async()=>{
 const html=(await read('index.html',65536)).toString(),spec=JSON.parse(await read('game/data/public-runtime-files.json',65536));
 assert.equal((html.match(/id="menu"/g)||[]).length,1);
 assert.equal((html.match(/id="view"/g)||[]).length,1);
 assert.ok(html.includes('src="'+titleOutput+'"')&&html.includes('rel="preload" as="image" href="'+titleOutput+'"'));
 assert.ok(!html.includes(titleSource));assert.ok(spec.files.includes('game/src/host/title-intro.mjs'));
 assert.ok(spec.files.every(name=>!name.startsWith('authoring/')&&!name.endsWith('.png')));
});
