import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {MODEL,STATE,ADAPTER} from '../game/src/assets/equipment/portable-lighting.mjs';
import {LIGHT_HOMES,LIGHT_DEFS,LIGHT_MASS,BATTERY_ITEMS,makeLightRecord,seedLight,migrateLegacyLights,validatePortableState,takeLight,dropLight,storeLight,mountLight,controlLight,controlPlacedLight,replaceLightCells,chargeLight,tickPortableLights,carriedLights,portableHudText} from '../game/src/gameplay/portable-light-state.mjs';
import {newGame,carriedWeight,validateSave,registerContainer,transfer} from '../game/src/gameplay/survival-state.mjs';
import {clipPortableRange,batchStoredLamp,PORTABLE_BUDGET,createPortableLightingView,softenHeldTorchHotspot} from '../game/src/host/portable-lighting-view.mjs';
import {lightPlans,lightBounds} from '../game/src/world/portable-light-layout.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const countMeshes=root=>{let draws=0,tri=0;root.traverseVisible(o=>{if(o.isMesh){draws++;tri+=o.geometry.index.count/3;}});return {draws,tri};};
test('all eight exact native lamps have finite measured geometry, optics, sockets and supported mechanical state across LODs',()=>{
 const kit=ADAPTER.createPortableLightingKit({THREE:T,mode:'host'});
 try{assert.equal(Object.keys(LIGHT_DEFS).length,8);assert.ok(MODEL.COMPONENTS.length>0);
 for(const d of Object.values(LIGHT_DEFS))for(const lod of [0,1,2]){
  const id='qa:'+d.id+':'+lod,h=kit.create(d.id,{instanceId:id,lod}),original=countMeshes(h.root);
  assert.ok(original.tri>0&&h.measuredBounds.getSize(new T.Vector3()).toArray().every(n=>Number.isFinite(n)&&n>0));assert.ok(h.emitter);
  const b=batchStoredLamp(h),batched=countMeshes(h.root);assert.equal(batched.tri,original.tri);assert.ok(batched.draws<=original.draws);b.dispose();
  let s=h.state,cmds=[{type:'openBatteryCompartment'},{type:'closeBatteryCompartment'}];
  if(d.mechanical==='tilt')cmds.push({type:'setHeadlampTilt',value:30},{type:'setStrap',value:640});
  if(d.mechanical==='stand')cmds.push({type:'setStandAngle',value:40},{type:'setPortFlap',value:1});
  if(d.mechanical==='handle')cmds.push({type:'setHandleAngle',value:0});
  if(d.mechanical==='hook')cmds.push({type:'setHookRotation',value:90});
  if(d.id.endsWith('PocketTorch'))cmds.push({type:'setClip',value:false});
  for(const c of cmds){const result=STATE.transition(s,c);assert.ok(result.ok,result.reason);s=result.state;assert.ok(h.syncHostState(s));}
  for(const mode of ['low','high','off']){s=STATE.transition(s,{type:'setMode',mode}).state;assert.ok(h.syncHostState(s));assert.equal(h.isPowered,mode!=='off');}
  h.dispose();
 }
 }finally{kit.dispose();}
});
test('legacy flashlight migration preserves quantities and first charge, existing batteries, weight and uniqueness through save/drop/stock/reload',()=>{
 const s=newGame([30,0,30]);s.player.inventory.flashlight=2;s.player.flashlight={on:true,charge:27};s.player.inventory.battery=2;
 registerContainer(s,'A01:qa',{flashlight:1,battery:1});const w=carriedWeight(s);migrateLegacyLights(s);migrateLegacyLights(s);assert.equal(carriedWeight(s),w);assert.equal(Object.keys(s.world.portableLights).length,3);assert.equal(s.player.inventory.flashlight,undefined);
 const id='light:legacy:player:0';assert.equal(s.world.portableLights[id].visual.charge,27);assert.equal(s.world.portableLights[id].visual.mode,'high');
 tickPortableLights(s,10);const q=s.world.portableLights[id].visual.charge;assert.ok(q<27);assert.ok(dropLight(s,id,[31,0,30]));assert.ok(takeLight(s,id,carriedWeight(s)));assert.equal(s.world.portableLights[id].visual.charge,q);
 assert.ok(storeLight(s,id,'A01:qa'));assert.ok(takeLight(s,id,carriedWeight(s)));assert.equal(s.world.portableLights[id].visual.charge,q);assert.equal(takeLight(s,id,carriedWeight(s)),false);
 assert.ok(controlLight(s,id,{type:'openBatteryCompartment'}));assert.ok(replaceLightCells(s,id));assert.equal(s.player.inventory.battery,1);assert.equal(s.world.portableLights[id].visual.charge,100);assert.equal(replaceLightCells(s,id),false);
 assert.ok(controlLight(s,id,{type:'closeBatteryCompartment'}));assert.ok(mountLight(s,id,'hand'));assert.ok(controlLight(s,id,{type:'setMode',mode:'low'}));tickPortableLights(s,10000);assert.equal(s.world.portableLights[id].visual.mode,'off');assert.equal(s.world.portableLights[id].visual.charge,0);
 assert.deepEqual(validateSave(JSON.parse(JSON.stringify(s))),s);
});
test('typed cell counts, dormant lights, charge at power-controlled bench, one equipped light',()=>{
 const s=newGame([30,0,30]);for(const id of Object.keys(LIGHT_HOMES))seedLight(s,id);
 for(const [id,home] of Object.entries(LIGHT_HOMES)){
  assert.ok(takeLight(s,id,carriedWeight(s)),id);
  const d=LIGHT_DEFS[home.asset],item=BATTERY_ITEMS[d.battery];if(item){s.player.inventory[item]=d.count-1;assert.ok(controlLight(s,id,{type:'openBatteryCompartment'}));assert.equal(replaceLightCells(s,id),false);s.player.inventory[item]=d.count;assert.ok(replaceLightCells(s,id));assert.equal(s.player.inventory[item],undefined);assert.ok(controlLight(s,id,{type:'closeBatteryCompartment'}));}
 }
 const id='light:E01:work';s.world.power=false;assert.equal(chargeLight(s,id,true),false);s.world.power=true;assert.equal(chargeLight(s,id,false),false);assert.ok(chargeLight(s,id,true));tickPortableLights(s,5,true);assert.equal(s.world.portableLights[id].visual.charge,58);s.world.power=false;tickPortableLights(s,1,true);assert.equal(s.world.portableLights[id].visual.charging,false);
 const head='light:G01-HOUSE:head';assert.ok(mountLight(s,head,'head'));assert.ok(controlLight(s,head,{type:'setMode',mode:'high'}));assert.equal(mountLight(s,id,'hand'),false);assert.ok(mountLight(s,head,'stored'));
 assert.ok(dropLight(s,id,[30.3,0,30]));assert.ok(controlPlacedLight(s,id,'high',true));tickPortableLights(s,1,false,()=>true);assert.ok(s.world.portableLights[id].visual.charge<58);tickPortableLights(s,1,false,()=>false);assert.equal(s.world.portableLights[id].visual.mode,'off');validatePortableState(s);
});
test('one bounded native portable pool with preferred emitter, orientation and conservative wall occlusion',()=>{
 const scene=new T.Scene(),m=new ADAPTER.PortableLightManager(T,scene,{budget:PORTABLE_BUDGET,shadowBudget:0}),k=ADAPTER.createPortableLightingKit({THREE:T,mode:'host',lightManager:m});
 const fake={stream:{activeBuildings:()=>[{bounds:new T.Box3(new T.Vector3(-5,-5,-5),new T.Vector3(5,5,5)),worldToLocal:p=>p,collision:()=>[{center:[0,0,2],size:[10,8,.2]}]}]}};
 const p=new T.Vector3(0,0,0);assert.ok(clipPortableRange(fake,p,new T.Vector3(0,0,1),20,20)<2);assert.ok(clipPortableRange(fake,p,null,8,360)<2);assert.equal(clipPortableRange(fake,p,new T.Vector3(0,0,-1),20,20),20);
 try{
  const handles=Object.values(LIGHT_DEFS).map((d,i)=>{const h=k.create(d.id,{instanceId:'pool:'+i,lod:2,position:[i*.1,0,0]});scene.add(h.root);h.syncHostState(STATE.transition(h.state,{type:'setMode',mode:'high'}).state);return h;});
  m.update(p,handles[7],{host:true,maxDistance:18,clipRange:(h,p,f,r,a)=>clipPortableRange(fake,p,f,r,a)});assert.equal(m.stats.active,3);assert.equal(m.stats.shadows,0);assert.ok(m.active.has(handles[7]));assert.ok(m.stats.pool<=6);
  for(const h of handles){h.syncHostState(STATE.transition(h.state,{type:'setMode',mode:'off'}).state);}m.update(p);assert.equal(m.stats.active,0);assert.ok(m.pool.every(x=>!x.light.visible&&!x.light.parent));
 }finally{k.dispose();m.dispose();}
 assert.equal(scene.children.length,0);
});
test('all eleven supported Hillview placements on actual native furniture, no new structures',async()=>{
 let all=[];const c=await createClinic();try{all.push(...lightPlans(c));}finally{c.dispose();}
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:32,utilityQuality:'mobile'}),f=createHomeFurnisher(null,{useConverted:false,useWave:false});
 try{for(const id of ['A01','A02','B01','D01','E01','F01','G01-HOUSE','G01']){const a=id==='G01'?await createFarm(null):lib.instantiate(id);try{if(a.group.userData.houseModel)await f.furnish(a);a.group.setFloorView?.(0,true);all.push(...lightPlans(a));}finally{a.dispose();}}}
 finally{f.dispose();lib.dispose();reset();}
 assert.equal(all.length,11);assert.equal(new Set(all.map(r=>r.asset)).size,8);assert.equal(new Set(all.map(r=>r.id)).size,11);for(const r of all)assert.ok(r.support&&r.center.every(Number.isFinite)&&r.approach.every(Number.isFinite));
});

test('opaque batching preserves donor shadow participation and restores the original meshes',()=>{
 const root=new T.Group(),geo=new T.BoxGeometry(.1,.1,.1),mat=new T.MeshStandardMaterial();
 for(let i=0;i<4;i++){const m=new T.Mesh(geo,mat);m.position.x=i*.2;m.castShadow=i<2;m.receiveShadow=i<2;root.add(m);}
 const original=[...root.children],batch=batchStoredLamp({root});
 try{const merged=root.children.at(-1).children;assert.equal(merged.length,2);assert.deepEqual(merged.map(m=>[m.castShadow,m.receiveShadow]),[[true,true],[false,false]]);assert.ok(original.every(m=>!m.visible));}
 finally{batch.dispose();geo.dispose();mat.dispose();}
 assert.ok(original.every(m=>m.visible));assert.equal(root.children.length,4);
});
test('idle held lamp skips redundant pose updates, follows camera and invalidates changed optical range',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);scene.add(camera);camera.position.set(30,1.6,30);
 const world={root:scene,stream:{activeBuildings:()=>[]}},s=newGame([30,0,30]);s.player.inventory.flashlight=1;s.player.flashlight={on:false,charge:100};
 const view=createPortableLightingView(camera,{scene,world});
 try{view.bindState(s);const id='light:legacy:player:0';assert.ok(view.mount(id,'hand'));view.update(s,.016);
  const root=camera.children.find(x=>x.name==='Player portable '+id);assert.ok(root);const local=root.position.clone();let calls=0;const original=root.updateWorldMatrix;
  root.updateWorldMatrix=function(...args){calls++;return original.apply(this,args);};
  view.update(s,.016);assert.equal(calls,0);assert.ok(root.position.equals(local));
  assert.ok(view.control(id,{type:'setMode',mode:'high'}));view.update(s,.016);assert.equal(view.stats().active,1);
  const spot=scene.children.find(o=>o.isSpotLight);assert.ok(spot);const old=spot.position.clone();const range=spot.distance===4?7:4;
  const record=s.world.portableLights[id];record.visual={...record.visual,range};view.update(s,.016);assert.equal(spot.distance,range);
  camera.position.x+=1;view.update(s,.016);assert.ok(Math.abs(spot.position.x-old.x-1)<1e-6);assert.ok(root.position.equals(local));
  // A charge-only sync must not resolve native mount sockets again.
  // Manager emitter world transforms are allowed; only count explicit full-tree updates.
  let poseUpdates=0;root.updateWorldMatrix=function(parents,children){if(children)poseUpdates++;return original.call(this,parents,children);};
  view.tick(1);view.update(s,.016);assert.equal(poseUpdates,0);assert.ok(root.position.equals(local));
  assert.ok(view.control(id,{type:'openBatteryCompartment'}));view.update(s,.016);assert.ok(poseUpdates>0);
  assert.ok(view.control(id,{type:'closeBatteryCompartment'}));
  assert.ok(view.control(id,{type:'setMode',mode:'off'}));view.update(s,.016);assert.equal(view.stats().active,0);
 }finally{view.close();}
});


test('portable HUD tracks migrated, equipped, depleted and recharged lamps from the save ledger',()=>{
 const s=newGame([30,0,30]);s.player.inventory.flashlight=1;s.player.inventory.battery=1;s.player.flashlight={on:false,charge:54};
 migrateLegacyLights(s);const id='light:legacy:player:0';assert.equal(portableHudText(s),'');
 assert.ok(mountLight(s,id,'hand'));assert.equal(portableHudText(s),'\nTorch 54% · off');
 assert.ok(controlLight(s,id,{type:'setMode',mode:'high'}));assert.equal(portableHudText(s),'\nTorch 54% · high');
 tickPortableLights(s,10000);assert.equal(portableHudText(s),'\nTorch 0% · off');
 assert.ok(controlLight(s,id,{type:'openBatteryCompartment'}));assert.ok(replaceLightCells(s,id));assert.equal(portableHudText(s),'\nTorch 100% · off');assert.equal(s.player.inventory.battery,undefined);
 assert.ok(controlLight(s,id,{type:'closeBatteryCompartment'}));assert.ok(mountLight(s,id,'stored'));assert.equal(portableHudText(s),'');
});
test('portable metric bounds reuse identical poses without sharing mutable return values',()=>{
 const asset='LIGHT_RechargeableWorkLight',s=STATE.transition(STATE.newState(asset,'bounds-cache:qa',{lod:1}),{type:'setStandAngle',value:63}).state;
 const expected=MODEL.bounds(MODEL.applyPose(MODEL.buildModel(asset,1),s));
 const expectedBox=new T.Box3(new T.Vector3(...expected.min),new T.Vector3(...expected.max));
 const original=MODEL.buildModel;let builds=0;MODEL.buildModel=function(...args){builds++;return original(...args);};
 try{const a=lightBounds(asset,s,1);assert.ok(a.box.equals(expectedBox));a.box.min.set(99,99,99);a.size.set(99,99,99);a.center.set(99,99,99);
  const changedCharge={...s,charge:42,cells:s.cells.map(c=>({...c,charge:42}))};const b=lightBounds(asset,changedCharge,1,Math.PI/2);
  assert.ok(b.box.equals(expectedBox.clone().applyMatrix4(new T.Matrix4().makeRotationY(Math.PI/2))));assert.equal(builds,1);
  const articulated=STATE.transition(s,{type:'setStandAngle',value:83}).state;const c=lightBounds(asset,articulated,1);assert.equal(builds,2);assert.ok(!c.box.equals(expectedBox));
 }finally{MODEL.buildModel=original;}
});

test('Held AA optics soften only a nearby clipped hotspot without extending the cone',()=>{
 const scene=new T.Scene(),manager=new ADAPTER.PortableLightManager(T,scene,{budget:3,shadowBudget:0});
 const kit=ADAPTER.createPortableLightingKit({THREE:T,mode:'host',lightManager:manager});
 try{
  const position=new T.Vector3(),asset=kit.create('LIGHT_HandheldFlashlight',{instanceId:'torch:near-test',lod:2});
  scene.add(asset.root);
  assert.ok(asset.syncHostState(STATE.transition(asset.state,{type:'setMode',mode:'high'}).state));
  const record=asset.serialize(),policy={host:true,clipRange:()=>.70};
  manager.update(position,null,policy);
  const node=manager.active.get(asset),light=node.light,nominal=light.intensity,angle=light.angle,forward=light.target.position.clone();
  manager.update(position,asset,policy);softenHeldTorchHotspot(manager,asset,record.range);
  assert.equal(manager.active.get(asset),node);
  assert.equal(light.distance,.70);
  assert.equal(light.angle,angle);
  assert.ok(light.target.position.equals(forward));
  assert.ok(light.intensity>0&&light.intensity<nominal);
  assert.ok(light.penumbra>.55);
  assert.equal(manager.stats.active,1);
  assert.equal(manager.stats.shadows,0);
  manager.update(position,asset,{host:true,clipRange:()=>2});softenHeldTorchHotspot(manager,asset,record.range);
  assert.equal(light.intensity,nominal);
  assert.equal(light.penumbra,.55);
  manager.update(position,asset,{host:true,clipRange:()=>0});softenHeldTorchHotspot(manager,asset,record.range);
  assert.equal(light.distance,.01);
  assert.equal(light.intensity,0);
  assert.deepEqual(asset.serialize(),record);
 }finally{kit.dispose();manager.dispose();}
});
