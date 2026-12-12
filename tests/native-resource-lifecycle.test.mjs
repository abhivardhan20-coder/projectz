import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createNativeTemplate,loadNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
const bytes=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,0,2,0,0]).buffer;
function descriptor(textured=false){
 return {format:'PZ-native-v1',geometryBuffer:'geometry.bin',arrays:[{type:'Float32Array',offset:0,count:3,size:3},{type:'Float32Array',offset:36,count:2,size:3}],geometries:[{attributes:{POSITION:0},material:0}],materials:[{pbrMetallicRoughness:textured?{baseColorTexture:{index:0}}:{},extensions:{KHR_materials_unlit:{}}}],models:[{name:'Instanced native test',parts:[0]}],nodes:[{name:'root',children:[],position:[0,0,0],quaternion:[0,0,0,1],scale:[1,1,1],model:0,instances:{TRANSLATION:1}}],roots:[0],skins:[],clips:[],textures:textured?[{source:0,sampler:0}]:[],samplers:[{}],images:textured?[{file:'a.png'}]:[]};
}
const meshOf=lease=>lease.nodes[0].children[0];
test('native instance disposal retires only owned instance buffers, not other leases or shared geometry',()=>{
 const template=createNativeTemplate(descriptor(),bytes),a=template.instantiate(),b=template.instantiate(),x=meshOf(a),y=meshOf(b),external=new T.InstancedMesh(x.geometry,x.material,1);
 a.root.add(external);
 let disposedX=0,disposedY=0,disposedExternal=0,geometry=0,material=0;
 x.addEventListener('dispose',()=>disposedX++);y.addEventListener('dispose',()=>disposedY++);external.addEventListener('dispose',()=>disposedExternal++);x.geometry.addEventListener('dispose',()=>geometry++);x.material.addEventListener('dispose',()=>material++);
 assert.ok(x.isInstancedMesh&&y.isInstancedMesh);assert.equal(x.geometry,y.geometry);assert.notEqual(x.instanceMatrix,y.instanceMatrix);assert.equal(x.count,2);
 a.dispose();a.dispose();assert.equal(disposedX,1);assert.equal(disposedY,0);assert.equal(disposedExternal,0);assert.equal(template.dispose(),false);assert.equal(geometry+material,0);
 const m=new T.Matrix4();y.getMatrixAt(1,m);assert.equal(m.elements[12],2);
 external.removeFromParent();external.dispose();b.dispose();assert.equal(disposedY,1);assert.equal(template.dispose(),true);assert.equal(template.dispose(),true);assert.equal(geometry,1);assert.equal(material,1);
});
test('actual native loader retains decoded image until final template disposal; direct factory does not own external images',async()=>{
 const meta=descriptor(true),bitmap={width:1,height:1,closed:0,close(){this.closed++;}},fetcher=async url=>({ok:true,json:async()=>meta,arrayBuffer:async()=>bytes,blob:async()=>url.pathname});
 const t=await loadNativeTemplate('https://example.invalid/native/test.json',{fetcher,decodeImage:async file=>{assert.equal(file,'/native/a.png');return bitmap;}}),lease=t.instantiate(),map=meshOf(lease).material.map;
 let disposed=0;map.addEventListener('dispose',()=>disposed++);assert.equal(map.image,bitmap);assert.equal(t.dispose(),false);assert.equal(bitmap.closed,0);
 lease.dispose();assert.equal(t.dispose(),true);assert.equal(t.dispose(),true);assert.equal(disposed,1);assert.equal(bitmap.closed,1);
 const external={width:1,height:1,closed:0,close(){this.closed++;}},direct=createNativeTemplate(meta,bytes,{images:[external]});assert.equal(direct.dispose(),true);assert.equal(external.closed,0);
});

test('native assets retry one transient network failure and one temporary status without duplicate image ownership',async()=>{
 const meta=descriptor(true),calls=new Map(),bitmap={width:1,height:1,closed:0,close(){this.closed++;}};
 const fetcher=async url=>{
  const n=(calls.get(url.pathname)??0)+1;calls.set(url.pathname,n);
  if(n===1&&url.pathname.endsWith('/geometry.bin'))throw new TypeError('transport');
  if(n===1&&url.pathname.endsWith('/a.png'))return {ok:false,status:503};
  return {ok:true,json:async()=>meta,arrayBuffer:async()=>bytes,blob:async()=>url.pathname};
 };
 const t=await loadNativeTemplate('https://example.invalid/native/test.json',{fetcher,decodeImage:async()=>bitmap});
 assert.equal(calls.get('/native/test.json'),1);assert.equal(calls.get('/native/geometry.bin'),2);assert.equal(calls.get('/native/a.png'),2);
 assert.equal(bitmap.closed,0);t.dispose();assert.equal(bitmap.closed,1);
});

test('native assets never retry permanent missing files or aborts and surface a second transport failure',async()=>{
 const url='https://example.invalid/native/missing.json';
 let calls=0;await assert.rejects(loadNativeTemplate(url,{fetcher:async()=>{calls++;return {ok:false,status:404};}}),/404 .*missing\.json/);assert.equal(calls,1);
 calls=0;const abort=new DOMException('aborted','AbortError');
 await assert.rejects(loadNativeTemplate(url,{fetcher:async()=>{calls++;throw abort;}}),e=>e===abort);assert.equal(calls,1);
 calls=0;const transport=new TypeError('network unreachable');
 await assert.rejects(loadNativeTemplate(url,{fetcher:async()=>{calls++;throw transport;}}),e=>e===transport);assert.equal(calls,2);
});
test('invalid descriptor retires every previously allocated native geometry and texture',()=>{
 const meta=descriptor(true),bitmap={width:1,height:1},seen={geometry:0,material:0,texture:0};
 meta.geometries.push({attributes:{UNSUPPORTED:0},material:0});
 const types=[[T.BufferGeometry.prototype,'geometry'],[T.Material.prototype,'material'],[T.Texture.prototype,'texture']],original=types.map(([p])=>p.dispose);
 try{types.forEach(([p,k],i)=>p.dispose=function(){seen[k]++;return original[i].call(this);});
  assert.throws(()=>createNativeTemplate(meta,bytes,{images:[bitmap]}),/unsupported attribute/);
  assert.deepEqual(seen,{geometry:2,material:1,texture:1});
 }finally{types.forEach(([p],i)=>p.dispose=original[i]);}
});
test('native partial instantiation retires buffers allocated before a later invalid model',()=>{
 const meta=descriptor();meta.nodes.push({...meta.nodes[0],model:99});meta.roots.push(1);
 const template=createNativeTemplate(meta,bytes);const dispose=T.InstancedMesh.prototype.dispose;let retired=0;
 try{T.InstancedMesh.prototype.dispose=function(){retired++;return dispose.call(this);};
 assert.throws(()=>template.instantiate());assert.equal(template.active,0);assert.equal(retired,1);assert.equal(template.dispose(),true);
 }finally{T.InstancedMesh.prototype.dispose=dispose;}
});

test('accepted headers with a broken body retry once inside the native transport budget',async()=>{
 const meta=descriptor(),attempts=new Map(),url='https://example.invalid/native/test.json';
 const fetcher=async path=>{
  const key=path.pathname,n=(attempts.get(key)??0)+1;attempts.set(key,n);
  if(key.endsWith('.json'))return Response.json(meta);
  if(n===1)return new Response(new ReadableStream({
   start(c){c.enqueue(new Uint8Array(bytes).slice(0,12));},
   pull(c){c.error(new TypeError('transport closed after headers'));}
  }));
  return new Response(bytes);
 };
 const t=await loadNativeTemplate(url,{fetcher}),lease=t.instantiate();
 assert.equal(meshOf(lease).count,2);assert.equal(attempts.get('/native/geometry.bin'),2);
 lease.dispose();assert.equal(t.dispose(),true);
});

test('native transport does not retry corrupt completed bodies or cancelled body reads',async()=>{
 const url='https://example.invalid/native/test.json';
 let reads=0;
 await assert.rejects(loadNativeTemplate(url,{fetcher:async()=>{reads++;return new Response(new Uint8Array([255,0,2]));}}),TypeError);
 assert.equal(reads,1);
 const controller=new AbortController();reads=0;
 const abort=new DOMException('closed during streamed read','AbortError');
 await assert.rejects(loadNativeTemplate(url,{signal:controller.signal,fetcher:async()=>{
  reads++;
  return new Response(new ReadableStream({pull(c){controller.abort(abort);c.error(abort);}}));
 }}),e=>e===abort);
 assert.equal(reads,1);
});
