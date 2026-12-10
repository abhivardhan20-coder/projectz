import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {CAT,createRawInstance,createResourceAssetKit} from '../game/src/assets/equipment/resources.mjs';
import {materialFor,MATERIAL_ALIASES,WORKSHOP_RESOURCE_ROWS,WORKSHOP_CAPS,RESOURCE_CAPS,seedWorkshopStock} from '../game/src/gameplay/resource-stock.mjs';
import {items,newGame,registerContainer,transfer,craft,validateSave,inventoryWeight} from '../game/src/gameplay/survival-state.mjs';
import {siteResourcePlan,terrainResourcePlan,terrainResourceCell,resourceBounds} from '../game/src/world/resource-layout.mjs';
import {createResourceWorld} from '../game/src/world/resource-world.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createClinic,createFarm} from '../game/src/world/district-extensions.mjs';
import {populateClutterZones,siteClutterZones,terrainClutterZones} from '../game/src/world/clutter-layout.mjs';
import {townPlan,yardPlan,createTownDressing} from '../game/src/world/town-dressing.mjs';
import {heightAt,surfaceAt,shorelineAt} from '../game/src/world/civil-mesh.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const old=Object.freeze({wood:3,cloth:2,battery:1});
const box=(b,p)=>({min:[p[0]-b.size[0]/2,p[1],p[2]-b.size[2]/2],max:[p[0]+b.size[0]/2,p[1]+b.size[1],p[2]+b.size[2]/2]});
const overlaps=(a,b)=>a.min.every((v,i)=>v<b.max[i]-1e-5&&a.max[i]>b.min[i]+1e-5);
test('R01 source catalog 42 definitions, 17 families, exact host material aliases, supported quantities and three native LODs',()=>{
 const defs=Object.values(CAT);assert.equal(defs.length,42);assert.equal(defs.filter(d=>!d.component).length,17);
 const allAliases=Object.entries(MATERIAL_ALIASES);assert.equal(new Set(allAliases.map(([k])=>k)).size,allAliases.length);
 for(const [k,id] of allAliases)assert.ok(Object.hasOwn(items,id),k);
 for(const d of defs){
  const variant=d.id==='RES_FastenerBox'?'nails':d.variants[0],item=materialFor(d,variant);assert.ok(Object.hasOwn(items,item),d.id);
  for(const lod of [0,1,2]){
   const i=createRawInstance(d.id,{instanceId:d.id+':'+lod,lod,seed:88,variantId:variant,arrangement:d.defaultArrangement,quantity:d.defaultCount});
   const b=i.getBounds();assert.ok(b.tris>0&&b.size.every(v=>Number.isFinite(v)&&v>0),d.id);assert.ok(Math.abs(b.min[1])<1e-5,d.id);
   assert.equal(i.state.quantity.value,d.defaultCount);
   const original=i.serialize();assert.equal(i.command({type:'setQuantity',value:0}).ok,true);assert.equal(i.state.quantity.value,0);
   if(d.id!=='RES_FastenerBox')assert.equal(i.getBounds().tris,0);else assert.ok(i.getBounds().tris>0);
   assert.equal(i.command({type:'setQuantity',value:-1}).ok,false);assert.equal(i.command({type:'setQuantity',value:10001}).ok,false);
   assert.equal(i.restore(original).ok,true);assert.equal(i.state.quantity.value,d.defaultCount);
   assert.equal(i.command({type:'setQuantity',value:1}).ok,true);assert.equal(i.state.quantity.value,1);i.dispose();
  }
 }
 const limit=createRawInstance('RES_Nail',{quantity:10000,arrangement:'pile',lod:2,instanceId:'resource:limit'});assert.equal(limit.state.quantity.value,10000);assert.ok(limit.getBounds().tris>0);assert.equal(limit.command({type:'addResource',value:1}).ok,false);limit.dispose();
 assert.equal(materialFor(CAT.RES_FastenerBox,'mixed nails and screws'),null);
 assert.equal(materialFor(CAT.RES_FastenerBox,'screws'),'screw');
});
test('native rack stock fits original supports for every gameplay quantity and canonical ledger counts are unique',()=>{
 const seen=new Set(),rects=[];
 for(const row of WORKSHOP_RESOURCE_ROWS){
  const d=CAT[row.asset];assert.equal(materialFor(d,row.options.variantId),row.item);
  const key=row.cid+':'+row.item;assert.ok(!seen.has(key),key);seen.add(key);
  assert.equal(WORKSHOP_CAPS[row.cid][row.item],row.quantity);
  for(let n=1;n<=row.quantity;n++){
   const b=resourceBounds({asset:row.asset,id:row.key,quantity:row.quantity,arrangement:row.options.arrangement,variantId:row.options.variantId??d.variants[0],seed:12021+row.key.length,cosmeticCondition:'weathered'},2,n);
   assert.ok(b.size[0]<=row.socket.width+.005&&b.size[1]<=row.socket.height+.005&&b.size[2]<=row.socket.depth+.005,row.key+':'+n+' '+JSON.stringify(b.size));
   if(n===row.quantity)rects.push({key,...box(b,row.socket.localPosition)});
  }
 }
 for(let i=0;i<rects.length;i++)for(let j=0;j<i;j++)assert.ok(!overlaps(rects[i],rects[j]),rects[i].key+' vs '+rects[j].key);
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true});
 try{const a=lib.instantiate('E01'),state=newGame(a.entry.position),props=a.group.utilityStats().props.filter(p=>p.stock);assert.equal(props.length,WORKSHOP_RESOURCE_ROWS.length+2);
  for(const f of a.furnishings)registerContainer(state,f.id,f.loot);
  for(const p of props)assert.equal(state.world.containers[p.stock.cid][p.stock.item],p.stock.quantity);
  const id='E01:SHELF_1';state.player.inventory={};assert.ok(transfer(state,id,'nail',1));a.group.syncUtilityStock(state.world.containers);assert.equal(a.group.utilityStats().props.find(p=>p.id==='E01:nail-organizer').stock.quantity,11);
  assert.ok(transfer(state,id,'nail',11));a.group.syncUtilityStock(state.world.containers);assert.equal(a.group.utilityStats().props.find(p=>p.id==='E01:nail-organizer').stock.quantity,0);
  assert.ok(transfer(state,id,'nail',12,'put'));assert.equal(transfer(state,id,'nail',1,'put'),false);a.group.syncUtilityStock(state.world.containers);assert.equal(a.group.utilityStats().props.find(p=>p.id==='E01:nail-organizer').stock.quantity,12);a.dispose();
 }finally{lib.dispose();reset();}
});
test('one-time material migration preserves depleted original stock and validates old and new saves',()=>{
 const state=newGame([50,5,50]),id='E01:SHELF_1',initial={...old,...WORKSHOP_CAPS[id]};
 registerContainer(state,id,{battery:1});seedWorkshopStock(state,id,initial);assert.equal(state.world.containers[id].wood,undefined);assert.equal(state.world.containers[id].cloth,undefined);assert.equal(state.world.containers[id].nail,12);
 delete state.world.containers[id].nail;seedWorkshopStock(state,id,initial);assert.equal(state.world.containers[id].nail,undefined);
 const saved=validateSave(JSON.parse(JSON.stringify(state)));seedWorkshopStock(saved,id,initial);assert.equal(saved.world.containers[id].nail,undefined);
 assert.equal(saved.world.resourceStockRevision[id],1);assert.throws(()=>validateSave({...saved,world:{...saved.world,resourceStockRevision:{bad:1}}}));
 const c='C01:medicine-storage';registerContainer(saved,c,{bandage:3});seedWorkshopStock(saved,c,{bandage:5,cloth:2,plastic:2});assert.equal(saved.world.containers[c].cloth,undefined);assert.equal(saved.world.containers[c].plastic,2);
 const g='G01:coop';registerContainer(saved,g,{egg:2});seedWorkshopStock(saved,g,{egg:4,wood:2,rope:1});assert.equal(saved.world.containers[g].wood,undefined);assert.equal(saved.world.containers[g].rope,1);
});
test('resource sites and natural nodes use native support, dry ground, distinct ledgers and no new road or vehicle blockage',async()=>{
 const clinic=await createClinic(),reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true});let farm;
 const counts={},families=new Set(),unique=new Set();
 const record=(id,plan,site=null)=>{
  counts[id]=plan.length;
  for(const r of plan){assert.ok(!unique.has(r.id));unique.add(r.id);families.add(r.asset);assert.ok(Object.hasOwn(items,r.item));assert.ok(r.worldPosition.every(Number.isFinite));assert.ok(r.worldApproach.every(Number.isFinite));if(site)assert.ok(canOccupy({stream:{activeBuildings:()=>[site],canEnterCell:()=>true}},r.worldApproach),r.id);else{assert.notEqual(surfaceAt(r.position[0],r.position[2]),'asphalt');if(id.startsWith('9:'))assert.ok(r.position[1]>=.1304&&r.position[0]<shorelineAt(r.position[2])-3.2);}}
 };
 try{
  for(const id of ['A01','A06','B01','C01','D01','F01','G01']){
   const a=id==='C01'?clinic:id==='G01'?(farm=await createFarm(null)):lib.instantiate(id),c=populateClutterZones(siteClutterZones(a,yardPlan(a)),'site:'+id,{site:a}),p=siteResourcePlan(a,c);
   assert.deepEqual(p,siteResourcePlan(a,c));assert.ok(p.length>0,id);record(id,p,a);
   if(id==='G01'){assert.equal(a.group.farmResourceQuantity(),4);a.group.syncFarmResources({'G01:wood-pile':{wood:1}});assert.equal(a.group.farmResourceQuantity(),1);a.group.syncFarmResources({'G01:wood-pile':{}});assert.equal(a.group.farmResourceQuantity(),0);}
   if(!['C01','G01'].includes(id))a.dispose();
  }
  const all=Array.from({length:100},(_,i)=>Math.floor(i/10)+':'+i%10).flatMap(id=>townPlan(id));
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){const id=i+':'+j;if(!terrainResourceCell(id))continue;const c=populateClutterZones(terrainClutterZones(id,all,{modular:true}),'cell:'+id),p=terrainResourcePlan(id,c);assert.deepEqual(p,terrainResourcePlan(id,c));record(id,p);}
  const allFamilies=new Set([...families,...WORKSHOP_RESOURCE_ROWS.map(r=>r.asset),'RES_SheetMetal','RES_FirewoodBundle'].map(id=>CAT[id].parent??id.slice(4)));
  assert.ok(Object.values(CAT).filter(d=>!d.component).every(d=>allFamilies.has(d.id.slice(4))),JSON.stringify([...allFamilies]));
  assert.ok(counts['9:1']>0&&counts['0:3']>0);console.log('Resource placement audit',JSON.stringify(counts),'distinct modeled asset IDs',families.size,'native rack rows',WORKSHOP_RESOURCE_ROWS.length+2);
 }finally{farm?.dispose();clinic.dispose();lib.dispose();reset();}
});
test('host gather, capacity failure, bounded return, crafting, exact visual depletion and save/eviction conserve stock',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile',serviceWaste:true}),a=lib.instantiate('A01'),root=new T.Group(),errors=[],world=createResourceWorld({onError:(...e)=>errors.push(e)}),owner='site:A01';
 try{
  const state=newGame(a.entry.position);state.player.inventory={};world.bindState(state);world.mount(owner,root,a,[]);const rows=world.records(owner);assert.equal(rows.length,3);const wood=rows.find(r=>r.spec.item==='wood'),id=wood.ledger.id,stock=wood.spec.quantity;
  state.player.position=[...wood.spec.worldApproach];const original=state.world.containers[id].wood;assert.equal(original,stock);
  state.player.capacity=.1;assert.equal(world.transact(id,'wood',1),false);assert.equal(wood.handle.state.quantity.value,stock);assert.equal(state.world.containers[id].wood,stock);
  state.player.capacity=16;assert.ok(wood.handle.requestHostAction('gather',{quantity:1}).ok);assert.equal(wood.handle.state.quantity.value,stock-1);assert.equal(state.player.inventory.wood,1);
  assert.ok(world.transact(id,'wood',1,'put'));assert.equal(wood.handle.state.quantity.value,stock);assert.equal(state.player.inventory.wood,undefined);
  assert.ok(world.transact(id,'wood',stock));assert.equal(wood.handle.state.quantity.value,0);assert.equal(wood.handle.root.visible,false);
  assert.equal(world.transact(id,'wood',1),false);assert.equal(world.transact(id,'scrap',1,'put'),false);
  assert.equal(wood.handle.requestHostAction('construct',{quantity:1}).ok,false);
  state.player.inventory.scrap=3;assert.ok(craft(state,'tool'));assert.equal(state.player.inventory.wood,stock-1);assert.equal(state.player.inventory.tool,1);
  const persisted=validateSave(JSON.parse(JSON.stringify(state)));world.remove(owner);assert.equal(root.children.length,0);world.bindState(persisted);world.mount(owner,root,a,[]);assert.equal(world.records(owner).find(r=>r.spec.item==='wood').handle.state.quantity.value,0);
  assert.equal(world.transact(id,'wood',1,'take'),false);assert.ok(world.transact(id,'wood',1,'put'));assert.equal(persisted.world.containers[id].wood,1);
  world.tick([],{actorPosition:persisted.player.position,resourceTime:0});assert.equal(world.transact(id,'wood',1),false);assert.equal(world.stats().nodes,0);assert.deepEqual(errors,[]);
 }finally{world.close();a.dispose();lib.dispose();reset();}assert.equal(root.children.length,0);
});
test('native resource factory instancing handles repeated fasteners, release and source stock projections',()=>{
 const reset=installCanvasDouble(),kit=createResourceAssetKit({THREE:T});try{const h=kit.create('RES_FastenerBox',{instanceId:'test:fasteners',arrangement:'container',variantId:'nails',quantity:20,lod:1});let instances=0,draws=0,triangles=0;h.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(o.isInstancedMesh)instances+=o.count;}});assert.ok(instances>1);assert.ok(draws<20);console.log('Native organizer repeated fasteners',JSON.stringify({draws,instances,triangles}));h.dispose();assert.equal(kit.resources().instances,0);}finally{kit.dispose();reset();}assert.deepEqual(kit.resources(),{geometries:0,materials:0,textures:0,instances:0});
});
