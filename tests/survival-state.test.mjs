import test from 'node:test';import assert from 'node:assert/strict';import {newGame,validateSave,registerContainer,transfer,consume,craft,tickSurvival,damage,inventoryWeight} from '../game/src/gameplay/survival-state.mjs';
test('persistent loot containers cannot regenerate after revisiting a site',()=>{const s=newGame([64,6,74]);registerContainer(s,'A01:pantry',{beans:2});assert.ok(transfer(s,'A01:pantry','beans',2));assert.deepEqual(registerContainer(s,'A01:pantry',{beans:2}),{});const v=validateSave(JSON.parse(JSON.stringify(s)));assert.equal(v.player.inventory.beans,3);assert.equal(transfer(v,'A01:pantry','beans',1),false);assert.equal(registerContainer(v,'A01:pantry',{beans:2}).beans,undefined);});
test('inventory capacity, consuming, crafting and wounds have real effects',()=>{const s=newGame([64,6,74]);s.player.hunger=20;s.player.thirst=10;assert.ok(consume(s,'water'));assert.ok(consume(s,'beans'));assert.equal(s.player.thirst,38);assert.equal(s.player.hunger,46);damage(s,30,40);assert.equal(s.player.health,70);assert.ok(consume(s,'bandage'));assert.equal(s.player.health,88);assert.equal(s.player.bleeding,10);registerContainer(s,'E01:tools',{cloth:2,scrap:100});assert.equal(transfer(s,'E01:tools','scrap',100),false);assert.ok(transfer(s,'E01:tools','cloth',2));assert.ok(craft(s,'bandage'));assert.equal(s.player.inventory.bandage,1);assert.ok(inventoryWeight(s.player.inventory)<=s.player.capacity);assert.equal(craft(s,'tool'),false);});
test('simulation enforces bounded stats and save validation',()=>{const s=newGame([64,6,74]);for(let i=0;i<30;i++)tickSurvival(s,1,{moving:true,sprinting:true});assert.equal(s.player.stamina,0);assert.ok(s.player.thirst<100);tickSurvival(s,1,{resting:true});assert.equal(s.player.stamina,13);assert.throws(()=>tickSurvival(s,NaN));assert.throws(()=>validateSave({...s,version:99}));assert.throws(()=>validateSave({...s,player:{...s.player,health:101}}));assert.notEqual(validateSave(s),s);});

test('host and actors share one bounded damage operation without importing the survival coordinator',async()=>{
 const {damage:actorDamage}=await import('../game/src/gameplay/player-vitals.mjs');
 const {readFile}=await import('node:fs/promises');
 assert.equal(damage,actorDamage);
 for(const file of ['infected-state.mjs','estuary-wildlife.mjs']){
  const source=await readFile(new URL('../game/src/gameplay/'+file,import.meta.url),'utf8');
  assert.match(source,/import \{damage\} from '\.\/player-vitals\.mjs'/);
  assert.doesNotMatch(source,/from '\.\/survival-state\.mjs'/);
 }
 const s=newGame([64,6,74]);actorDamage(s,150,150);assert.deepEqual([s.player.health,s.player.bleeding],[0,100]);
 const before=structuredClone(s);assert.throws(()=>actorDamage(s,1,-1),/Invalid damage/);assert.deepEqual(s,before);
});

test('a stationary sprint request does not apply sprint metabolism or fatigue',()=>{
 const idle=newGame([64,6,74]),held=structuredClone(idle),active=structuredClone(idle);
 idle.player.stamina=held.player.stamina=active.player.stamina=80;
 for(let i=0;i<60;i++){
  tickSurvival(idle,1/60);
  tickSurvival(held,1/60,{moving:false,sprinting:true});
  tickSurvival(active,1/60,{moving:true,sprinting:true});
 }
 assert.deepEqual(held,idle);
 assert.ok(active.player.thirst<idle.player.thirst);
 assert.ok(active.player.stamina<idle.player.stamina);
 assert.ok(active.player.fatigue>idle.player.fatigue);
});

test('deprivation applies one bounded drain, independently from bleeding and wall clock',()=>{
 const s=newGame([64,6,74]),p=s.player,t=s.world.time;
 Object.assign(p,{health:10,hunger:0,thirst:0,bleeding:30});
 tickSurvival(s,1);
 assert.ok(Math.abs(p.health-9.3)<1e-9);
 assert.equal(s.world.time,t+48);
 assert.equal(p.hunger,0);assert.equal(p.thirst,0);
 const snapshot=structuredClone(s);
 assert.throws(()=>tickSurvival(s,Infinity),/Invalid simulation step/);
 assert.deepEqual(s,snapshot);
 assert.deepEqual(validateSave(s),s);
 p.health=.1;tickSurvival(s,1);assert.equal(p.health,0);
 const dead=structuredClone(s);tickSurvival(s,1);assert.deepEqual(s,dead);
});

test('rest cannot grant recovery while moving or swimming, and does not waive thirst cost',()=>{
 const seed=newGame([64,6,74]);seed.player.stamina=40;seed.player.fatigue=50;
 for(const activity of [{moving:true},{moving:true,sprinting:true},{moving:true,swimming:true},{swimming:true}]){
  const a=structuredClone(seed),b=structuredClone(seed);
  tickSurvival(a,1,activity);tickSurvival(b,1,{...activity,resting:true});
  assert.deepEqual(b,a);
 }
 const active=structuredClone(seed),rest=structuredClone(seed);
 tickSurvival(active,1);tickSurvival(rest,1,{resting:true});
 assert.equal(rest.player.thirst,active.player.thirst);
 assert.equal(rest.player.stamina,53);
 assert.equal(rest.player.fatigue,49.8);
});

test('one canonical bandage is consumed once, and the last usable unit cannot heal twice',()=>{
 const s=newGame([64,6,74]);damage(s,25,40);
 assert.equal(consume(s,'bandage'),true);
 assert.equal(s.player.health,93);assert.equal(s.player.bleeding,10);
 assert.equal(Object.hasOwn(s.player.inventory,'bandage'),false);
 const expected=validateSave(s);
 assert.equal(consume(s,'bandage'),false);
 assert.deepEqual(s,expected);
 const dead=newGame([64,6,74]);damage(dead,100,30);
 assert.equal(consume(dead,'bandage'),false);assert.equal(dead.player.inventory.bandage,1);
});
