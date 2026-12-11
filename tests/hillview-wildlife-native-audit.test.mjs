import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../game/src/vendor/three.mjs';
import {createNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
import {createFarm} from '../game/src/world/district-extensions.mjs';
import {HEN_IDS,HEN_MODES,HEN_ACTIONS,HEN_GROUND,ensureHens,stepHens,inHenRun,henJumpHeight} from '../game/src/gameplay/hen-state.mjs';
import {henStand,chooseHenLOD} from '../game/src/world/hen-r08-world.mjs';
import {newGame,validateSave,transfer} from '../game/src/gameplay/survival-state.mjs';
import {build,pose,B,CLIPS,createThreeClips} from '../game/src/assets/animals/crocodile.mjs';
import {build as gameBuild,pose as gamePose,CLIPS as gameClips} from '../game/src/assets/animals/crocodile-game.mjs';
import {habitats,isHabitat,ensureCrocodile,advanceCrocodile,crocodileWater,crocodileSupport,canTraverseCrocodile} from '../game/src/gameplay/estuary-wildlife.mjs';
import {createEstuaryWildlife,chooseCrocodileLOD} from '../game/src/world/estuary-wildlife-view.mjs';
import {createWaterSystem} from '../game/src/systems/water/water-system.mjs';
import {shorelineAt} from '../game/src/world/civil-mesh.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),root=new URL('../public/assets/native/',import.meta.url);
const registry=JSON.parse(fs.readFileSync(new URL('../game/data/public-native-registry.json',import.meta.url),'utf8'));
function template(id){const m=JSON.parse(fs.readFileSync(new URL(id+'.json',root),'utf8'));return createNativeTemplate(m,fs.readFileSync(new URL(m.geometryBuffer,root)),{images:m.images.map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1))});}
function meshOf(root){let m;root.traverse(o=>{if(o.isSkinnedMesh)m=o;});return m;}
const expected=[
 ['0bc7a805d7afec528652c52a5ae0b37365807efe9c3e74c8b480c293a0d2f9d3','e34fcff3e64f74d3018e723bb9385f9d8a79d50d466c7d299b2ed6efdd05941d',17838,28474],
 ['59c2beafe373542ce4dd6213cd0a36d52a9a97984db7c43a040bd01fcfc5efb2','fc04dac2d00d31eecc12c99f9ee7c01346f45a2de176572df7fb274bd0c9c00a',7783,11904],
 ['5732173bdfc595a9e5700533331086a80123effa65609b15aceda2c70db4456b','730600631acc52f6316753a4f8aa3af5c8f3101d1dc40296ab7a8793db649dd4',3368,5884]
];
test('native chicken buffers, images, skin, all nine clip tracks and multi-frame LOD pose parity',()=>{
 const templates=[],instances=[],frames=[0,.21,.47,.79,1];
 try{
  for(let i=0;i<3;i++){
   const id='CHICKEN_R08_LOD'+i,t=template(id);templates.push(t);const m=t.meta,raw=fs.readFileSync(new URL(m.geometryBuffer,root));if(expected[i][0])assert.equal(m.sourceSHA256,expected[i][0]);if(expected[i][1])assert.equal(m.geometryBuffer,expected[i][1]+'.bin');assert.equal(sha(raw)+'.bin',m.geometryBuffer);
   for(const im of m.images)assert.equal(sha(fs.readFileSync(new URL(im.file,root))),im.file.split('.')[0]);
   const x=t.instantiate();instances.push(x);const mesh=meshOf(x.root);assert.equal(mesh.geometry.attributes.position.count,expected[i][2]);assert.equal(mesh.geometry.index.count/3,expected[i][3]);assert.equal(mesh.skeleton.bones.length,15);assert.equal(x.clips.length,9);assert.ok(x.root.getObjectByName('Hen_Body'));
   for(const a of x.clips){assert.ok(a.tracks.every(t=>t.times.every(Number.isFinite)&&t.values.every(Number.isFinite)));assert.ok(a.duration>0);}
  }
  for(const clip of instances[0].clips){
   for(const f of frames){let first;
    for(const inst of instances){const m=new T.AnimationMixer(inst.root),c=inst.clips.find(a=>a.name===clip.name);m.clipAction(c).setLoop(T.LoopOnce,1).play();m.setTime(Math.min(c.duration-.00001,c.duration*f));inst.root.updateMatrixWorld(true);
     const actual=meshOf(inst.root).skeleton.bones.flatMap(b=>b.matrixWorld.elements);
     if(!first)first=actual;else assert.ok(actual.every((n,i)=>Math.abs(n-first[i])<2e-5),clip.name+': '+f);
     m.stopAllAction();m.uncacheRoot(inst.root);}
   }
  }
 }finally{instances.forEach(v=>v.dispose());templates.forEach(v=>assert.ok(v.dispose()));}
});
test('five actual G01 hens use unique rigs, bounded flock movement, source socket eggs, LOD and save/stream lifetime',async()=>{
 const reset=installCanvasDouble(),lib=createNativeLibrary(registry,{load:async url=>template(url.split('/').at(-1).replace('.json',''))});
 let farm;
 try{
  farm=await createFarm(lib);const flock=farm.group.hens,p=farm.localToWorld([0,HEN_GROUND,-4]),s=newGame(p);ensureHens(s);
  assert.equal(flock.actors.length,5);assert.equal(new Set(flock.actors.map(v=>v.mesh.skeleton)).size,5);
  const camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.fromArray(farm.localToWorld([0,1,-2]));
  for(let i=0;i<1200;i++){flock.step(s,.1);s.world.time+=4.8;if(i%4===0)flock.render(camera,700,.4);
   for(const id of HEN_IDS){const a=s.world.actors[id];assert.ok(inHenRun(a.x,a.z));assert.ok(henStand(farm,a.x,a.z,a.mode==='jump'?henJumpHeight(a.phase):0));}
  }
  assert.ok(Object.values(s.world.henEvents).some(e=>e.kind==='egg'));assert.deepEqual(validateSave(s),s);
  const egg=Object.values(s.world.henEvents).find(e=>e.kind==='egg');assert.ok(egg.start[1]>egg.end[1]);assert.equal(s.world.containers[egg.id].egg,1);assert.ok(transfer(s,egg.id,'egg',1));assert.equal(transfer(s,egg.id,'egg',1),false);assert.equal(transfer(s,egg.id,'egg',1,'put'),false);
  const old=flock.actors.map(v=>v.mesh.skeleton),ids=HEN_IDS.map(id=>s.world.actors[id].sequence);
  camera.position.fromArray(farm.localToWorld([0,2,35]));flock.render(camera,700,.5);assert.ok(flock.actors.every(v=>v.lod===2));
  camera.position.fromArray(farm.localToWorld([s.world.actors[HEN_IDS[0]].x,.7,s.world.actors[HEN_IDS[0]].z+.5]));flock.render(camera,700,.5);assert.equal(flock.actors[0].lod,0);assert.deepEqual(flock.actors.map(v=>v.mesh.skeleton),old);
  const save=validateSave(s);farm.dispose();farm=await createFarm(lib);farm.group.hens.step(save,.001);assert.deepEqual(HEN_IDS.map(id=>save.world.actors[id].sequence),ids);assert.equal(save.world.containers[egg.id].egg,undefined);
 }finally{farm?.dispose();assert.equal(await lib.close(),0);reset();}
});
test('one-shot release survives a save between release and finish; no replay eggs, no out-of-habitat teleport',()=>{
 let s=newGame([40,0,40]);ensureHens(s);let a=s.world.actors[HEN_IDS[0]];a.mode='lay';a.phase=3.4;a.remaining=2;a.nextEggAt=86400;
 const sample=(_id,a,m)=>({start:[a.x,.19,a.z],end:[a.x,HEN_GROUND+m.groundOffset,a.z]});
 stepHens(s,.1,{sample});const e=s.world.henEvents[HEN_IDS[0]+':egg'];assert.ok(e);assert.equal(s.world.containers[e.id].egg,1);
 s=validateSave(s);for(let i=0;i<80;i++)stepHens(s,.1,{sample});assert.equal(s.world.henEvents[HEN_IDS[0]+':egg'].id,e.id);
 assert.ok(transfer(s,e.id,'egg',1));assert.equal(s.world.containers[e.id].egg,undefined);s=validateSave(s);
 a=s.world.actors[HEN_IDS[0]];a.mode='defecate';a.phase=1;stepHens(s,.1,{sample});assert.ok(s.world.henEvents[HEN_IDS[0]+':droppings']);assert.deepEqual(validateSave(s),s);
 a.x=9;assert.throws(()=>validateSave(s),/hen state/);
});
test('crocodile exact source arrays and analytic poses for all 3 LODs and 15 clips',()=>{
 assert.equal(B.length,26);assert.equal(CLIPS.length,15);assert.deepEqual(CLIPS,gameClips);
 for(let i=0;i<3;i++){const a=build(i),b=gameBuild(i);for(const k of Object.keys(a))assert.deepEqual(a[k],b[k],k);assert.ok(a.weights.every(Number.isFinite));for(let j=0;j<a.weights.length;j+=4)assert.ok(Math.abs(a.weights.slice(j,j+4).reduce((s,x)=>s+x,0)-1)<1e-6);}
 const clips=createThreeClips(T);assert.equal(clips.length,15);
 for(let i=0;i<15;i++){assert.equal(clips[i].name,CLIPS[i][0]);assert.ok(Math.abs(clips[i].duration-CLIPS[i][1])<1e-6);assert.equal(clips[i].tracks.length,52);
  for(const t of [0,.17,.39,.71,1].map(n=>n*CLIPS[i][1]))assert.deepEqual(pose(i,t),gamePose(i,t));
 }
});
test('estuary footprint and support across real bank/water, retained state and one-rig LOD changes',()=>{
 const water=createWaterSystem(),root=new T.Group(),h=habitats[1],s=newGame([250,1,h.z]),v=createEstuaryWildlife({parent:root,atlasWorker:false}),camera=new T.PerspectiveCamera(60,1,.1,100);
 try{
  for(const h of habitats){const shore=shorelineAt(h.z),bank=crocodileWater(shore-2,h.z,water),deep=crocodileWater(shore+12,h.z,water);assert.equal(bank.swim,0);assert.equal(deep.swim,1);assert.ok(Math.abs(deep.y+.28)<.001);assert.ok(canTraverseCrocodile(shore-2,h.z,Math.PI/2,h,water));assert.equal(canTraverseCrocodile(250,h.z,0,h,water),false);}
  v.step(.1,s,water);camera.position.set(250,1,h.z);v.render(s,water,camera);const m=root.children[0].children[0],sk=m.skeleton,g=m.geometry;
  camera.position.set(ensureCrocodile(s,h).x-3,1,h.z);v.render(s,water,camera);assert.equal(v.stats().lods[0],1);assert.equal(m.skeleton,sk);assert.notEqual(m.geometry,g);assert.equal(m.material.map.colorSpace,T.SRGBColorSpace);assert.equal(m.material.bumpMap.colorSpace,T.NoColorSpace);
  s.player.position=[250,1,h.z];for(let i=0;i<2400;i++){advanceCrocodile(s,h,water,.1);const a=ensureCrocodile(s,h),q=crocodileSupport(a,water);assert.ok(isHabitat(a.x,a.z,h));assert.ok(Number.isFinite(q.y+q.pitch));assert.ok(q.y>=crocodileWater(a.x,a.z,water).ground-1e-8);}
  const saved=validateSave(s);assert.deepEqual(saved.world.actors,s.world.actors);s.player.position=[70,6,70];v.step(.1,s,water);assert.equal(v.stats().active,0);assert.deepEqual(validateSave(s).world.actors,saved.world.actors);
  s.world.actors[h.id].x=200;assert.throws(()=>validateSave(s),/estuary actor/);
 }finally{v.close();water.dispose();}assert.equal(root.children.length,0);
});

test('an existing estuary visual cannot mint a missing saved actor by rendering or inspection',()=>{
 const water=createWaterSystem(),root=new T.Group(),h=habitats[1],s=newGame([250,1,h.z]),v=createEstuaryWildlife({parent:root,atlasWorker:false});
 try{
  v.step(.1,s,water);assert.ok(s.world.actors[h.id]);assert.equal(v.stats().actors.length,1);
  const visual=root.children[0].children[0];delete s.world.actors[h.id];
  v.render(s,water);assert.equal(visual.visible,false);assert.deepEqual(v.markers(),[]);
  assert.equal(Object.hasOwn(s.world.actors,h.id),false);
 }finally{v.close();water.dispose();}
});

test('R08 seeded flock resumes a deterministic bounded movement replay from a valid snapshot',()=>{
 const s=newGame([64,6,74]);ensureHens(s);
 const run=(state,start,stop)=>{for(let i=start;i<stop;i++){
  state.world.time+=4.8;
  const player=i%24<9?[-4.8,HEN_GROUND,-3.3]:[25,HEN_GROUND,40];
  stepHens(state,.1,{player,canStand:(x,z)=>!(Math.abs(x)<.2&&Math.abs(z)<.6)});
  for(const id of HEN_IDS){const h=state.world.actors[id];assert.ok(inHenRun(h.x,h.z));}
 }};
 run(s,0,155);
 const restored=validateSave(s);
 run(s,155,520);run(restored,155,520);
 assert.deepEqual(restored.world,s.world);
 assert.equal(Object.keys(s.world.actors).length,HEN_IDS.length);
 assert.ok(new Set(HEN_IDS.map(id=>s.world.actors[id].seed)).size>1);
});
