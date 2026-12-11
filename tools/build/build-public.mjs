import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicFileMap,auditFileMap} from './public-policy.mjs';
import {promotePublicBuild} from './promote-public-build.mjs';
const oakQA=process.argv.includes('--oak-qa'),root=fileURLToPath(new URL('../../',import.meta.url)),dst=path.join(root,oakQA?'dist-oak-qa':'dist');
if(process.argv.slice(2).some(x=>x!=='--oak-qa'))throw Error('Unknown public build option');
// Validate every byte before changing the last successful build. Stage and
// audit the complete exact allowlist; no recursive copy from private folders.
const {entries,files}=await publicFileMap(root,{oakQA});
const stage=await fs.mkdtemp(path.join(root,'.public-build-'));
try{
 for(const [name,bytes] of files){
  const out=path.join(stage,name);await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,bytes,{flag:'wx'});
 }
 await auditFileMap(stage,files);
 await promotePublicBuild(stage,dst);
}finally{await fs.rm(stage,{recursive:true,force:true});}
console.log(oakQA?'Isolated Oak QA build (not for deployment):':'Public-source alpha build ready:',entries.size,'cleared converted assets;',[...files.keys()].filter(x=>x.startsWith('assets/native/')).length,'native payloads');
