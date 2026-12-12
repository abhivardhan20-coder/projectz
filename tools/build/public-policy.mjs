import {verifyPublicImports} from './public-imports.mjs';
import {minify} from 'terser';
import {binary,verifyArtifacts} from '../wasm/policy.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {approvedTitleArtwork} from './title-artwork.mjs';
import {approvedMenuArtwork} from './menu-artwork.mjs';
import {approvedLoadingArtwork,approvedNativeLoadingArtwork,approvedCinematicArtwork} from './loading-artwork.mjs';
import {validateNativeRegistry} from '../../game/src/assets/native/native-library.mjs';
import {nativeLimits,nativeFilename,validateNativeDescriptor,imageDimensions,validateNativeBuffer} from '../../game/src/assets/native/native-security.mjs';
export const sha256=b=>createHash('sha256').update(b).digest('hex');
const safeRelative=p=>typeof p==='string'&&p.length>0&&!path.posix.isAbsolute(p)&&!p.includes('\\')&&p.split('/').every(x=>x!==''&&x!=='.'&&x!=='..'&&!x.startsWith('.'));
export async function regularFile(root,relative,limit=64*1024*1024){
 if(!safeRelative(relative))throw Error('Unsafe release path '+relative);
 let full=root;const parts=relative.split('/');
 for(const [i,p] of parts.entries()){
  full=path.join(full,p);const st=await fs.lstat(full);
  if(st.isSymbolicLink()||(i===parts.length-1?!st.isFile():!st.isDirectory()))throw Error('Nonregular release path '+relative);
  if(i===parts.length-1&&st.size>limit)throw Error('Release file size limit '+relative);
 }
 const bytes=await fs.readFile(full);if(bytes.length>limit)throw Error('Release file size limit '+relative);return bytes;
}
const displayFont='game/src/vendor/bebas-neue-latin.woff2';
export async function runtimeFiles(root){
 const spec=JSON.parse(await regularFile(root,'game/data/public-runtime-files.json',nativeLimits.registryBytes));
 if(spec.version!==1||!Array.isArray(spec.files)||new Set(spec.files).size!==spec.files.length||spec.files.length>2048)throw Error('Invalid public runtime allowlist');
 for(const file of spec.files)if(!safeRelative(file)||!file.startsWith('game/src/')||file.startsWith('game/src/assets/interiors/oak-kitchen/')||!( /\.(mjs|js|css)$/.test(file)||file===binary||file===displayFont||file==='game/src/vendor/LICENSE-three.txt'))throw Error('Unapproved runtime path '+file);
 if(!spec.files.includes(displayFont)||sha256(await regularFile(root,displayFont,16384))!=='a7c90c89240c134f7fdd33d40c000ec90b79d675ea53e8cc5a6d423c073de412')throw Error('Unapproved display font');
 // Narrow production gate: legitimate texture and map Canvas2D remains valid.
 if(spec.files.some(file=>file.includes('compatibility-renderer')))throw Error('Playable 2D renderer is forbidden');
 for(const file of ['game/src/host/game.mjs','game/src/host/renderer-startup.mjs']){
  const host=await regularFile(root,file);
  if(/createCompatibilityRenderer|makeCompatibility|forceCompatibility|compatibility-2d|\.renderWorld\(/.test(host.toString('utf8')))throw Error('Forbidden playable renderer pathway: '+file);
 }
 return spec.files;
}
export async function publicFileMap(root,{oakQA=false}={}){
 const json=async(name,limit=nativeLimits.registryBytes)=>JSON.parse(await regularFile(root,name,limit));
 const registryPath='game/data/public-native-registry.json',registryBytes=await regularFile(root,registryPath,nativeLimits.registryBytes),registry=JSON.parse(registryBytes),entries=validateNativeRegistry(registry);
 const rights=await json('game/data/assets/public-rights.json'),files=new Map();
 for(const [name,digest] of Object.entries(rights.embeddedFactories??{})){
  if(!/^[0-9a-f]{64}$/.test(digest)||sha256(await regularFile(root,name))!==digest)throw Error('Embedded factory digest mismatch '+name);
 }
 const nativeRead=async(name,hash,limit,kind)=>{
  if(!nativeFilename(name,kind)||!/^[0-9a-f]{64}$/.test(hash??''))throw Error('Invalid public native path or SHA-256');
  const out='assets/native/'+name,bytes=files.get(out)??await regularFile(root,'public/'+out,limit);
  if(sha256(bytes)!==hash)throw Error('Asset digest mismatch '+name);
  files.set(out,bytes);return bytes;
 };
 for(const a of entries.values()){
  if(a.rights!=='cleared-for-public-release'||!Object.hasOwn(rights.nativeDescriptors??{},a.id)||rights.nativeDescriptors[a.id]!==a.descriptorSHA256)throw Error('Asset not cleared for public release: '+a.id);
  const d=validateNativeDescriptor(JSON.parse(await nativeRead(a.manifest,a.descriptorSHA256,nativeLimits.descriptorBytes,'manifest')));
  const images=[...new Set(d.images.map(x=>x.file))].sort();
  if(d.geometryBuffer!==a.geometryBuffer||JSON.stringify(images)!==JSON.stringify([...new Set(a.images)].sort()))throw Error('Registry does not match descriptor: '+a.id);
  const bin=await nativeRead(a.geometryBuffer,a.geometryBuffer.split('.')[0],nativeLimits.geometryBytes,'geometry');
  validateNativeBuffer(d,bin);
  let total=bin.byteLength,pixels=0;
  for(const i of d.images){const bytes=await nativeRead(i.file,i.file.split('.')[0],nativeLimits.imageBytes,'image'),size=imageDimensions(bytes);total+=bytes.length;pixels+=size.width*size.height;}
  if(total>nativeLimits.totalPayloadBytes||pixels>nativeLimits.totalImagePixels)throw Error('Native payload aggregate budget '+a.id);
 }
 const runtime=await runtimeFiles(root),verified=await verifyArtifacts(root,regularFile,sha256);
 for(const path of verified.keys())if(!runtime.includes(path))throw Error('Missing approved WASM artifact '+path);
 for(const file of runtime){
  let bytes=verified.get(file)??await regularFile(root,file);
  // Preserve ES module boundaries, exported names and profiler labels.
  // Only the host is compacted. All asset and vendor bytes stay verbatim.
  if(file.startsWith('game/src/host/')&&file.endsWith('.mjs')){
   // The isolated Oak authoring build has its own approved file set.
   let source=bytes.toString('utf8');
   if(!oakQA&&file==='game/src/host/game.mjs')source=source.replace(
    "oakQA?(await import('../assets/interiors/oak-kitchen/index.mjs')).createOakKitchenLibrary(T):null","null");
   if(file==='game/src/host/game.mjs'){
    const characterLoader="adventurerQA?(await import('../assets/characters/adventurer-r02/index.mjs')).createPlayableAdventurer:null";
    if(source.split(characterLoader).length!==2)throw Error('Adventurer QA isolation anchor changed');
    source=source.replace(characterLoader,'null');
   }
   const result=await minify(source,{module:true,compress:false,mangle:{keep_fnames:true,keep_classnames:true}});
   bytes=Buffer.from(result.code);
  }
  files.set(file,bytes);
 }
 const title=await approvedTitleArtwork((name,limit)=>regularFile(root,name,limit));files.set(title.output,title.bytes);
 for(const asset of await approvedMenuArtwork((name,limit)=>regularFile(root,name,limit)))files.set(asset.output,asset.bytes);
 const loading=await approvedLoadingArtwork((name,limit)=>regularFile(root,name,limit));files.set(loading.output,loading.bytes);
 const nativeLoading=await approvedNativeLoadingArtwork((name,limit)=>regularFile(root,name,limit));files.set(nativeLoading.output,nativeLoading.bytes);
 for(const asset of await approvedCinematicArtwork((name,limit)=>regularFile(root,name,limit)))files.set(asset.output,asset.bytes);
 const html=await regularFile(root,'index.html');
 files.set('index.html',oakQA?Buffer.from(html.toString('utf8').replace('<html lang="en">','<html lang="en" data-pz-qa-build="oak-kitchen">').replace('HILLVIEW / ALPHA','OAK KITCHEN / QA ONLY').replace('Development preview, not a production release.','Isolated Oak kitchen QA build. Do not deploy.').replace('E interact','E interact · K operate kitchen doors · R search')):html);
 if(oakQA){
  const oak='game/src/assets/interiors/oak-kitchen';
  for(const name of (await fs.readdir(path.join(root,oak))).sort())if(/\.(mjs|json)$/.test(name))files.set(oak+'/'+name,await regularFile(root,oak+'/'+name));
 }
 files.set('game/data/native-registry.json',oakQA?Buffer.from(JSON.stringify({...registry,oakKitchenQA:true})):registryBytes);
 files.set('ATTRIBUTION.txt',await regularFile(root,'public/ATTRIBUTION.txt'));
 verifyPublicImports(files);
 return {entries,files};
}
export async function auditFileMap(directory,expected){
 const actual=new Map();
 async function walk(relative=''){
  for(const ent of (await fs.readdir(path.join(directory,relative),{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const name=relative?relative+'/'+ent.name:ent.name;
   if(!safeRelative(name)||ent.isSymbolicLink())throw Error('Unsafe public artifact '+name);
   if(ent.isDirectory()){await walk(name);continue;}
   if(!ent.isFile()||!expected.has(name))throw Error('Unexpected public artifact '+name);
   const bytes=await regularFile(directory,name,expected.get(name).length);
   if(!bytes.equals(expected.get(name)))throw Error('Public artifact content mismatch '+name);
   actual.set(name,{path:name,bytes:bytes.length,sha256:sha256(bytes)});
  }
 }
 const stat=await fs.lstat(directory);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Invalid public artifact root');
 await walk();
 for(const name of expected.keys())if(!actual.has(name))throw Error('Missing public artifact '+name);
 const files=[...actual.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return {version:1,files,totalBytes:files.reduce((n,f)=>n+f.bytes,0),manifestSHA256:sha256(JSON.stringify(files))};
}
