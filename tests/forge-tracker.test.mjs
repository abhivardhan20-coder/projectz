import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root));
const tracker=JSON.parse(await read('game/data/assets/production-tracker.json'));
const status=new Set(['QUEUED','SPECIFIED','BLUEPRINT_GENERATED','BLUEPRINT_VALIDATED','MODELING_PROMPT_COMPLETED','MODEL_IMPLEMENTED','VIEWER_COMPLETED','VISUAL_QA','REFINEMENT_REQUIRED','FUNCTIONAL_QA','OPTIMIZED','COMMITTED','VERIFIED','BLOCKED']);
test('asset forge tracks every F28–N72 family, with an acyclic dependency graph',()=>{
 const ids=new Set(tracker.families.map(x=>x.id)), map=new Map(tracker.families.map(x=>[x.id,x]));
 assert.equal(tracker.families.length,45);assert.equal(ids.size,45);
 for(let i=28;i<=72;i++)assert.equal(tracker.families.filter(x=>Number(x.id.slice(1))===i).length,1);
 const done=new Set();
 const visit=(id,path=[])=>{if(done.has(id))return;assert.ok(ids.has(id),'Unknown dependency '+id);assert.ok(!path.includes(id),'Dependency loop '+path.join(' → '));for(const x of map.get(id).dependencies)visit(x,[...path,id]);done.add(id);};
 for(const f of tracker.families){assert.ok(status.has(f.status));assert.ok(f.nextAction);visit(f.id);}
});
test('forge preserves the authored logical/physical convention and all listed artifacts exist',async()=>{
 assert.deepEqual(tracker.authority.logicalGrid,[100,100]);assert.equal(tracker.authority.metresPerLogicalUnit,3);
 assert.deepEqual(tracker.authority.physicalFootprintMetres,[300,300]);
 for(const f of tracker.families){
  for(const p of [...f.referencePaths,...Object.values(f.artifacts).flat()]){assert.match(p,/^[\w./-]+$/);assert.ok(!p.startsWith('/')&&!p.includes('..'));await access(new URL(p,root));}
  if(f.status==='VERIFIED')for(const key of ['blueprint','modelingPrompt','source','validation'])assert.ok(f.artifacts[key],f.id+' verified without '+key);
 }
});
