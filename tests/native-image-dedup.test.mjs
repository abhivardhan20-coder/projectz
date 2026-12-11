import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadOwnedNativePayload} from '../game/src/assets/native/native-payload.mjs';
import {loadNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {imageDimensions} from '../game/src/assets/native/native-security.mjs';

const bitmap=()=>({closed:0,close(){this.closed++;}});
test('repeated image files decode once in descriptor order and survive active leases',async()=>{
 const meta={geometryBuffer:'geometry.bin',images:['a.png','b.png','a.png','b.png'].map(file=>({file}))},requests=[],decodes=[],bytes=new ArrayBuffer(4);
 const a=bitmap(),b=bitmap();let active=0;
 const t=await loadOwnedNativePayload(meta,{get:async file=>{requests.push(file);return file===meta.geometryBuffer?{arrayBuffer:async()=>bytes}:{blob:async()=>file};},decodeImage:async f=>{decodes.push(f);return f==='a.png'?a:b;},build(m,bin,{images}){assert.equal(m,meta);assert.equal(bin,bytes);assert.deepEqual(images,[a,b,a,b]);return {meta,instantiate(){active++;return {dispose(){active--;}};},get active(){return active;},dispose(){return active===0;}};}});
 const lease=t.instantiate();assert.equal(t.dispose(),false);assert.equal(a.closed+b.closed,0);lease.dispose();assert.equal(t.dispose(),true);assert.equal(t.dispose(),true);assert.equal(a.closed,1);assert.equal(b.closed,1);
 assert.deepEqual(requests.sort(),['a.png','b.png','geometry.bin']);assert.deepEqual(decodes.sort(),['a.png','b.png']);
});
test('one failed aliased decode still waits for and retires a late successful distinct image',async()=>{
 const meta={geometryBuffer:'g.bin',images:['bad.png','late.png','bad.png','late.png'].map(file=>({file}))},error=Error('decode failed'),late=bitmap(),calls=[];
 let release,entered;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);let settled=false;
 const task=loadOwnedNativePayload(meta,{get:async file=>file==='g.bin'?{arrayBuffer:async()=>new ArrayBuffer(4)}:{blob:async()=>file},decodeImage:async f=>{calls.push(f);if(f==='bad.png'){entered();throw error;}await gate;return late;},build(){assert.fail('Must not construct after decode failure');}});
 const failure=assert.rejects(task,e=>e===error).then(()=>settled=true);await started;await Promise.resolve();assert.equal(settled,false);release();await failure;assert.equal(late.closed,1);assert.deepEqual(calls.sort(),['bad.png','late.png']);
});
test('native textures retain independent sampler and color-space state while sharing one immutable bitmap',async()=>{
 const meta={format:'PZ-native-v1',geometryBuffer:'g.bin',arrays:[{type:'Float32Array',offset:0,count:3,size:3}],geometries:[{attributes:{POSITION:0},material:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:1}}}],models:[{parts:[0]}],nodes:[{name:'mesh',children:[],position:[0,0,0],quaternion:[0,0,0,1],scale:[1,1,1],model:0}],roots:[0],skins:[],clips:[],textures:[{source:0,sampler:0},{source:1,sampler:1}],samplers:[{wrapS:33071},{wrapS:10497}],images:[{file:'a.png'},{file:'a.png'}]};
 const image={width:1,height:1,...bitmap()};let decodes=0;
 const t=await loadNativeTemplate('https://example.invalid/assets/native/fixture.json',{fetcher:async u=>({ok:true,json:async()=>meta,arrayBuffer:async()=>new Float32Array([0,0,0,1,0,0,0,1,0]).buffer,blob:async()=>u.pathname}),decodeImage:async()=>{decodes++;return image;}});
 const lease=t.instantiate(),m=lease.nodes[0].children[0].material;assert.notEqual(m.map,m.roughnessMap);assert.equal(m.map.image,image);assert.equal(m.roughnessMap.image,image);assert.notEqual(m.map.wrapS,m.roughnessMap.wrapS);assert.notEqual(m.map.colorSpace,m.roughnessMap.colorSpace);assert.equal(decodes,1);assert.equal(t.dispose(),false);lease.dispose();assert.equal(t.dispose(),true);assert.equal(image.closed,1);
});
const root=new URL('../public/assets/native/',import.meta.url);
for(const [id,entries,unique] of [['LR_AssembledRoom_LOD1',34,22],['LR_Sofa_3Seat_LOD0',9,7],['LU_Washer_FrontLoad_LOD0',4,2]])test('approved '+id+' preserves meshes and decodes each distinct payload once',async()=>{
 const file=id+'.json',meta=JSON.parse(await fs.readFile(new URL(file,root),'utf8')),calls=new Map(),images=[];assert.equal(meta.images.length,entries);assert.equal(new Set(meta.images.map(i=>i.file)).size,unique);
 const t=await loadNativeTemplate('https://example.invalid/assets/native/'+file,{fetcher:async u=>{const name=u.pathname.split('/').at(-1);calls.set(name,(calls.get(name)??0)+1);return new Response(await fs.readFile(new URL(name,root)));},decodeImage:async blob=>{const {width,height}=imageDimensions(new Uint8Array(await blob.arrayBuffer()));const b={width,height,...bitmap()};images.push(b);return b;}});
 const lease=t.instantiate();let meshes=0;lease.root.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.geometry.attributes.position.count>0);}});assert.ok(meshes>0);assert.equal(images.length,unique);assert.equal(calls.size,unique+2);assert.ok([...calls.values()].every(n=>n===1));assert.equal(t.dispose(),false);lease.dispose();assert.equal(t.dispose(),true);assert.ok(images.every(b=>b.closed===1));
});
