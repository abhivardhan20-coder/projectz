/* Pack the same tested local viewer as one offline document. No external downloads. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url)),scope=pathToFileURL(root).href;
const html=new URL('asset-gallery/forge/sedan.html',scope), entry=new URL('sedan-viewer.mjs',html);
const target=process.argv[2];if(!target)throw Error('Usage: node tools/build/build-forge-sedan-offline.mjs /path/ProjectZ-F28-Sedan-R01.html');
const allowed=new Set(['asset-gallery/forge/sedan-viewer.mjs','game/src/vendor/three.mjs','game/src/assets/vehicles/sedan.mjs','game/src/assets/vehicles/sedan-geometry.mjs']);
const cache=new Map();
async function pack(url,parents=[]){
 const rel=path.relative(root,fileURLToPath(url)).split(path.sep).join('/');
 if(!allowed.has(rel)||parents.includes(rel))throw Error('Unexpected dependency: '+rel);
 if(cache.has(rel))return cache.get(rel);
 let source=await readFile(url,'utf8');
 const references=[...source.matchAll(/^(?:import|export)\s+[^'";\n]*?\sfrom\s(['"])(\.\.?\/[\w./-]+)\1/gm)];
 for(const m of references){const built=await pack(new URL(m[2],url),[...parents,rel]);source=source.replace(m[0],m[0].replace(m[2],built));}
 const uri='data:text/javascript;base64,'+Buffer.from(source).toString('base64');cache.set(rel,uri);return uri;
}
let document=await readFile(html,'utf8');const moduleSrc=await pack(entry);
document=document.replace('src="./sedan-viewer.mjs"','src="'+moduleSrc+'"');
if(document.includes('src="./sedan-viewer.mjs"'))throw Error('Unpacked entry');
await mkdir(path.dirname(path.resolve(target)),{recursive:true});await writeFile(target,document);
console.log('F28 offline viewer ready ('+Buffer.byteLength(document)+' bytes, '+cache.size+' modules)');
