import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {CAT,createRawInstance,createTrafficInfrastructureKit} from '../game/src/assets/infrastructure/traffic.mjs';
import {townPlan,createTownDressing} from '../game/src/world/town-dressing.mjs';
import {createTrafficVisualClock,trafficVisualPatch,mountTrafficSignal,prepareTrafficDisplayVariants,stopBarPlan} from '../game/src/world/traffic-dressing.mjs';
import {roadNodes,roadSection,scale,sites} from '../game/src/world/layout.mjs';
import {surfaceAt,heightAt} from '../game/src/world/civil-mesh.mjs';
import {createModularRoadSystem,roadModulePlan,validateRoadPlan} from '../game/src/world/modular-roads.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const plans=()=>Array.from({length:100},(_,i)=>townPlan(Math.floor(i/10)+':'+i%10)).flat();
const fixtures=()=>plans().filter(p=>p.trafficFixture);
const keys=['asphalt2','asphaltSide','gutter','curb','concrete','joint','concreteSide','yellow2','white2','drainDark','iron','rust','repair','grateTexture','tactile','tactileDome','vegetation'];
test('all 54 R03 definitions remain native across 3 LODs; full mast dimensions unchanged',()=>{
 assert.equal(Object.keys(CAT).length,54);assert.equal(Object.values(CAT).filter(d=>!d.component).length,11);
 for(const id of Object.keys(CAT))for(let lod=0;lod<3;lod++){const h=createRawInstance(id,{lod});try{const b=h.getBounds();assert.ok(b.tris>0,id);assert.ok([...b.min,...b.max].every(Number.isFinite),id);}finally{h.dispose();}}
 const h=createRawInstance('TRAFFIC_TrafficLightAssembly',{lod:1});try{assert.equal(h.getBounds().max[1],6);assert.equal(h.getSockets().find(s=>s.id==='arm_end').position[0],7.5);assert.ok(h.getBounds().size[0]>7.9);}finally{h.dispose();}
});
test('all four MID approaches, eight pedestrian signals and minor signs have stable owners without duplicate fixtures',()=>{
 const p=fixtures();assert.deepEqual(p,fixtures());assert.equal(new Set(p.map(a=>a.identity)).size,p.length);
 assert.equal(p.filter(a=>a.id==='TRAFFIC_TrafficLightAssembly').length,4);
 assert.equal(p.filter(a=>a.id==='TRAFFIC_PedestrianSignal').length,8);
 assert.equal(p.filter(a=>a.id==='TRAFFIC_StopSign').length,2);
 assert.equal(p.filter(a=>a.id==='TRAFFIC_ParkingSign').length,3);
 assert.ok(p.every(a=>a.identity===a.options.instanceId&&a.chunk===Math.floor(a.x/30)+':'+Math.floor(a.z/30)));
 assert.ok(p.filter(a=>a.id==='TRAFFIC_StopSign').every(a=>['WR','MR'].includes(a.junction)));
 assert.equal(plans().filter(a=>a.key==='traffic').length,p.length);
 for(const a of p)for(const b of plans())if(a.identity!==b.identity)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=a.pad+b.pad+.12-1e-7,a.identity+' overlaps '+b.identity);
});
test('all low fixture vertices avoid asphalt, full mast heads clear actual modular road surface',()=>{
 const reset=installCanvasDouble(),mats=new Map(keys.map(k=>[k,new T.MeshBasicMaterial()])),road=createModularRoadSystem({materials:mats}),kit=createTrafficInfrastructureKit({THREE:T});let clearance=Infinity;
 try{
  assert.equal(validateRoadPlan().errors.length,0);assert.equal(road.stats().connected,roadModulePlan().length);assert.equal(road.stats().features['stop-bar'],6);
  for(const p of fixtures()){
   const h=kit.create(p.id,p.options);try{
    const g=h.root;g.position.set(p.x,road.heightAt(p.x,p.z)??heightAt(p.x,p.z),p.z);g.rotation.y=p.yaw;g.updateMatrixWorld(true);
    if(p.id==='TRAFFIC_TrafficLightAssembly'){
     const w=h.getSocket('arm_end').getWorldPosition(new T.Vector3());assert.equal(surfaceAt(w.x,w.z),'asphalt',p.identity);
     assert.ok(Math.abs(w.y-g.position.y-5.855)<.002);
    }
    g.traverse(m=>{if(!m.isMesh)return;const pos=m.geometry.attributes.position,a=new T.Vector3(),im=new T.Matrix4(),wm=new T.Matrix4();
     for(let j=0;j<(m.isInstancedMesh?m.count:1);j++){wm.copy(m.matrixWorld);if(m.isInstancedMesh){m.getMatrixAt(j,im);wm.multiply(im);}for(let i=0;i<pos.count;i++){a.fromBufferAttribute(pos,i).applyMatrix4(wm);if(surfaceAt(a.x,a.z)!=='asphalt')continue;const gap=a.y-(road.heightAt(a.x,a.z)??heightAt(a.x,a.z));assert.equal(p.id,'TRAFFIC_TrafficLightAssembly',p.identity+' enters driving lane');assert.ok(gap>=4.3,p.identity+' inadequate clearance '+gap);clearance=Math.min(clearance,gap);}}
    });
   }finally{h.dispose();}
  }
  assert.ok(Number.isFinite(clearance));console.log('Minimum rendered-mesh mast clearance (m)',clearance.toFixed(3));
  for(const b of stopBarPlan())for(const t of [b.near,b.far]){const [fx,fz]=b.f,x=b.center[0]+fx*b.distance+fz*t,z=b.center[1]+fz*b.distance-fx*t;assert.equal(surfaceAt(x,z),'asphalt');assert.ok(Number.isFinite(road.heightAt(x,z)));}
 }finally{kit.dispose();road.dispose();for(const m of mats.values())m.dispose();reset();}
});
test('persisted host clock drives exclusive visual phases and loss of power is dark',()=>{
 const clock=createTrafficVisualClock(),phases=new Set();
 for(let i=0;i<90;i++){const s=clock(i*48,true);phases.add(s.phase);assert.ok(!(s.ns==='green'&&s.ew==='green'));if(['walk','clearance'].includes(s.pedestrian))assert.deepEqual([s.ns,s.ew],['red','red']);assert.deepEqual(s,createTrafficVisualClock()(i*48,true));}
 assert.equal(phases.size,8);const s=clock(456,true);assert.equal(s.powered,true);const dark=clock(456,false);assert.deepEqual([dark.ns,dark.ew,dark.pedestrian],['off','off','off']);assert.equal(clock(456,undefined).powered,false);
});
test('real chunk-owned native MID signals respond to host power, preserve IDs and release on eviction',async()=>{
 const reset=installCanvasDouble(),errors=[],town=createTownDressing({onError:(kind,id,e)=>errors.push([kind,id,e.message])});
 const ids=[...new Set(fixtures().filter(p=>p.signal).map(p=>p.chunk))],tiles=ids.map(id=>({id,group:new T.Group()}));
 const frame=async(power,time)=>{town.tick(tiles,[],{power,worldTime:time,actorPosition:[roadNodes.MID[0]*scale,0,roadNodes.MID[1]*scale]});await town.whenIdle();};
 try{
  for(const t of tiles)town.registerTile(t);
  for(let i=0;i<32&&town.stats().traffic.mounted<12;i++)await frame(false,0);
  assert.equal(town.stats().traffic.mounted,12,JSON.stringify(errors));assert.equal(town.stats().traffic.ns,'off');
  const roots=()=>tiles.flatMap(t=>{const a=[];t.group.traverse(o=>{if(o.name.startsWith('traffic:r03:MID:')&&o.name.includes(':mast'))a.push(o);});return a;});
  assert.equal(roots().length,4);await frame(true,0);assert.equal(town.stats().traffic.ns,'green');assert.equal(town.stats().traffic.ew,'red');
  let lit=0;for(const g of roots())g.traverse(o=>{if(o.isMesh&&o.material?.emissiveIntensity>0&&o.material?.name?.startsWith('lit'))lit++;});assert.ok(lit>0);
  await frame(false,0);lit=0;for(const g of roots())g.traverse(o=>{if(o.isMesh&&o.material?.emissiveIntensity>0&&o.material?.name?.startsWith('lit'))lit++;});assert.equal(lit,0);
  assert.deepEqual(errors,[]);for(const t of tiles)town.removeTile(t.id);assert.equal(town.stats().traffic.mounted,0);assert.ok(tiles.every(t=>t.group.children.length===0));
 }finally{await town.close();reset();}
});

test('pedestrian visual identity changes only for visible R03 display changes, preserving the actual phase clock',()=>{
 const clock=createTrafficVisualClock(),keys=new Set(),walkKeys=new Set(),clearanceKeys=new Set(),walkSeconds=new Set();
 for(let second=0;second<45;second++){
  const s=clock(second*48,true),patch=trafficVisualPatch('pedestrian',s);keys.add(JSON.stringify(patch));
  if(s.pedestrian==='walk'){walkSeconds.add(s.countdown);walkKeys.add(JSON.stringify(patch));assert.equal(patch.countdown,0);}
  if(s.pedestrian==='clearance'){clearanceKeys.add(JSON.stringify(patch));assert.equal(patch.countdown,s.countdown);}
 }
 assert.equal(walkSeconds.size,7);assert.equal(walkKeys.size,1);assert.equal(clearanceKeys.size,4);assert.equal(keys.size,6);
 assert.deepEqual(trafficVisualPatch('pedestrian',clock(20*48,false)),{power:false,pedestrian:'off',countdown:0});
 // Native raw descriptors differ only in an invisible display material key.
 const p=fixtures().find(p=>p.signal==='pedestrian');
 const h=(countdown)=>createRawInstance(p.id,{...p.options,instanceId:'parity',pedestrian:'walk',power:true,countdown});
 const a=h(7),b=h(0);
 try{
  const shape=raw=>JSON.stringify(raw,(key,value)=>typeof value==='string'?value.replace(/graphic~ped_walk~\d+~0/g,'graphic~ped_walk~0~0'):value);
  assert.equal(shape(a.raw),shape(b.raw));assert.deepEqual(a.getCollisionDescriptors(),b.getCollisionDescriptors());assert.deepEqual(a.getSockets(),b.getSockets());assert.deepEqual(a.getBounds(),b.getBounds());
 }finally{a.dispose();b.dispose();}
});
test('deferred traffic creation samples the latest phase and never records unapplied state',async()=>{
 const clock=createTrafficVisualClock();let phase=clock(0,false),release,calls=0;
 const kit={create(id,options){calls++;return {id,options};}};
 const deferred=new Promise(r=>release=r);
 const request=mountTrafficSignal(deferred,'TRAFFIC_PedestrianSignal',{instanceId:'fixture'},'pedestrian',()=>phase);
 phase=clock(18*48,true);release(kit);const mounted=await request;
 assert.equal(calls,1);assert.equal(mounted.patch.pedestrian,'walk');assert.equal(mounted.handle.options.countdown,0);
 assert.deepEqual(mounted.patch,trafficVisualPatch('pedestrian',phase));
 // A phase change after construction still differs from the applied patch.
 phase=clock(25*48,true);assert.notDeepEqual(mounted.patch,trafficVisualPatch('pedestrian',phase));
 let finish,cancelled=false;const wait=new Promise(r=>finish=r);
 const retired=mountTrafficSignal(wait,'TRAFFIC_PedestrianSignal',{},'pedestrian',()=>phase,()=>cancelled);
 cancelled=true;finish(kit);assert.equal(await retired,null);assert.equal(calls,1);
});

test('traffic display preparation covers exactly the actual visible phases and retires every temporary instance',async()=>{
 const prepared=[],progress=[],live=new Set(),kit={create(id,opts){
  assert.equal(id,'TRAFFIC_PedestrianDisplay');assert.ok(!live.has(opts.instanceId));live.add(opts.instanceId);prepared.push(opts);
  return {dispose(){assert.ok(live.delete(opts.instanceId));}};
 }};
 assert.equal(await prepareTrafficDisplayVariants(kit,async p=>{assert.equal(live.size,0);progress.push(p);}),7);
 assert.deepEqual(progress.map(p=>p.completed),[0,1,2,3,4,5,6,7]);assert.ok(progress.every(p=>p.total===7));
 assert.equal(new Set(prepared.map(p=>JSON.stringify([p.power,p.pedestrian,p.countdown]))).size,7);
 assert.deepEqual(prepared.filter(p=>p.pedestrian==='clearance').map(p=>p.countdown).sort(),[1,2,3,4]);
 let calls=0;
 await assert.rejects(prepareTrafficDisplayVariants(kit,async p=>{calls++;if(p.completed===2)throw Error('cancelled');}),/cancelled/);
 assert.equal(calls,3);assert.equal(live.size,0);
});
