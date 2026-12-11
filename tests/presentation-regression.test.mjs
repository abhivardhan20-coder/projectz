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

test('audio stays dormant without approved media and owns a bounded disposable Web Audio lease',async()=>{
 const {createAudioLifecycle}=await import('../game/src/host/audio-lifecycle.mjs');
 let made=0,stopped=0,disconnected=0;
 const node=()=>({connect(){},disconnect(){disconnected++;}});
 const context={state:'suspended',destination:{},async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';},async decodeAudioData(){return {};},createBufferSource:()=>({...node(),start(){},stop(){stopped++;}}),createGain:()=>({...node(),gain:{value:0}})};
 const makeContext=()=>{made++;return context;};
 const dormant=createAudioLifecycle({assets:{bad:{rights:'pending',path:'assets/audio/bad.ogg'},external:{rights:'cleared',path:'https://example.org/a.ogg'}},makeContext});
 assert.equal(await dormant.unlock(),false);assert.equal(made,0);
 const bus=createAudioLifecycle({assets:{fixture:{rights:'cleared',path:'assets/audio/fixture.ogg'}},makeContext,maxVoices:1,fetchAsset:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)})});
 assert.equal(await bus.play('fixture'),false);assert.equal(await bus.unlock(),true);
 assert.equal(await bus.play('fixture'),true);assert.equal(await bus.play('fixture'),false);
 await bus.suspend();assert.equal(await bus.play('fixture'),false);
 await bus.close();await bus.close();assert.equal(stopped,1);assert.equal(disconnected,2);assert.equal(context.state,'closed');assert.equal(bus.stats().voices,0);
});

test('footstep sound candidates use resolved travel and omit unknown dry materials',async()=>{
 const {projectFootstepSurface}=await import('../game/src/host/audio-event-contract.mjs');
 const before=[63,5,75],after=[63,5,75.1];
 const asphalt=projectFootstepSurface({before,after,surface:'asphalt'});assert.equal(asphalt.surface,'asphalt');assert.notEqual(asphalt.position,after);
 assert.equal(projectFootstepSurface({before,after:before,surface:'asphalt'}),null);
 assert.equal(projectFootstepSurface({before,after,surface:'invalid'}),null);
 assert.equal(projectFootstepSurface({before,after,wet:true}).surface,'water');
});

test('proposed positional audio gain is bounded and monotonic in full 3D',async()=>{
 const {positionalGain}=await import('../game/src/host/audio-event-contract.mjs'),p=[0,0,0];
 assert.equal(positionalGain(p,[1,0,0],2,10),1);
 assert.equal(positionalGain(p,[0,6,0],2,10),.5);
 assert.equal(positionalGain(p,[0,0,10],2,10),0);
 assert.equal(positionalGain(p,[0,0,5],10,2),0);
});

test('daylight colour and intensity stay finite even if weather is temporarily unavailable',async()=>{
 const {daylightAt}=await import('../game/src/host/world-lighting.mjs');
 for(const hour of [0,6,12,18,23.99]){
  const cloudy=daylightAt(hour,1),clear=daylightAt(hour,0),invalid=daylightAt(hour,NaN);
  assert.deepEqual(invalid,clear);
  assert.ok(Number.isFinite(cloudy.direct)&&Number.isFinite(cloudy.ambient));assert.ok(cloudy.direct<clear.direct);
 }
});

test('closing audio while media is pending prevents stale decoded playback',async()=>{
 const {createAudioLifecycle}=await import('../game/src/host/audio-lifecycle.mjs');
 let release,spawn=0;
 const context={state:'suspended',async resume(){this.state='running';},async close(){this.state='closed';},async decodeAudioData(){return {};},createBufferSource(){spawn++;throw Error('must not mount');}};
 const bus=createAudioLifecycle({assets:{test:{rights:'cleared',path:'assets/audio/test.ogg'}},makeContext:()=>context,fetchAsset:()=>new Promise(r=>{release=r;})});
 assert.equal(await bus.unlock(),true);
 const pending=bus.play('test');await Promise.resolve();assert.ok(release);
 await bus.close();release({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
 assert.equal(await pending,false);assert.equal(spawn,0);assert.equal(bus.stats().decoded,0);
});
