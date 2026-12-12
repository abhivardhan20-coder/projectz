import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicFileMap,regularFile,auditFileMap} from './public-policy.mjs';
import {verifyPublicImports} from './public-imports.mjs';
import {promotePublicBuild} from './promote-public-build.mjs';
import {writeAdventurerPayload} from '../conversion/extract-adventurer-r02.mjs';

// Explicit development output. Never expand the public allowlist or
// overwrite the audited production dist. Use the approved world baseline.
export async function buildAdventurerQA(){
 const root=fileURLToPath(new URL('../../',import.meta.url));
 const {files}=await publicFileMap(root);
 const hostName='game/src/host/game.mjs';
 const oak="oakQA?(await import('../assets/interiors/oak-kitchen/index.mjs')).createOakKitchenLibrary(T):null";
 const host=(await regularFile(root,hostName)).toString('utf8');
 if(host.split(oak).length!==2)throw Error('Oak isolation anchor changed');
 files.set(hostName,Buffer.from(host.replace(oak,'null')));
 for(const name of ['index.mjs','character-factory.mjs','animation-controller.mjs','surface-detail.mjs']){
  const p='game/src/assets/characters/adventurer-r02/'+name;
  files.set(p,await regularFile(root,p));
 }
 const html=files.get('index.html').toString('utf8');
 if(html.split('<html lang="en">').length!==2)throw Error('Character QA marker anchor changed');
 files.set('index.html',Buffer.from(html.replace('<html lang="en">','<html lang="en" data-pz-qa-build="adventurer-r02">').replace('Development preview, not a production release.','Adventurer R02 local character QA build. Do not deploy.')));
 verifyPublicImports(files);
 const stage=await fs.mkdtemp(path.join(root,'.adventurer-qa-'));
 try{
  for(const [name,bytes] of files){const out=path.join(stage,name);await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,bytes,{flag:'wx'});}
  const folder=path.join(stage,'assets/adventurer-r02');
  const report=await writeAdventurerPayload(folder);
  for(const name of await fs.readdir(folder)){const p='assets/adventurer-r02/'+name;files.set(p,await regularFile(stage,p));}
  await auditFileMap(stage,files);
  await promotePublicBuild(stage,path.join(root,'dist-adventurer-qa'));
  console.log('Local-only Adventurer QA build ready (not for deployment)',JSON.stringify(report));
 }finally{await fs.rm(stage,{recursive:true,force:true});}
}
