import assert from 'node:assert/strict';
import test from 'node:test';
import {newGame,validateSave,registerContainer,transfer,carriedWeight} from '../game/src/gameplay/survival-state.mjs';
const ids=['water','wood','beans','cloth','scrap','bandage'];
const stores=['qa:pantry','qa:workbench','qa:shelf'];
const counts=s=>ids.map(id=>(s.player.inventory[id]??0)+stores.reduce((n,key)=>n+(s.world.containers[key][id]??0),0));
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor((seed/4294967296)*n);};}
test('deterministic valid and invalid container transfers conserve ownership throughout saves',()=>{
 for(const seed of [13,48,227,4096]){
  const rand=rng(seed);let s=newGame([64,6,74]);
  for(const id of stores)registerContainer(s,id,{water:11,wood:19,beans:3,cloth:5,scrap:22,bandage:6});
  const initial=counts(s);let pass=0,fail=0;
  for(let i=0;i<500;i++){
   const item=ids[rand(ids.length)],id=stores[rand(stores.length)],count=[0,1,2,3,12,-1,1.5,Infinity][rand(8)],direction=['take','put','invalid'][rand(3)];
   const before=structuredClone(s);
   if(transfer(s,id,item,count,direction)){
    pass++;
    const sign=direction==='take'?1:-1;
    assert.equal(s.player.inventory[item]??0,(before.player.inventory[item]??0)+sign*count);
    assert.equal(s.world.containers[id][item]??0,(before.world.containers[id][item]??0)-sign*count);
   }else{fail++;assert.deepEqual(s,before);}
   assert.deepEqual(counts(s),initial);
   assert.ok(carriedWeight(s)<=s.player.capacity+1e-8);
   if(i%27===0)s=validateSave(s);
  }
  assert.ok(pass>10&&fail>10);
 }
});

test('authored pantry contents are deterministic, but an initialized empty pantry never reseeds',async()=>{
 const {initialHomeStock}=await import('../game/src/gameplay/food-equipment-r03.mjs');
 const s=newGame([64,6,74]),key='qa:A01:pantry',base={beans:2};
 const source=initialHomeStock('A01','pantry',base);
 assert.deepEqual(source,{beans:2,tomatoes:1,tuna:1});
 assert.deepEqual(initialHomeStock('A01','pantry',{beans:2}),source);
 assert.deepEqual(base,{beans:2});
 registerContainer(s,key,source);
 for(const [item,n] of Object.entries(source))assert.ok(transfer(s,key,item,n));
 let saved=validateSave(s);
 for(let i=0;i<4;i++){assert.deepEqual(registerContainer(saved,key,source),{});saved=validateSave(saved);}
 assert.deepEqual(saved.world.containers[key],{});
});
