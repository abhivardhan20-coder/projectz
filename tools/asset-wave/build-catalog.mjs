import fs from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url)),file='game/data/assets/registry.json';
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const src=await read('game/data/assets/hillview-wave-02-sources.json'),registry=await read(file);
const strategies={
 'bedroom-lab':'historical', 'bedroom-realistic-r02':'alternative','climbing-r01':'historical native revision; exact viewer-state restore; R02 preferred world placement',
 'clothing-r01':'inspection-rig-only', 'ground-clutter':'habitat-aware chunk instances; fit-checked host resource projections', 'climbing-r02':'native support-chart vegetation; revision-qualified shears pruning',
 'conifer-r02':'R03 source under stable conifer-r02 runtime key; primary terrain anchors and native support catalog',
 'shrubs-r02':'chunk-instanced habitats; fit-checked modular hedges and revision-qualified maintenance', 'office-r01':'selected interactive assets in authored study rooms','bedroom-foundry-r02':'preferred fit-checked native residential bedroom candidate',
};
registry.hillviewWave2={schema:1,collections:[]};
for(const a of src.packs){
 const m=await import(pathToFileURL(path.join(root,a.module)));
 const models=m.models.map(x=>({id:x.id,registryId:`wave2.${a.key}.${x.id.toLowerCase()}`,name:x.name??x.label??x.form??x.id,family:x.family, ...(x.primary===undefined?{}:{primary:x.primary})}));
 const supportModels=a.key==='conifer-r02'?m.Geometry.SUPPORT.map(x=>({id:x.id,registryId:`wave2.${a.key}.${x.id.toLowerCase()}`,name:x.id,family:x.kind})):null;
 registry.hillviewWave2.collections.push({...a,status:strategies[a.key]??'selected variants in streamed terrain',models,...(supportModels?{supportModels}:{})});
}
await fs.writeFile(path.join(root,file),JSON.stringify(registry,null,2)+'\n');
console.log(registry.hillviewWave2.collections.reduce((s,p)=>s+p.models.length,0)+' revision-qualified catalog entries');
