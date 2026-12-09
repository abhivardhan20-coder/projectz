import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {createPhysicsCore,runBatchExperiment} from '../game/src/systems/water/donor-v100.mjs';
import {createWaterSystem,createFloodDomain,advanceBuoyantObject} from '../game/src/systems/water/water-system.mjs';

test('actual V100 wave solver propagates, damps and resets at both grid resolutions',()=>{
 for(const resolution of [64,96]){
  const v=createPhysicsCore().createLocalWaveField({resolution,parameters:{amp:0,damping:1.35}});
  assert.equal(v.sample(.91,0).height,0);
  v.impulse({x:0,z:0,radius:.55,strength:.8});v.advance(15);
  assert.ok(v.sample(.91,0).height>.01);
  const peak=v.diagnostics().peak;
  assert.ok(peak>0&&v.diagnostics().courant<=.64);
  v.advance(215);
  assert.ok(v.diagnostics().peak<peak*.25);
  assert.ok(Number.isFinite(v.sample(.91,0).velocity));
  v.reset();assert.equal(v.sample(.91,0).velocity,0);
 }
});

test('V100 hydraulic batch keeps a nonnegative flood and reconciles infiltration, drains, and sediment',()=>{
 const r=runBatchExperiment({kind:'hydraulic',steps:30,seconds:.1,
  options:{mode:'flood'},configuration:{rain:35,drain:true,infiltration:3},
  injections:[{type:'water',x:0,z:-9,amount:.75},{type:'sediment',x:0,z:-9,amount:.02}],includeSnapshot:true});
 assert.ok(Math.abs(r.metrics.balance)<1e-7);
 assert.ok(r.metrics.infiltrated>0);
 assert.ok(r.metrics.outflow>0);
 assert.ok(Math.abs(r.metrics.sediment.balance)<1e-7);
 assert.ok(r.snapshot.fields.depth.every(d=>Number.isFinite(d)&&d>=0));
});

test('Hillview water matches the authored estuary bed, reports no current on dry banks, and saves mean configuration',()=>{
 const w=createWaterSystem();
 const dry=w.sample(265,75),shallow=w.sample(280,75),deep=w.sample(294,75);
 assert.equal(dry.wet,false);assert.deepEqual(dry.flow,[0,0]);assert.equal(dry.depth,0);
 assert.equal(w.impulse(265,75),false);assert.equal(w.diagnostics().waveFields,0);
 assert.equal(shallow.ground,heightAt(280,75));assert.ok(shallow.depth>.2&&shallow.depth<1);
 assert.ok(deep.depth>2.5);assert.equal(deep.depth,deep.meanSurface-deep.ground);
 w.configure({level:-.12,current:.3,direction:90});
 const restored=createWaterSystem({state:JSON.parse(JSON.stringify(w.serialize()))});
 assert.equal(restored.sample(294,75).meanSurface,-.12);
 assert.ok(Math.abs(restored.sample(294,75).flow[0]-.3)<1e-10);
 assert.throws(()=>w.configure({level:99}),/Invalid/);
 assert.throws(()=>w.sample(NaN,75),/Invalid/);
 w.dispose();restored.dispose();
});

test('nearby wave state remains deterministic at different host frame cadences and quality presets',()=>{
 const a=createWaterSystem({quality:'low'}),b=createWaterSystem({quality:'ultra'});
 for(const w of [a,b])assert.equal(w.impulse(289,84,{strength:.72}),true);
 const actor={position:[290,-1,89],velocity:[0,0,1.1],weather:{rain:.6,windSpeed:4}};
 for(let i=0;i<60;i++)a.tick(1/60,actor);
 for(let i=0;i<30;i++)b.tick(1/30,actor);
 assert.deepEqual(a.sample(289,84),b.sample(289,84));
 assert.ok(a.sample(289,84).foam>0);assert.ok(a.diagnostics().waveFields<=3);
 assert.equal(a.sample(289,84).depth,a.sample(289,84).meanSurface-heightAt(289,84));
 a.tick(1/30,{position:[65,4,220]});assert.equal(a.diagnostics().waveFields,0);
 a.dispose();b.dispose();
});

test('estuary mesh and pooled spray initialize only near water and dispose without a second renderer',()=>{
 const root=new T.Group(),w=createWaterSystem({parent:root});
 w.tick(1/30,{position:[60,3,75]});
 const container=root.getObjectByName('Hillview water surfaces');assert.equal(container.children.length,0);
 w.tick(1/30,{position:[282,-.3,75],velocity:[1,0,0]});
 const first=container.children[0];assert.ok(first?.isMesh);
 assert.ok(root.getObjectByName('Estuary splash pool')?.isPoints);
 let disposed=0;first.geometry.addEventListener('dispose',()=>disposed++);
 w.tick(1/30,{position:[60,3,75]});
 assert.equal(container.children.length,0);assert.equal(disposed,1);
 w.dispose();w.dispose();assert.equal(root.children.length,0);
});

test('opt-in Hillview flood zones preserve mass, exclude foundations and serialize meaningful standing water',()=>{
 const options={id:'fixture',center:[50,50],terrain:(_x,z)=>.01*(z-50),foundation:(x,z)=>x>51&&x<54&&z>=48&&z<=52,
  pervious:(x,z)=>x>49&&z>51,drains:[[50,49]],drainRate:.11,infiltration:15};
 const a=createFloodDomain(options);assert.equal(a.inject(52,50,.3),false);
 assert.equal(a.inject(50,49,.5),true);
 a.injectSediment(50,49,.018);
 for(let i=0;i<50;i++)a.step(.1,55);
 const stats=a.metrics();assert.ok(Math.abs(stats.balance)<1e-7);
 assert.ok(stats.outflow>0&&stats.infiltrated>0&&stats.volume>0);
 assert.equal(a.sample(52,50),null);
 const b=createFloodDomain(options);b.restore(JSON.parse(JSON.stringify(a.serialize())));
 assert.deepEqual(b.serialize(),a.serialize());
 assert.ok(Math.abs(stats.sediment.balance)<1e-7);
});

test('registered buoyancy adapter moves light and heavy objects differently without a rigid-body engine',()=>{
 const fluid=()=>({wet:true,ground:-2.8,surface:0,flow:[0,.13],verticalVelocity:0});
 const common={shape:'box',size:[.8,.4,.5],volume:.16,position:[280,0,70],velocity:[0,0,0]};
 const light=advanceBuoyantObject({...common,mass:40},fluid,1/30);
 const heavy=advanceBuoyantObject({...common,mass:200},fluid,1/30);
 assert.ok(light.velocity[1]>0&&heavy.velocity[1]<0);
 assert.ok(light.velocity[2]>0&&light.buoyancy>0);
});
