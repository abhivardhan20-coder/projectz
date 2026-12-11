import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

test('presented public UI art keeps exact provenance beside source-only references',async()=>{
 const root=resolve(new URL('..',import.meta.url).pathname);
 const names=(await readdir(resolve(root,'game/data/assets'))).filter(n=>/^public-.*ui\.json$/.test(n));
 assert.ok(names.length>=6);
 for(const name of names){
  const r=JSON.parse(await readFile(resolve(root,'game/data/assets',name),'utf8'));
  assert.match(r.id,/^PZ-UI-/);assert.equal(r.rights,'owner-authorized-ui-publication');
  assert.ok(r.source&&r.runtime);
 }
});

test('panel focus never restores to disabled, hidden, inert or retired controls',async()=>{
 const {isAvailableFocusTarget}=await import('../game/src/host/presentation-ui.mjs');
 assert.ok(isAvailableFocusTarget({isConnected:true,closest:()=>null}));
 for(const n of [null,{isConnected:false},{isConnected:true,disabled:true},{isConnected:true,closest:()=>({hidden:true})},{isConnected:true,closest:()=>({inert:true})}])assert.equal(isAvailableFocusTarget(n),false);
});
