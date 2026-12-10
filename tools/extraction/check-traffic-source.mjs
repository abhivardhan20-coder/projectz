// Exact R03 source reproduction. Run with the original HTML path.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canonical='Project_Z_Traffic_Infrastructure_Kit.html';
const input=process.argv[2]??new URL('../../authoring/traffic-r03/source/'+canonical,import.meta.url);
const source=fs.readFileSync(input);
assert.equal(sha(source),'5744dce75102b73619f6ce395d185cbdfbf1a31b81114dace6bebb5311271a70');
const script=[...source.toString('utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].at(-1)[2];
const end=script.indexOf('function offlineRenderer'),start=script.indexOf('function createTrafficInfrastructureKit'),stop=script.indexOf('function threeRenderer',start);
assert.ok(end>0&&start>end&&stop>start);
const derived='/* Original supplied factory: '+canonical+'; rights review pending before public redistribution. */\n'+(script.slice(0,end)+script.slice(start,stop)+'\nexport {createTrafficInfrastructureKit,CAT,createRawInstance,createIntersectionController};').trim()+'\n';
assert.equal(sha(derived),'098a60e90bf95f01c05e90ffe5b5387414b26b976f01b338a358970c4a7c4b3b');
assert.equal(derived,fs.readFileSync(new URL('../../game/src/assets/infrastructure/traffic.mjs',import.meta.url),'utf8'));
console.log('Traffic R03 exact native source verified');
