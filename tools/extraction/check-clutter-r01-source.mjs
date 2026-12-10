// Exact supplied R01 script extraction; no execution of HTML or preview scripts.
import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const name='Project_Z_Environmental_Clutter_Kit.html',sha=b=>createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(process.argv[2]??new URL('../../authoring/clutter-r01/source/'+name,import.meta.url));
assert.equal(raw.length,817454);
assert.equal(sha(raw),'37a7f991e49b00c4720789e4b1e4cdc46dc1257f9e82aff4faa594363bd8605f');
const body=raw.toString('utf8').match(/<script[^>]*id="asset-source"[^>]*>([\s\S]*?)<\/script>/)[1];
assert.equal(sha(body),'9bf30a49fc92ed94f28342b7917d7c8a3d4220b9d4b19d6eb5c4a2110b9d1291');
const native='/* Original supplied factory: '+name+'; rights review pending before public redistribution. */\n'+body.trim()+'\n';
assert.equal(sha(native),'b7eef8141f1cb7bf6fda9e9dd45600ee9c11d36c7c109159a4af5312e190294a');
assert.equal(native,fs.readFileSync(new URL('../../game/src/assets/environment/clutter.mjs',import.meta.url),'utf8'));
console.log('Exact R01 native asset-source verified; duplicate street-source excluded');
