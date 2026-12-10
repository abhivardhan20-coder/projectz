import test from 'node:test';import assert from 'node:assert/strict';
import {nearestFurnishingLoot,chooseInteraction,dispatchInteraction} from '../game/src/player/loot-interaction.mjs';
const fixture=(id,x,y=0,z=0,extra={})=>({id,loot:{beans:1},localPosition:[x,y,z],...extra});
const setup=(furnishings,group={},medical)=>{const calls={local:0,world:0};const site={id:'D01',group,furnishings,localToWorld(p){calls.world++;return [p[0]+20,p[1]+3,p[2]+30];},worldToLocal(p){calls.local++;return [p[0]-20,p[1]-3,p[2]-30];}};const world={stream:{activeBuildings:()=>[site]},medical};return {world,site,state:{world:{containers:{}}},calls,p:[20,3,30]};};
test('distant loot never invokes expensive access gates, and a rejected nearest fixture does not hide a valid alternative',()=>{
 const checked=[],owned=[];const f=setup([...Array.from({length:300},(_,i)=>fixture('far:'+i,10+i)),fixture('locked',.3),fixture('open',.8),fixture('farther',1.2)],{retail:{canLoot(id,p){checked.push(id);assert.deepEqual(p,[0,0,0]);return id!=='locked';}}},{owns(id){owned.push(id);return false;}});
 assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'open');assert.deepEqual(checked,['locked','open']);assert.deepEqual(owned,checked);assert.equal(f.calls.local,1);
});
test('nearest reach preserves multi-approach, saved empty, floor and strict boundary semantics',()=>{
 const f=setup([fixture('above',0,3),fixture('limit',1.25,0,0,{approach:[1.25,0,0]}),fixture('empty-new',.1,0,0,{loot:{}}),fixture('empty-saved',.4,0,0,{loot:{}}),fixture('multi',3,0,0,{approach:[3,0,0],approaches:[[3,0,0],[.2,0,0]]}),fixture('tie',.2)]);
 f.state.world.containers['empty-saved']={};assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'multi');f.site.furnishings=f.site.furnishings.filter(x=>!['multi','tie'].includes(x.id));assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'empty-saved');delete f.state.world.containers['empty-saved'];assert.equal(nearestFurnishingLoot(f.world,f.state,f.p),undefined);
});
test('medical access and dumpster lid rules are preserved',()=>{
 let progress=.2,medicalAllowed=false;const f=setup([fixture('medical',.1),fixture('E01:DUMPSTER_LOOT',.2),fixture('pantry',.9)],{utilityControls:[{id:'waste:DUMPSTER_01',read:()=>({progress})}]},{owns:id=>id==='medical',canSearch:()=>medicalAllowed});
 assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'pantry');progress=.55;assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'E01:DUMPSTER_LOOT');medicalAllowed=true;assert.equal(nearestFurnishingLoot(f.world,f.state,f.p).id,'medical');
});
test('optimized candidate selection agrees with exhaustive distance-first reference across generated scenes',()=>{
 let seed=3811;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let trial=0;trial<100;trial++){
  const rows=Array.from({length:120},(_,i)=>{const x=rand()*12-6,y=rand()*3-1,z=rand()*12-6;return fixture('stock:'+i,x,y,z,i%2?{approach:[x,y,z],approaches:[[x,y,z],[x+.7,y,z]]}:{});});
  const f=setup(rows,{retail:{canLoot:id=>Number(id.split(':')[1])%3!==0}});let expected;
  for(const row of rows){if(!f.site.group.retail.canLoot(row.id))continue;for(const q of row.approaches??[row.approach??row.localPosition]){const w=f.site.localToWorld(q),d=Math.hypot(f.p[0]-w[0],f.p[1]-w[1],f.p[2]-w[2]);if(d<(row.approach?1.25:1.8)&&(!expected||d<expected.distance))expected={id:row.id,distance:d,label:row.id.split(':').at(-1),type:'container'};}}
  assert.deepEqual(nearestFurnishingLoot(f.world,f.state,f.p),expected);
 }
});
test('equipment priority, ties and freshly resolved input cannot execute a departed action',()=>{
 const loot={id:'stock',type:'container',distance:.5},door={id:'door',distance:1,toggle:()=>true};assert.equal(chooseInteraction(door,loot),loot);assert.equal(chooseInteraction({...door,distance:.5},loot).id,'door');assert.equal(chooseInteraction({...door,kind:'equipment'},loot).id,'door');assert.equal(chooseInteraction(null,null),null);
 let active=loot,opened=[],toggled=0;const resolve=()=>active;const old=resolve();active=null;assert.equal(dispatchInteraction(resolve,id=>opened.push(id)),false);assert.deepEqual(opened,[]);active={...door,type:'door',toggle:()=>++toggled};assert.equal(dispatchInteraction(resolve,id=>opened.push(id)),1);assert.equal(old.id,'stock');active=loot;assert.equal(dispatchInteraction(resolve,id=>opened.push(id)),true);assert.deepEqual(opened,['stock']);
});
