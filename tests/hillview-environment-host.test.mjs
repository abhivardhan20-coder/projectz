import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createWaterLocomotion,waterMode} from '../game/src/player/water-locomotion.mjs';
import {weatherAt} from '../game/src/systems/environment/weather.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {newGame,validateSave,registerContainer,transfer} from '../game/src/gameplay/survival-state.mjs';
const z=75,dt=1/60;
const world={stream:{activeBuildings:()=>[],canEnterCell:()=>true}};
function water(){
 return {sample(x,z){
  const ground=heightAt(x,z),depth=x>270?Math.max(0,.04-ground):0;
  return {wet:depth>0,depth,ground,meanSurface:.04,flow:[0,0],verticalVelocity:0};
 }};
}
test('water locomotion crosses the authored estuary bank and returns to dry ground',()=>{
 const w=water(),controller=createWaterLocomotion(),modes=new Set();
 let p=[275,heightAt(275,z),z];
 for(let i=0;i<700;i++){const step=controller.advance(world,w,p,2.6*dt,0,dt);p=step.position;modes.add(step.mode);}
 assert.ok(p[0]>290);assert.ok(Math.abs(p[1]+1.04)<.02);
 assert.deepEqual([...modes],['dry','wade','swim']);
 for(let i=0;i<780;i++)p=controller.advance(world,w,p,-2.6*dt,0,dt).position;
 assert.ok(p[0]<277);assert.equal(controller.mode,'dry');assert.ok(Math.abs(p[1]-heightAt(p[0],z))<.001);
});
test('water mode uses hysteresis, and dry weather is deterministic and bounded',()=>{
 assert.equal(waterMode('swim',{wet:true,depth:1.15}),'swim');
 assert.equal(waterMode('wade',{wet:true,depth:1.15}),'wade');
 assert.equal(waterMode('wade',{wet:false,depth:1}),'dry');
 assert.deepEqual(weatherAt(28800),weatherAt(28800));
 assert.equal(weatherAt(28800,'clear').rain,0);
 assert.ok(weatherAt(28800,'storm').rain>.8);
 assert.ok(weatherAt(NaN).wind.every(Number.isFinite));
});
test('original saves and versioned optional environment data round-trip in one save format',()=>{
 const old=newGame([64.5,5,76]);assert.deepEqual(validateSave(old),old);
 old.world.environment={version:1,water:{version:1,bodies:{estuary:{meanSurface:.04}}}};
 assert.deepEqual(validateSave(old).world.environment,old.world.environment);
});
test('all five original laboratories and separate Bamboo R01, Woodland R03 and Grassland R01 archives match the original source checksums and stay outside runtime',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../authoring/environment-labs/manifest.json',import.meta.url)));
 assert.deepEqual(manifest.sources.map(x=>x.category).sort(),['bamboo','bamboo-r01','conifers','grassland','grassland-r01','water','woodland','woodland-r03']);
 for(const r of manifest.sources){
   const bytes=await readFile(new URL('../'+r.path,import.meta.url));
   assert.equal(r.sourceBytes,bytes.length);assert.equal(r.archiveBytes,bytes.length);
   assert.equal(r.referenceStillRemoved,false);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sourceSha256);
   assert.equal(r.archiveSha256,r.sourceSha256);
 }
});


test('one environmental snapshot retains deterministic storm, farm/estuary IDs and exhausted resource stock',async()=>{
 const {ensureHens,HEN_IDS}=await import('../game/src/gameplay/hen-state.mjs');
 const {ensureCrocodile,habitats}=await import('../game/src/gameplay/estuary-wildlife.mjs');
 const {createWaterSystem}=await import('../game/src/systems/water/water-system.mjs');
 const s=newGame([290,0,150]), water=createWaterSystem();
 try{
  s.world.time=86400+28800;
  ensureHens(s);ensureCrocodile(s,habitats[1]);
  registerContainer(s,'qa:environment-node',{wood:1});
  assert.ok(transfer(s,'qa:environment-node','wood',1));
  s.world.environment={version:1,water:water.serialize()};
  const restored=validateSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(weatherAt(s.world.time,'storm'),weatherAt(restored.world.time,'storm'));
  assert.deepEqual(restored.world.actors,s.world.actors);
  assert.equal(Object.keys(restored.world.actors).length,HEN_IDS.length+1);
  assert.deepEqual(registerContainer(restored,'qa:environment-node',{wood:9}),{});
  assert.equal(restored.player.inventory.wood,1);
  assert.deepEqual(restored.world.environment,s.world.environment);
 }finally{water.dispose();}
});
