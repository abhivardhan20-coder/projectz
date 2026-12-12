import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../game/src/vendor/three.mjs';
import {extractAdventurer,sourcePath,sourceSHA256} from '../tools/conversion/extract-adventurer-r02.mjs';
import {createAdventurerTemplate,createAdventurerAnimation,chooseLocomotion} from '../game/src/assets/characters/adventurer-r02/index.mjs';
const raw=fs.readFileSync(new URL('../'+sourcePath,import.meta.url)),data=extractAdventurer(raw);
const hash=b=>createHash('sha256').update(b).digest('hex');
test('exact source and deterministic lossless PZ-native conversion',()=>{
 assert.equal(hash(raw),sourceSHA256);assert.equal(data.report.triangles,50792);assert.equal(data.report.vertices,27449);assert.equal(data.report.animationTracks,965);assert.equal(data.report.nativeBytes,2445356);
 assert.ok(data.report.maxWeightError<1e-5);assert.equal(data.report.maxJoint,60);
 const again=extractAdventurer(raw);assert.deepEqual(again.meta,data.meta);assert.ok(again.packed.equals(data.packed));assert.notEqual(data.packed.toString('ascii',0,4),'glTF');
 assert.equal(data.meta.skins[0].inverseBindMatrices,data.meta.skins[3].inverseBindMatrices);assert.notEqual(data.meta.skins[0].inverseBindMatrices,data.meta.skins[4].inverseBindMatrices);
});
function verifyPose(instance){
 instance.root.updateMatrixWorld(true);const direct=new T.Vector3(),actual=new T.Vector3(),v=new T.Vector3(),tmp=new T.Vector3(),m=new T.Matrix4(),total=new T.Box3();let tris=0;
 instance.root.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const g=o.geometry,p=g.attributes.position,j=g.attributes.skinIndex,w=g.attributes.skinWeight;
  tris+=(g.index?.count??p.count)/3;
  assert.ok(o.bindMatrix.equals(new T.Matrix4()),'Source mesh bind must be identity');
  for(let k=0;k<p.count;k+=Math.max(1,Math.floor(p.count/23))){
   v.fromBufferAttribute(p,k);direct.set(0,0,0);
   for(let c=0;c<4;c++){const joint=j.getComponent(k,c),weight=w.getComponent(k,c);m.multiplyMatrices(o.skeleton.bones[joint].matrixWorld,o.skeleton.boneInverses[joint]);tmp.copy(v).applyMatrix4(m);direct.addScaledVector(tmp,weight);}
   o.getVertexPosition(k,actual);actual.applyMatrix4(o.matrixWorld);
   assert.ok(actual.distanceTo(direct)<2e-5,'Skinning matrix convention differs');
   assert.ok(actual.toArray().every(Number.isFinite));total.expandByPoint(actual);
  }
 });
 assert.equal(tris,50792);assert.ok(total.getSize(new T.Vector3()).length()<4,'Exploded geometry');return total;
}
test('native rig and every original clip preserve finite source skinning and independent bone ownership',()=>{
 const t=createAdventurerTemplate(data.meta,data.packed),a=t.instantiate(),b=t.instantiate();
 try{
  assert.notEqual(a.skeletons[0],b.skeletons[0]);assert.notEqual(a.bones.get('Hips'),b.bones.get('Hips'));assert.equal(a.bones.size,62);assert.equal(a.sockets.size,8);assert.equal(a.byName.size,24);assert.equal(a.stats().backpack,false);
  const rest=verifyPose(a);assert.ok(rest.min.y>-.15&&rest.max.y>1.5&&rest.max.y<2.1);
  const mixer=new T.AnimationMixer(a.root);
  try{for(const clip of a.clips){
   const action=mixer.clipAction(clip);action.reset().setLoop(T.LoopOnce,1).play();
   for(const f of [0,.25,.5,.75,.999]){action.time=clip.duration*f;mixer.update(0);verifyPose(a);}
   action.stop();
  }}finally{mixer.stopAllAction();mixer.uncacheRoot(a.root);}
  a.setBackpackVisible(true);assert.equal(a.stats().backpack,true);a.setFirstPerson(true);assert.equal(a.stats().backpack,false);assert.equal(a.parts.get('Adventurer_Head').visible,false);assert.equal(a.parts.get('Adventurer_Body').visible,false);assert.equal(a.parts.get('Adventurer_Feet').visible,true);assert.equal(b.stats().firstPerson,false);assert.equal(t.dispose(),false);
 }finally{a.dispose();b.dispose();assert.equal(t.dispose(),true);}
});
test('authored material shader retained and cache variants include the source part scale',()=>{
 const t=createAdventurerTemplate(data.meta,data.packed),a=t.instantiate();let enhanced=0;
 try{a.root.traverse(o=>{if(!o.isSkinnedMesh||!o.material.customProgramCacheKey().startsWith('pz-adventurer-r02-'))return;enhanced++;const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};o.material.onBeforeCompile(shader);assert.ok([100,26.076885].includes(shader.uniforms.pzScale.value));assert.match(shader.vertexShader,/pzP = position \* pzScale/);assert.match(shader.fragmentShader,/pzNoise/);assert.match(shader.fragmentShader,/pzGrad/);});assert.ok(enhanced>0);}finally{a.dispose();t.dispose();}
});
test('presentation animation state machine prioritizes damage and death without moving the simulation',()=>{
 const t=createAdventurerTemplate(data.meta,data.packed),a=t.instantiate({firstPerson:true}),c=createAdventurerAnimation(a);
 try{assert.equal(chooseLocomotion({speed:4.8,sprinting:true,side:-1}).name,'Run_Left');c.update(.1,{speed:2.6,forward:1});assert.equal(c.stats().clip,'Walk');assert.equal(c.trigger('Punch_Right'),true);assert.equal(c.trigger('HitRecieve'),true);assert.equal(c.trigger('Interact'),false);assert.equal(c.trigger('Death'),true);assert.equal(c.trigger('Punch_Left'),false);for(let i=0;i<20;i++)c.update(.1,{speed:4.8,sprinting:true});assert.equal(c.stats().clip,'Death');assert.equal(c.stats().dead,true);assert.deepEqual(a.root.position.toArray(),[0,0,0]);}finally{c.dispose();a.dispose();t.dispose();}
});
