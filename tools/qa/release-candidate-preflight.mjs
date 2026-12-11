import {readFile,stat} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
// Offline validation only. No provider credentials, authorization, or mutations.
export const requiredReleaseGates=Object.freeze([
 'native-start','no-2d','native-1080p-hardware','blueprint','building-access','approved-assets','collision-navigation',
 'terrain-integrity','inventory-conservation','crafting-conservation','infected-wildlife','world-persistence',
 'stream-identity','graphics-recovery','extended-memory','complete-ui','balanced-audio','supported-browsers',
 'automated-suite','asset-rights'
]);
const commit=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x),sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function examineReleasePacket(p){
 const reasons=[];
 if(p?.repository!=='abhivardhan20-coder/projectz'||p?.branch!=='main'||p?.version!=='1.0.0')reasons.push('repository, branch, or version');
 if(!commit(p?.sourceCommit)||!sha(p?.artifactManifestSHA256))reasons.push('immutable source/artifact identity');
 if(!Array.isArray(p?.blockers)||p.blockers.length)reasons.push('unresolved blockers');
 for(const gate of requiredReleaseGates){
  const r=p?.gates?.[gate];
  if(r?.status!=='pass'||!commit(p?.sourceCommit)||r.commit!==p.sourceCommit||typeof r.evidence!=='string'||!r.evidence.trim())reasons.push(gate);
 }
 const expected=p?.deployment;
 if(typeof expected?.id!=='string'||!/^dpl_[a-zA-Z0-9]+$/.test(expected.id)||expected.target!=='production'||expected.domain!=='projectz-nine.vercel.app')reasons.push('staged production identity');
 const approval=p?.ownerApproval;
 if(approval?.status!=='approved'||!commit(p?.sourceCommit)||!sha(p?.artifactManifestSHA256)||approval.sourceCommit!==p.sourceCommit||approval.artifactManifestSHA256!==p.artifactManifestSHA256||!expected?.id||approval.deploymentId!==expected.id)reasons.push('explicit approval tied to exact artifact/deployment');
 return {result:reasons.length?'BLOCKED':'eligible-for-manual-provider-review',issues:reasons};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const path=process.argv[2];if(!path||(await stat(path)).size>1024*1024)throw Error('Provide a bounded JSON release packet');
 const result=examineReleasePacket(JSON.parse(await readFile(path,'utf8')));console.log(JSON.stringify(result,null,2));
 if(result.issues.length)process.exitCode=1;
}
