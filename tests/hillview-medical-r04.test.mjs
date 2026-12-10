import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {CATALOG,FAMILIES,createMedicalAssetKit,createClinicPrefab} from '../game/src/assets/equipment/medical.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {CLINIC_ROOMS,createMedicalRecord} from '../game/src/world/clinic-medical.mjs';
import {createMedicalWorld,medicalExteriorPlan} from '../game/src/world/medical-world.mjs';
import {MEDICAL_CHANNELS,MEDICAL_VISUAL_ALIASES,fixtureAsset,validateMedicalFixtures} from '../game/src/gameplay/medical-state.mjs';
import {newGame,transfer,validateSave,items} from '../game/src/gameplay/survival-state.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
const worldFor=site=>({stream:{activeBuildings:()=>[site],canEnterCell:()=>true}});
const visibleStats=root=>{let draws=0,triangles=0;root.traverseVisible(m=>{if(m.isMesh){draws++;triangles+=Math.min(m.geometry.index?.count??m.geometry.attributes.position.count,m.geometry.drawRange.count??Infinity)/3*(m.isInstancedMesh?m.count:1);}});return {draws,triangles};};
const contains=(r,p)=>p[0]>=r.bounds[0]&&p[0]<=r.bounds[1]&&p[2]>=r.bounds[2]&&p[2]<=r.bounds[3];
test('R04 exact native definitions across LODs, source semantic contacts and host-mode consumption denial',()=>{
 const k=createMedicalAssetKit({THREE:T,mode:'host'}),defs=Object.values(CATALOG);assert.equal(FAMILIES.length,18);assert.equal(defs.length,45);
 for(const d of defs)for(const lod of [0,1,2]){
  const h=k.create(d.id,{instanceId:d.id+':'+lod,lod});assert.ok(h.triangles>0,d.id);assert.ok(h.measuredBounds.size.every(x=>x>0&&Number.isFinite(x)),d.id);
  assert.ok(Object.values(h.sockets).some(s=>s.userData.id==='ground'),d.id);assert.equal(h.command({type:'consumeQuantity',count:1,transactionId:'x'}).ok,false);assert.equal(h.requestAction('pickup',{}).ok,false);h.dispose();
 }
 for(const [id,channels] of Object.entries(MEDICAL_CHANNELS))for(const [key,c] of Object.entries(channels))assert.deepEqual([c.min,c.max],CATALOG[id].channels[key].slice(0,2));
 const prefab=createClinicPrefab(k,{variant:'looted',instanceId:'qa-only'});assert.equal(prefab.assets.length,7);prefab.dispose();assert.equal(k.resourceCounts.live,0);k.dispose();assert.deepEqual(k.resourceCounts,{live:0,geometries:0,materials:0,textures:0});assert.equal(MEDICAL_VISUAL_ALIASES['PZ-MED-002'],'bandage');assert.ok(items.bandage);assert.equal(items['PZ-MED-005'],undefined);
});
test('C01 orientation corrected, every primary family present, authored tray contacts, all room approaches and exit connected',async()=>{
 const a=await createClinic();try{const m=a.group.medical;m.mountAll();assert.deepEqual(m.rejected,[]);assert.equal(m.records.length,38);
 const assets=new Set(m.records.map(r=>r.spec.asset));assert.ok(FAMILIES.every(id=>assets.has(id)));assert.equal(assets.size,19);
 assert.equal(a.group.model.components.length,6);assert.ok(a.localToWorld([6.75,.14,2])[0]<a.localToWorld([-6.75,.14,2])[0]);
 const ids=new Set();for(const r of m.records){assert.ok(!ids.has(r.spec.id));ids.add(r.spec.id);assert.ok(contains(CLINIC_ROOMS.find(v=>v.id===r.spec.room),r.spec.position),r.spec.id);assert.ok(Math.abs(r.bounds.min[1]-r.spec.position[1])<.004||r.spec.supportRect,r.spec.id);if(r.dynamic)assert.equal(fixtureAsset(r.spec.id),r.spec.asset);}
 const ledger=a.furnishings.reduce((n,f)=>n+(f.loot.bandage??0),0);assert.equal(ledger,21);assert.equal(a.furnishings.filter(f=>f.id==='C01:records').length,1);assert.equal(a.furnishings.some(f=>f.id==='C01:reception-kit'),false);
 const world=worldFor(a);for(const c of a.group.model.components)a.group.setDoorState(c.id,'open');
 const step=.2,pos=([i,j])=>[-9+i*step,-4.6+j*step],queue=[[45,1]],seen=new Set(['45:1']);assert.ok(canOccupy(world,a.localToWorld([0,.14,-4.4])));
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){const key=u+':'+v;if(u<1||u>89||v<0||v>46||seen.has(key))continue;const [px,pz]=pos([u,v]);if(!canOccupy(world,a.localToWorld([px,.14,pz])))continue;seen.add(key);queue.push([u,v]);}}
 for(const r of m.records.filter(r=>r.dynamic)){const p=r.spec.approach;assert.ok(canOccupy(world,a.localToWorld(p)),r.spec.id);assert.ok(queue.some(k=>Math.hypot(pos(k)[0]-p[0],pos(k)[1]-p[2])<.3),r.spec.id);}
 for(const room of CLINIC_ROOMS)assert.ok(queue.some(k=>{const [x,z]=pos(k);return contains(room,[x,.14,z]);}),room.id);
 console.log('Clinic reachable .2m cells',queue.length,'records',m.records.length,'families',assets.size);
 }finally{a.dispose();}
});
test('host-backed case/cart/IV/bed/waste controls, exact stock and save/remount with no new health effect',async()=>{
 let a=await createClinic(),service=createMedicalWorld(),world=worldFor(a),p=a.localToWorld([5.33,.14,.82]),s=newGame(p);
 try{
 service.bindState(s);service.registerSite(a);a.group.medical.mountAll();service.sync();
 const originalHealth=s.player.health,originalBandage=s.player.inventory.bandage;assert.ok(service.canSearch('C01:first-aid-0',p,world));assert.equal(service.canSearch('C01:treatment-cart-0',p,world),false);
 assert.equal(service.control('C01:first-aid-0','latch',1,world).ok,false);assert.equal(service.control('C01:first-aid-0','stocked',0,world).ok,false);
 assert.ok(service.control('C01:first-aid-0','lid',0,world).ok);assert.ok(service.control('C01:first-aid-0','latch',1,world).ok);assert.equal(service.control('C01:first-aid-0','lid',1,world).ok,false);assert.ok(service.control('C01:first-aid-0','latch',0,world).ok);assert.ok(service.control('C01:first-aid-0','lid',1,world).ok);
 assert.ok(service.control('C01:treatment-cart-0','drawer_01',1,world).ok);assert.ok(service.canSearch('C01:treatment-cart-0',p,world));
 assert.ok(transfer(s,'C01:treatment-cart-0','bandage',1));service.sync();const stock=a.group.medical.records.filter(r=>r.spec.stock?.ledger==='C01:treatment-cart-0');assert.equal(stock.filter(r=>r.stockVisible).length,1);
 assert.ok(transfer(s,'C01:treatment-cart-0','bandage',1));service.sync();assert.equal(stock.filter(r=>r.stockVisible).length,0);assert.equal(transfer(s,'C01:treatment-cart-0','bandage',1),false);assert.equal(s.player.inventory.bandage,originalBandage+2);assert.equal(s.player.health,originalHealth);
 for(const [id,key,value] of [['C01:iv-stand-0','height',1950],['C01:exam-bed-0','backrest',50],['C01:clinical-bin','lid',1]]){const r=a.group.medical.records.find(r=>r.spec.id===id);s.player.position=a.localToWorld(r.spec.approach);assert.ok(service.control(id,key,value,world).ok,id);}
 s.player.position=p;let saved=validateSave(JSON.parse(JSON.stringify(s)));let bad=structuredClone(saved);bad.world.medicalFixtures['C01:first-aid-0'].latch=1;assert.throws(()=>validateSave(bad),/latch/);
 service.close();a.dispose();a=await createClinic();world=worldFor(a);service=createMedicalWorld();service.bindState(saved);service.registerSite(a);a.group.medical.mountAll();service.sync();
 assert.equal(saved.world.containers['C01:treatment-cart-0'].bandage,undefined);assert.equal(service.inspect('C01:treatment-cart-0',world).channels.drawer_01,1);
 assert.equal(a.group.medical.records.find(r=>r.spec.id==='C01:iv-stand-0').handle.state.channels.height,1950);assert.equal(a.group.medical.records.find(r=>r.spec.id==='C01:exam-bed-0').handle.state.channels.backrest,50);
 assert.equal(a.group.medical.records.filter(r=>r.spec.stock?.ledger==='C01:treatment-cart-0'&&r.stockVisible).length,0);
 assert.equal(saved.player.health,originalHealth);
 }finally{service.close();a.dispose();}
});
test('R04 dormant batches preserve source triangles; only selected fixture unfolds to native pivots',()=>{
 const k=createMedicalAssetKit({THREE:T,mode:'host'}),parent=new T.Group();
 for(const asset of ['MED_FirstAidCase','MED_ExaminationBed','MED_TreatmentCart','MED_IVStand','MED_GauzePack','MED_NitrileGloves']){
  const r=createMedicalRecord(k,{id:'qa:'+asset,asset,position:[0,0,0],interactive:true,loot:{}},parent,1);const batched=visibleStats(r.root);r.activate();const raw=visibleStats(r.root);assert.equal(raw.triangles,batched.triangles,asset);assert.ok(batched.draws<=raw.draws,asset);console.log(asset,raw,batched);r.dispose();
 }
 assert.equal(parent.children.length,0);assert.equal(k.resourceCounts.live,0);k.dispose();
});
test('all six houses and B/E/F/G use fitted medical surfaces, no new retail stock or clinic copies',async()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),h=createHomeFurnisher(null,{useConverted:false,useWave:false});
 try{const counts={};for(const id of ['A01','A02','A03','A04','A05','A06','B01','B02','D01','E01','F01','G01']){
   const a=id==='G01'?await createFarm(null):lib.instantiate(id);try{if(id[0]==='A')await h.furnish(a);const p=medicalExteriorPlan(a);counts[id]=p.length;
    for(const r of p){assert.ok(r.position.every(Number.isFinite));assert.ok(r.support);assert.ok(canOccupy(worldFor(a),a.localToWorld(r.approach)));assert.ok(['MED_FirstAidCase','MED_BandageRoll'].includes(r.asset));if(r.interactive)assert.equal(fixtureAsset(r.id),r.asset);}
   }finally{a.dispose();}
  }assert.deepEqual(counts,{A01:1,A02:1,A03:1,A04:1,A05:1,A06:1,B01:2,B02:2,D01:0,E01:1,F01:1,G01:1});console.log('External medical placement counts',counts);
 }finally{h.dispose();lib.dispose();reset();}
});
