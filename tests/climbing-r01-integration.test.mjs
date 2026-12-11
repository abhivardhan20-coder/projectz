import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import * as R01 from '../game/src/assets/environment/vegetation/climbing-r01/index.mjs';
import * as R02 from '../game/src/assets/environment/vegetation/climbing-r02/index.mjs';
import {normalizeClimbingArchive,restoreClimbingArchive} from '../game/src/assets/native/climbing-revisions.mjs';
import {createWaveLibrary,loadPack} from '../game/src/assets/native/hillview-wave-library.mjs';
import {auditClimbingRevisions} from '../tools/qa/climbing-revision-comparison.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {storeClimbingCuts} from '../game/src/gameplay/climbing-state.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('all 80 original R01 variants retain four seasonal LODs and are compared directly with R02',()=>{
 const r=auditClimbingRevisions();
 assert.equal(new Set(R01.models.map(x=>x.family)).size,7);
 assert.equal(new Set(R01.models.map(x=>x.id)).size,80);
 assert.deepEqual(r.cases,[1280,1280]);assert.deepEqual(r.pruned,[54,54]);
 assert.deepEqual(r.totals.map(l=>l.map(x=>x.triangles)),[[965280,190468,73448,21274],[2024296,545656,104288,29058]]);
 assert.deepEqual(r.totals.map(l=>l.map(x=>x.draws)),[[153,153,153,153],[204,204,198,192]]);
 assert.equal(r.supportEqual,31);assert.equal(r.leafEqual,18);assert.equal(r.geometryEqual,0);
 assert.deepEqual(r.cheaper,[61,62,44,40]);assert.deepEqual(r.higher,[1,0,5,9]);
 console.log('Climbing revision geometry audit',JSON.stringify({...r,rows:undefined}));
});
test('legacy raw R01 JSON restores every seed and every prunable default graph in its own revision',async()=>{
 for(const d of R01.models){
  const g=R01.createClimbingStructure(d.id),branch=g.stems.find(s=>s.order>0),old=branch?R01.pruneClimbingStructure(g,branch.id):g,source=R01.serializeClimbingState(old);
  const wrapped=normalizeClimbingArchive(JSON.parse(JSON.stringify(source)));
  assert.equal(wrapped.registryId,'wave2.climbing-r01.'+d.id.toLowerCase());assert.equal(wrapped.stateId,wrapped.registryId+'@'+g.seed);
  assert.deepEqual(wrapped.source,source);assert.deepEqual(normalizeClimbingArchive(wrapped),wrapped);
  const restored=await restoreClimbingArchive(JSON.parse(JSON.stringify(wrapped)),loadPack);
  assert.equal(restored.pack,'climbing-r01');assert.deepEqual(restored.graph,old);assert.deepEqual(restored.archive,wrapped);
  assert.throws(()=>R02.restoreClimbingState(wrapped.source),/R02/);
 }
});
test('non-default host transforms, conditions, seeds and multi-branch pruning survive archive migration without node remapping',async()=>{
 const samples=[['CV-02-07','corner'],['CV-02-10','tree'],['CV-03-09','slope'],['CV-04-08','balcony'],['CV-01-06','wire'],['CV-02-08','window'],['CV-03-03','ground'],['CV-04-02','roof']];
 for(const [i,[id,host]] of samples.entries()){
  const g=R01.createClimbingStructure(id,{host,seed:12345+i,anchor:[3.4+i,1.25,-4.75],stage:i%2?'young':'dense',state:['damaged','dry','sparse','yellowing','trampled','natural'][i%6],coverage:.7}),cuttable=g.stems.filter(s=>s.order>0);let pruned=g;
  for(const branch of cuttable.slice(-3).reverse())if(pruned.stems.some(s=>s.id===branch.id))pruned=R01.pruneClimbingStructure(pruned,branch.id);
  const source=R01.serializeClimbingState(pruned),{archive,graph}=await restoreClimbingArchive(source,loadPack);
  assert.deepEqual(archive.source,source);assert.deepEqual(graph.anchor,g.anchor);assert.equal(graph.host,host);
  const comparable=v=>({...v,removed:[...new Set(v.removed??[])].sort((a,b)=>a-b)});
  assert.deepEqual(comparable(graph),comparable(pruned));
  for(let lod=0;lod<4;lod++)assert.deepEqual(R01.buildClimbingBuffers(graph,lod,{season:'autumn'}),R01.buildClimbingBuffers(pruned,lod,{season:'autumn'}));
 }
});
test('revision identity and full pruning closure reject cross-version, malformed or silently lost state',async()=>{
 const g=R01.createClimbingStructure('CV-02-05'),stem=g.stems.find(s=>s.order>0),source=R01.serializeClimbingState(R01.pruneClimbingStructure(g,stem.id)),wrapped=normalizeClimbingArchive(source);
 assert.throws(()=>normalizeClimbingArchive({...wrapped,registryId:wrapped.registryId.replace('r01','r02')}),/revision/);
 assert.throws(()=>normalizeClimbingArchive({...wrapped,source:{...source,version:2}}),/revision/);
 assert.throws(()=>normalizeClimbingArchive({...source,anchor:[0,,0]}),/Invalid/);
 assert.throws(()=>normalizeClimbingArchive({...source,variantId:'CV-05-09'}),/Invalid/);
 assert.throws(()=>normalizeClimbingArchive({...source,host:'arbitrary-unknown-host'}),/Invalid/);
 await assert.rejects(restoreClimbingArchive({...source,removed:[...source.removed,99999]},loadPack),/closure/);
 await assert.rejects(restoreClimbingArchive({...source,removed:[stem.nodes[0]]},loadPack),/closure/);
 await assert.rejects(restoreClimbingArchive({...source,removed:[g.stems.find(s=>s.order===0).nodes[0]]},loadPack),/closure/);
 await assert.rejects(restoreClimbingArchive(source,()=>Promise.resolve(R02)),/R02/);
 const b=R02.createClimbingStructure('CV-02-05'),s=R02.serializeClimbingState(R02.pruneClimbingStructure(b,b.stems.find(s=>s.order>0).id)),restore=await restoreClimbingArchive(s,loadPack);
 assert.equal(restore.pack,'climbing-r02');assert.deepEqual(restore.archive.source,s);assert.throws(()=>R01.restoreClimbingState(s),/Unsupported/);
 // The gameplay schema is a separate host-signature/cut ledger, not a donor archive.
 const game=newGame([30,5,30]);assert.deepEqual(validateSave(game),game);
 const id='climb:r02:site:A02:wall-test',recipe={variantId:'CV-02-05',seed:b.seed,host:'brick',stage:'mature',state:'natural',coverage:1,recipe:1,support:'ab12cd34'};
 storeClimbingCuts(game,id,recipe,[1]);assert.deepEqual(validateSave(JSON.parse(JSON.stringify(game))),game);
 assert.throws(()=>validateSave({...game,world:{...game.world,climbingR02:{version:1,plants:{}}}}),/R02/);
 assert.throws(()=>normalizeClimbingArchive(game.world.climbingR02),/Invalid/);
});
test('shared wave library restores old native geometry with independent leases and closes pending archives safely',async()=>{
 const lib=createWaveLibrary(),g=R01.createClimbingStructure('CV-03-03',{anchor:[1,.5,-2]}),branch=g.stems.find(s=>s.order>0),source=R01.serializeClimbingState(R01.pruneClimbingStructure(g,branch.id)),root=new T.Group();
 try{
  for(let lod=0;lod<4;lod++){
   const a=await lib.restoreClimbing(source,{lod,season:'winter'}),b=await lib.restoreClimbing(a.archive,{lod,season:'winter'});
   assert.equal(a.group.userData.hillviewAsset.key,'climbing-r01');assert.equal(a.group.userData.climbingArchive.version,1);assert.deepEqual(a.handle.structure,b.handle.structure);assert.equal(a.handle.stats.lod,lod);
   let geometryDisposed=0,materialDisposed=0,textureDisposed=0;const mesh=a.group.children[0],map=mesh.material.map;
   assert.equal(mesh.material.map,b.group.children[0].material.map);mesh.geometry.addEventListener('dispose',()=>geometryDisposed++);mesh.material.addEventListener('dispose',()=>materialDisposed++);map.addEventListener('dispose',()=>textureDisposed++);
   root.add(a.group,b.group);a.dispose();a.dispose();assert.equal(geometryDisposed,1);assert.equal(materialDisposed,1);assert.equal(textureDisposed,0);b.dispose();assert.equal(textureDisposed,1);assert.equal(root.children.length,0);
  }
  const b=await lib.create('climbing-r02','CV-03-03',{lod:3});assert.equal(b.group.userData.hillviewAsset.key,'climbing-r02');b.dispose();
  await assert.rejects(lib.restoreClimbing(source,{lod:4}),/presentation/);
 }finally{await lib.close();}
 await assert.rejects(lib.restoreClimbing(source),/closed/);
 let release;const delayed=new Promise(r=>release=r),pending=createWaveLibrary({loadModule:()=>delayed}),load=pending.restoreClimbing(source),closing=pending.close();release(R01);
 await assert.rejects(load,/closed/);await closing;
});
test('default native Hillview streaming continues to own only R02 climbing hosts after historical import',async()=>{
 const reset=installCanvasDouble(),errors=[],world=createNativeWorld({dressTerrain:true,richTown:false,interactiveVegetation:false,streamOptions:{radius:0,maxNewTerrain:1,maxNewSites:8,terrainCache:0,siteCache:0},onError:(...e)=>errors.push(e)}),state=newGame([13,heightAt(13,106),106]),lib=createWaveLibrary();
 world.climbing.bindState(state);
 try{
  const a=await lib.restoreClimbing(R01.serializeClimbingState(R01.createClimbingStructure('CV-02-05')));assert.equal(a.group.parent,null);
  for(let i=0;i<4;i++)await world.update(13,106);
  for(let i=0;i<20;i++){world.tick(.25,null,{actorPosition:state.player.position,worldTime:state.world.time,quality:'low'});await world.dressing.whenIdle();await world.climbing.whenIdle();}
  const rows=world.climbing.records('cell:0:3');assert.ok(rows.length>0);
  for(const r of rows){assert.ok(r.spec.id.startsWith('climb:r02:'));assert.equal(r.handle.group.userData.hillviewAsset.key,'climbing-r02');}
  world.root.traverse(o=>assert.notEqual(o.userData.hillviewAsset?.key,'climbing-r01'));
  assert.deepEqual(errors,[]);a.dispose();
 }finally{await lib.close();await world.close();reset();}
 assert.equal(world.climbing.stats().pool?.refs??0,0);
});
