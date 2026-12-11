import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateNativeRegistry} from '../../game/src/assets/native/native-library.mjs';

const oakQA=process.argv.includes('--oak-qa');
const root=fileURLToPath(new URL('../../',import.meta.url)), dst=path.join(root,oakQA?'dist-oak-qa':'dist');
const registryPath=path.join(root,'game/data/public-native-registry.json');
const registry=JSON.parse(await fs.readFile(registryPath,'utf8'));
const entries=validateNativeRegistry(registry);
const native=path.join(root,'public/assets/native');
const files=new Map();
const read=(name,hash)=>{
 if(typeof name!=='string'||!/^[-\w]+\.(?:bin|json|png|jpe?g|webp)$/.test(name)||!/^[0-9a-f]{64}$/.test(hash??''))throw Error('Invalid public native asset path or SHA-256');
 return fs.readFile(path.join(native,name)).then(bytes=>{
  if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Asset digest mismatch '+name);
  files.set(name,bytes);
  return bytes;
 });
};
for(const asset of entries.values()){
 if(asset.rights!=='cleared-for-public-release')throw Error('Asset not cleared for public release: '+asset.id);
 const descriptor=JSON.parse(await read(asset.manifest,asset.descriptorSHA256));
 const images=[...new Set((descriptor.images??[]).map(x=>x.file))].sort();
 if(descriptor.geometryBuffer!==asset.geometryBuffer||JSON.stringify(images)!==JSON.stringify([...new Set(asset.images)].sort()))throw Error('Registry does not match descriptor: '+asset.id);
 for(const ref of [asset.geometryBuffer,...images])await read(ref,ref.split('.')[0]);
}
await fs.rm(dst,{recursive:true,force:true});
await fs.mkdir(path.join(dst,'game/data'),{recursive:true});
await fs.mkdir(path.join(dst,'assets/native'),{recursive:true});
if(oakQA){
 const html=await fs.readFile(path.join(root,'index.html'),'utf8');
 await fs.writeFile(path.join(dst,'index.html'),html.replace('<html lang="en">','<html lang="en" data-pz-qa-build="oak-kitchen">').replace('PROJECT Z / PLAYABLE ALPHA CANDIDATE','PROJECT Z / OAK KITCHEN QA ONLY').replace('E interact','E interact · K operate kitchen doors · R search'));
}else await fs.copyFile(path.join(root,'index.html'),path.join(dst,'index.html'));
const rights=JSON.parse(await fs.readFile(path.join(root,'game/data/assets/public-rights.json'),'utf8'));
for(const [file,digest] of Object.entries(rights.embeddedFactories??{})){if(createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex')!==digest)throw Error('Embedded factory digest mismatch '+file);}
// Only an isolated QA candidate may include the recovered Oak source.
// Normal Vercel/public builds continue to exclude it pending browser, save and performance sign-off.
const pendingOak=path.join(root,'game/src/assets/interiors/oak-kitchen');
await fs.cp(path.join(root,'game/src'),path.join(dst,'game/src'),{recursive:true,filter:p=>oakQA||p!==pendingOak&&!p.startsWith(pendingOak+path.sep)});
if(oakQA)await fs.writeFile(path.join(dst,'game/data/native-registry.json'),JSON.stringify({...registry,oakKitchenQA:true}));
else await fs.copyFile(registryPath,path.join(dst,'game/data/native-registry.json'));
for(const [name,bytes] of files)await fs.writeFile(path.join(dst,'assets/native',name),bytes);
console.log(oakQA?'Isolated Oak QA build (not for deployment):':'Public-source alpha build ready:',entries.size,'cleared converted assets;',files.size,'native payloads');
