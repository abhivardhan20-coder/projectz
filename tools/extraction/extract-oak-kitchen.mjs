import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const folder=path.join(root,'game/src/assets/interiors/oak-kitchen');
const provenance=JSON.parse(fs.readFileSync(path.join(folder,'provenance.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
export function readOakSource(){
 const pieces=Array.from({length:11},(_,i)=>fs.readFileSync(path.join(root,'authoring/oak-kitchen/source/oak-kitchen-showcase.html.part'+String(i).padStart(2,'0'))));
 const bytes=Buffer.concat(pieces);
 if(bytes.length!==provenance.sourceBytes||sha(bytes)!==provenance.sourceSha256)throw Error('Oak donor checksum mismatch');
 return bytes;
}
export function verifyOakExtraction(){
 const bytes=readOakSource(),core=bytes.subarray(provenance.sourceCoreUtf8Start,provenance.sourceCoreUtf8EndExclusive);
 if(sha(core)!==provenance.sourceCoreSha256)throw Error('Oak native core checksum mismatch');
 const body=core.toString('utf8');
 if(!body.startsWith('const jM={units:"meters"')||!body.endsWith('return n(e,t)}')||/window\.|document\.|requestAnimationFrame|GLTFLoader|WebGLRenderer|fetch\(/.test(body))throw Error('Unexpected native model boundaries');
 const header='// Generated from the SHA-256-pinned Oak / Kitchen Study 01 HTML. Do not edit the donor body.\n// Source offsets and alias mapping: provenance.json. No bundled renderer or GLB.\nexport function bindOakKitchenSource(THREE) {\nconst {'+Object.entries(provenance.aliases).map(([k,v])=>v+':'+k).join(',')+'}=THREE;\n';
 const module=Buffer.concat([Buffer.from(header),core,Buffer.from('\nreturn {spec:jM,catalog:Mn,createContext:tS,createAsset:sp};\n}\n')]);
 if(sha(module)!==provenance.generatedModuleSha256)throw Error('Generated module digest mismatch');
 let prev=provenance.sourceCoreUtf8Start,modPrev=Buffer.byteLength(header);
 for(const s of provenance.segments){const a=bytes.subarray(s.htmlUtf8Start,s.htmlUtf8EndExclusive),b=module.subarray(s.moduleUtf8Start,s.moduleUtf8EndExclusive);if(s.htmlUtf8Start!==prev||s.moduleUtf8Start!==modPrev||!a.equals(b)||sha(a)!==s.sha256)throw Error('Oak source mapping mismatch: '+s.name);prev=s.htmlUtf8EndExclusive;modPrev=s.moduleUtf8EndExclusive;}
 if(prev!==provenance.sourceCoreUtf8EndExclusive||modPrev!==Buffer.byteLength(header)+core.length)throw Error('Incomplete Oak source mapping');
 if(!module.equals(fs.readFileSync(path.join(folder,'source.generated.mjs'))))throw Error('Tracked Oak module is not the exact extraction');
 return {bytes,module,core};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const checked=verifyOakExtraction();
 if(process.argv[2]==='--restore'){if(!process.argv[3])throw Error('Specify a destination file');fs.writeFileSync(process.argv[3],checked.bytes,{flag:'wx'});}
 else if(process.argv.length>2&&process.argv[2]!=='--check')throw Error('Use --check or --restore <new-file>');
 console.log('Verified Oak source, native core, generated module and seven byte-range mappings');
}
