import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateNativeRegistry} from '../../game/src/assets/native/native-library.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)), dst=path.join(root,'dist');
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
await fs.copyFile(path.join(root,'index.html'),path.join(dst,'index.html'));
const rights=JSON.parse(await fs.readFile(path.join(root,'game/data/assets/public-rights.json'),'utf8'));
for(const [file,digest] of Object.entries(rights.embeddedFactories??{})){if(createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex')!==digest)throw Error('Embedded factory digest mismatch '+file);}
// Recovered Oak source is not yet host-integrated or cleared for public packaging.
const pendingOak=path.join(root,'game/src/assets/interiors/oak-kitchen');
await fs.cp(path.join(root,'game/src'),path.join(dst,'game/src'),{recursive:true,filter:p=>p!==pendingOak&&!p.startsWith(pendingOak+path.sep)});
await fs.copyFile(registryPath,path.join(dst,'game/data/native-registry.json'));
for(const [name,bytes] of files)await fs.writeFile(path.join(dst,'assets/native',name),bytes);
console.log('Public-source alpha build ready:',entries.size,'cleared converted assets;',files.size,'native payloads');
