import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {validateNativeBuffer,nativeLimits,validateNativeDescriptor} from '../game/src/assets/native/native-security.mjs';
import {promotePublicBuild} from '../tools/build/promote-public-build.mjs';

const makeDescriptor=arrays=>({format:'PZ-native-v1',geometryBuffer:'geometry.bin',arrays,geometries:[],materials:[],models:[],nodes:[],roots:[],skins:[],clips:[],textures:[],samplers:[],images:[]});
test('overlapping individually legal accessors are rejected before repeated scans',()=>{
 const arrays=Array.from({length:64},(_,i)=>({type:'Float32Array',offset:i*4,count:1000000,size:1}));
 const meta=validateNativeDescriptor(makeDescriptor(arrays));
 assert.throws(()=>validateNativeBuffer(meta,new ArrayBuffer(nativeLimits.geometryBytes)),/aggregate binary validation work limit/);
});
test('identical finite ranges are deduplicated and still detect NaN',()=>{
 const arrays=Array.from({length:2048},()=>({type:'Float32Array',offset:0,count:1000000,size:1}));
 const meta=validateNativeDescriptor(makeDescriptor(arrays)),bytes=new ArrayBuffer(4000000);
 assert.equal(validateNativeBuffer(meta,bytes),bytes);
 new Float32Array(bytes)[999999]=NaN;
 assert.throws(()=>validateNativeBuffer(meta,bytes),/nonfinite binary accessor/);
});
test('shared index ranges enforce the strictest vertex count',()=>{
 const meta={arrays:[{type:'Float32Array',offset:0,count:3,size:3},{type:'Float32Array',offset:0,count:2,size:3},{type:'Uint16Array',offset:36,count:3,size:1},{type:'Uint16Array',offset:36,count:3,size:1}],geometries:[{attributes:{POSITION:0},index:2},{attributes:{POSITION:1},index:3}]};
 const bytes=new ArrayBuffer(42),indices=new Uint16Array(bytes,36,3);indices.set([0,1,2]);
 assert.throws(()=>validateNativeBuffer(meta,bytes),/vertex index outside geometry/);
 indices[2]=1;assert.equal(validateNativeBuffer(meta,bytes),bytes);
 assert.throws(()=>validateNativeBuffer(meta,new Uint8Array(nativeLimits.geometryBytes+1)),/geometry byte limit/);
});
async function withBuilds(fn){const root=await fs.mkdtemp(path.join(os.tmpdir(),'pz-promote-'));try{const dest=path.join(root,'dist'),stage=path.join(root,'stage');await fs.mkdir(dest);await fs.mkdir(stage);await fs.writeFile(path.join(dest,'index.html'),'old');await fs.writeFile(path.join(stage,'index.html'),'new');await fn(root,stage,dest);}finally{await fs.rm(root,{recursive:true,force:true});}}
const read=dir=>fs.readFile(path.join(dir,'index.html'),'utf8');
test('successful promotion replaces audited artifact and removes lock',()=>withBuilds(async(root,stage,dest)=>{await promotePublicBuild(stage,dest);assert.equal(await read(dest),'new');assert.deepEqual(await fs.readdir(root),['dist']);}));
test('failed promotion restores previous artifact',()=>withBuilds(async(root,stage,dest)=>{const io={...fs,rename:async(a,b)=>{if(a===stage)throw Error('injected promotion failure');return fs.rename(a,b);}};await assert.rejects(promotePublicBuild(stage,dest,{io}),/injected promotion failure/);assert.equal(await read(dest),'old');assert.equal(await read(stage),'new');assert.deepEqual((await fs.readdir(root)).sort(),['dist','stage']);}));
test('failed rollback retains prior artifact and prevents concurrent promotion',()=>withBuilds(async(root,stage,dest)=>{const io={...fs,rename:async(a,b)=>{if(b===dest)throw Error('injected rename failure');return fs.rename(a,b);}};await assert.rejects(promotePublicBuild(stage,dest,{io}),/previous artifact preserved/);assert.equal(await read(path.join(root,'.dist-promotion-lock','previous')),'old');await assert.rejects(promotePublicBuild(stage,dest),{code:'EEXIST'});}));

import {runGateProcess} from '../tools/qa/run-gate-process.mjs';
import {sourceVerifierSpecs,mandatorySourceVerifiers} from '../tools/validation/source-verifier-specs.mjs';
test('gate preserves normal child output and nonzero exit',async()=>{
 let output='';const r=await runGateProcess(process.execPath,['-e','console.log("fixture output");process.exit(7)'],{timeoutMs:3000,onOutput:c=>output+=c});assert.equal(r.exitCode,7);assert.equal(r.timedOut,false);assert.match(output,/fixture output/);
});
test('gate escalates TERM-resistant child and retains captured output',async()=>{
 let output='';const r=await runGateProcess(process.execPath,['-e','process.on("SIGTERM",()=>{});console.log("ready");setInterval(()=>{},1000)'],{timeoutMs:500,graceMs:150,drainMs:300,onOutput:c=>output+=c});assert.equal(r.timedOut,true);assert.equal(r.exitCode,null);assert.equal(r.signal,'SIGKILL');assert.match(output,/ready/);
});
test('gate reports spawn errors',async()=>{const r=await runGateProcess('/nonexistent-pz-qa-command',[],{timeoutMs:500});assert.match(r.error,/ENOENT/);assert.equal(r.exitCode,null);});
test('missing mandatory source verifier is reported while new checks are discovered',()=>{
 const names=mandatorySourceVerifiers.filter(n=>n!=='check-food-equipment-r03-source.mjs');names.push('check-new-source.mjs');const specs=sourceVerifierSpecs(names);
 // Pin each required gate independently; new mandatory verifiers may be added.
 const required=["check-apartment-source.mjs","check-clutter-r01-source.mjs","check-dumpster-r05-source.mjs","check-food-equipment-r03-source.mjs","check-market-v5-source.mjs","check-medical-r04-source.mjs","check-resources-r01-source.mjs","check-retail-r02-source.mjs","check-shelving-source.mjs","check-traffic-source.mjs","check-utility-r02-source.mjs","check-wearable-r05-source.mjs","check-workshop-r03-source.mjs","extract-terrain-foundry.mjs","extract-oak-kitchen.mjs","check-wildlife-source.py","check-office-r01-source.mjs","check-bedroom-lab-source.mjs","check-bedroom-foundry-r02-source.mjs","check-clothing-r01-source.mjs","check-ground-clutter-source.mjs","check-climbing-r01-source.mjs","check-climbing-r02-source.mjs","check-shrubs-r02-source.mjs","check-conifer-r03-source.mjs","check-bamboo-r01-source.mjs","check-woodland-r03-source.mjs","check-grassland-r01-source.mjs"];
 for(const name of required)assert.ok(mandatorySourceVerifiers.includes(name),'Missing provenance gate '+name);
 assert.equal(new Set(mandatorySourceVerifiers).size,mandatorySourceVerifiers.length);
 assert.deepEqual(sourceVerifierSpecs([]).map(s=>s.args[0]).sort(),mandatorySourceVerifiers.map(n=>'tools/extraction/'+n).sort());
 assert.ok(sourceVerifierSpecs([]).every(s=>s.missing));assert.equal(specs.length,mandatorySourceVerifiers.length+1);assert.deepEqual(specs.filter(s=>s.missing).map(s=>s.args[0]),['tools/extraction/check-food-equipment-r03-source.mjs']);assert.ok(specs.some(s=>s.args[0].endsWith('check-new-source.mjs')&&!s.missing));assert.ok(specs.find(s=>s.args[0].endsWith('extract-oak-kitchen.mjs')).args.includes('--check'));
});
