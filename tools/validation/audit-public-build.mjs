import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicFileMap,auditFileMap} from '../build/public-policy.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),dist=path.resolve(process.argv[2]??path.join(root,'dist')),output=path.resolve(process.env.PZ_BUILD_MANIFEST??'qa-artifacts/build-manifest.json');
const {files}=await publicFileMap(root),report=await auditFileMap(dist,files);
if(output===dist||output.startsWith(dist+path.sep))throw Error('Build manifest must remain outside public artifact');
await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(report,null,2)+'\n');
console.log('Audited',report.files.length,'exact public files;',report.totalBytes,'bytes; manifest',report.manifestSHA256);
