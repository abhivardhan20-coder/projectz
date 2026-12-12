import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../game/src/vendor/three.mjs';
import {makeUtilityFactory,UTILITY_ROLES,UTILITY_SITE_PLAN,sourceFootprints,createHillviewUtility} from '../game/src/world/utility-hillview.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';import {createFarm} from '../game/src/world/district-extensions.mjs';import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {canOccupy,movePlayer,groundAt} from '../game/src/player/navigation.mjs';import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('all seven exact native utility families and five condition presets remain usable',()=>{const reset=installCanvasDouble(),f=makeUtilityFactory('mobile');try{let n=0;for(const id of Object.keys(UTILITY_ROLES))for(const condition of ['D0','D1','D2','D3','D4']){const a=f.create(id,{instanceId:id+condition,lod:1,condition,clutterDensity:0,vegetationDensity:0}),m=a.getMetadata();assert.ok(m.collisionShapes.length);assert.ok(a.getStatistics().triangles>0);assert.ok(m.collisionShapes.every(b=>[...b.center,...b.halfSize,...b.quaternion].every(Number.isFinite)));a.setLOD(2);assert.equal(m.currentLOD,2);a.dispose();n++;}assert.equal(n,35);}finally{f.dispose();reset();}});
function worldFor(site){return {stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};}
function walk(site,points){const w=worldFor(site);let p=site.localToWorld(points[0]);p[1]=groundAt(w,p[0],p[2],p[1]);assert.ok(canOccupy(w,p),'blocked start '+points[0]);for(const dest of points.slice(1)){const q=site.localToWorld(dest);p=movePlayer(w,p,q[0]-p[0],q[2]-p[2]);assert.ok(Math.hypot(p[0]-q[0],p[2]-q[2])<.08,'blocked route '+dest+' at '+site.worldToLocal(p));}}
function open(group,f,id){assert.ok(group.setDoorState(id,'open'));for(let k=0;k<42;k++)f.tick(.1);}
test('workshop shell fits frozen parcel, source roll-up tracks open both vehicle bays, office and rear service',()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});let a;try{a=lib.instantiate('E01');const g=a.group;assert.equal(g.userData.utility.vehicleAnchors.length,2);assert.equal(sourceFootprints(g).filter(p=>p.asset==='UTIL_U06').length,1);assert.deepEqual(g.scale.toArray(),[1,1,1]);assert.equal(g.userData.utility.dimensions.width,28);assert.equal(g.userData.utility.dimensions.depth,23);assert.equal(g.utilityProps.filter(p=>p.assetId.startsWith('DESK')||p.assetId.startsWith('CHR')||p.assetId.startsWith('FIL')).length,3);assert.equal(g.utilityProps.filter(p=>p.stock?.cid==='E01:SHELF_5'&&['wood','scrap'].includes(p.stock.item)).length,2);assert.equal(g.utilityProps.filter(p=>p.stock).length,25);const stock=g.utilityProps.find(p=>p.stock?.item==='wood');g.syncUtilityStock({'E01:SHELF_5':{wood:1,scrap:2}});assert.equal(stock.handle.state.quantity.value,1);g.syncUtilityStock({'E01:SHELF_5':{}});assert.equal(stock.object.visible,false);
 for(const id of ['BAY_01','BAY_02','PERSONNEL_DOOR','OFFICE_DOOR','REAR_SERVICE'])open(g,lib,id);for(const x of [8.4,2.35])walk(a,[[x,0,-13],[x,.15,-10.0],[x,.15,0],[x,.15,5]]);
 walk(a,[[-11.2,0,-13],[-11.2,.15,-8.8],[-9.1,.15,-6.65],[-7.4,.15,-6.65],[-6.4,.15,1.0]]);const save=g.serialize();assert.equal(save.schemaVersion,3);a.dispose();a=lib.instantiate('E01');a.group.restoreState(save);assert.ok(a.group.utilityControls.find(c=>c.id==='BAY_01').read().progress>.99);assert.ok(a.furnishings.some(f=>f.id==='E01:BENCH_STORAGE'));assert.equal(new Set(a.furnishings.map(f=>f.id)).size,a.furnishings.length);
 }finally{a?.dispose();lib.dispose();reset();}});
test('compound gate, independent service cabinets, host power and saved states',()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});let a;try{a=lib.instantiate('F01');const g=a.group;assert.equal(g.utilityRecords.filter(r=>r.asset.userData.assetId==='UTIL_U03').length,1);assert.equal(g.utilityRecords.filter(r=>r.asset.userData.assetId==='UTIL_U05').length,2);assert.ok(g.utilityProps.some(p=>p.assetId==='UTILITY_WoodenPole'&&p.handle.state.configuration==='transformer'));
 const w=worldFor(a);assert.equal(canOccupy(w,a.localToWorld([0,.06,-13])),false);open(g,lib,'gate:LEFT_LEAF');open(g,lib,'gate:RIGHT_LEAF');walk(a,[[0,0,-14.5],[0,.06,-12],[0,.06,0],[0,.06,4]]);
 open(g,lib,'cabinet-01:SERVICE_PANEL');assert.equal(g.utilityControls.find(c=>c.id==='cabinet-02:SERVICE_PANEL').read().progress,0);g.setPowerState(true);assert.ok(g.utilityRecords.find(r=>r.key==='cabinet-01').asset.getMetadata().powered);g.setPowerState(false);assert.equal(g.utilityRecords.find(r=>r.key==='cabinet-01').asset.getMetadata().powered,false);
 const save=g.serialize();a.dispose();a=lib.instantiate('F01');a.group.restoreState(save);assert.ok(a.group.utilityControls.find(c=>c.id==='gate:LEFT_LEAF').read().progress>.99);assert.ok(a.group.utilityControls.find(c=>c.id==='cabinet-01:SERVICE_PANEL').read().progress>.99);
 }finally{a?.dispose();lib.dispose();reset();}});
test('farm shed native interior is accessible and retains existing coop inventory ID',async()=>{const reset=installCanvasDouble();let a;try{a=await createFarm();const g=a.group,s=g.utilityRecords[0].asset,[x,y,z]=s.position.toArray();assert.equal(g.utilityRecords.length,1);assert.equal(s.userData.assetId,'UTIL_U01');assert.ok(a.furnishings.some(f=>f.id==='G01:coop'&&f.loot.egg===4));for(const id of ['shed:LEFT_LEAF','shed:RIGHT_LEAF'])assert.ok(g.setDoorState(id,'open'));for(let k=0;k<30;k++)g.animate(.1);walk(a,[[x,0,z-3.2],[x,y+.10,z-1.5],[x,y+.10,z-.2]]);const save=g.serialize();a.dispose();a=await createFarm();a.group.restoreState(save);assert.ok(a.group.utilityControls.every(c=>c.read().progress>.99));
 }finally{a?.dispose();reset();}});
test('A01 garage reuses U02 component geometry at garage slab, not a detached building',async()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),homes=createHomeFurnisher(null,{useConverted:false,useWave:false});let a;try{a=lib.instantiate('A01');await homes.furnish(a);const f=a.furnishings.find(f=>f.asset==='UTIL_U02:shelf');assert.ok(f);assert.ok(Math.abs(f.collider.center[1]-f.collider.size[1]/2-.08)<.01);assert.equal(a.group.userData.houseModel.recipe.rooms.filter(r=>r.id.endsWith('GARAGE')).length,1);}finally{a?.dispose();homes.dispose();lib.dispose();reset();}});

test('E01 coated cladding reuses original maps across LODs and stays out of default assets',()=>{
 const reset=installCanvasDouble(),source=makeUtilityFactory('mobile');
 let a,raw;
 try{
  a=createHillviewUtility(source,'E01',{seed:12021});const shell=a.utilityRecords.find(r=>r.key==='shell').asset;
  raw=source.create('UTIL_U06',{condition:'D2',lod:1,vegetationDensity:0,clutterDensity:0});
  const materials=g=>{const out=new Set();g.traverse(o=>{if(o.isMesh)out.add(o.material);});return [...out];};
  const original=materials(raw).find(m=>m.name.startsWith('corrugated / wear'));
  assert.ok(original); const all=[];
  for(const lod of [1,2,0,1]){
   shell.setLOD(lod);
   const coats=materials(shell).filter(m=>m.name==='E01 painted galvanized cladding');
   assert.equal(coats.length,1);
   assert.ok(coats[0].metalness<original.metalness);
   for(const key of ['map','roughnessMap','normalMap']){assert.ok(original[key]);assert.equal(coats[0][key],original[key]);}
   all.push(coats[0]);
  }
  assert.ok(all.every(m=>m===all[0]));
  let disposals=0;all[0].addEventListener('dispose',()=>disposals++);
  a.dispose();a=null;assert.equal(disposals,0);
  raw.dispose();raw=null;source.dispose();assert.equal(disposals,1);
 }finally{a?.dispose();raw?.dispose();if(!source.closed)source.dispose();reset();}
});

test('F01 service slab owns only its finish, not the foundation texture maps',()=>{
 const reset=installCanvasDouble(),f=makeUtilityFactory('mobile');let a,b;
 try{
  a=createHillviewUtility(f,'F01',{seed:8127});
  const base=f.materials.get('concrete',.58);
  const pad=g=>g.getObjectByName('F01 service pad');
  const first=pad(a).material;
  assert.equal(first.name,'F01 worn service slab');
  assert.notEqual(first,base);
  for(const key of ['map','roughnessMap','normalMap']){assert.ok(base[key]);assert.equal(first[key],base[key]);}
  assert.deepEqual(pad(a).position.toArray(),[0,.03,0]);
  assert.equal(a.getNavigation().surfaces.find(s=>s.id==='compound-pad').height,.06);
  let paint=0,texture=0,shared=0;
  first.addEventListener('dispose',()=>paint++);base.map.addEventListener('dispose',()=>texture++);
  a.dispose();a=null;assert.deepEqual([paint,texture],[1,0]);
  b=createHillviewUtility(f,'F01',{seed:8127});const second=pad(b).material;
  assert.notEqual(first,second);assert.equal(second.map,base.map);
  second.addEventListener('dispose',()=>shared++);
  b.dispose();b=null;assert.deepEqual([paint,texture,shared],[1,0,1]);
 }finally{a?.dispose();b?.dispose();f.dispose();reset();}
});

test('E01 work surfaces retain source textures and do not change crafting anchors',()=>{
 const reset=installCanvasDouble(),f=makeUtilityFactory('mobile');let room;
 try{
  room=createHillviewUtility(f,'E01',{seed:12021});
  const shell=room.utilityRecords.find(r=>r.key==='shell').asset;
  const origin=shell.getMetadata().craftingAnchors.find(a=>a.id==='REPAIR_BENCH').localPosition;
  const materials=()=>{const out=new Map();shell.traverse(o=>{if(o.isMesh)out.set(o.material.name,o.material);});return out;};
  const before=materials(),board=before.get('E01 perforated hardboard'),timber=before.get('E01 worn bench timber');
  assert.ok(board?.map&&timber?.map);assert.equal(board.map,timber.map);
  assert.notEqual(board.customProgramCacheKey(),timber.customProgramCacheKey());
  assert.deepEqual(origin,[10.25,1.06,10.55]);
  shell.setLOD(2);const after=materials();
  assert.equal(after.get(board.name),board);assert.equal(after.get(timber.name),timber);
  assert.deepEqual(shell.getMetadata().craftingAnchors.find(a=>a.id==='REPAIR_BENCH').localPosition,origin);
 }finally{room?.dispose();f.dispose();reset();}
});
