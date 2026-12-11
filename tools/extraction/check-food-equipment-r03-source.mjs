// Verify the separately archived HTML and exact native factory without executing the viewer.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url);
const p=JSON.parse(fs.readFileSync(new URL('authoring/food-equipment-r03/provenance.json',root),'utf8'));
const raw=fs.readFileSync(process.argv[2]??new URL('authoring/food-equipment-r03/source/'+p.uploadedName,root));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(raw.length,p.rawBytes);assert.equal(sha(raw),p.rawSha256);
const source=raw.subarray(...p.sourceRange);
assert.equal(source.length,p.sourceBytes);assert.equal(sha(source),p.sourceSha256);
for(const s of p.sections)assert.equal(sha(source.subarray(s.sourceOffset,s.sourceEnd)),s.sha256,s.module);
const native=Buffer.from('/* Original supplied factory: Project_Z_ThreeJS_Viewer_R03.html; rights review pending before public redistribution. */\n'+source.toString('utf8').trim()+'\n');
assert.equal(native.length,p.nativeBytes);assert.equal(sha(native),p.nativeSha256);
assert.deepEqual(native,fs.readFileSync(new URL('game/src/assets/equipment/food-equipment.mjs',root)));
console.log('R03: 19 source sections and exact native module verified');
