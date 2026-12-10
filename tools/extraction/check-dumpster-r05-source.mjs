// Reproducible exact source extraction; raw upload is not a runtime dependency.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const name='Project_Z_HVR14_Urban_Dumpster_R05.html',sha=b=>createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(process.argv[2]??new URL('../../authoring/dumpster-r05/source/'+name,import.meta.url));
assert.equal(raw.length,711230);
assert.equal(sha(raw),'4947be9e62b25d7246321d3d3419cbfdef1cc838c95a6402bc68df8565332786');
const body=[...raw.toString('utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].at(-1)[2];
const end=body.indexOf('function offlineRenderer'),start=body.indexOf('function createUrbanDumpsterLibrary'),stop=body.indexOf('function threeRenderer',start);
assert.ok(end>0&&start>end&&stop>start);
const native='/* Original supplied factory: '+name+'; rights review pending before public redistribution. */\n'+(body.slice(0,end)+body.slice(start,stop)+'\nexport {createUrbanDumpsterLibrary,createUrbanDumpster,CATALOG,createRawInstance};').trim()+'\n';
assert.equal(sha(native),'af36b8430348528c4270bdf628b09cfa06c16a3091f7c9ef203597c093c1f1b5');
assert.equal(native,fs.readFileSync(new URL('../../game/src/assets/infrastructure/dumpster.mjs',import.meta.url),'utf8'));
console.log('Exact R05 native source verified');
