import test from 'node:test';import assert from 'node:assert/strict';
import {RetailShelvingFactory} from '../game/src/assets/retail/shelving.mjs';
import {SHELF_IDS} from '../game/src/world/market-shelving-plan.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {items,newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
function checkShelf(s){let o=s.config,issues=[],seen=new Set;for(let p of s.parts){if(!p.matrix.elements.every(Number.isFinite))issues.push('Nonfinite transform');}for(let slot of s.slots){if(seen.has(slot.id))issues.push('Duplicate slot '+slot.id);seen.add(slot.id);let surface=s.surfaces.find(v=>v.bay===slot.bayIndex&&v.idx===slot.shelfIndex&&(v.side<0?'front':'rear')===slot.facing);if(!surface){issues.push('Orphan slot '+slot.id);continue;}if(!slot.localPosition.every(Number.isFinite))issues.push('Invalid position');if(slot.dimensions[1]>surface.clear+.001)issues.push('Clearance: '+slot.id);if(Math.abs(slot.localPosition[0]-surface.x)+slot.dimensions[0]/2>surface.width/2+.015)issues.push('Width: '+slot.id);let localZ=(slot.localPosition[2]-surface.z)*Math.cos(surface.angle)-(slot.localPosition[1]-surface.y)*Math.sin(surface.angle);if(Math.abs(localZ)+slot.dimensions[2]/2>surface.depth/2+.015)issues.push('Depth: '+slot.id);}for(let slot of s.slots){if(slot.occupied&&slot.supportId&&!s.slots.find(x=>x.id===slot.supportId)?.occupied)issues.push('Unsupported stack '+slot.id);}if(s.collisionShapes.length!==o.bays)issues.push('Incorrect collision count');if(s.edges.length!==o.bays+1)issues.push('Incorrect bay count');if(s.attachments.length<2)issues.push('Missing connectors');return issues;}
test('source geometry checks extended to all 20 shelving definitions, 3 seeds, LOD, stock and collision',()=>{
 const reset=installCanvasDouble(),f=new RetailShelvingFactory({seed:10});try{let n=0;for(const id of SHELF_IDS)for(const seed of [10,48291,7001]){const a=f.create(id,{seed,instanceId:id+'-'+seed}),problems=checkShelf(a),first=a.slots.map(s=>s.id).join('|'),slot=a.slots.find(s=>s.occupied);let tris=[];for(const l of [0,1,2]){a.setLOD(l);let t=0;a.visual.traverse(o=>{if(o.isMesh)t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});tris.push(t);}assert.ok(tris[0]>=tris[1]&&tris[1]>=tris[2]);if(slot){a.removeProduct(slot.id);a.setLOD(0);assert.equal(slot.occupied,false);a.restoreProduct(slot.id);assert.equal(slot.occupied,true);}a.clearMerchandise();assert.ok(!a.slots.some(s=>s.occupied));a.setStockingPreset('full');assert.equal(a.slots.some(s=>s.occupied),id!=='SH13');const b=f.create(id,{seed,instanceId:a.instanceId});assert.equal(b.slots.map(s=>s.id).join('|'),first);if(id==='SH04'){a.setPowerState(false);assert.equal(a.getMetadata().powered,false);}if(id==='SH07'){assert.equal(a.config.bays,3);assert.equal(a.config.total,3);}if(id==='SH13')assert.ok(Math.abs(a.worldCollision[0].aabb.max[1]-a.config.depth)<.02);assert.deepEqual(problems,[],id+' '+seed);a.dispose();b.dispose();n++;}assert.equal(n,60);console.log('Dedicated shelving source cases',n);}finally{f.dispose();reset();}
});
test('D01 canonical shelf ownership, unchanged row envelopes, host stock, adaptive LOD and deterministic damage',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;try{a=lib.instantiate('D01');const g=a.group,r=g.retail,ss=r.assets.filter(v=>v.shelving),m=g.model;assert.equal(ss.length,33);assert.equal(ss.filter(v=>v.assetId==='SH06').length,3);assert.equal(ss.filter(v=>v.owner.includes('_SHELF_')).length,14);assert.equal(ss.filter(v=>v.owner.includes('_ENDCAP_')).length,14);assert.equal(m.fixtureSockets.filter(v=>v.owner==='05-shelving').length,30);assert.equal(m.products.length,0);assert.ok(r.rows.every(v=>items[v.item]));assert.deepEqual(m.placementAudit().issues,[]);for(const s of ss.filter(v=>v.owner.includes('_SHELF_'))){assert.equal(s.asset.config.total,4.3);assert.equal(s.asset.config.bays,4);assert.equal(s.asset.config.depth,1);assert.equal(s.asset.rotation.y,Math.PI/2);assert.equal(s.asset.interactionZones.length,8);}for(const s of ss.filter(v=>v.owner.includes('_ENDCAP_'))){assert.equal(s.asset.config.depth,.5);assert.equal(s.asset.rotation.y,s.owner.endsWith('FRONT')?0:Math.PI);}const damage=ss.map(s=>[s.asset.instanceId,s.asset.config.damageState]),state=newGame(a.entry.position);for(const f of a.furnishings)registerContainer(state,f.id,f.loot);const row=r.rows.find(v=>v.record.shelving&&v.record.zone==='Aisles'),id=row.cid,item=row.item,n=state.world.containers[id][item];state.player.capacity=100;assert.ok(transfer(state,id,item,1));g.syncMarketStock(state.world.containers);r.view([30,0,30],'low',1000);assert.equal(row.record.asset.currentLOD,2);r.view(row.record.asset.position.toArray(),'high',2000);assert.equal(row.record.asset.currentLOD,0);assert.equal(r.rows.filter(v=>v.cid===id&&v.item===item&&v.slot.occupied).length,n-1);const authored=g.captureMarketShelves();const loaded=validateSave(state);a.dispose();a=lib.instantiate('D01');a.group.restoreMarketState({marketRevision:5,components:[],fixtures:[],shelfDamage:authored,power:'on'});assert.deepEqual(a.group.captureMarketShelves(),authored);for(const f of a.furnishings)registerContainer(loaded,f.id,f.loot);a.group.syncMarketStock(loaded.world.containers);assert.deepEqual(a.group.retail.assets.filter(v=>v.shelving).map(s=>[s.asset.instanceId,s.asset.config.damageState]),damage);assert.equal(a.group.retail.rows.filter(v=>v.cid===id&&v.item===item&&v.slot.occupied).length,n-1);
 }finally{a?.dispose();lib.dispose();reset();}
});

test('D01 rebuilds only section-local stock while preserving order, masks, and depletion',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;
 try{
  a=lib.instantiate('D01');
  const r=a.group.retail,id='D01:stock:AISLE_01_ENDCAP_FRONT';
  const target=r.rows.filter(row=>row.cid===id),section=target[0].record.sec;
  assert.equal(target.length,3);
  let indexed=0;
  for(const s of r.sections.values()){
   assert.deepEqual(s.stockRows,r.rows.filter(row=>row.record.sec===s));
   indexed+=s.stockRows.length;
  }
  assert.equal(indexed,r.rows.length);
  const state=newGame(a.entry.position);
  for(const f of a.furnishings)registerContainer(state,f.id,f.loot);
  const observed=r.rows[Symbol.iterator];
  r.rows[Symbol.iterator]=()=>{throw Error('LOD rebuild walked the market-wide row list');};
  try{
   r.view([30,0,30],'low',1000);
   assert.equal(target[0].record.asset.currentLOD,2);
   for(const [item,count] of Object.entries(state.world.containers[id]))assert.ok(transfer(state,id,item,count));
   a.group.syncMarketStock(state.world.containers);
   assert.deepEqual(state.world.containers[id],{});
   assert.ok(target.every(row=>!row.slot.occupied));
   r.view(target[0].record.asset.position.toArray(),'high',2000);
   assert.equal(target[0].record.asset.currentLOD,0);
   for(const row of target){
    assert.ok(row.mesh,'near detail preserves the slot-to-mesh binding');
    const got=row.baseMatrix.clone();row.mesh.getMatrixAt(row.index,got);
    assert.deepEqual(got.elements,[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]);
   }
  }finally{delete r.rows[Symbol.iterator];assert.equal(r.rows[Symbol.iterator],observed);}
  console.log('D01 stock rows scanned per target rebuild',JSON.stringify({previous:r.rows.length,indexed:section.stockRows.length,sections:r.sections.size}));
  assert.ok(section.stockRows.length<r.rows.length/3);
 }finally{a?.dispose();lib.dispose();reset();}
});

test('D01 aisle batching preserves stock and keeps the low aisle view within its geometry budget',async()=>{
 const T=await import('../game/src/vendor/three.mjs');
 const {updateSiteView}=await import('../game/src/world/site-view.mjs');
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let site;
 try{
  site=lib.instantiate('D01');const g=site.group,r=g.retail;
  const ids=r.rows.map(row=>[row.cid,row.item,row.ordinal,row.slot.occupied]);
  const camera=new T.PerspectiveCamera(66,16/9,.15,230);
  camera.position.fromArray(site.localToWorld([-6.89,1.77,-6.25]));
  camera.lookAt(...site.localToWorld([-6.9,1.77,3.6]));camera.updateMatrixWorld();
  updateSiteView(site,camera,'low');g.updateMatrixWorld(true);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let calls=0,triangles=0;
  g.traverseVisible(o=>{
   if(!o.isMesh||o.frustumCulled&&!frustum.intersectsObject(o))return;
   calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
  });
  assert.ok(calls>0&&calls<=165,'D01 local mesh submissions '+calls);
  assert.ok(triangles>=220000&&triangles<=230000,'D01 local triangles '+triangles);
  assert.equal(ids.length,5807);
  assert.deepEqual(r.rows.map(row=>[row.cid,row.item,row.ordinal,row.slot.occupied]),ids);
  console.log('D01 low frustum',JSON.stringify({calls,triangles}));
 }finally{site?.dispose();lib.dispose();reset();}
});
