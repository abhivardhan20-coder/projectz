import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {approvedMenuArtwork,menuManifest} from '../tools/build/menu-artwork.mjs';
import {regularFile} from '../tools/build/public-policy.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),read=(n,l)=>regularFile(root,n,l),manifest=JSON.parse(await read(menuManifest,8192));
const mock=(alter,damage)=>async(name,limit)=>{if(name===menuManifest)return Buffer.from(JSON.stringify(alter(structuredClone(manifest))));const bytes=await read(name,limit);if(name===damage)bytes[bytes.length-1]^=1;return bytes;};
test('both explicit approved derivatives validate while the exact original remains private',async()=>{
 const assets=await approvedMenuArtwork(read);assert.deepEqual(assets.map(a=>a.output),['assets/ui/main-menu-background.webp','assets/ui/project-z-wordmark.webp']);assert.ok(assets.every(a=>a.bytes.length>0));
 assert.ok(assets.reduce((n,a)=>n+a.bytes.length,0)<manifest.source.bytes);assert.ok(assets.every(a=>!a.output.startsWith('authoring/')));
});
test('source, background and brand tampering all fail the integrity gate',async()=>{
 for(const f of [...manifest.source.parts.map(a=>a.path),...Object.values(manifest.runtime).map(a=>a.path)])await assert.rejects(approvedMenuArtwork(mock(x=>x,f)),/SHA-256/);
});
test('menu policy rejects unauthorized, traversal, extra-slot and oversized assets',async()=>{
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,rights:'unapproved'}))),/publication authorization/);
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,source:{...x.source,path:'../secret.png'}}))),/invalid approved paths/);
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,runtime:{...x.runtime,extra:{}}}))),/invalid runtime slots/);
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,source:{...x.source,parts:[...x.source.parts].reverse()}}))),/invalid approved source part/);
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,source:{...x.source,sha256:'0'.repeat(64)}}))),/SHA-256 mismatch reassembled/);
 await assert.rejects(approvedMenuArtwork(mock(x=>({...x,runtime:{...x.runtime,background:{...x.runtime.background,bytes:600000}}}))),/invalid integrity record/);
});
test('HTML uses real menu buttons and only approved derivatives; allowlist includes presentation module',async()=>{
 const html=(await read('index.html',65536)).toString();for(const id of ['continue','new','settings'])assert.match(html,new RegExp('<button id="'+id+'"'));
 assert.ok(html.includes('src="assets/ui/main-menu-background.webp"')&&html.includes('src="assets/ui/project-z-wordmark.webp"'));assert.ok(!html.includes(manifest.source.path));
 assert.ok(JSON.parse(await read('game/data/public-runtime-files.json',65536)).files.includes('game/src/host/menu-presentation.mjs'));
});
