import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../game/src/vendor/three.mjs';
import {deriveCrocodile} from '../tools/extraction/derive-crocodile-game.mjs';
import {build as originalBuild,pose as originalPose,B as originalBones} from '../game/src/assets/animals/crocodile.mjs';
import {build,pose,B,createThree} from '../game/src/assets/animals/crocodile-game.mjs';
import {habitats,ensureCrocodile,isHabitat,advanceCrocodile,validateCrocodile,crocodileHeight} from '../game/src/gameplay/estuary-wildlife.mjs';
import {createEstuaryWildlife} from '../game/src/world/estuary-wildlife-view.mjs';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {createWaterSystem} from '../game/src/systems/water/water-system.mjs';
import {shorelineAt} from '../game/src/world/civil-mesh.mjs';
import {contactPlan,localContactPlan,createGroundShading} from '../game/src/world/ground-shading.mjs';
test('gameplay derivative retains exact authored R04 geometry and pose with a 512px atlas',()=>{
 const original=fs.readFileSync(new URL('../game/src/assets/animals/crocodile.mjs',import.meta.url),'utf8'),game=fs.readFileSync(new URL('../game/src/assets/animals/crocodile-game.mjs',import.meta.url),'utf8');assert.equal(game,deriveCrocodile(original));assert.deepEqual(B,originalBones);
 for(const lod of [0,1,2]){const a=build(lod),b=originalBuild(lod);for(const k of ['positions','indices','joints','weights','uv'])assert.deepEqual(a[k],b[k],k);}
 assert.deepEqual(pose(12,.8),originalPose(12,.8));const a=createThree(T,{lod:2});try{assert.ok(a.mesh.isSkinnedMesh);assert.equal(a.mesh.material.map.image.width,512);assert.ok(a.stats.triangles>1000);assert.ok(a.stats.bones>=20);console.log('Native R04 gameplay geometry',a.stats);}finally{a.dispose();}
});
test('estuary wildlife is persistent, warns before biting and cannot attack a player outside the habitat',()=>{
 const h=habitats[1],water=createWaterSystem(),s=newGame([shorelineAt(h.z)+5,0,h.z]),a=ensureCrocodile(s,h);s.player.position=[a.x+1.9,crocodileHeight(a,water),a.z];a.heading=0;
 advanceCrocodile(s,h,water,1/30);assert.equal(a.mode,'alert');assert.equal(s.player.health,100);
 for(let i=0;i<42;i++)advanceCrocodile(s,h,water,1/30);
 assert.ok(['approach','bite'].includes(a.mode));assert.equal(s.player.health,100);
 for(let i=0;i<90;i++)advanceCrocodile(s,h,water,1/30);
 assert.equal(s.player.health,82);assert.equal(s.player.bleeding,14);assert.ok(validateCrocodile(a,h));assert.ok(isHabitat(a.x,a.z,h));assert.deepEqual(ensureCrocodile(validateSave(s),h),a);
 const health=s.player.health;s.player.position=[250,1,h.z];for(let i=0;i<600;i++)advanceCrocodile(s,h,water,1/30);assert.equal(s.player.health,health);assert.ok(isHabitat(a.x,a.z,h));water.dispose();
});
test('native R04 instances stream locally, share geometry and have independent skeletons',()=>{
 const root=new T.Group(),water=createWaterSystem(),h=habitats[0],s=newGame([250,1,h.z]),errors=[],v=createEstuaryWildlife({parent:root,onError:(...e)=>errors.push(e)});
 try{v.step(1/30,s,water);v.render(s,water);assert.deepEqual(errors,[]);assert.equal(v.stats().active,1);assert.equal(v.stats().atlas,512);const m=root.children[0].children[0];assert.ok(m.isSkinnedMesh);assert.ok(m.skeleton.bones.every(b=>b.position.toArray().every(Number.isFinite)));s.player.position=[70,6,70];v.step(1/30,s,water);assert.equal(v.stats().active,0);assert.ok(s.world.actors[h.id]);s.player.position=[250,1,h.z];v.step(1/30,s,water);assert.equal(v.stats().active,1);const next=root.children[0].children[0];assert.equal(next.geometry,m.geometry);assert.notEqual(next.skeleton,m.skeleton);}finally{v.close();water.dispose();}assert.equal(root.children.length,0);
});
test('contact shadow geometry is bounded to nearby terrain in normal modes',()=>{
 const trees=Array.from({length:100},(_,i)=>({x:15+Math.floor(i/10)*30,z:15+(i%10)*30,pad:3,radius:.2})),all=contactPlan([],trees),near=localContactPlan(all,[15,5,15],'auto'),high=localContactPlan(all,[15,5,15],'high');
 assert.ok(near.length>0&&near.length<all.length/3);assert.ok(high.length>near.length);const root=new T.Group(),v=createGroundShading(root);v.update([],trees,1,[15,5,15],'auto');assert.ok(v.stats().patches<all.length/3);v.update([],trees,1,[285,1,285],'auto');assert.ok(v.stats().patches<all.length/3);v.dispose();
});

test('estuary simulation rejects a malformed existing actor rather than replacing it',()=>{
 const s=newGame([250,6,150]),h=habitats[1],a=ensureCrocodile(s,h);
 assert.equal(ensureCrocodile(s,h),a);
 a.x=200;
 const bad=structuredClone(s);
 assert.throws(()=>ensureCrocodile(s,h),/Invalid estuary actor/);
 assert.deepEqual(s,bad);
});

test('a real patrol leaves local waves in calm water after its initial rest',()=>{
 const s=newGame([266,1,habitats[1].z]),water=createWaterSystem(),control=createWaterSystem();
 const v=createEstuaryWildlife({atlasWorker:false}),accepted=[];
 const live={...water,impulse(x,z,opts){
  const ok=water.impulse(x,z,opts);
  if(ok)accepted.push([x,z]);
  return ok;
 }};
 const frame={position:s.player.position,velocity:[0,0,0],weather:{rain:0,wind:[0,0]}};
 let peak=0;
 try{
  for(let i=0;i<450;i++){
   v.step(1/30,s,live);
   water.tick(1/30,frame);
   control.tick(1/30,frame);
   if(i===84){
    assert.equal(v.markers()[0].mode,'rest');
    assert.equal(accepted.length,0);
   }
   if(accepted.length){
    const [x,z]=accepted.at(-1);
    peak=Math.max(peak,Math.abs(water.sample(x,z).surface-control.sample(x,z).surface));
   }
  }
  assert.equal(v.markers()[0].mode,'patrol');
  assert.ok(accepted.length>1);
  assert.ok(peak>1e-6);
  assert.equal(control.diagnostics().waveFields,0);
  console.log('R04 accepted wake impulses and peak local displacement (m)',accepted.length,peak);
 }finally{v.close();water.dispose();control.dispose();}
});
