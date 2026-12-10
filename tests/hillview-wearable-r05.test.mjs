import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {BAG_DEFINITIONS,initialBagState,reduceBagState,createWearableStorageKit,buildBagModel,wearableMount,sampleBagCarryMotion} from '../game/src/assets/equipment/wearable.mjs';
import {createRig} from '../game/src/assets/characters/clothing/clothing-r01/index.mjs';
import {batchWearable,mountWearableOnRig,createWearableWorld} from '../game/src/world/wearable-world.mjs';
import {newGame,carriedWeight,validateSave,transfer,registerContainer} from '../game/src/gameplay/survival-state.mjs';
import {WEARABLE_HOMES,WEARABLE_RULES,seedWearable,takeWearable,dropWearable,equipWearable,adjustWearable,ropeAttachment,validateWearableState} from '../game/src/gameplay/wearable-state.mjs';
import {wearablePlan} from '../game/src/world/wearable-layout.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const near=(a,b)=>Math.abs(a-b)<1e-7;
test('all eight donor families preserve native dimensions, compartments, LOD and finite transforms',()=>{
 assert.equal(BAG_DEFINITIONS.length,8);
 const kit=createWearableStorageKit(T,{preview:false,maxTemplates:3});
 try{
 for(const d of BAG_DEFINITIONS){
  assert.ok(d.compartments.every(c=>c.visualOnly&&c.capacityUnits===null));assert.equal(WEARABLE_RULES[d.id].capacity,null);
  for(const mount of ['stored',...d.mounts])for(const lod of d.lods){
   const s=initialBagState(d,{mount,fullness:0,instanceId:d.id+':'+mount+':'+lod}),h=kit.create(d.id,{state:s,lod}),batch=batchWearable(h);
   assert.ok(batch.draws>0&&h.bounds.size.every(x=>Number.isFinite(x)&&x>0));
   if(mount!=='stored'){
    const rig=createRig(T),p=mountWearableOnRig(h,rig);rig.group.updateMatrixWorld(true);
    const before=p.getWorldPosition(new T.Vector3());p.parent.rotation.x=.29;p.parent.position.z+=.03;rig.group.updateMatrixWorld(true);
    assert.ok(p.getWorldPosition(new T.Vector3()).distanceTo(before)>.001);
    assert.ok(wearableMount(d,s).position.every(Number.isFinite));
    p.removeFromParent();rig.skeleton.dispose();
   }
   batch.release();h.release();
  }
  const s=initialBagState(d,{fullness:0}),c=d.compartments.find(c=>! /^(bottle|side)/.test(c.id));
  if(c){const open=reduceBagState(d,s,{type:'openCompartment',compartmentId:c.id});assert.equal(open.compartments[c.id],1);assert.equal(reduceBagState(d,open,{type:'closeCompartment',compartmentId:c.id}).compartments[c.id],0);}
 }
 for(const pace of ['idle','walk','run'])for(const t of [0,.1,1])assert.ok(sampleBagCarryMotion('hand',t,pace).offset.every(Number.isFinite));
 }finally{kit.dispose();}
});
test('host wearable ownership: no stack duplication, capacity change, false contents or lost rope/pouches',()=>{
 const s=newGame([30,0,30]),a='wearable:A01:entry',h='wearable:G01-HOUSE:storage',b='wearable:E01:storage';
 assert.doesNotThrow(()=>validateWearableState(s));for(const id of [a,h,b])seedWearable(s,id);
 const base=carriedWeight(s);assert.ok(takeWearable(s,a,base));assert.equal(takeWearable(s,a,carriedWeight(s)),false);assert.ok(near(carriedWeight(s),base+.35));assert.equal(s.player.capacity,16);
 assert.ok(equipWearable(s,a,'hand'));assert.ok(adjustWearable(s,a,{type:'openCompartment',compartmentId:'main'}));assert.ok(adjustWearable(s,a,{type:'closeCompartment',compartmentId:'main'}));
 assert.ok(takeWearable(s,h,carriedWeight(s)));assert.equal(equipWearable(s,h,'rear'),false);
 assert.ok(equipWearable(s,a,'stored'));assert.ok(equipWearable(s,h,'rear'));
 s.player.inventory.rope=1;const w=carriedWeight(s);assert.ok(ropeAttachment(s,h,true));assert.equal(s.player.inventory.rope,undefined);assert.ok(near(w,carriedWeight(s)));assert.equal(ropeAttachment(s,h,true),false);
 assert.ok(dropWearable(s,h,[32,0,31]));assert.equal(s.world.wearables[h].location,'drop');assert.equal(s.world.wearables[h].visual.mount,'stored');assert.ok(takeWearable(s,h,carriedWeight(s)));assert.ok(ropeAttachment(s,h,false));assert.equal(s.player.inventory.rope,1);
 assert.ok(takeWearable(s,b,carriedWeight(s)));const before=s.world.wearables[b].visual.pouches.pouch0.id;
 assert.ok(adjustWearable(s,b,{type:'detachPouch',slot:'pouch0'}));assert.equal(s.world.wearables[b].detached.pouch0.id,before);assert.ok(adjustWearable(s,b,{type:'attachPouch',slot:'pouch0'}));assert.equal(s.world.wearables[b].visual.pouches.pouch0.id,before);
 assert.ok(adjustWearable(s,b,{type:'setCompression',value:.5}));assert.equal(s.world.wearables[b].visual.fullness,0);
 validateSave(JSON.parse(JSON.stringify(s)));const bad=structuredClone(s);bad.world.wearables[a].visual.fullness=.5;assert.throws(()=>validateWearableState(bad));
 const cap=s.player.capacity;s.player.capacity=carriedWeight(s)+.01;registerContainer(s,'qa:weight',{water:1});assert.equal(transfer(s,'qa:weight','water',1,'take'),false);s.player.capacity=cap;
});
test('eleven sparse district placements use audited support and reachable floor approaches',async()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:32}),f=createHomeFurnisher(null,{useConverted:false,useWave:false});
 const instances=[];try{
 for(const spec of Object.values(WEARABLE_HOMES).filter(x=>x.site!=='C01'&&x.site!=='G01')){
  const site=lib.instantiate(spec.site);instances.push(site);await f.furnish(site);const p=wearablePlan(site);assert.ok(p,spec.site);assert.ok(p.support&&p.approach.every(Number.isFinite));assert.equal(p.asset,spec.asset);
 }
 const g=await createFarm(null);instances.push(g);assert.ok(wearablePlan(g));
 }finally{for(const a of instances)a.dispose();f.dispose();lib.dispose();reset();}
 const c=await createClinic();try{assert.equal(wearablePlan(c)?.asset,'BAG_MedicalShoulderBag');}finally{c.dispose();}
});
