import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {CATALOG,createRawInstance,createUrbanDumpsterLibrary} from '../game/src/assets/infrastructure/dumpster.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createClinic} from '../game/src/world/district-extensions.mjs';
import {createServiceWaste} from '../game/src/world/service-waste.mjs';
import {serviceWastePlan,WASTE_IDS} from '../game/src/world/waste-layout.mjs';
import {newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {canOccupy,movePlayer,groundAt} from '../game/src/player/navigation.mjs';
import {heightAt,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from '../game/src/world/district-b-exterior.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const asset='HVR14_Dumpster_R05',V=T.Vector3;
const counts=g=>{let draws=0,triangles=0;g.traverseVisible(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return {draws,triangles};};
const step=(w,p,n=30,quality='high')=>{for(let i=0;i<n;i++)w.tick(.1,{actorPosition:p,quality});};
const front=(r,x=0,d=1.12)=>[r.position[0]+Math.cos(r.yaw)*x+Math.sin(r.yaw)*d,r.position[1],r.position[2]-Math.sin(r.yaw)*x+Math.cos(r.yaw)*d];
test('R05 catalog, full dimensions, four conditions, original hollow interior and three LODs',()=>{
 assert.equal(Object.keys(CATALOG).length,21);
 for(const id of Object.keys(CATALOG))for(let lod=0;lod<3;lod++){const h=createRawInstance(id,{lod});try{const b=h.getBounds();assert.ok(b.tris>0,id);assert.ok([...b.min,...b.max].every(Number.isFinite));}finally{h.dispose();}}
 for(const condition of ['clean','dirty','rusted','damaged'])for(let lod=0;lod<3;lod++){const h=createRawInstance(asset,{condition,lod});try{const b=h.getBounds();assert.ok(Math.abs(b.size[0]-2.03)<.08);assert.ok(Math.abs(b.min[1])<.01);assert.equal(h.getCollisionDescriptors('interior').filter(b=>!b.id.startsWith('lid')).length,5);}finally{h.dispose();}}
 const reset=installCanvasDouble(),kit=createUrbanDumpsterLibrary({THREE:T}),h=kit.create(asset,{instanceId:'hollow',fillFraction:0,lod:1});
 try{
  const hit=()=>{h.root.updateMatrixWorld(true);const ray=new T.Raycaster(new V(-.2,3,0),new V(0,-1,0));return ray.intersectObject(h.root,true).find(v=>{let n=v.object;while(n){if(!n.visible)return false;n=n.parent;}return true;});};
  assert.ok(hit().point.y>1.1);
  assert.ok(h.command({type:'openLeftLid'}).ok);h.snap();h.syncVisual();
  assert.ok(hit().point.y<.4,'ray must reach hollow container floor');
  assert.equal(h.state.rightLidOpenness,0);
  const rightRay=new T.Raycaster(new V(.2,3,0),new V(0,-1,0));
  assert.ok(rightRay.intersectObject(h.root,true).some(v=>v.point.y>1.1));
  for(let lod of [0,2,1]){h.setLOD(lod);assert.equal(h.state.leftLidOpenness,1);assert.equal(h.state.rightLidOpenness,0);assert.ok(hit().point.y<.4);}
 }finally{kit.dispose();reset();}
});
test('real service placements keep four unique owners, exact native U07 slot, doors, parking and roads clear',async()=>{
 const clinic=await createClinic(),reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true});
 const state=newGame([80,5,190]),w=createServiceWaste({createEnclosure:lib.createWasteEnclosure});w.bindState(state);
 try{
  const sites=[lib.instantiate('D01'),lib.instantiate('B01'),lib.instantiate('B02'),clinic,lib.instantiate('E01'),lib.instantiate('F01')];
  for(const a of sites)w.registerSite(a);
  assert.equal(w.stats().mounted,4);assert.equal(new Set(w.stats().fixtures.map(a=>a.id)).size,4);
  const e=sites.find(a=>a.id==='E01'),d=sites.find(a=>a.id==='D01'),b=sites.find(a=>a.id==='B01');
  assert.ok(e.group.userData.utility.anchors['waste:R05_WASTE_BODY']);assert.ok(!e.group.utilityControls.some(c=>c.id==='waste:DUMPSTER_01'));assert.ok(!e.furnishings.some(f=>f.id===WASTE_IDS.E01));assert.ok(!e.collision().some(c=>c.id.includes('dumpster body')));
  assert.equal(Object.keys(state.world.containers).length,4);
  const world={stream:{activeBuildings:()=>sites,canEnterCell:()=>true},waste:w,obstructs:w.obstructs};
  const direct=createUrbanDumpsterLibrary({THREE:T});
  try{for(const r of w.stats().fixtures){
   step(w,front(r),1,'low');const a=sites.find(s=>s.id===r.site),p=serviceWastePlan(a),g=w.root.getObjectByName(r.id);
   assert.ok(g);assert.equal(g.scale.x,1);assert.equal(surfaceAt(r.position[0],r.position[2]),'grass');assert.ok(canOccupy(world,front(r)),r.id+' approach blocked');assert.ok(!canOccupy(world,r.position),r.id+' body nonblocking');
   const end=front(r,0,r.site==='B01'||r.site==='E01'?3.0:2.5);
   const startY=groundAt(world,end[0],end[2],end[1]);end[1]=startY;
   const q=front(r);const reached=movePlayer(world,end,q[0]-end[0],q[2]-end[2]);assert.ok(Math.hypot(reached[0]-q[0],reached[2]-q[2])<.45,r.id+' approach unreachable '+reached.join(','));
   assert.equal(w.search(r.id,q),false);assert.equal(w.search(r.id,[0,0,0]),false);
   const raw=direct.create(asset,{instanceId:'compare:'+r.id,seed:p.seed,condition:p.condition,fillFraction:p.fillFraction,lod:1,casterBrakesEnabled:true,drainPlug:true});
   const before=counts(raw.root),after=counts(g);assert.equal(after.triangles,before.triangles);assert.ok(after.draws<before.draws/2);console.log('R05 native visible draw submissions',r.id,before.draws,'->',after.draws,'triangles',after.triangles);raw.dispose();
   const left=front(r,-.45);assert.equal(w.nearest(left).id,r.id+':Left');assert.equal(w.nearest(left).toggle(),true);step(w,left);assert.ok(w.search(r.id,left));assert.equal(state.world.waste[r.id].left,1);assert.equal(state.world.waste[r.id].right,0);
   const right=front(r,.45);assert.equal(w.nearest(right).id,r.id+':Right');assert.equal(w.nearest(right).toggle(),true);step(w,right);assert.equal(state.world.waste[r.id].right,1);
   step(w,[0,0,0],1,'low');assert.equal(w.stats().fixtures.find(x=>x.id===r.id).lod,2);step(w,right,1,'high');assert.equal(w.stats().fixtures.find(x=>x.id===r.id).lod,0);assert.deepEqual(w.stats().fixtures.find(x=>x.id===r.id).state,{left:1,right:1});
  }}finally{direct.dispose();}
  for(const id of ['side_loading','emergency_exit']){const a=d.group.model.anchors.find(q=>q.id===id),q=d.localToWorld(a.position);assert.ok(!w.obstructs(q),id);}
  const bb=w.stats().fixtures.find(x=>x.site==='B01');assert.ok(!districtBSurfaceAt(bb.position[0],bb.position[2]));assert.ok(bb.position[2]<B_EXTERIOR.parking[1]);
  const did=WASTE_IDS.D01;assert.ok(transfer(state,did,'scrap',2));assert.ok(transfer(state,did,'cloth',1));assert.deepEqual(state.world.containers[did],{});
  w.removeSite('D01');assert.equal(w.stats().mounted,3);w.registerSite(d);assert.deepEqual(state.world.containers[did],{});assert.deepEqual(w.stats().fixtures.find(x=>x.id===did).state,{left:1,right:1});assert.ok(w.search(did,front(w.stats().fixtures.find(x=>x.id===did))));
  assert.deepEqual(validateSave(JSON.parse(JSON.stringify(state))).world.waste,state.world.waste);
  assert.throws(()=>validateSave({...state,world:{...state.world,waste:{[did]:{left:2,right:0}}}}));
  w.setVisible('D01',false);assert.equal(w.search(did,front(w.stats().fixtures.find(x=>x.id===did))),false);
 }finally{w.close();lib.dispose();clinic.dispose();reset();}
});
test('legacy U07 controller and depleted salvage migrate to independent R05 lids without re-registering loot',()=>{
 const reset=installCanvasDouble(),legacy=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),state=newGame([203,2.6,192]);
 const e=legacy.instantiate('E01'),control=e.group.utilityControls.find(c=>c.id==='waste:DUMPSTER_01');assert.ok(control.write('open'));state.world.sites.E01={version:1,kind:'utility',state:e.group.serialize()};registerContainer(state,WASTE_IDS.E01,{});
 legacy.dispose();
 const lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),w=createServiceWaste({createEnclosure:lib.createWasteEnclosure});
 try{w.bindState(state);const a=lib.instantiate('E01');a.group.restoreState(state.world.sites.E01.state);w.registerSite(a);assert.deepEqual(state.world.waste[WASTE_IDS.E01],{left:1,right:1});assert.deepEqual(state.world.containers[WASTE_IDS.E01],{});const r=w.stats().fixtures[0];assert.ok(w.search(r.id,front(r)));assert.ok(w.toggle(r.id,0,front(r,-.45)));step(w,front(r,-.45));assert.deepEqual(state.world.waste[r.id],{left:0,right:1});const saved=validateSave(JSON.parse(JSON.stringify(state)));w.removeSite('E01');w.bindState(saved);w.registerSite(a);assert.deepEqual(w.stats().fixtures[0].state,{left:0,right:1});assert.deepEqual(saved.world.containers[r.id],{});
 }finally{w.close();lib.dispose();reset();}
});
