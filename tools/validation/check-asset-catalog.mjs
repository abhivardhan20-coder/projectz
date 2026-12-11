import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {regularFile} from '../build/public-policy.mjs';
import {approvedTitleArtwork} from '../build/title-artwork.mjs';
import {approvedMenuArtwork} from '../build/menu-artwork.mjs';
import {verifyConfirmationReference} from '../build/confirmation-artwork.mjs';
import {approvedLoadingArtwork,approvedNativeLoadingArtwork,approvedCinematicArtwork} from '../build/loading-artwork.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const readJSON=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const file=p=>fs.readFile(path.join(root,p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const safe=p=>typeof p==='string'&&!path.posix.isAbsolute(p)&&!p.split('/').some(x=>x==='..'||x==='.'||x==='')&&!p.includes('\\');

export async function validateCatalog(){
 const prefix='game/data/assets/';
 const [catalog,aliases,graph,rights,pub]=await Promise.all([
  readJSON(prefix+'registry.json'),readJSON(prefix+'aliases.json'),readJSON(prefix+'dependencies.json'),
  readJSON(prefix+'public-rights.json'),readJSON('game/data/public-native-registry.json')]);
 // All owner-attested embedded files must match their pinned bytes, including
 // recovered donor sources that are deliberately excluded from public gameplay.
 for(const [p,digest] of Object.entries(rights.embeddedFactories??{})){
  assert.ok(safe(p)&&/^[a-f0-9]{64}$/.test(digest),p);
  assert.equal(hash(await file(p)),digest,p+' embedded factory integrity');
 }
 const oakPackage=catalog.packages.find(p=>p.name==='oak-kitchen-showcase.html');
 const oak=await readJSON(oakPackage.nativeCatalogPath);
 assert.equal(oak.models.length,oakPackage.nativeCatalogCount);
 assert.equal(new Set(oak.models.map(x=>x.id)).size,oak.models.length);
 assert.equal(oak.sourceSHA256,oakPackage.sha256);
 assert.equal(oak.generatedModuleSHA256,rights.embeddedFactories['game/src/assets/interiors/oak-kitchen/source.generated.mjs']);
 const packages=new Set(catalog.packages.map(p=>p.name));
 assert.equal(packages.size,catalog.packages.length,'duplicate package');
 const entries=new Map(), publicById=new Map(pub.assets.map(x=>[x.id,x]));
 assert.equal(publicById.size,pub.assets.length,'duplicate public representation');
 const native=new Set(),modules=new Set();
 for(const a of catalog.assets){
  assert.match(a.id,/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/);
  assert.ok(!entries.has(a.id)&&packages.has(a.sourcePackage),a.id);entries.set(a.id,a);
  if(a.kind==='procedural-factory'){
   assert.ok(safe(a.module)&&safe(a.legacyModule));
   assert.equal(aliases.modules[a.legacyModule],a.module);
   assert.equal(graph.resources[a.id].module,a.module);
   const [bytes,shim]=await Promise.all([file(a.module),file(a.legacyModule)]);
   const ref=path.posix.relative(path.posix.dirname(a.legacyModule),a.module);
   assert.ok(shim.toString().includes(JSON.stringify(ref)),a.legacyModule);
   if(rights.embeddedFactories[a.module])assert.equal(hash(bytes),rights.embeddedFactories[a.module],a.id);
   modules.add(a.legacyModule);
  }else{
   assert.equal(a.kind,'native-conversion-family');
   const slots=new Set();
   for(const r of a.representations){
    assert.ok(!native.has(r.id)&&!slots.has(`${r.variant}:${r.lod}`),r.id);
    native.add(r.id);slots.add(`${r.variant}:${r.lod}`);
    assert.deepEqual(aliases.native[r.id],{assetId:a.id,representation:r.id});
    const e=graph.resources[r.id],published=publicById.get(r.id);
    for(const value of [e.descriptor,e.geometry,...e.images])assert.ok(safe(value)&&!value.includes('/'),value);
    if(!published){assert.notEqual(e.storedIn,'public/assets/native');continue;}
    assert.equal(published.rights,'cleared-for-public-release');
    assert.equal(rights.nativeDescriptors[r.id],e.descriptorSha256);
    assert.equal(published.descriptorSHA256,e.descriptorSha256);
    assert.equal(published.manifest,e.descriptor);assert.equal(published.geometryBuffer,e.geometry);
    assert.deepEqual([...new Set(e.images)].sort(),[...published.images].sort());
   }
  }
 }
 assert.deepEqual([...modules].sort(),Object.keys(aliases.modules).sort());
 assert.deepEqual([...native].sort(),Object.keys(aliases.native).sort());
 assert.ok([...publicById.keys()].every(id=>native.has(id)),'unindexed public descriptors');
 for(const p of catalog.packages)for(const item of p.sources)if(item.path){
  assert.ok(safe(item.path));
  const data=await file(item.path);
  assert.equal(hash(data),item.chosenSha256??item.checkpointSha256,item.path+' differs from its selected source');
 }
 await approvedTitleArtwork((name,limit)=>regularFile(root,name,limit));
 console.log('Validated approved PZ-UI-001 title artwork');
 await approvedMenuArtwork((name,limit)=>regularFile(root,name,limit));
 console.log('Validated approved PZ-UI-002 menu artwork');
 await verifyConfirmationReference((name,limit)=>regularFile(root,name,limit));
 console.log('Validated PZ-UI-003 original confirmation reference (shared runtime artwork)');
 await approvedLoadingArtwork((name,limit)=>regularFile(root,name,limit));
 console.log('Validated approved PZ-UI-004 loading artwork');
 await approvedNativeLoadingArtwork((name,limit)=>regularFile(root,name,limit));
 console.log('Validated approved PZ-UI-005 native asset loading artwork');
 await approvedCinematicArtwork((name,limit)=>regularFile(root,name,limit));
 console.log('Validated ten cinematic UI sources and two loading derivatives');
 console.log(`Validated ${packages.size} packages, ${entries.size} catalog entries and ${native.size} native IDs`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await validateCatalog();
