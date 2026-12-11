import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fieldLocation,destinationLabel,requestSavedSession,playableSaveMessage,itemStackWeight,bindTransferSelection} from '../game/src/host/field-presentation.mjs';
import {createLoadingPresentation} from '../game/src/host/loading-presentation.mjs';
import {items,newGame,carriedWeight,registerContainer,transfer,craft} from '../game/src/gameplay/survival-state.mjs';
import {approvedCinematicArtwork} from '../tools/build/loading-artwork.mjs';
const saved=newGame([64,6,75]);
test('canonical location uses real parcel, district, and road coordinates',()=>{
 assert.deepEqual(fieldLocation([64,6,75]),{id:'A01',name:'Residential',district:'A'});assert.equal(destinationLabel([92,6,216]),'District: D / Supermarket');assert.equal(destinationLabel([154,0,125]),'Location: Hillview');assert.equal(fieldLocation([272,0,150]).id,'I');assert.equal(fieldLocation([NaN,0,0]).name,'Hillview');
});
test('continue reads exactly once, verifies the observed revision, and restores the same snapshot',async()=>{
 const events=[];const outcome=await requestSavedSession({inspect:async()=>{events.push('read');return {exists:true,state:saved,recovered:false};},confirm:()=>assert.fail('unneeded confirmation'),verify:async()=>events.push('verify'),isCurrent:()=>true,start:async s=>{assert.equal(s,saved);events.push('start');}});assert.deepEqual(events,['read','verify','start']);assert.deepEqual(outcome,{started:true,reason:'started'});
});
test('recovery cancellation, missing, invalid and dead saves do not start or write',async()=>{
 for(const [result,reason] of [[{exists:true,state:saved,recovered:true},'cancelled'],[{exists:false,state:null},'empty'],[{exists:true,state:null},'invalid'],[{exists:true,state:{player:{health:0}}},'dead']]){
  const r=await requestSavedSession({inspect:async()=>result,confirm:async()=>false,isCurrent:()=>true,verify:()=>assert.fail('write or verify after cancellation'),start:()=>assert.fail('unsafe start')});assert.deepEqual(r,{started:false,reason});
 }
 assert.match(playableSaveMessage({state:saved,recovered:true}),/previous valid/);assert.match(playableSaveMessage({exists:true,state:{player:{health:0}}}),/No playable/);
});
test('recovery verifies the original observed snapshot; conflict and stale generation cannot start',async()=>{
 let reads=0,confirms=0,current=true;const args={inspect:async()=>{reads++;return {exists:true,state:saved,recovered:true};},confirm:async()=>{confirms++;return true;},verify:async()=>{throw Error('Save changed in another tab');},isCurrent:()=>current,start:()=>assert.fail('unsafe start')};await assert.rejects(requestSavedSession(args),/changed/);assert.equal(reads,1);assert.equal(confirms,1);
 const r=await requestSavedSession({...args,confirm:async()=>{current=false;return true;}});assert.equal(r.reason,'stale');
});
test('actual item weight, transfer and crafting preserve authoritative counts',()=>{
 const s=newGame([64,6,75]);registerContainer(s,'test:shelf',{water:2,cloth:2});const before=carriedWeight(s);assert.equal(itemStackWeight(items.water,2),'1.04 kg');assert.equal(transfer(s,'test:shelf','water',1),true);assert.equal(s.world.containers['test:shelf'].water,1);assert.ok(Math.abs(carriedWeight(s)-before-items.water.weight)<1e-8);assert.equal(transfer(s,'test:shelf','water',1,'put'),true);assert.equal(s.world.containers['test:shelf'].water,2);assert.equal(transfer(s,'test:shelf','cloth',2),true);assert.equal(craft(s,'bandage'),true);assert.equal(s.player.inventory.cloth,undefined);assert.equal(s.player.inventory.bandage,2);assert.equal(craft(s,'bandage'),false);
});
class E extends EventTarget{constructor(){super();this.attrs=new Map();this.children=[];this.hidden=false;this.textContent='';this.classList={remove(){}};this.naturalWidth=2048;this.naturalHeight=1152;}append(...items){for(const i of items){if(i.parentElement)i.parentElement.children=i.parentElement.children.filter(x=>x!==i);i.parentElement=this;this.children.push(i);}}getAttribute(k){return this.attrs.get(k)??null;}setAttribute(k,v){this.attrs.set(k,String(v));}removeAttribute(k){this.attrs.delete(k);}focus(){}}
test('world and continue share one loader, are lazy, and reject stale district or progress updates',()=>{
 const names=['session-loading','menu','status','loading-progress','session-loading-heading','session-loading-art','session-loading-native-art','session-loading-world-art','session-loading-continue-art','session-loading-info','session-loading-wordmark','session-loading-brand-fallback','session-loading-progress-slot','session-loading-status-slot','session-loading-location','home'];const n=Object.fromEntries(names.map(k=>[k,new E()]));n.home.append(n.status,n['loading-progress']);const ui=createLoadingPresentation({getElementById:k=>n[k]});
 ui.prepare();assert.equal(n['session-loading-world-art'].getAttribute('src'),null);assert.equal(n['session-loading-continue-art'].getAttribute('src'),null);ui.begin(2,{screen:'continue',message:'Restoring saved game…'});assert.equal(n['session-loading-heading'].textContent,'Resuming Survival');assert.equal(n['session-loading-continue-art'].getAttribute('src'),'assets/ui/loading-continue.webp');assert.equal(ui.screen(1,'world-streaming','stale'),false);ui.screen(2,'world-streaming','Loading native world…');assert.equal(n['session-loading-heading'].textContent,'Entering Hillview');assert.equal(n['session-loading-world-art'].getAttribute('src'),'assets/ui/loading-world-streaming.webp');assert.equal(ui.location(1,'bad'),false);ui.location(2,'District: D / Supermarket');assert.equal(n['session-loading-location'].textContent,'District: D / Supermarket');assert.equal(n['loading-progress'].getAttribute('value'),null);ui.finish(2);assert.equal(ui.location(2,'stale'),false);assert.equal(n.status.parentElement,n.home);assert.equal(n['loading-progress'].hidden,true);
});
const root=new URL('../',import.meta.url),read=(name,limit)=>fs.readFile(new URL(name,root)).then(b=>{assert.ok(b.length<=limit);return b;});
test('all ten exact reference sources validate, and only two clean loading plates are published',async()=>{
 const files=await approvedCinematicArtwork(read);assert.deepEqual(files.map(f=>f.output),['assets/ui/loading-world-streaming.webp','assets/ui/loading-continue.webp']);assert.ok(files.reduce((n,f)=>n+f.bytes.length,0)<280000);
});
test('source mutation and authoring-only runtime promotion are rejected',async()=>{
 const name='authoring/ui/gameplay-hud/PZ-UI-008.png.part-00';await assert.rejects(approvedCinematicArtwork(async(n,l)=>{const b=await read(n,l);if(n===name)b[0]^=1;return b;}),/mismatch/);
 const manifest='authoring/ui/inventory/provenance.json';await assert.rejects(approvedCinematicArtwork(async(n,l)=>{const b=await read(n,l);if(n!==manifest)return b;const m=JSON.parse(b);m.runtime={path:'public/assets/ui/inventory.webp'};return Buffer.from(JSON.stringify(m));}),/authoring-only/);
});
