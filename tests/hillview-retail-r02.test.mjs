import test from 'node:test';import assert from 'node:assert/strict';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {retailDefinitionIds} from '../game/src/world/market-retail-r02.mjs';
import {items,newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('R02 D01 exclusive socket ownership, native dimensions, source slots and persistent stock',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;try{
 a=lib.instantiate('D01');const g=a.group,r=g.retail,m=g.model;assert.equal(retailDefinitionIds.length,11);assert.equal(r.stats().fixtures,73);assert.equal(r.stats().shelves,33);assert.equal(r.stats().checkouts,3);assert.equal(r.assets.filter(x=>x.assetId==='SMI_A03').length,10);assert.equal(r.assets.filter(x=>x.assetId==='SMI_A04').length,3);assert.equal(r.assets.filter(x=>x.assetId==='SMI_A05').length,8);assert.equal(r.assets.filter(x=>x.assetId==='SMI_A07').length,4);assert.equal(new Set(m.retailInstances.map(v=>v.id)).size,73);assert.equal(new Set(r.rows.map(v=>v.slot.id)).size,r.rows.length);assert.deepEqual(m.placementAudit().issues,[]);assert.ok(m.rooms.every(v=>v.reachable));assert.ok(!m.parts.some(p=>r.replaced.has(p.fixture)||p.fixture==='V5_CARTS'));assert.ok(!m.products.some(p=>r.replaced.has(p.fixture)));assert.ok(m.fixtureSockets.filter(f=>r.replaced.has(f.localId)).every(f=>['04-retail-interior','05-shelving'].includes(f.owner)&&!f.fallback));assert.ok(r.rows.every(v=>items[v.item]));assert.equal(new Set(a.furnishings.map(f=>f.id)).size,a.furnishings.length);assert.ok(r.assets.filter(v=>v.assetId==='SMI_A08').every(v=>v.asset.config.w===2.8&&v.asset.config.d===1.1&&v.asset.scale.toArray().every(x=>x===1)));
 const state=newGame(a.entry.position);for(const f of a.furnishings)registerContainer(state,f.id,f.loot);const row=r.rows.find(v=>v.record.assetId==='SMI_A05'),id=row.cid,item=row.item,n=state.world.containers[id][item];const batch=row.mesh;assert.ok(transfer(state,id,item,1));g.syncMarketStock(state.world.containers);assert.equal(row.mesh,batch,'depletion must not rebuild the stock batch');assert.equal(r.rows.filter(v=>v.cid===id&&v.item===item&&v.slot.occupied).length,n-1);
 const belt=r.controls.find(c=>c.key==='BELT');g.setPowerState(false);assert.equal(belt.write(true),false);assert.ok(g.refrigerationStatus().every(f=>!f.powered));g.setPowerState(true);assert.ok(belt.write(true));g.animate(.4);assert.ok(belt.record.asset.belt.offset>0);g.setPowerState(false);assert.equal(belt.record.asset.belt.target,0);g.setPowerState(true);const door=r.controls.find(c=>c.key==='LEFT_DOOR');assert.ok(door.write(true));g.animate(2);assert.ok(Math.abs(door.record.asset.motion.get('LEFT_DOOR').value)>1);assert.ok(g.getCollision().some(v=>v.id===door.id));
 const save={marketRevision:4,components:[],fixtures:[],retail:g.captureMarketRetail(),power:'on'},loaded=validateSave(state);a.dispose();a=lib.instantiate('D01');for(const f of a.furnishings)registerContainer(loaded,f.id,f.loot);a.group.restoreMarketState(save);a.group.syncMarketStock(loaded.world.containers);assert.equal(a.group.retail.rows.filter(v=>v.cid===id&&v.item===item&&v.slot.occupied).length,n-1);assert.ok(a.group.retail.controls.find(c=>c.id===door.id).read());assert.equal(a.group.retail.stats().checkouts,3);console.log('R02 slots',a.group.retail.stats());
 }finally{a?.dispose();lib.dispose();reset();}
});

const axes=p=>[[Math.cos(p.ry||0),-Math.sin(p.ry||0)],[Math.sin(p.ry||0),Math.cos(p.ry||0)]];
function overlap(a,b,tol=.025){if(Math.min(a.y+a.h/2,b.y+b.h/2)-Math.max(a.y-a.h/2,b.y-b.h/2)<=tol)return false;const A=axes(a),B=axes(b),dx=b.x-a.x,dz=b.z-a.z;for(const v of [...A,...B]){const dot=u=>Math.abs(u[0]*v[0]+u[1]*v[1]),ra=a.w/2*dot(A[0])+a.d/2*dot(A[1]),rb=b.w/2*dot(B[0])+b.d/2*dot(B[1]);if(ra+rb-Math.abs(dx*v[0]+dz*v[1])<=tol)return false;}return true;}
test('all native freezer doors, lids and checkout dynamic collision sweeps clear adjacent fixtures',()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});try{const a=lib.instantiate('D01'),g=a.group,r=g.retail;let checked=0;for(const c of r.controls.filter(c=>['LEFT_DOOR','RIGHT_DOOR','LEFT_LID','RIGHT_LID','CASH_DRAWER','STORAGE_DOOR'].includes(c.key))){c.write(true);for(let k=0;k<16;k++){g.animate(.05);const boxes=g.getCollision();for(const b of boxes.filter(b=>b.id===c.id))for(const o of boxes.filter(o=>o.retailAsset!==b.retailAsset&&o.kind!=='fixed glazing'&&o.kind!=='door jamb')){checked++;assert.equal(overlap(b,o),false,c.id+' overlaps '+(o.id??o.fixture??o.zone));}}c.write(false);g.animate(2.5);}assert.ok(checked>100000);console.log('R02 moving collider sweep comparisons',checked);a.dispose();}finally{lib.dispose();reset();}});

test('D01 sales finish reuses texture leases while occupied stock still follows the ledger',async()=>{
 const T=await import('../game/src/vendor/three.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:32,utilityQuality:'mobile'});
 const site=lib.instantiate('D01'),g=site.group,r=g.retail;
 try{
  const tile=g.mat('tile'),original=g.library.get('tile');
  assert.notEqual(tile,original);
  assert.equal(tile.map,original.map);
  assert.equal(tile.normalMap,original.normalMap);
  assert.equal(tile.roughnessMap,original.roughnessMap);
  assert.equal(tile.emissive.getHex(),0);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  tile.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/pzTraffic/);
  assert.ok(g.batches.some(mesh=>mesh.material===tile));
  const saved=newGame(site.entry.position),walk=structuredClone(site.navigation());
  for(const f of site.furnishings)registerContainer(saved,f.id,f.loot);
  const counts=new Map();for(const row of r.rows)if(row.record.zone==='Aisles')counts.set(row.cid,(counts.get(row.cid)??0)+1);
  const cid=[...counts].find(([,n])=>n>=3)?.[0],rows=r.rows.filter(row=>row.cid===cid);
  assert.ok(cid&&rows.length>=3&&rows.every(row=>row.slot.occupied));
  const data=structuredClone(saved.world.containers);
  data[cid]={[rows[0].item]:1};g.syncMarketStock(data);
  assert.equal(rows.filter(row=>row.slot.occupied).length,1);
  data[cid]={};g.syncMarketStock(data);
  assert.ok(rows.every(row=>!row.slot.occupied));
  g.syncMarketStock(saved.world.containers);
  assert.ok(rows.every(row=>row.slot.occupied));
  assert.deepEqual(site.navigation(),walk);
 }finally{site.dispose();lib.dispose();reset();}
});
