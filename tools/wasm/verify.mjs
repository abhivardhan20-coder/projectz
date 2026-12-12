import {regularFile,sha256} from '../build/public-policy.mjs';
import {verifyArtifacts} from './policy.mjs';
const files=await verifyArtifacts(process.cwd(),regularFile,sha256);
for(const [path,bytes] of files)console.log(path,bytes.length,sha256(bytes));
