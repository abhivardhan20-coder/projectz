import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {verifyArtifacts} from '../wasm/policy.mjs';
import {regularFile,sha256} from './public-policy.mjs';
import {approvedTitleArtwork} from './title-artwork.mjs';
import {approvedMenuArtwork} from './menu-artwork.mjs';
import {approvedLoadingArtwork,approvedNativeLoadingArtwork,approvedCinematicArtwork} from './loading-artwork.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),dst=path.join(root,'dist');const registry=JSON.parse(await fs.readFile(path.join(root,'game/data/native-registry.json'),'utf8'));const native=path.join(root,'public/assets/native');const files=new Set();for(const a of registry.assets){for(const n of [a.manifest,a.geometryBuffer,...a.images])files.add(n);}for(const name of files){const p=path.join(native,name),bytes=await fs.readFile(p);const digest=name.match(/^([0-9a-f]{64})\./)?.[1];if(digest&&createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('Asset digest mismatch '+name);}
await verifyArtifacts(root,regularFile,sha256);
const title=await approvedTitleArtwork((name,limit)=>regularFile(root,name,limit));
const menuArtwork=await approvedMenuArtwork((name,limit)=>regularFile(root,name,limit));
const loadingArtwork=await approvedLoadingArtwork((name,limit)=>regularFile(root,name,limit));
const nativeLoadingArtwork=await approvedNativeLoadingArtwork((name,limit)=>regularFile(root,name,limit));
const cinematicArtwork=await approvedCinematicArtwork((name,limit)=>regularFile(root,name,limit));
await fs.rm(dst,{recursive:true,force:true});await fs.mkdir(path.join(dst,'game/data'),{recursive:true});await fs.copyFile(path.join(root,'index.html'),path.join(dst,'index.html'));await fs.cp(path.join(root,'game/src'),path.join(dst,'game/src'),{recursive:true,filter:p=>!/(?:medical|food-equipment)\.mjs$/.test(p)});await fs.copyFile(path.join(root,'game/data/native-registry.json'),path.join(dst,'game/data/native-registry.json'));await fs.cp(native,path.join(dst,'assets/native'),{recursive:true});await fs.mkdir(path.dirname(path.join(dst,title.output)),{recursive:true});await fs.writeFile(path.join(dst,title.output),title.bytes);for(const asset of menuArtwork)await fs.writeFile(path.join(dst,asset.output),asset.bytes);await fs.writeFile(path.join(dst,loadingArtwork.output),loadingArtwork.bytes);await fs.writeFile(path.join(dst,nativeLoadingArtwork.output),nativeLoadingArtwork.bytes);for(const asset of cinematicArtwork)await fs.writeFile(path.join(dst,asset.output),asset.bytes);if(process.argv.includes('--adventurer')){
 const {writeAdventurerPayload}=await import('../conversion/extract-adventurer-r02.mjs');
 const report=await writeAdventurerPayload(path.join(dst,'assets/adventurer-r02'));
 const htmlPath=path.join(dst,'index.html'),html=await fs.readFile(htmlPath,'utf8');
 if(html.split('<html lang="en">').length!==2)throw Error('Adventurer development marker anchor changed');
 await fs.writeFile(htmlPath,html.replace('<html lang="en">','<html lang="en" data-pz-qa-build="adventurer-r02">').replace('Development preview, not a production release.','Adventurer R02 local character QA build. Do not deploy.'));
 console.log('Adventurer R02 native development payload',report);
}
console.log('Local development build generated:',dst,files.size,'native files; not cleared for public deployment');
