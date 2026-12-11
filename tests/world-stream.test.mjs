import test from 'node:test';import assert from 'node:assert/strict';
import {createWorldStream,nearbyCells} from '../game/src/world/world-stream.mjs';
import {queryCell,sites,scale} from '../game/src/world/layout.mjs';
const fixture=(options={})=>{const terrain=new Map(),buildings=new Map(),counts=new Map(),released=[];const world=createWorldStream({radius:0,maxNewTerrain:1,maxNewSites:1,siteCache:0,terrainCache:0,
 loadTerrain:async id=>{assert.ok(!terrain.has(id));const v={id,visible:true};terrain.set(id,v);return v;},unloadTerrain:async id=>{assert.ok(terrain.delete(id));},loadSite:async id=>{assert.ok(!buildings.has(id));const v={id,state:{open:false},visible:true};buildings.set(id,v);counts.set(id,(counts.get(id)||0)+1);return v;},unloadSite:async id=>{assert.ok(buildings.delete(id));released.push(id);},captureState:(_id,v)=>v.state,restoreState:(_id,v,state)=>{v.state=state},setVisible:(v,b)=>{v.visible=b},...options});return {world,terrain,buildings,counts,released};};
test('stream priority is deterministic and bounded to the logical map',()=>{assert.deepEqual(nearbyCells(1,1,1),['0:0','0:1','1:0','1:1']);assert.equal(nearbyCells(150,150,2).length,25);assert.throws(()=>nearbyCells(-1,0));});
test('one native site for a multi-cell parcel and no traversal before collision resources',async()=>{const {world,counts,buildings}=fixture();try{const a=sites.find(s=>s.id==='A01');const x=a.center[0]*scale,z=a.center[1]*scale;const at=nearbyCells(x,z,0)[0];let s=await world.update(x,z);assert.equal(s.terrain.length,1);const n=queryCell(at).length;assert.equal(s.sites.length,1);if(n>1)assert.equal(world.canEnterCell(at),false);for(let i=0;i<n;i++)s=await world.update(x,z);assert.ok(world.canEnterCell(at));assert.ok(buildings.has('A01'));const x2=18*scale,z2=20.5*scale;for(let i=0;i<queryCell(nearbyCells(x2,z2,0)[0]).length+1;i++)await world.update(x2,z2);assert.ok(buildings.has('A01'));assert.equal(counts.get('A01'),1);}finally{await world.close();}});
test('site state survives eviction, reload and save migration into a fresh stream',async()=>{const f=fixture({supportedSites:['A01']});try{await f.world.update(64,74);assert.ok(f.buildings.has('A01'));f.buildings.get('A01').state.open=true;await f.world.update(1,1);assert.equal(f.buildings.size,0);await f.world.update(64,74);assert.equal(f.buildings.get('A01').state.open,true);assert.equal(f.counts.get('A01'),2);const save=await f.world.saveSnapshot();const g=fixture({supportedSites:['A01']});try{g.world.loadSnapshot(save);await g.world.update(64,74);assert.equal(g.buildings.get('A01').state.open,true);}finally{await g.world.close();}}finally{await f.world.close();assert.equal(f.terrain.size,0);assert.equal(f.buildings.size,0);}});
test('unsupported parcels are explicitly reported and concurrent updates serialize',async()=>{const f=fixture({supportedSites:[]});const [first,last]=await Promise.all([f.world.update(210,130),f.world.update(1,1)]);assert.ok(first.unsupported.includes('C01'));assert.equal(first.ready.length,0);assert.equal(last.requested[0],'0:0');await Promise.all([f.world.close(),f.world.close()]);assert.equal(f.terrain.size,0);await assert.rejects(f.world.update(1,1),/closed/);});

test('failed site shutdown still drains terrain and revokes traversal permission',async()=>{
 let f;f=fixture({supportedSites:['A01'],unloadSite:async id=>{assert.ok(f.buildings.delete(id));throw Error('injected site disposal failure');}});
 await f.world.update(64,74);assert.ok(f.buildings.has('A01'));assert.ok(f.terrain.size>0);
 const closing=f.world.close();assert.equal(f.world.close(),closing);await assert.rejects(closing,AggregateError);assert.equal(f.buildings.size,0);assert.equal(f.terrain.size,0);assert.equal(f.world.canEnterCell('2:2'),false);assert.deepEqual(f.world.snapshot(),{requested:[],terrain:[],sites:[],ready:[],unsupported:[]});
});

test('per-frame active views are reused, read-only, and replaced on cell changes',async()=>{
 const {world}=fixture({supportedSites:['A01']});
 try{
  await world.update(64,74);
  const buildings=world.activeBuildings(),terrain=world.activeTerrain();
  assert.deepEqual(buildings.map(a=>a.id),['A01']);assert.equal(terrain.length,1);
  assert.ok(Object.isFrozen(buildings)&&Object.isFrozen(terrain));
  assert.throws(()=>buildings.pop(),TypeError);
  for(let i=0;i<100;i++){assert.equal(world.activeBuildings(),buildings);assert.equal(world.activeTerrain(),terrain);}
  await world.update(64,74);
  assert.equal(world.activeBuildings(),buildings);assert.equal(world.activeTerrain(),terrain);
  await world.update(1,1);assert.deepEqual(world.activeBuildings(),[]);
  assert.notEqual(world.activeTerrain(),terrain);assert.deepEqual(world.activeTerrain().map(a=>a.id),['0:0']);
  await world.update(64,74);assert.notEqual(world.activeBuildings()[0],buildings[0]);
 }finally{await world.close();}
 assert.deepEqual(world.activeBuildings(),[]);assert.deepEqual(world.activeTerrain(),[]);
});

test('active views stop exposing evicted objects before asynchronous disposal completes',async()=>{
 let mark,release;const entered=new Promise(r=>{mark=r;}),done=new Promise(r=>{release=r;});
 let f;f=fixture({supportedSites:['A01'],unloadSite:async id=>{f.buildings.delete(id);mark();await done;}});
 try{
  await f.world.update(64,74);assert.equal(f.world.activeBuildings()[0].id,'A01');
  const change=f.world.update(1,1);await entered;
  assert.equal(f.world.canEnterCell('2:2'),false);
  assert.deepEqual(f.world.activeBuildings(),[]);
  release();await change;
 }finally{release();await f.world.close();}
});

test('snapshot capture serializes against later streaming and retirement',async()=>{
 let release,entered,blocking=false;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);
 const f=fixture({supportedSites:['A01'],captureState:async(_id,v)=>{if(blocking){entered();await gate;}return v.state;}});
 try{await f.world.update(64,74);f.buildings.get('A01').state.open=true;blocking=true;
 const snapshot=f.world.saveSnapshot();await started;const update=f.world.update(1,1);assert.ok(f.buildings.has('A01'));release();
 assert.equal((await snapshot).A01.open,true);await update;assert.equal(f.buildings.size,0);
 }finally{release();await f.world.close();}
});
test('failed capture during eviction cannot silently replace persistent state with defaults or save partial world',async()=>{
 let failing=false;const f=fixture({supportedSites:['A01'],captureState:(_id,v)=>{if(failing)throw Error('capture failed');return v.state;}});
 try{await f.world.update(64,74);f.buildings.get('A01').state.open=true;failing=true;await assert.rejects(f.world.update(1,1),AggregateError);
 await assert.rejects(f.world.saveSnapshot(),/last good save preserved/);failing=false;await f.world.update(64,74);assert.equal(f.buildings.has('A01'),false);assert.equal(f.world.canEnterCell('2:2'),false);
 }finally{await f.world.close();}
});

test('closing a world cancels a queued update before it allocates any terrain or sites',async()=>{
 let terrainLoads=0,siteLoads=0;
 const world=createWorldStream({radius:0,
  loadTerrain:async(id)=>{terrainLoads++;return {id};},unloadTerrain:()=>{},
  loadSite:async(id)=>{siteLoads++;return {id};},unloadSite:()=>{}
 });
 const queued=world.update(64,74),result=Promise.allSettled([queued,world.close()]);
 const [update,close]=await result;
 assert.equal(update.status,'rejected','closing must reject unpublished queued work');
 assert.match(update.reason.message,/World stream closed/);
 assert.equal(close.status,'fulfilled');
 assert.deepEqual([terrainLoads,siteLoads],[0,0]);
 assert.deepEqual(world.snapshot(),{requested:[],terrain:[],sites:[],ready:[],unsupported:[]});
});

test('closing drains an active stream operation but does not start the next queued update',async()=>{
 let begin,release;const started=new Promise(r=>begin=r),gate=new Promise(r=>release=r),loaded=[],retired=[];
 const world=createWorldStream({radius:0,
  loadTerrain:async(id)=>{loaded.push(id);begin();await gate;return {id};},unloadTerrain:id=>retired.push(id),
  loadSite:async(id)=>({id}),unloadSite:()=>{}
 });
 const active=world.update(1,1);await started;
 const queued=world.update(64,74),closing=world.close(),result=Promise.allSettled([active,queued,closing]);
 release();
 const [first,next,closed]=await result;
 assert.equal(first.status,'fulfilled');
 assert.equal(next.status,'rejected');assert.match(next.reason.message,/World stream closed/);
 assert.equal(closed.status,'fulfilled');
 assert.deepEqual(loaded,['0:0']);assert.deepEqual(retired,['0:0']);
});

test('stable world updates do not rewrite terrain or site visibility',async()=>{
 let writes=0;const f=fixture({supportedSites:['A01'],setVisible:(v,value)=>{writes++;v.visible=value;}});
 try{
  await f.world.update(64,74);assert.equal(writes,2);
  const active=f.world.activeBuildings()[0];for(let i=0;i<5;i++)await f.world.update(64,74);
  assert.equal(writes,2);assert.equal(active.visible,true);
  await f.world.update(1,1);assert.equal(writes,3);
  await f.world.update(64,74);assert.equal(writes,5);assert.equal(f.world.activeBuildings()[0].visible,true);
 }finally{await f.world.close();}
});

test('initial site state becomes immutable once the first update is queued',async()=>{
 const f=fixture({supportedSites:['A01']});f.world.loadSnapshot({A01:{open:false}});
 const first=f.world.update(64,74);
 try{
  assert.throws(()=>f.world.loadSnapshot({A01:{open:true}}),/before world streaming/);
  await first;
  assert.equal(f.buildings.get('A01').state.open,false);
 }finally{await first;await f.world.close();}
});
test('failed initial snapshot does not partially replace an accepted snapshot',async()=>{
 const f=fixture({supportedSites:['A01','A02']});
 try{
  f.world.loadSnapshot({A01:{open:false}});
  assert.throws(()=>f.world.loadSnapshot({A01:{open:true},A02:()=>{}}));
  await f.world.update(64,74);assert.equal(f.buildings.get('A01').state.open,false);
 }finally{await f.world.close();}
});
