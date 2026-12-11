import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,validateSave,registerContainer,transfer,consume,craft,damage,tickSurvival,carriedWeight} from '../game/src/gameplay/survival-state.mjs';
import {infectedSites,ensureInfected} from '../game/src/gameplay/infected-state.mjs';
import {canOccupy,isPlayerPositionSupported,playerCrouch,movePlayer,groundAt} from '../game/src/player/navigation.mjs';
import {createWaterLocomotion} from '../game/src/player/water-locomotion.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {createWaterSystem} from '../game/src/systems/water/water-system.mjs';

const empty={stream:{canEnterCell:()=>true,activeBuildings:()=>[]}};
test('death is terminal for survival transactions, crafting and time, even across a save round trip',()=>{
 const s=newGame([154,heightAt(154,125),125]);registerContainer(s,'test:stock',{cloth:2});assert.ok(transfer(s,'test:stock','cloth',1));damage(s,100,20);
 const dead=validateSave(s),before=structuredClone(dead);
 assert.equal(transfer(dead,'test:stock','cloth',1),false);
 assert.equal(transfer(dead,'test:stock','cloth',1,'put'),false);
 assert.equal(consume(dead,'bandage'),false);assert.equal(craft(dead,'bandage'),false);
 tickSurvival(dead,1,{resting:true});assert.deepEqual(dead,before);
 const next=newGame(s.player.position);assert.equal(next.player.health,100);assert.equal(next.player.inventory.cloth,undefined);assert.deepEqual(next.world.containers,{});
});

test('collect, capacity rejection, consume, craft, store, death and save preserve item accounting',()=>{
 let s=newGame([154,heightAt(154,125),125]);registerContainer(s,'test:stock',{beans:2,cloth:4,scrap:100});
 const stock=s.world.containers['test:stock'];assert.ok(transfer(s,'test:stock','beans',2));assert.ok(transfer(s,'test:stock','cloth',4));
 const previous=structuredClone(s);assert.equal(transfer(s,'test:stock','scrap',100),false);assert.deepEqual(s,previous);
 assert.ok(consume(s,'beans'));assert.ok(craft(s,'bandage'));assert.ok(transfer(s,'test:stock','bandage',1,'put'));
 assert.equal(stock.beans,undefined);assert.equal(s.player.inventory.beans,2);assert.equal(s.player.inventory.cloth,2);assert.equal(stock.bandage,1);
 s=validateSave(s);assert.equal(registerContainer(s,'test:stock',{beans:2,cloth:4}).beans,undefined);assert.ok(carriedWeight(s)<=s.player.capacity);
 assert.ok(transfer(s,'test:stock','bandage',1));damage(s,25,40);assert.ok(consume(s,'bandage'));assert.equal(s.player.bleeding,10);
 // Deterministic accelerated survival session with actual fixed steps and
 // no changes to drain/recovery rates. Round-trip at regular intervals.
 for(let i=0;i<60*60*3&&s.player.health>0;i++){tickSurvival(s,1/60,{moving:i%600<300,sprinting:i%600<300&&s.player.stamina>1,resting:i%600>=300});if(i%3600===0)s=validateSave(s);}
 assert.deepEqual(validateSave(s),s);assert.ok(s.player.health>=0&&s.player.health<=100);
});

test('malformed ledger types and invalid infected records fail closed instead of silently reviving actors',()=>{
 for(const key of ['containers','sites','actors'])for(const value of [[],new Map(),1,'bad']){
  const s=newGame([154,0,125]);s.world[key]=value;assert.throws(()=>validateSave(s),/world state/);
 }
 const s=newGame([154,0,125]),site=infectedSites[0],a=ensureInfected(s,site);
 a.health=0;a.mode='dead';const saved=validateSave(s);assert.equal(ensureInfected(saved,site).health,0);
 saved.world.actors[site.id].position[1]=NaN;
 assert.throws(()=>validateSave(saved),/infected actor/);assert.throws(()=>ensureInfected(saved,site),/infected actor/);assert.equal(saved.world.actors[site.id].health,0);
 const unknown=structuredClone(s);unknown.world.actors['infected:999']=a;assert.throws(()=>validateSave(unknown),/infected actor/);
 assert.throws(()=>registerContainer(s,'bad:count',{beans:10001}),/Invalid loot/);
 assert.throws(()=>registerContainer(s,'bad:array',[]),/Invalid loot/);
});

test('save support rejects floating and underground positions; crouch cannot expand through a ceiling',()=>{
 const p=[154,heightAt(154,125),125];assert.ok(isPlayerPositionSupported(empty,p));
 assert.equal(canOccupy(empty,[154,999,125]),true);
 assert.equal(isPlayerPositionSupported(empty,[154,999,125]),false);
 assert.equal(isPlayerPositionSupported(empty,[154,p[1]-5,125]),false);
 const local=[154,p[1],125],site={bounds:{min:{x:150,z:120},max:{x:160,z:130}},worldToLocal:q=>q,localToWorld:q=>q,navigation:()=>({surfaces:[]}),collision:()=>[{center:[154,p[1]+1.4,125],size:[2,.2,2]}]};
 const world={stream:{canEnterCell:()=>true,activeBuildings:()=>[site]}};
 assert.ok(isPlayerPositionSupported(world,local,{height:1.1}));assert.equal(isPlayerPositionSupported(world,local),false);
 assert.ok(playerCrouch(world,local,{previous:true}));assert.ok(playerCrouch(empty,p,{requested:true}));
 assert.equal(playerCrouch(empty,p,{previous:true}),false);assert.equal(playerCrouch(empty,p,{requested:true,swimming:true}),false);
});

test('actual streamed residence supports standing saves and blocks a departure into unprepared cells',async()=>{
 const world=createNativeWorld({siteOptions:{textureSize:64,utilityQuality:'mobile'},streamOptions:{radius:1,maxNewTerrain:9,maxNewSites:1}});
 try{for(let i=0;i<8;i++)await world.update(64,74);const site=world.stream.activeBuildings().find(a=>a.id==='A01');assert.ok(site);
 const p=site.localToWorld([0,.3,-3.9]);assert.ok(isPlayerPositionSupported(world,p));assert.equal(isPlayerPositionSupported(world,[p[0],p[1]+99,p[2]]),false);
 const unavailable={stream:{canEnterCell:()=>false,activeBuildings:()=>[]}};assert.deepEqual(movePlayer(unavailable,p,.2,0),p);
 }finally{await world.close();}
});

test('saved swimmer starts with the water mode before input and retains support at the actual estuary',()=>{
 const water=createWaterSystem({quality:'low'});
 try{
 const x=290,z=150,q=water.sample(x,z);assert.ok(q.wet&&q.depth>1.28);
 const p=[x,Math.max(q.ground,q.meanSurface-1.08),z],locomotion=createWaterLocomotion();
 locomotion.reset(q);assert.equal(locomotion.mode,'swim');assert.ok(isPlayerPositionSupported(empty,p,{water}));assert.equal(isPlayerPositionSupported(empty,p),false);
 const moved=locomotion.advance(empty,water,p,.02,0,1/60);assert.equal(moved.mode,'swim');assert.ok(moved.position.every(Number.isFinite));locomotion.reset();assert.equal(locomotion.mode,'dry');
 }finally{water.dispose();}
});
