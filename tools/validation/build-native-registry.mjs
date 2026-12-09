import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../../game/src/vendor/three.mjs';
import {createNativeTemplate} from '../../game/src/assets/native/native-asset.mjs';
const root=new URL('../../public/assets/native/',import.meta.url), inventory=JSON.parse(await fs.readFile(new URL('../../game/data/native-assets.json',import.meta.url),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex'), read=n=>fs.readFile(new URL(n,root)), assets=[];
const family=id=>id.replace(/_LOD\d+$/,'').replace(/_open$/,'');
for(const a of inventory.assets){const raw=await read(a.manifest);if(hash(raw)!==a.convertedSHA256)throw Error('Descriptor hash mismatch: '+a.id);const m=JSON.parse(raw),bin=await read(m.geometryBuffer);if(hash(bin)!==m.geometryBuffer.split('.')[0])throw Error('Geometry hash mismatch '+a.id);for(const x of m.images)if(hash(await read(x.file))!==x.file.split('.')[0])throw Error('Image hash mismatch '+x.file);
 const images=m.images.map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1));const tpl=createNativeTemplate(m,bin,{images}),i=tpl.instantiate(),bounds=new T.Box3().setFromObject(i.root,true),size=bounds.getSize(new T.Vector3()).toArray();
 if(!size.every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid dimensions '+a.id);
 const round=n=>Math.round(n*1e6)/1e6,bb={min:bounds.min.toArray().map(round),max:bounds.max.toArray().map(round)};
 const familyId=family(a.id),lod=Number(a.id.match(/_LOD(\d+)$/)?.[1]??0),isRoom=/Bathroom(?:_Complete)?$|AssembledRoom/.test(familyId),isActor=a.id.startsWith('CHICKEN');
 assets.push({id:a.id,name:a.id.replaceAll('_',' '),family:familyId,category:isActor?'wildlife':a.id.startsWith('BA_')?'bathroom':a.id.startsWith('LR_')?'living-room':'laundry',source:m.source,sourceSHA256:m.sourceSHA256,descriptorSHA256:hash(raw),manifest:a.manifest,geometryBuffer:m.geometryBuffer,images:[...new Set(m.images.map(x=>x.file))],dimensions:size.map(round),bounds:bb,anchor:[round((bb.min[0]+bb.max[0])/2),bb.min[1],round((bb.min[2]+bb.max[2])/2)],lod,variant:a.id.endsWith('_open')?'open':'default',collision:isRoom?'authored room colliders required':isActor?'actor capsule':'local bounds candidate',animations:m.clips.map(x=>x.name),materials:m.materials.map(x=>x.name??'native'),triangles:m.stats.triangles,rights:'review-required-before-public-release',validation:'native-construction-and-hash-verified; visual QA pending'});
 i.dispose();tpl.dispose();images.forEach(x=>x.dispose());}
assets.sort((a,b)=>a.id.localeCompare(b.id));const registry={version:1,units:'metres',assets};await fs.writeFile(new URL('../../game/data/native-registry.json',import.meta.url),JSON.stringify(registry,null,2)+'\n');console.log('Native registry:',assets.length,'descriptors,',new Set(assets.map(x=>x.family)).size,'families');
