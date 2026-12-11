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
// Keep the exact original extraction hash above. Reapply only the reviewed
// allocation-free RGBA write (golden texture bytes are independently tested).
const from="let rgb=kind==='height'?[h*255,h*255,h*255]:kind==='rough'?[r*255,r*255,r*255]:kind==='metal'?[m*255,m*255,m*255]:col,k=(j*N+i)*4;a.data.set([...rgb.map(v=>clamp(v,0,255)),255],k);",to="let k=(j*N+i)*4,scalar=kind==='height'?h*255:kind==='rough'?r*255:kind==='metal'?m*255:null;if(scalar===null){a.data[k]=col[0];a.data[k+1]=col[1];a.data[k+2]=col[2];}else a.data[k]=a.data[k+1]=a.data[k+2]=scalar;a.data[k+3]=255;";
assert.equal(derived.split(from).length,2,'Traffic source delta must match exactly once');
const optimized=derived.replace(from,to);
assert.equal(sha(optimized),'17f8231f76bc707b983caea7bd1c61b25a31886d402ea1fbb4c3f473865e9108');
assert.equal(optimized,fs.readFileSync(new URL('../../game/src/assets/infrastructure/traffic.mjs',import.meta.url),'utf8'));
console.log('Traffic R03 exact source and reviewed RGBA write delta verified');
