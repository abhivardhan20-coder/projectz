import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPublicImports} from '../tools/build/public-imports.mjs';

test('exact package rejects missing transitive imports, exports, lazy modules and worker URLs',()=>{
 const files=new Map([['index.html','<script type="module" src="game/main.mjs"></script>'],['game/main.mjs',"import './world/roads.mjs'"]]);
 assert.throws(()=>verifyPublicImports(files),/roads.mjs/);
 for(const edge of ["import './atlas.mjs'","export * from './atlas.mjs'","import('./atlas.mjs')","new Worker(new URL('./atlas.mjs',import.meta.url))"]){
  files.set('game/world/roads.mjs',edge);
  assert.throws(()=>verifyPublicImports(files),/atlas.mjs/);
  verifyPublicImports(new Map([...files,['game/world/atlas.mjs',"// import './ignored.mjs'"]]));
 }
 files.set('game/world/roads.mjs','import(location.hash)');
 assert.throws(()=>verifyPublicImports(files),/computed/);
});
