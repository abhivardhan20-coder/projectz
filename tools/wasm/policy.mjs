import assert from 'node:assert/strict';
export const binary='game/src/wasm/hillview_bg.wasm';
const binding='game/src/wasm/hillview.mjs';
const hashes=new Map([
 [binary,'e22ebcf3d408d723f833374949a05de59b3b19dfd4955613f8ddc5d91129d37d'],
 [binding,'070f241a729e4b20d9123c680ba48c9b50c7451b77e5c2adf1794d1c0fcece30']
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
