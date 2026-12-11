/* Run every read-only source verifier. A missing donor is a real failure,
 * not a reason to mark extraction verified or suppress the other checks. */
import fs from 'node:fs/promises';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {sourceVerifierSpecs} from './source-verifier-specs.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),folder=path.join(root,'tools/extraction');
let names=[];try{names=await fs.readdir(folder);}catch(error){if(error.code!=='ENOENT')throw error;}
const checks=sourceVerifierSpecs(names);
const results=[];
for(const {command,args,missing} of checks){
 const run=missing?{status:null,error:Error('Mandatory source verifier is missing: '+args[0])}:spawnSync(command,args,{cwd:root,killSignal:'SIGKILL',encoding:'utf8',timeout:120000,maxBuffer:1024*1024});
 const row={check:args.join(' '),passed:run.status===0&&!run.error,exitCode:run.status,stdout:run.stdout??'',stderr:run.stderr??'',error:run.error?.message??null};
 results.push(row);console.log(row.passed?'PASS':'FAIL',row.check);if(row.stdout)console.log(row.stdout.trimEnd());if(row.stderr)console.error(row.stderr.trimEnd());
}
const out=path.resolve(process.env.PZ_PROVENANCE_REPORT??'qa-artifacts/provenance.json');
await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,JSON.stringify({version:1,checks:results},null,2)+'\n');
console.log(results.filter(r=>r.passed).length+'/'+results.length,'source checks passed');if(results.some(r=>!r.passed))process.exitCode=1;
