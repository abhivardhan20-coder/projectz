import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {W,createInstance,createWorkshopToolKit} from '../game/src/assets/equipment/workshop.mjs';
import {items,newGame,registerContainer,transfer,validateSave,craft} from '../game/src/gameplay/survival-state.mjs';
import {TOOL_ITEMS,TOOL_ALIASES,migrateWorkshopStock,mechanicalDefaults,controlsFor,equipWorkshop,setWorkshopControl,hasRepairTool,dropId,workshopChannels} from '../game/src/gameplay/workshop-state.mjs';
import {MATERIAL_ALIASES} from '../game/src/gameplay/resource-stock.mjs';
import {batchStoredTool,mountAtGrip,createWorkshopWorld} from '../game/src/world/workshop-world.mjs';
import {workshopPlan,toolEnvelope} from '../game/src/world/workshop-layout.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createFarm,createClinic} from '../game/src/world/district-extensions.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const walk=n=>[n,...n.children.flatMap(walk)];
const stats=root=>{let draws=0,triangles=0;root.traverseVisible(o=>{if(o.isMesh){draws++;triangles+=Math.min(o.geometry.index?.count??o.geometry.attributes.position.count,o.geometry.drawRange.count??Infinity)/3*(o.isInstancedMesh?o.count:1);}});return {draws,triangles};};
const close=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const populate=(state,site)=>{for(const f of site.furnishings??[]){if(Object.keys(f.loot).length){registerContainer(state,f.id,f.loot);migrateWorkshopStock(state,f.id);}}};

test('R03 exact source catalog: 49 definitions, 16 primary tools and all three metric LODs, real sockets and transition channels',()=>{
 const defs=Object.values(W.catalog);assert.equal(defs.length,49);assert.equal(defs.filter(d=>!d.component).length,16);
 for(const def of defs)for(const lod of [0,1,2]){const h=createInstance(def.id,{lod,instanceId:def.id+':'+lod});const b=h.getBounds();assert.ok(b.tris>0&&b.size.every(x=>Number.isFinite(x)&&x>0),def.id);assert.ok(Math.max(...b.size)<1.2,def.id+' meter envelope');assert.ok(walk(h.raw).some(n=>n.socket&&n.name==='SOCKET_GROUND'),def.id);const before=h.serialize();assert.equal(h.command('not-a-control',1).ok,false);assert.deepEqual(h.serialize(),before);h.dispose();}
 for(const [id,def] of Object.entries(TOOL_ITEMS)){const h=createInstance(def.asset,{lod:1,state:mechanicalDefaults(id)});const sockets=walk(h.raw).filter(n=>n.socket);assert.ok(sockets.some(n=>n.name==='SOCKET_GRIP'||n.name==='SOCKET_GRIP_-1'),id);h.dispose();}
 for(const [alias,item] of Object.entries(TOOL_ALIASES)){assert.ok(Object.hasOwn(items,item),alias);if(Object.hasOwn(MATERIAL_ALIASES,alias))assert.equal(item,MATERIAL_ALIASES[alias]);}
 assert.equal(TOOL_ALIASES['PZ-TOOL-002'],'tool_hammer');assert.equal(TOOL_ALIASES['PZ-MAT-005'],'duct_tape');
});

test('source toolbox, tape, clamp, ratchet, drill and two-grip shears obey real native mechanical interlocks',()=>{
 const t=createInstance('TOOL_Toolbox',{lod:1,state:{stock:0}});assert.equal(t.command('lid',70).ok,false);assert.ok(t.command('latchL',1).ok);assert.ok(t.command('latchR',1).ok);assert.ok(t.command('lid',70).ok);assert.ok(t.command('tray',0).ok);assert.equal(t.command({type:'closeToolbox'}).ok,false);assert.ok(t.command('tray',1).ok);assert.ok(t.command({type:'closeToolbox'}).ok);assert.equal(t.state.lid,0);
 const r=createInstance('TOOL_RatchetWrench',{lod:1});assert.ok(r.command('attachSocket',17).ok);assert.equal(r.command('socket',11).ok,false);assert.ok(r.command('reverse',1).ok);assert.ok(r.command('spin',30).ok);r.update(.25);assert.ok(r.phase!==0);r.setLOD(2);assert.equal(r.state.socket,17);assert.equal(r.state.reverse,1);
 const d=createInstance('TOOL_CordlessDrill',{lod:1,state:{bit:2,speed:180,trigger:1,charge:72}});const charge=d.state.charge;d.update(.5);assert.ok(d.state.charge<charge);assert.ok(d.command({type:'removeBattery'}).ok);const left=d.state.charge;d.update(.5);assert.equal(d.state.charge,left);assert.ok(d.command({type:'installBattery'}).ok);assert.equal(d.state.bit,2);
 const tape=createInstance('TOOL_MeasuringTape',{lod:1});assert.ok(tape.command('extension',50).ok);assert.ok(tape.command('lock',1).ok);assert.equal(tape.command('extension',100).ok,false);
 const clamp=createInstance('TOOL_FClamp',{lod:1,state:{jaw:10,screw:5}});assert.equal(clamp.command('screw',15).ok,false);assert.ok(clamp.command('jaw',3).ok);assert.equal(clamp.state.screw,3);
 const shears=createInstance('TOOL_GardenShears',{lod:1});assert.ok(shears.command('hinge',24).ok);assert.equal(shears.state.hinge,24);assert.ok(walk(shears.raw).some(n=>n.name==='SOCKET_GRIP_1'));
 for(const h of [t,r,d,tape,clamp,shears])h.dispose();
});

test('versioned stock migration retains old depleted tool counts, canonical tool/repair tape identities and inventory conservation',()=>{
 const s=newGame([50,5,50]);s.player.inventory={tool:1};registerContainer(s,'E01:BENCH_STORAGE',{tool:1,scrap:2});
 migrateWorkshopStock(s,'E01:BENCH_STORAGE');const inv=s.world.containers['E01:BENCH_STORAGE'];
 assert.equal(inv.tool,undefined);assert.equal(inv.tool_hammer,1);assert.equal(inv.tool_wrench,undefined);assert.equal(inv.tool_ratchet,1);assert.equal(inv.tool_drill,1);assert.equal(inv.duct_tape,1);assert.equal(s.player.inventory.tool,1);
 assert.ok(transfer(s,'E01:BENCH_STORAGE','tool_hammer',1));assert.ok(hasRepairTool(s.player.inventory));assert.ok(equipWorkshop(s,'tool_hammer'));assert.equal(transfer(s,'E01:BENCH_STORAGE','tool_hammer',2,'put'),false);
 registerContainer(s,'other',{});assert.equal(transfer(s,'other','tool_hammer',1,'put'),false);assert.equal(transfer(s,dropId('tool_hammer'),'tool_hammer',1,'put'),false);
 const reloaded=validateSave(JSON.parse(JSON.stringify(s)));migrateWorkshopStock(reloaded,'E01:BENCH_STORAGE');assert.equal(reloaded.world.containers['E01:BENCH_STORAGE'].tool_hammer,undefined);assert.equal(reloaded.player.inventory.tool_hammer,1);
 assert.ok(transfer(reloaded,'E01:BENCH_STORAGE','tool_hammer',1,'put'));assert.equal(reloaded.player.equippedTool,undefined);
 const bad=structuredClone(reloaded);bad.player.inventory.tool_hammer=1;assert.throws(()=>validateSave(bad),/Duplicate workshop tool/);
 const stale=newGame([50,5,50]);registerContainer(stale,'G01:garden-shears',{});migrateWorkshopStock(stale,'G01:garden-shears');assert.equal(stale.world.containers['G01:garden-shears'].tool_shears,undefined);
 const crafted=newGame([50,5,50]);crafted.player.inventory={scrap:3,wood:1};assert.ok(craft(crafted,'tool'));assert.equal(crafted.player.inventory.tool,1);assert.equal(crafted.player.inventory.tool_hammer,undefined);
});

test('39 metric native tool placements use authored supports and clear approaches; no duplicate resource-box or repair-supplies inventory',async()=>{
 const clinic=await createClinic(),reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),furnisher=createHomeFurnisher(null,{useConverted:false,useWave:false});let farm;
 const counts={},ids=new Set(),assets=new Set(),collectibles=new Set();
 try{
  for(const id of ['A01','A02','A03','A04','A05','A06','B01','B02','C01','D01','E01','F01','G01']){
   const a=id==='C01'?clinic:id==='G01'?(farm=await createFarm(null)):lib.instantiate(id);if(id[0]==='A')await furnisher.furnish(a);
   const p=workshopPlan(a);assert.deepEqual(p.rejected,[],id);counts[id]=p.rows.length;assert.deepEqual(p,workshopPlan(a));
   const world={stream:{activeBuildings:()=>[a],canEnterCell:()=>true}};
   for(const r of p.rows){assert.ok(!ids.has(r.id));ids.add(r.id);assets.add(r.asset);assert.ok(canOccupy(world,a.localToWorld(r.approach)),r.id);if(r.item&&r.item!=='duct_tape'){assert.ok(!collectibles.has(r.item));collectibles.add(r.item);assert.equal(r.asset,TOOL_ITEMS[r.item].asset);}assert.ok(!['TOOL_FastenerBox','TOOL_RepairSupplies','TOOL_Nail','TOOL_Screw'].includes(r.asset));for(const lod of [1,2]){const e=toolEnvelope(r.asset,r.controls,lod,r.yaw);assert.ok(e.size[0]<=r.support.width&&e.size[2]<=r.support.depth&&e.size[1]<=r.support.height,r.id);}}
   if(id==='E01'){assert.equal(p.rows.length,22);assert.equal(a.group.userData.utility.vehicleAnchors.length,2);assert.deepEqual(a.group.scale.toArray(),[1,1,1]);}
   if(!['C01','G01'].includes(id))a.dispose();
  }
  assert.equal(ids.size,39);assert.equal(collectibles.size,7);assert.ok(Object.values(W.catalog).filter(d=>!d.component&&d.id!=='TOOL_RepairSupplies').every(d=>assets.has(d.id)));console.log('Workshop placement coverage',JSON.stringify(counts),'distinct assets',assets.size,'collectible types',collectibles.size);
 }finally{farm?.dispose();clinic.dispose();furnisher.dispose();lib.dispose();reset();}
});

test('native stock batching retains exact visible triangles and sockets; grip-based held mounting and source LOD state',()=>{
 const reset=installCanvasDouble(),kit=createWorkshopToolKit({THREE:T}),results=[];
 try{for(const asset of ['TOOL_Toolbox','TOOL_CordlessDrill','TOOL_SocketSet','TOOL_AdjustableWrench','TOOL_GardenShears','TOOL_MeasuringTape']){
  const h=kit.create(asset,{instanceId:'test:'+asset,lod:1,state:asset==='TOOL_Toolbox'?mechanicalDefaults('E01:toolbox'):asset==='TOOL_MeasuringTape'?{extension:25}:{}});
  const before=stats(h.root),batch=batchStoredTool(h.root),after=stats(batch);assert.equal(after.triangles,before.triangles,asset);assert.ok(after.draws<=before.draws,asset);results.push({asset,before,after});
  if(['TOOL_CordlessDrill','TOOL_AdjustableWrench','TOOL_GardenShears'].includes(asset)){const grip=h.getSocket('GRIP')??h.getSocket('GRIP_-1');assert.ok(mountAtGrip(h));h.root.updateMatrixWorld(true);const p=grip.getWorldPosition(new T.Vector3());p.toArray().forEach((v,i)=>close(v,[.32,-.29,-.62][i]));}
  batch.traverse(o=>{if(o.userData.workshopMerged)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});h.dispose();
 }assert.equal(kit.resources().instances,0);console.log('R03 stored material batching',JSON.stringify(results));}finally{kit.dispose();reset();}assert.deepEqual(kit.resources(),{geometries:0,materials:0,textures:0,instances:0});
});

test('actual workshop world service: stock visibility, guarded toolbox, pickup/equip, native controls, charge/power, drop and reload',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),a=lib.instantiate('E01'),parent=new T.Group(),camera=new T.PerspectiveCamera(),errors=[],service=createWorkshopWorld({parent,onError:(...e)=>errors.push(e)}),world={stream:{activeBuildings:()=>[a],canEnterCell:()=>true}},p=workshopPlan(a).rows.find(r=>r.item==='tool_drill'),actor=a.localToWorld(p.approach),s=newGame(actor);
 s.player.inventory={};populate(s,a);service.bindState(s);service.registerSite(a);
 try{
  for(let i=0;i<28;i++)service.tick(.1,camera,{},[a],world);
  assert.equal(service.stats().rows.length,22);assert.deepEqual(service.stats().rejected,[]);assert.equal(service.inspectKey(world),'E01:toolbox');
  assert.equal(service.control('E01:toolbox','stock',1,world).ok,false);assert.equal(service.control('E01:toolbox','latchL',0,world).ok,false);assert.ok(service.control('E01:toolbox','lid',0,world).ok);assert.ok(service.control('E01:toolbox','latchL',0,world).ok);assert.equal(service.control('E01:toolbox','lid',70,world).ok,false);assert.ok(service.control('E01:toolbox','latchL',1,world).ok);assert.ok(service.control('E01:toolbox','lid',70,world).ok);
  s.player.capacity=.1;assert.equal(service.transact('E01:BENCH_STORAGE','tool_drill','take',world),false);s.player.capacity=16;
  assert.ok(service.transact('E01:BENCH_STORAGE','tool_drill','take',world));assert.equal(service.stats().rows.find(r=>r.item==='tool_drill').visible,false);assert.ok(service.equip('tool_drill'));service.tick(.1,camera,{},[a],world);assert.equal(service.stats().equipped,'tool_drill');assert.equal(camera.children.length,1);
  assert.ok(service.control('tool_drill','bit',3,world).ok);assert.ok(service.control('tool_drill','trigger',1,world).ok);const before=controlsFor(s,'tool_drill').charge;service.tick(.5,camera,{},[a],world);assert.ok(controlsFor(s,'tool_drill').charge<before);
  s.world.power=false;assert.equal(service.beginCharge(world),false);s.world.power=true;assert.ok(service.beginCharge(world));assert.equal(controlsFor(s,'tool_drill').battery,0);const low=controlsFor(s,'tool_drill').charge;service.tick(.5,camera,{},[a],world);assert.ok(controlsFor(s,'tool_drill').charge>low);s.world.power=false;service.tick(.1,camera,{},[a],world);assert.equal(s.world.workshopCharging,undefined);assert.equal(controlsFor(s,'tool_drill').battery,1);
  assert.ok(service.drop('tool_drill',world));assert.equal(s.player.inventory.tool_drill,undefined);assert.equal(s.player.equippedTool,undefined);assert.equal(s.world.containers[dropId('tool_drill')].tool_drill,1);service.tick(.25,camera,{},[a],world);assert.equal(service.stats().dropCount,1);assert.equal(camera.children.length,0);
  const restored=validateSave(JSON.parse(JSON.stringify(s)));service.removeSite('E01');service.bindState(restored);service.registerSite(a);for(let i=0;i<25;i++)service.tick(.1,camera,{},[a],world);
  assert.equal(service.stats().rows.find(r=>r.item==='tool_drill').visible,false);assert.equal(service.nearestDrop(actor,null,world)?.id,dropId('tool_drill'));assert.ok(service.transact(dropId('tool_drill'),'tool_drill','take',world));assert.equal(restored.world.workshopDrops.tool_drill,undefined);assert.equal(restored.player.inventory.tool_drill,1);assert.equal(controlsFor(restored,'tool_drill').bit,3);assert.ok(service.transact('E01:BENCH_STORAGE','tool_drill','put',world));assert.equal(service.stats().rows.find(r=>r.item==='tool_drill').visible,true);
  assert.ok(service.transact('E01:BENCH_STORAGE','tool_ratchet','take',world));assert.ok(service.equip('tool_ratchet'));assert.ok(service.control('tool_ratchet','socket',24,world).ok);service.tick(.1,camera,{},[a],world);assert.equal(service.stats().equipped,'tool_ratchet');assert.ok(service.equip(null));
  assert.deepEqual(errors,[]);
 }finally{service.close();a.dispose();lib.dispose();reset();}assert.equal(parent.children.length,0);assert.equal(camera.children.length,0);
});
