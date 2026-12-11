import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Office,OfficeMaterials,models} from '../game/src/assets/interiors/office/office-r01/index.mjs';
import {createOfficeSiteControls,nearestOfficeControl} from '../game/src/world/office-site-controls.mjs';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {nearestFurnishingLoot} from '../game/src/player/loot-interaction.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';

test('all 120 office IDs construct finite native geometry at all three LODs and round trip their state',()=>{
 const materials=OfficeMaterials.createOfficeMaterials(T);
 try{
  assert.equal(models.length,120);assert.equal(new Set(models.map(x=>x.id)).size,120);
  for(const lod of [0,1,2])for(const def of models){
   const h=Office.createOfficeAsset(T,def.id,{materials,lod,condition:'worn',logicalId:'qa:'+def.id});
   try{
    const st=h.stats();assert.ok(st.triangles>0&&st.meshes>0,def.id);
    h.root.traverse(o=>{if(o.isMesh){assert.ok(o.geometry instanceof T.BufferGeometry,def.id);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),def.id);}});
    assert.ok(new T.Box3().setFromObject(h.root,true).getSize(new T.Vector3()).toArray().every(v=>Number.isFinite(v)&&v>0),def.id);
    for(const m of h.moving.values()){const v=m.opening;if(!m.locked){assert.ok(h.set(m.id,1));assert.ok(h.set(m.id,v));}}
    const state=h.snapshot();h.restore(state);assert.deepEqual(h.snapshot(),state);
   }finally{h.dispose();}
  }
 }finally{materials.dispose();}
});
test('office control updates site-local collision and rolls back blocked drawers, gates storage and restores mains-independent power intent',()=>{
 const materials=OfficeMaterials.createOfficeMaterials(T),group=new T.Group();group.position.set(95,0,126);group.rotation.y=Math.PI;
 const file=Office.createOfficeAsset(T,'FIL-01',{materials,lod:2,condition:'worn'}),monitor=Office.createOfficeAsset(T,'MON-01',{materials,lod:2,condition:'worn'}),tower=Office.createOfficeAsset(T,'PC-01',{materials,lod:2,condition:'worn'});
 try{
  for(const m of file.moving.values())file.set(m.id,0);group.add(file.root,monitor.root,tower.root);file.root.position.set(2,.3,-3);group.updateMatrixWorld(true);
  const boxes=[{id:'file',center:[2,.96,-3],size:[.46,1.32,.62]}];let control;
  const site={id:'A05',group,localToWorld:p=>group.localToWorld(new T.Vector3(...p)).toArray(),worldToLocal:p=>group.worldToLocal(new T.Vector3(...p)).toArray(),collision:()=>[...boxes,...control.collision()]},world={stream:{activeBuildings:()=>[site]}};
  const front=[2,.3,-1.95],desk=[4,.3,-1.95],p=site.localToWorld(front),q=site.localToWorld(desk);
  control=createOfficeSiteControls(site,{occupy:()=>true});site.officeControls=control;
  assert.ok(control.addFurniture('file',file,front,[1,7,-5,1]));assert.ok(control.addDevice('pc',[monitor,tower],desk));assert.equal(control.canSearch('file',p,world),false);
  const initial=control.capture();assert.ok(nearestOfficeControl(world,p).toggle());assert.ok(control.canSearch('file',p,world));assert.equal(control.collision().length,1);assert.ok(control.collision()[0].center[2]>-3);
  const saved=control.capture();control.restore(initial);assert.equal(control.collision().length,0);control.restore(saved);assert.equal(control.collision().length,1);control.restore(initial);
  boxes.push({id:'wall',center:[2,.95,-2.4],size:[.7,2,.15]});assert.equal(control.nearest(p,world).toggle(),false);assert.deepEqual(control.capture(),initial);boxes.pop();
  assert.throws(()=>control.restore({...initial,furniture:{file:{asset:'FIL-01',mechanisms:{'drawer-1':5}}}}),/Invalid office fixture/);assert.deepEqual(control.capture(),initial);
  assert.equal(monitor.snapshot().power,'unpowered');assert.equal(control.nearest(q,world).toggle(),false);control.tick(true);assert.equal(monitor.snapshot().power,'off');assert.ok(control.nearest(q,world).toggle());assert.equal(monitor.snapshot().power,'on');assert.equal(tower.snapshot().power,'on');control.tick(false);assert.equal(monitor.snapshot().power,'unpowered');control.tick(true);assert.equal(monitor.snapshot().power,'on');
  const power=control.capture();control.restore(initial);assert.equal(monitor.snapshot().power,'off');control.restore(power);assert.equal(monitor.snapshot().power,'on');
 }finally{for(const h of [file,monitor,tower])h.dispose();materials.dispose();}
});
test('A05 retains an accessible authored study and socket-mounted office devices, with closed storage inaccessible',async()=>{
 const furnisher=createHomeFurnisher(null,{useConverted:false,useWave:true}),world=createNativeWorld({siteOptions:{textureSize:64},streamOptions:{radius:0,maxNewSites:8,maxNewTerrain:1,siteCache:0,terrainCache:0},decorateSite:a=>furnisher.furnish(a)});
 try{
  const pos=sites.find(s=>s.id==='A05').center.map(n=>n*scale);for(let i=0;i<4;i++)await world.update(...pos);
  const a=world.stream.activeBuildings().find(x=>x.id==='A05');assert.ok(a);
  const study=a.furnishings.filter(f=>/^DESK|^CHR|^FIL/.test(f.asset));assert.equal(study.length,3);assert.ok(study.every(f=>f.room==='F0_RIGHT_FRONT'));
  const file=study.find(f=>f.officeStorage),desk=study.find(f=>f.officeDesktop);assert.ok(file&&desk);assert.ok(desk.officeDesktop.includes('MON-01'));assert.ok(desk.officeDesktop.includes('KBD-01'));assert.ok(desk.officeDesktop.includes('MSE-01'));assert.equal(new Set(desk.officeDesktop).size,desk.officeDesktop.length);
  const p=a.localToWorld(file.approach);assert.ok(canOccupy(world,p));assert.equal(a.officeControls.canSearch(file.id,p,world),false);
  const state={world:{containers:{[file.id]:{paper_goods:1}}}};
  assert.notEqual(nearestFurnishingLoot(world,state,p)?.id,file.id);
  const action=a.officeControls.nearest(p,world);assert.ok(action?.id.startsWith(file.id+':drawer-'));assert.ok(action.toggle());assert.ok(a.officeControls.canSearch(file.id,p,world));assert.equal(nearestFurnishingLoot(world,state,p)?.id,file.id);
  const saved=await world.stream.saveSnapshot();assert.ok(Object.values(saved.A05.office.furniture[file.id].mechanisms).some(n=>n===1));
  await world.update(15,15);for(let i=0;i<4;i++)await world.update(...pos);
  const restored=world.stream.activeBuildings().find(x=>x.id==='A05');assert.deepEqual(restored.officeControls.capture(),saved.A05.office);
 }finally{await world.close();await furnisher.dispose();}
});
