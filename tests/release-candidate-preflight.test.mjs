import test from 'node:test';import assert from 'node:assert/strict';
import {requiredReleaseGates,examineReleasePacket} from '../tools/qa/release-candidate-preflight.mjs';
test('a release packet requires every gate and the exact identity called out in approval',()=>{
 const c='a'.repeat(40),a='b'.repeat(64),d='dpl_fixture';
 const p={repository:'abhivardhan20-coder/projectz',branch:'main',version:'1.0.0',sourceCommit:c,artifactManifestSHA256:a,blockers:[],gates:Object.fromEntries(requiredReleaseGates.map(k=>[k,{status:'pass',commit:c,evidence:k+'.json'}])),deployment:{id:d,target:'production',domain:'projectz-nine.vercel.app'},ownerApproval:{status:'approved',sourceCommit:c,artifactManifestSHA256:a,deploymentId:d}};
 assert.equal(requiredReleaseGates.length,20);
 assert.equal(examineReleasePacket(p).result,'eligible-for-manual-provider-review');
 const q=structuredClone(p);q.gates['native-1080p-hardware'].status='blocked';q.ownerApproval.deploymentId='dpl_other';
 assert.deepEqual(examineReleasePacket(q).issues,['native-1080p-hardware','explicit approval tied to exact artifact/deployment']);
 assert.equal(examineReleasePacket({}).result,'BLOCKED');
});
