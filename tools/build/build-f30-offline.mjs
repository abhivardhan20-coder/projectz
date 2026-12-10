/* Bundle the repo viewer into a single offline file with real rendered fallbacks.
 * Build-time esbuild is deliberately optional; pass the path to its CLI.
 * No runtime CDN, import maps or data-script module imports. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFile as call} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const [out,...flags]=process.argv.slice(2);
if(!out)throw Error('Usage: node tools/build/build-f30-offline.mjs Output.html [path-to-esbuild]');
const esbuild=flags[0]??'esbuild';
const base=path.join(root,'asset-gallery/forge'),html=await readFile(path.join(base,'f30.html'),'utf8');
const options=['f30-viewer.mjs','--bundle','--format=iife','--target=chrome96','--minify','--legal-comments=inline'];
const {stdout}=await promisify(call)(esbuild,options,{cwd:base,maxBuffer:4*1024*1024});
const images=new Map();for(const key of ['van','utility'])for(const view of ['perspective','open']){
 const name=key+'-'+view+'.jpg';const source='authoring/blueprints/forge/vehicles/f30-evidence/'+name;
 images.set('../../'+source,'data:image/jpeg;base64,'+(await readFile(path.join(root,source))).toString('base64'));
}
let built=html;
for(const [a,b] of images){if(!built.includes(a))throw Error('Missing picture markup: '+a);built=built.replace(a,b);}
built=built.replace('<script type="module" src="./f30-viewer.mjs"></script>',()=>'<script>'+stdout.replace(/<\/script/gi,'<\\/script')+'</script>');
if(/<script[^>]+src=/.test(built))throw Error('Failed to inline viewer');
await mkdir(path.dirname(path.resolve(out)),{recursive:true});await writeFile(out,built);
console.log('F30 offline studio generated:',Buffer.byteLength(built),'bytes');
