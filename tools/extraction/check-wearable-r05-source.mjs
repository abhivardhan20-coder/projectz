/* Verify exact donor provenance and selective preview removal. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(process.argv[2]??new URL('../../authoring/wearable-r05/source/Project_Z_Wearable_Storage_Viewer_R05.html',import.meta.url));
assert.equal(sha(source),'2a5ed0d15b0d4225c6ff734937fb908997ce58b1e2fcc29d1bc69475a0a58f68');
const module=Buffer.from(source.subarray(709813,848954).toString().trim());
// The original repository module is used for the exact runtime subtraction;
// the full HTML and original module are supplied in the provenance archive.
const original=fs.readFileSync(process.argv[3]??new URL('../../authoring/wearable-r05/source/wearable.original.mjs',import.meta.url));
assert.ok(original.includes(module));
assert.equal(sha(original),'4d3dfb60aec245f44212e25af73d2751b74502b6cf79dfc71bf5a68064ea7fb1');
assert.equal(sha(original.subarray(4543,61817)),'715e96f2ab8b62ad167cba6a310d83d36cf47a7e632aa0579bc1c930dc9909bf');
const runtime=Buffer.concat([original.subarray(0,4543),original.subarray(61817)]);
assert.equal(sha(runtime),'b2854b888083303681064b33a5ce75f1bd5ce64003d434e1399449d251e1c288');
assert.deepEqual(runtime,fs.readFileSync(new URL('../../game/src/assets/equipment/wearable.mjs',import.meta.url)));
console.log('Wearable R05 HTML, original module, removed preview scope and runtime verified.');
