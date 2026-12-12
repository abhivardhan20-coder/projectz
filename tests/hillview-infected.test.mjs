import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {infectedSites,ensureInfected,stepInfected,clearSight,melee,tickMelee,patrolTarget,INFECTED_STRIKE_TIMING,infectedTransitionAllowed,perceiveInfected,resolveInfectedAdvance,createMeleeIntent,infectedMovementNoise,nearbyInfected,infectedLocalBudget} from '../game/src/gameplay/infected-state.mjs';
import {newGame,validateSave,registerContainer,transfer} from '../game/src/gameplay/survival-state.mjs';
import {makeInfectedModel,createInfectedSystem,infectedStrikePose} from '../game/src/world/infected-view.mjs';
import {assertLegacyRig,createMaterialPool} from '../game/src/assets/characters/clothing/clothing-r01/index.mjs';
import {heightAt,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const empty={stream:{activeBuildings:()=>[],canEnterCell:()=>true}};
test('infected patrols start on authored roads and save persistent individual state',()=>{const s=newGame([154,heightAt(154,125),125]);for(const site of infectedSites){const a=ensureInfected(s,site);assert.equal(surfaceAt(a.position[0],a.position[2]),'asphalt');assert.equal(a.health,100);}assert.deepEqual(validateSave(s),s);});
test('infected warn with a timed strike, cannot attack through walls, and recover after cooldown',()=>{const site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z+1.1),site.z+1.1]),a=ensureInfected(s,site);for(let i=0;i<5;i++)stepInfected(s,empty,site,.1);assert.equal(a.mode,'strike');assert.equal(s.player.health,100);for(let i=0;i<7;i++)stepInfected(s,empty,site,.1);assert.equal(s.player.health,88);assert.equal(s.player.bleeding,8);const barrier={...empty,obstructs:p=>Math.abs(p[2]-(site.z+.55))<.18};assert.equal(clearSight(barrier,a.position,s.player.position),false);const hp=s.player.health;for(let i=0;i<15;i++)stepInfected(s,barrier,site,.1);assert.equal(s.player.health,hp);});
test('melee requires direction, range, clear path, stamina and cooldown; deaths persist',()=>{const site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z+1.1),site.z+1.1]),a=ensureInfected(s,site);s.player.inventory.tool=1;s.player.yaw=0;assert.equal(melee(s,empty,[a]).hit,true);assert.equal(a.health,54);assert.equal(melee(s,empty,[a]).hit,false);tickMelee(s,1);assert.equal(melee(s,empty,[a]).hit,true);tickMelee(s,1);assert.equal(melee(s,empty,[a]).hit,true);assert.equal(a.mode,'dead');assert.equal(ensureInfected(validateSave(s),site).health,0);});
test('all six native outfit variants are skinned and animate with independent rigs',()=>{const pool=createMaterialPool(T),models=[];try{for(let i=0;i<6;i++){const m=makeInfectedModel(i,pool);models.push(m);const a=ensureInfected(newGame([154,4,125]),infectedSites[i]);a.mode='chase';a.phase=.42;m.pose(a);assert.ok(m.triangles>1000);assert.equal(m.rig.bones.length,19);assertLegacyRig(T,m.rig);assert.ok(m.rig.bones[11].rotation.x!==0);let meshes=0;m.root.traverse(o=>{if(o.isSkinnedMesh){meshes++;assert.equal(o.skeleton,m.rig.skeleton);}});assert.ok(meshes>=4);}assert.notEqual(models[0].rig.skeleton,models[1].rig.skeleton);}finally{for(const m of models)m.dispose();pool.dispose();}});
test('infected load locally and remove model resources when the player leaves',()=>{const root=new T.Group(),site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z-12),site.z-12]),errors=[],system=createInfectedSystem({parent:root,onError:(...e)=>errors.push(e)});try{system.tick(s,empty,.1,0);system.render();assert.deepEqual(errors,[]);assert.equal(system.stats().active,1);s.player.position=[70,6,70];system.tick(s,empty,.1,0);assert.equal(system.stats().active,0);assert.ok(s.world.actors[site.id]);}finally{system.close();}assert.equal(root.children.length,0);});
test('actual apartment fixtures provide deterministic floor-aware persistent loot',()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;try{a=lib.instantiate('B01');assert.ok(a.furnishings.length>=12);assert.ok(new Set(a.furnishings.map(f=>f.id)).size===a.furnishings.length);assert.ok(new Set(a.furnishings.map(f=>f.localPosition[1])).size>=3);const s=newGame([200,5,75]),f=a.furnishings[0],item=Object.keys(f.loot)[0];registerContainer(s,f.id,f.loot);assert.equal(transfer(s,f.id,item,1),true);a.dispose();a=lib.instantiate('B01');const again=a.furnishings.find(v=>v.id===f.id);assert.deepEqual(registerContainer(validateSave(s),again.id,again.loot),s.world.containers[f.id]);console.log('Apartment searchable fixtures',a.furnishings.length);}finally{a?.dispose();lib.dispose();reset();}});

test('a wall introduced before the attack window prevents damage, and the player cannot strike through it',()=>{const site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z+1.1),site.z+1.1]),a=ensureInfected(s,site);stepInfected(s,empty,site,.1);assert.equal(a.mode,'strike');const y=a.position[1],z=site.z+.55,x=site.x,fixture={bounds:{min:{x:x-3,y,z:z-.03},max:{x:x+3,y:y+2,z:z+.03}},worldToLocal:p=>p,collision:()=>[{center:[x,y+1,z],size:[6,2,.06]}]};const wall={stream:{activeBuildings:()=>[fixture],canEnterCell:()=>true}};assert.equal(clearSight(wall,a.position,s.player.position),false);assert.equal(clearSight(wall,s.player.position,a.position),false);for(let i=0;i<12;i++)stepInfected(s,wall,site,.1);assert.equal(s.player.health,100);assert.equal(clearSight(wall,s.player.position,a.position),false);assert.equal(melee(s,wall,[a]).hit,false);assert.equal(a.health,100);});

test('malformed sight positions fail closed rather than treating NaN as an unobstructed path',()=>{assert.equal(clearSight(empty,{position:[154,4,125]},[154,4,126]),false);assert.equal(clearSight(empty,[154,NaN,125],[154,4,126]),false);});

test('expanded population preserves original IDs, stays on authored roads and has a bounded local model budget',()=>{assert.equal(infectedSites.length,24);assert.equal(new Set(infectedSites.map(s=>s.id)).size,24);assert.deepEqual([infectedSites[0].x,infectedSites[0].z],[148.8,125]);for(const site of infectedSites)for(let i=0;i<30;i++){const p=patrolTarget(site,i);assert.equal(surfaceAt(p[0],p[2]),'asphalt',site.id);assert.ok(Math.hypot(p[0]-site.x,p[2]-site.z)<9);}const s=newGame([100,heightAt(100,100.5),100.5]),system=createInfectedSystem({parent:new T.Group()});try{for(let i=0;i<5;i++)system.tick(s,empty,.1,0);assert.ok(system.stats().active>=2&&system.stats().active<=4);assert.equal(Object.keys(s.world.actors).filter(k=>k.startsWith('infected:')).length,24);assert.deepEqual(validateSave(s),s);}finally{system.close();}});

test('previous map infected coordinates still deserialize without rewriting their identity or position',()=>{
 const state=newGame([64.5,6.435,75]),site=infectedSites[0],actor=ensureInfected(state,site);
 actor.position=[178,heightAt(178,125),125];
 const result=validateSave(state);
 assert.deepEqual(result.world.actors[site.id],actor);
});

test('wearable hookup failure rolls back the partial infected mount',()=>{
 const root=new T.Group(),site=infectedSites[0],state=newGame([site.x,heightAt(site.x,site.z),site.z]),fault=new Error('test wearable failure'),errors=[];
 const world={...empty,wearables:{mountActor(){throw fault;}}};
 const system=createInfectedSystem({parent:root,onError:(...args)=>errors.push(args)});
 try{
  system.tick(state,world,.1,0);
  assert.deepEqual(errors,[['infected',site.id,fault]]);
  assert.equal(root.children[0].children.length,0,'failed mount left a skinned object attached');
  assert.equal(system.stats().active,0);
  assert.equal(state.world.actors[site.id].health,100);
 }finally{system.close();}
});

test('native strike cue peaks at the authoritative impact and recovers without applying effects',()=>{
 const {impact,end}=INFECTED_STRIKE_TIMING;
 assert.equal(infectedStrikePose(0),0);assert.equal(infectedStrikePose(impact),1);assert.equal(infectedStrikePose(end),0);
 for(const t of [impact*.3,impact*.9,(impact+end)/2])assert.ok(infectedStrikePose(t)>0&&infectedStrikePose(t)<1);
 const pool=createMaterialPool(T),m=makeInfectedModel(0,pool);
 try{
  const actor=Object.freeze({mode:'strike',position:Object.freeze([0,0,0]),yaw:0,phase:0,health:50,elapsed:impact});
  m.pose(actor);const extended=m.rig.bones[5].rotation.x;
  m.pose({...actor,elapsed:end});assert.ok(extended<m.rig.bones[5].rotation.x);
  assert.equal(actor.health,50);assert.throws(()=>makeInfectedModel(6,pool),RangeError);
 }finally{m.dispose();pool.dispose();}
});

test('terminal mode cannot retarget a live survivor or receive a new melee hit',()=>{
 const site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z+1.1),site.z+1.1]),a=ensureInfected(s,site);
 Object.assign(a,{mode:'dead',health:25,elapsed:2});
 const dead=validateSave(s),record=dead.world.actors[site.id],prior=structuredClone(record);
 for(let i=0;i<25;i++)stepInfected(dead,empty,site,.1,{noise:1.2});
 assert.deepEqual(record,prior);assert.equal(dead.player.health,100);assert.equal(melee(dead,empty,[record]).hit,false);
 assert.equal(infectedTransitionAllowed('strike','chase'),false);
 assert.equal(infectedTransitionAllowed('stagger','strike'),false);
 assert.equal(infectedTransitionAllowed('dead','chase'),false);
 assert.equal(infectedTransitionAllowed('walk','strike'),true);
});

test('perception separates facing and hearing; invalid floors and walls reveal no target',()=>{
 const site=infectedSites[0],s=newGame([site.x,heightAt(site.x,site.z),site.z]),a=ensureInfected(s,site);
 const target=[site.x,a.position[1],site.z-4];
 assert.deepEqual(perceiveInfected(empty,a,site,target),{seen:false,heard:false,position:null});
 assert.deepEqual(perceiveInfected(empty,a,site,target,.6),{seen:false,heard:true,position:target});
 assert.notEqual(perceiveInfected(empty,a,site,target,.6).position,target);
 assert.equal(perceiveInfected(empty,a,site,[site.x,a.position[1],site.z+4]).seen,true);
 assert.equal(perceiveInfected(empty,a,site,[site.x,a.position[1]+3,site.z-4],1.2).position,null);
 assert.equal(perceiveInfected({...empty,obstructs:p=>Math.abs(p[2]-(site.z-2))<.12},a,site,target,1.2).position,null);
});

test('bounded infected motion can make local progress around a small blocker, not through unavailable cells',()=>{
 const site=infectedSites[0],p=[site.x,heightAt(site.x,site.z),site.z],target=[site.x,p[1],site.z+3];
 let probes=0;
 const obstacle={...empty,obstructs:q=>{probes++;return q[2]>p[2]+.06&&Math.abs(q[0]-p[0])<.06;}};
 const next=resolveInfectedAdvance(obstacle,p,site,target,.2);
 assert.ok(next[2]>p[2]+.06&&Math.abs(next[0]-p[0])>=.06);
 assert.ok(Math.hypot(next[0]-p[0],next[2]-p[2])<=.2+1e-9);assert.ok(probes<=40);
 assert.equal(resolveInfectedAdvance({stream:{...empty.stream,canEnterCell:()=>false}},p,site,target,.2),p);
 assert.equal(resolveInfectedAdvance(empty,p,site,[target[0],p[1]+3,target[2]],.2),p);
 assert.equal(resolveInfectedAdvance(empty,p,site,target,999),p);
});

test('lost sight investigates only the last observation, then forgets without tracking a hidden player',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),s=newGame([site.x,y,site.z+3]),a=ensureInfected(s,site);
 stepInfected(s,empty,site,.1);
 assert.equal(a.mode,'chase');assert.deepEqual(a.memory.position,[site.x,y,site.z+3]);
 s.player.position=[site.x,y+3,site.z-6];
 stepInfected(s,empty,site,.1);assert.equal(a.mode,'investigate');assert.deepEqual(a.memory.position,[site.x,y,site.z+3]);
 const restored=validateSave(s),b=restored.world.actors[site.id];let searched=false;
 for(let i=0;i<43;i++){stepInfected(restored,empty,site,.1);searched||=b.mode==='search';}
 assert.equal(searched,true);assert.equal(b.memory,undefined);assert.equal(b.mode,'walk');assert.equal(restored.player.health,100);
});

test('noise-only acquisition investigates and never starts a strike without sight',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),s=newGame([site.x,y,site.z-3]),a=ensureInfected(s,site);
 stepInfected(s,empty,site,.1,{noise:.6});
 assert.equal(a.mode,'investigate');assert.equal(a.memory.kind,'noise');assert.equal(s.player.health,100);
 const bad=structuredClone(s);bad.world.actors[site.id].memory.remaining=999;
 assert.throws(()=>validateSave(bad),/Invalid infected actor/);
});

test('an obstacle closing after observation stops investigation in place and then times out',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),s=newGame([site.x,y,site.z+3]),a=ensureInfected(s,site);
 stepInfected(s,empty,site,.1);const position=a.position.slice();
 const blocked={...empty,obstructs:()=>true};
 for(let i=0;i<12;i++)stepInfected(s,blocked,site,.1);
 assert.deepEqual(a.position,position);assert.equal(a.mode,'search');assert.equal(s.player.health,100);
 for(let i=0;i<32;i++)stepInfected(s,blocked,site,.1);
 assert.deepEqual(a.position,position);assert.equal(a.memory,undefined);
});

test('player input batches combat once for a fixed step and can cancel before commit',()=>{
 const actions=createMeleeIntent();
 assert.equal(actions.take(),false);assert.equal(actions.request(),true);assert.equal(actions.request(),false);
 assert.equal(actions.take(),true);assert.equal(actions.take(),false);
 actions.request();actions.clear();assert.equal(actions.take(),false);
});

test('restored strikes commit only at the impact crossing, never from a stale overdue record',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),state=newGame([site.x,y,site.z+1.1]),a=ensureInfected(state,site);
 Object.assign(a,{mode:'strike',elapsed:.56,hit:false});
 const pending=validateSave(state);stepInfected(pending,empty,site,.1);assert.equal(pending.player.health,88);assert.equal(pending.world.actors[site.id].hit,true);
 const committed=validateSave(pending);
 for(let i=0;i<5;i++)stepInfected(committed,empty,site,.1);
 assert.equal(committed.player.health,88);assert.equal(committed.player.bleeding,8);
 a.elapsed=.9;const stale=validateSave(state);stepInfected(stale,empty,site,.1);
 assert.equal(stale.player.health,100);assert.equal(stale.world.actors[site.id].hit,true);
});

test('gameplay noise comes from resolved locomotion, not held keys or render motion',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),from=[site.x,y,site.z-3],to=[site.x,y,site.z-2.9];
 assert.equal(infectedMovementNoise(from,from,{sprinting:true}),null);
 assert.equal(infectedMovementNoise(from,to,{crouched:true,sprinting:true}),null);
 assert.equal(infectedMovementNoise(from,[from[0],y+.1,from[2]]),null);
 const walk=infectedMovementNoise(from,to),sprint=infectedMovementNoise(from,to,{sprinting:true});
 assert.equal(walk.intensity,.6);assert.equal(sprint.intensity,1.2);assert.notEqual(walk.position,to);
 const state=newGame([site.x,y,site.z]),a=ensureInfected(state,site),hidden=[site.x,y+3,site.z+2];
 assert.deepEqual(perceiveInfected(empty,a,site,hidden,walk),{seen:false,heard:true,position:to});
});

test('population selection retains defeated identity through repeated relevance and save cycles',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),s=newGame([site.x,y,site.z-10]),a=ensureInfected(s,site);
 Object.assign(a,{health:0,mode:'dead'});
 const first=nearbyInfected(s);assert.ok(first.length<=infectedLocalBudget.maxLocal);assert.equal(first[0].actor,a);
 const restored=validateSave(s);restored.player.position=[70,6,70];nearbyInfected(restored);
 restored.player.position=[site.x,y,site.z-10];
 const again=nearbyInfected(restored);assert.deepEqual(again.map(v=>v.site.id),first.map(v=>v.site.id));
 assert.deepEqual(again[0].actor,a);assert.equal(Object.keys(restored.world.actors).filter(k=>k.startsWith('infected:')).length,infectedSites.length);
});

test('local simulation does not depend on a mounted mesh and cannot hit without a warning model',()=>{
 const site=infectedSites[0],y=heightAt(site.x,site.z),state=newGame([site.x,y,site.z+1.1]),system=createInfectedSystem();
 const world={...empty,wearables:{mountActor(){throw Error('no visual');}}};
 try{
  for(let i=0;i<21;i++)system.tick(state,world,.1,0);
  const record=state.world.actors[site.id];assert.ok(record.elapsed>=2.0);
  assert.equal(state.player.health,100);assert.equal(system.stats().active,0);assert.equal(system.stats().simulated,1);
  state.player.position=[70,6,70];system.tick(state,world,.1,0);assert.equal(system.stats().simulated,0);
  assert.deepEqual(validateSave(state).world.actors[site.id],record);
 }finally{system.close();}
});

test('bounded decision rates retain fixed-step remainder across uneven updates',()=>{
 const site=infectedSites[0],p=[site.x,heightAt(site.x,site.z),site.z-10],a=newGame(p),b=newGame(p),x=createInfectedSystem(),y=createInfectedSystem();
 try{
  for(let i=0;i<20;i++)x.tick(a,empty,.05,0);
  for(let i=0;i<10;i++){y.tick(b,empty,.03,0);y.tick(b,empty,.07,0);}
  assert.deepEqual(a.world.actors[site.id],b.world.actors[site.id]);
 }finally{x.close();y.close();}
});

test('road encounter uses the registered arterial and resolves one ordinary tool hit',async()=>{
 const {roadEncounter}=await import('../tools/qa/district-tour.cjs');
 const site=infectedSites[0];
 const old=newGame([154,heightAt(154,123.5),123.5]);old.player.inventory.tool=1;old.player.yaw=Math.PI;
 const missed=ensureInfected(old,site);
 assert.equal(melee(old,empty,[missed]).reason,'Miss');
 const {position,target}=roadEncounter(site,heightAt);
 const state=newGame(position);state.player.inventory.tool=1;
 state.player.yaw=Math.atan2(position[0]-target[0],position[2]-target[2]);
 const actor=ensureInfected(state,site);
 assert.equal(melee(state,empty,[actor]).health,54);
 assert.equal(melee(state,empty,[actor]).hit,false);
 assert.equal(actor.health,54);
});

test('the existing 90 cm melee height limit is stricter than line of sight',()=>{
 const site=infectedSites[0],state=newGame([site.x,heightAt(site.x,site.z),site.z+1]);
 const actor=ensureInfected(state,site);
 actor.position[1]+=1;
 assert.ok(clearSight(empty,state.player.position,actor.position));
 assert.equal(melee(state,empty,[actor]).hit,false);
 assert.equal(actor.health,100);
});

test('Infected facial detail stays in the native head batch and is deterministic per variant',()=>{
 const pool=createMaterialPool(T),models=[0,0,1].map(variant=>makeInfectedModel(variant,pool));
 try{
  const faces=models.map(m=>m.rig.bones[4].getObjectByName('Civilian profile'));
  for(let i=0;i<faces.length;i++){
   assert.equal(faces[i].parent,models[i].rig.bones[4]);
   const g=faces[i].geometry;
   assert.equal(g.index.count,faces[0].geometry.index.count);
   for(const channel of ['position','normal','color'])assert.ok(g.attributes[channel].array.every(Number.isFinite));
  }
  const a=faces[0].geometry.attributes,b=faces[1].geometry.attributes,c=faces[2].geometry.attributes;
  assert.deepEqual(a.position.array,b.position.array);
  assert.deepEqual(a.color.array,b.color.array);
  assert.notDeepEqual(a.color.array,c.color.array);
 }finally{for(const model of models)model.dispose();pool.dispose();}
});
