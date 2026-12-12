import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {assertPlainData} from '../game/src/core/plain-data.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {loadNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {validateNativeRegistry} from '../game/src/assets/native/native-library.mjs';
import {nativeLimits,validateNativeDescriptor,validateNativeBuffer,readBoundedBytes,imageDimensions} from '../game/src/assets/native/native-security.mjs';
import {gameParameters} from '../game/src/host/release-parameters.mjs';
import {auditFileMap,regularFile,publicFileMap} from '../tools/build/public-policy.mjs';
const fixture=()=>({format:'PZ-native-v1',geometryBuffer:'geometry.bin',arrays:[{type:'Float32Array',offset:0,count:3,size:3},{type:'Uint16Array',offset:36,count:3,size:1}],geometries:[{attributes:{POSITION:0},index:1,material:0}],materials:[{}],models:[{parts:[0]}],nodes:[{name:'root',children:[],position:[0,0,0],quaternion:[0,0,0,1],scale:[1,1,1],model:0}],roots:[0],skins:[],clips:[],textures:[],samplers:[],images:[]});
const manifest='https://example.invalid/assets/native/test.json';
test('native descriptor paths cannot escape the asset directory or trigger an external fetch',async()=>{
 for(const name of ['../secret.bin','https://example.invalid/a.bin','//elsewhere/a.bin','%2e%2e.bin','geometry.bin?x=1','a\\b.bin']){
  const meta=fixture();meta.geometryBuffer=name;let calls=0;
  await assert.rejects(loadNativeTemplate(manifest,{fetcher:async()=>{calls++;return new Response(JSON.stringify(meta));}}),/geometry path/);assert.equal(calls,1);
 }
 const meta=fixture();meta.images=[{file:'../private.png'}];let calls=0;
 await assert.rejects(loadNativeTemplate(manifest,{fetcher:async()=>{calls++;return new Response(JSON.stringify(meta));}}),/image path/);assert.equal(calls,1);
});
test('descriptor hierarchy, accessor and instancing limits reject malformed input before construction',()=>{
 const bad=fixture();bad.nodes.push({...bad.nodes[0],children:[0]});bad.nodes[0].children=[1];assert.throws(()=>validateNativeDescriptor(bad),/hierarchy/);
 const huge=fixture();huge.arrays[0].count=2**32;assert.throws(()=>validateNativeDescriptor(huge),/accessor/);
 const proto=fixture();proto.geometries[0].attributes=JSON.parse('{"POSITION":0,"__proto__":0}');assert.throws(()=>validateNativeDescriptor(proto),/Unsafe structured data key/);
 const wrong=fixture();wrong.nodes[0].model=999;assert.throws(()=>validateNativeDescriptor(wrong),/node reference/);
 const inst=fixture();inst.arrays.push({type:'Float32Array',offset:48,count:10001,size:3});inst.nodes[0].instances={TRANSLATION:2};assert.throws(()=>validateNativeDescriptor(inst),/instance count/);
});
test('binary validation rejects out-of-range indices, NaN and truncated buffers',()=>{
 const meta=validateNativeDescriptor(fixture()),bytes=new ArrayBuffer(42),floats=new Float32Array(bytes,0,9),indices=new Uint16Array(bytes,36,3);indices.set([0,1,2]);assert.equal(validateNativeBuffer(meta,bytes),bytes);
 indices[2]=3;assert.throws(()=>validateNativeBuffer(meta,bytes),/vertex index/);indices[2]=2;floats[0]=NaN;assert.throws(()=>validateNativeBuffer(meta,bytes),/nonfinite/);
 assert.throws(()=>validateNativeBuffer(meta,new ArrayBuffer(36)),/outside binary/);
});
test('stream body and content-length limits reject oversized response before parse',async()=>{
 let cancelled=false;const stream=new ReadableStream({pull(c){c.enqueue(new Uint8Array(8));},cancel(){cancelled=true;}});
 await assert.rejects(readBoundedBytes(new Response(stream),10),/byte limit/);assert.equal(cancelled,true);
 await assert.rejects(readBoundedBytes(new Response(new Uint8Array(1),{headers:{'content-length':'1000'}}),10),/byte limit/);
 assert.deepEqual(await readBoundedBytes(new Response(new Uint8Array([1,2,3])),3),new Uint8Array([1,2,3]));
 const meta=fixture();meta.images=[{file:'a.png'}];let decoded=0;const huge=new Uint8Array(24);huge.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);new DataView(huge.buffer).setUint32(16,20000);new DataView(huge.buffer).setUint32(20,20000);
 assert.throws(()=>imageDimensions(huge),/image dimensions/);
 await assert.rejects(loadNativeTemplate(manifest,{fetcher:async url=>new Response(url.pathname.endsWith('.json')?JSON.stringify(meta):url.pathname.endsWith('.bin')?new Uint8Array(42):huge),decodeImage:async()=>{decoded++;}}),/image dimensions/);assert.equal(decoded,0);
});
test('registry and save reject unsafe keys and paths, valid legacy saves are unchanged',()=>{
 const r={version:1,units:'metres',assets:[{id:'fixture',manifest:'fixture.json',geometryBuffer:'../escape.bin',dimensions:[1,1,1],family:'f',source:'s',rights:'cleared-for-public-release',lod:0}]};
 assert.throws(()=>validateNativeRegistry(r),/metadata/);
 const valid=newGame([154,0,125]);assert.deepEqual(validateSave(valid),valid);
 const bad=structuredClone(valid);bad.world.sites.A01=JSON.parse('{"__proto__":{"polluted":true}}');assert.throws(()=>validateSave(bad),/Unsafe structured data key/);assert.equal({}.polluted,undefined);
 const cycle=structuredClone(valid);cycle.world.sites.A01=cycle;assert.throws(()=>validateSave(cycle),/cyclic/);
 assert.throws(()=>assertPlainData({x:[1,2,3]},{maxValues:3}),/limit/);
 const shared={a:1};assert.doesNotThrow(()=>assertPlainData({x:shared,y:shared}));assert.throws(()=>assertPlainData({get x(){throw Error('must not execute getter');}}),/accessor/);
});
test('public URLs cannot enable diagnostics or alter gameplay subsystems',()=>{
 const query='?envDiagnostics=1&dressing=off&infected=off&environment=off&weather=clear&nativeFurnishings=on&quality=low&renderer=2d';
 const remote=gameParameters({hostname:'projectz.example',search:query});assert.deepEqual([...remote],[['quality','low']]);
 assert.equal(gameParameters({hostname:'127.0.0.1',search:query}).get('envDiagnostics'),'1');assert.equal(gameParameters({hostname:'127.0.0.1',search:query}).has('renderer'),false);assert.equal(remote.has('renderer'),false);
});
test('artifact audit rejects missing, modified, unexpected and symbolic-link files',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'pz-audit-'));try{
  const map=new Map([['index.html',Buffer.from('expected')]]);await fs.writeFile(path.join(root,'index.html'),'expected');const a=await auditFileMap(root,map);assert.equal(a.files.length,1);assert.deepEqual(await auditFileMap(root,map),a);
  await fs.writeFile(path.join(root,'private.json'),'secret');await assert.rejects(auditFileMap(root,map),/Unexpected public artifact/);await fs.unlink(path.join(root,'private.json'));
  await fs.writeFile(path.join(root,'index.html'),'tampered');await assert.rejects(auditFileMap(root,map),/content mismatch/);await fs.unlink(path.join(root,'index.html'));
  await assert.rejects(auditFileMap(root,map),/Missing public artifact/);await fs.symlink('/etc/passwd',path.join(root,'index.html'));await assert.rejects(auditFileMap(root,map),/Unsafe public artifact/);await assert.rejects(regularFile(root,'../secret'),/Unsafe release path/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('every real public descriptor and payload satisfies the hardened packaging policy',async()=>{
 const root=path.resolve(new URL('..',import.meta.url).pathname),{files,entries}=await publicFileMap(root);
 // Raw query reads in the host bypass the origin gate even when the
 // parameter parser itself is correct. Check emitted code after minifying.
 assert.doesNotMatch(files.get('game/src/host/game.mjs').toString(),/location\.search/);
 assert.equal(entries.size,87);assert.equal([...files.keys()].filter(x=>x.startsWith('assets/native/')).length,210);
 assert.ok(files.has('game/src/vendor/LICENSE-three.txt')&&files.has('ATTRIBUTION.txt'));
 assert.ok([...files.keys()].every(x=>!x.includes('oak-kitchen/')&&!/\\.(glb|gltf|zip)$/i.test(x)));
});
