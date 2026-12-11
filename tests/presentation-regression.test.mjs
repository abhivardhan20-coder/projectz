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

test('settings do not register action buttons, unknown modifiers or a raw replaced key as held movement',async()=>{
 const {isHeldGameplayControl,movementCode,bindMovement,normalizePreferences}=await import('../game/src/host/presentation-settings.mjs');
 const p=bindMovement(normalizePreferences(),'KeyW','KeyZ');
 assert.equal(isHeldGameplayControl(movementCode('KeyZ',p.bindings)),true);
 for(const code of ['KeyW','KeyQ','KeyE','AltLeft','ControlLeft','Space'])assert.equal(isHeldGameplayControl(movementCode(code,p.bindings)),false);
 assert.equal(isHeldGameplayControl('KeyR'),true);
});

test('a lone contextual equipment prompt has no leading separator',async()=>{
 const {contextualPrompt}=await import('../game/src/host/presentation-ui.mjs');
 assert.equal(contextualPrompt(['','L: portable lighting']),'L: portable lighting');
 assert.equal(contextualPrompt(['E: Open',null,'B: wearable storage']),'E: Open · B: wearable storage');
});

test('crafting feedback uses canonical item labels and gracefully handles an unavailable label',async()=>{
 const {craftRejection}=await import('../game/src/host/field-presentation.mjs');
 const need={reason:'missing-ingredients',item:'cloth',required:2,available:0};
 assert.equal(craftRejection(need,{cloth:{name:'Cloth'}}),'Cannot craft: need Cloth × 2; you have 0.');
 assert.match(craftRejection(need,{}),/the required item/);
 assert.match(craftRejection({reason:'carrying-limit'},{}),/carrying limit/);
});

test('north-up Hillview map maps canonical 300 m coordinates without transposition',async()=>{
 const {mapPixels}=await import('../game/src/host/field-presentation.mjs');
 assert.deepEqual(mapPixels([0,9,0]),[0,0]);assert.deepEqual(mapPixels([300,0,300]),[600,600]);
 assert.deepEqual(mapPixels([63,2,75]),[126,150]);
 assert.equal(mapPixels([-1,0,75]),null);assert.equal(mapPixels([63,0,Infinity]),null);
});

test('recovery presenter rejects a nonfinite survivor without starting or verifying a replacement session',async()=>{
 const {requestSavedSession,playableSaveMessage}=await import('../game/src/host/field-presentation.mjs');
 const malformed={exists:true,state:{player:{health:Infinity}},recovered:true};
 let acted=false;
 const result=await requestSavedSession({inspect:async()=>malformed,confirm:async()=>{acted=true;return true;},verify:async()=>{acted=true;},isCurrent:()=>true,start:async()=>{acted=true;}});
 assert.equal(result.started,false);assert.equal(acted,false);assert.match(playableSaveMessage(malformed),/No playable/);
});
