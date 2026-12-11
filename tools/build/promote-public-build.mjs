import fs from 'node:fs/promises';
import path from 'node:path';

// Stage and destination must be on the same filesystem. A sibling backup
// preserves the preceding audited build even if promotion or rollback fails.
// Serialize concurrent promotions with a mkdir lock; never delete an existing
// backup/lock automatically after a crash (operator recovery is deliberate).
export async function promotePublicBuild(stage,destination,{io=fs}={}){
 const parent=path.dirname(destination),base=path.basename(destination);
 const lock=path.join(parent,'.'+base+'-promotion-lock');
 const backup=path.join(lock,'previous');
 await io.mkdir(lock);
 let previous=false,promoted=false,retain=false;
 try{
  let current;
  try{current=await io.lstat(destination);}catch(error){if(error.code!=='ENOENT')throw error;}
  if(current){
   if(!current.isDirectory()||current.isSymbolicLink())throw Error('Invalid public build destination');
   await io.rename(destination,backup);previous=true;
  }
  try{await io.rename(stage,destination);promoted=true;}
  catch(error){
   if(previous){
    try{await io.rename(backup,destination);previous=false;}
    catch(rollback){retain=true;throw new AggregateError([error,rollback],'Public build promotion and rollback failed; previous artifact preserved at '+backup);}
   }
   throw error;
  }
 }finally{
  if(!retain){
   // If cleanup fails after a successful promotion, retain the lock and report
   // the failure rather than claiming a clean build or silently losing evidence.
   if(promoted&&previous)await io.rm(backup,{recursive:true});
   await io.rmdir(lock);
  }
 }
}
