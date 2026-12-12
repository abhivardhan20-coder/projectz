import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,copyFile,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {binary,verifyArtifacts} from '../tools/wasm/policy.mjs';
import {regularFile,runtimeFiles,sha256} from '../tools/build/public-policy.mjs';

test('only the reviewed WASM path is eligible and approved bytes must be regular files',async t=>{
 const root=await mkdtemp(join(tmpdir(),'pz-release-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 await mkdir(join(root,'game/data'),{recursive:true});
 await mkdir(join(root,'game/src/wasm'),{recursive:true});
 await writeFile(join(root,'game/data/public-runtime-files.json'),JSON.stringify({version:1,files:['game/src/other.wasm']}));
 await assert.rejects(runtimeFiles(root),/Unapproved/);
 const verify=()=>verifyArtifacts(root,regularFile,sha256);
 const path=join(root,binary);
 await symlink(join(process.cwd(),binary),path);
 await assert.rejects(verify(),/Nonregular/);
 await rm(path);
 await writeFile(path,Buffer.alloc(16385));await assert.rejects(verify(),/size limit/);
 await writeFile(path,Buffer.alloc(16));await assert.rejects(verify(),/Unapproved/);
 await copyFile(binary,path);
 await writeFile(join(root,'game/src/wasm/hillview.mjs'),'export default null');
 await assert.rejects(verify(),/Unapproved/);
});
