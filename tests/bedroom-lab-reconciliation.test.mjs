import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import * as Lab from '../game/src/assets/interiors/bedroom/bedroom-lab/index.mjs';
import * as R2 from '../game/src/assets/interiors/bedroom/bedroom-realistic-r02/index.mjs';
import {models as foundryModels} from '../game/src/assets/interiors/bedroom/bedroom-foundry-r02/index.mjs';
import {bedroomVisualPackForSiteIndex,fitVisual} from '../game/src/world/interior-detail.mjs';
import {newGame,registerContainer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
test('all historical IDs are separate catalog entries; equivalent R2 descriptors preserve logical state without remapping host storage',()=>{
 assert.equal(Lab.models.length,72);assert.equal(new Set(Lab.models.map(a=>a.id)).size,72);
 assert.deepEqual(Lab.models.map(a=>a.id),R2.models.map(a=>a.id));assert.deepEqual(Lab.models.map(a=>a.id),foundryModels.map(a=>a.id));
 for(const a of Lab.models){const l=Lab.describeAsset(a.id),r=R2.describeAsset(a.id);
  for(const k of ['size','motions','storage','colliderDescriptors','sockets'])assert.deepEqual(l[k],r[k],a.id+' '+k);
  const state=Lab.createState(l,'historical:'+a.id);for(const m of l.motions){state.opening[m.id]=.35;state.locked[m.id]=true;}for(const s of l.storage)state.storage[s.id]=[{item:'cloth',count:2}];state.occupant='survivor';const saved=Lab.serializeState(state);
  assert.deepEqual(R2.serializeState(R2.createState(r,state.instanceId,saved)),saved,a.id);
  const c=Lab.createState(l,'motion:'+a.id);for(const m of l.motions){const controller=Lab.createMotionController(l,c);assert.ok(controller.request(m.id,1));for(let i=0;i<4;i++)controller.tick(.25);assert.equal(c.opening[m.id],1);assert.equal(controller.activeCount,0);}
 }
 const host=newGame([64,.3,74]),id='A01:F0_RIGHT_FRONT:wardrobe';registerContainer(host,id,{cloth:2});host.world.containers[id].cloth=1;assert.deepEqual(registerContainer(host,id,{cloth:2}),{cloth:1});assert.deepEqual(validateSave(host).world.containers[id],{cloth:1});
});
test('historical templates are valid regression references and never selected by the live visual policy',()=>{
 for(const t of Lab.roomTemplates){assert.equal(Lab.validateRoom(Lab.describeRoom(t)).valid,true,t);assert.equal(R2.validateRoom(R2.describeRoom(t)).valid,true,t);}
 assert.equal(bedroomVisualPackForSiteIndex(0),'bedroom-foundry-r02');assert.equal(bedroomVisualPackForSiteIndex(1),'bedroom-realistic-r02');assert.equal(bedroomVisualPackForSiteIndex(2),'bedroom-realistic-r02');
 for(let i=-1;i<100;i++)assert.notEqual(bedroomVisualPackForSiteIndex(i),'bedroom-lab');
});
test('historical native geometry is finite and indexed at all 3 LODs, fit stays inside host collision envelope, and repeated leases retire',async()=>{
 const wave=createWaveLibrary(),lib=Lab.createBedroomLibrary(T);
 try{
  // Hold all base leases in one pool, avoiding repeated procedural texture rebuilds.
  const handles=Lab.models.map(a=>lib.create(a.id,{lod:2,instanceId:'qa:'+a.id}));
  try{for(const lod of [2,0,1])for(const h of handles){h.setLOD(lod);let triangles=0;h.group.traverse(o=>{if(o.isMesh){assert.ok(o.geometry instanceof T.BufferGeometry);const p=o.geometry.attributes.position;assert.ok(p.array.every(Number.isFinite));assert.ok(o.geometry.index.array.every(i=>i>=0&&i<p.count));triangles+=o.geometry.index.count/3;}});assert.ok(triangles>0);assert.ok(h.getColliders().every(c=>c.position.every(Number.isFinite)&&c.size.every(n=>n>0&&Number.isFinite(n))));}}
  finally{for(const h of handles)h.dispose();}
  assert.deepEqual(lib.stats(),{geometries:0,activeControllers:0,materials:0,textureSets:0,textures:0});
  for(let i=0;i<3;i++){const h=await wave.create('bedroom-lab','BR-06-01',{lod:2});try{const size=new T.Box3().setFromObject(h.group,true).getSize(new T.Vector3()).toArray();const c={center:[2,1,3],size:size.map(v=>v+.1)},fit=fitVisual(h.group,c);assert.ok(fit);const b=fit.bounds;assert.ok(b.min.x>=c.center[0]-c.size[0]/2-.002&&b.max.x<=c.center[0]+c.size[0]/2+.002);assert.ok(b.min.z>=c.center[2]-c.size[2]/2-.002&&b.max.z<=c.center[2]+c.size[2]/2+.002);}finally{h.dispose();h.dispose();}}
 }finally{await wave.close();}
});
