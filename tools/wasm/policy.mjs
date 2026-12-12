import assert from 'node:assert/strict';
export const binary='game/src/wasm/hillview_bg.wasm';
const binding='game/src/wasm/hillview.mjs';
const hashes=new Map([
 [binary,'01e6ba62e77959d527e4cf6b8c5937de091c38a913d416784c3fcde684983936'],
 [binding,'517228b6a293cf740c72de101d02eecb896389a59992b33953acc3311b174ab8']
]);
export async function verifyArtifacts(root,read,sha256){
 const files=new Map();
 for(const [path,hash] of hashes){
  const bytes=await read(root,path,path===binary?16384:1024);
  assert.equal(sha256(bytes),hash,'Unapproved WASM artifact '+path);
  files.set(path,bytes);
 }
 const bytes=files.get(binary);
 assert.ok(WebAssembly.validate(bytes));
 const module=new WebAssembly.Module(bytes);
 assert.deepEqual(WebAssembly.Module.imports(module),[]);
 assert.deepEqual(WebAssembly.Module.exports(module).map(x=>x.kind+':'+x.name).sort(),
  ['function:abi','function:address','function:capacity','function:execute','memory:memory']);
 const api=new WebAssembly.Instance(module).exports;
 assert.equal(api.abi(),1);assert.equal(api.capacity(),100000);
 assert.ok(api.address()>0&&api.address()%8===0&&api.address()+api.capacity()*8<=api.memory.buffer.byteLength);
 assert.ok(api.memory.buffer.byteLength<=4194304);
 assert.throws(()=>api.memory.grow(65),RangeError);
 return files;
}
