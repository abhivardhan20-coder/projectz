/* One scene-owned portable manager, using the donor's native optics and pool.
 * The save ledger alone owns battery state. No preview scene or clock. */
import * as T from '../vendor/three.mjs';
import {ADAPTER,STATE} from '../assets/equipment/portable-lighting.mjs';
import {lightPlans,lightBounds} from '../world/portable-light-layout.mjs';
import {LIGHT_DEFS,LIGHT_HOMES,LIGHT_MASS,BATTERY_ITEMS,lightRecords,carriedLights,equippedLight,seedLight,migrateLegacyLights,takeLight,storeLight,dropLight,mountLight,controlLight,controlPlacedLight,switchLight,replaceLightCells,chargeLight,stopLightCharge,tickPortableLights} from '../gameplay/portable-light-state.mjs';
import {carriedWeight,registerContainer,transfer} from '../gameplay/survival-state.mjs';
import {canOccupy,groundAt,collisionShape} from '../player/navigation.mjs';

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const own=(o,k)=>Object.hasOwn(o??{},k);
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
export const PORTABLE_BUDGET=3;
const isVisible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return !!o.parent;};
const geometryPoseKey=s=>JSON.stringify([s.door,s.tilt,s.stand,s.handle,s.hook,s.flap,s.strap,s.clip,s.cells.map(c=>c.installed)]);
const poseKey=s=>JSON.stringify([s.mode,s.condition,geometryPoseKey(s)]);
// The origin is already expressed in the collider's local axes. Keep the
// slab calculation scalar: one orientation per body, no Vector3 per ray.
function rayBox(ox,oy,oz,dx,dy,dz,hx,hy,hz,limit){
 let lo=0,hi=limit;
 for(let i=0;i<3;i++){
  const x=i===0?ox:i===1?oy:oz,d=i===0?dx:i===1?dy:dz,h=i===0?hx:i===1?hy:hz;
  if(Math.abs(d)<1e-9){if(Math.abs(x)>h)return limit;continue;}
  let p=(-h-x)/d,q=(h-x)/d;if(p>q){const swap=p;p=q;q=swap;}
  lo=Math.max(lo,p);hi=Math.min(hi,q);if(hi<lo)return limit;
 }
 return lo;
}
/* Collision-aware conservative cone/radial clipping. Stops the entire light
 * at the nearest sampled blocker; deliberately errs toward less illumination.
 * This is not a replacement for per-pixel shadow maps. */
export function clipPortableRange(world,position,forward,range,angle){
 if(!world||range<=0)return 0;let limit=range;const origin=position.toArray(),rays=[];
 if(forward){
  const f=forward.clone().normalize(),u=new T.Vector3().crossVectors(f,Math.abs(f.y)>.95?right:up).normalize(),v=new T.Vector3().crossVectors(f,u).normalize(),a=Math.tan(T.MathUtils.degToRad(Math.min(150,angle)/2));
  rays.push(f);for(let i=0;i<8;i++){const t=i*Math.PI/4;rays.push(f.clone().addScaledVector(u,a*Math.cos(t)).addScaledVector(v,a*Math.sin(t)).normalize());}
 }
 for(const site of world.stream.activeBuildings()){
  if(site.bounds.distanceToPoint(position)>range)continue;
  const local=site.worldToLocal(origin),dirs=rays.map(d=>{const p=site.worldToLocal(position.clone().add(d).toArray());return p.map((n,i)=>n-local[i]);});
  for(const raw of site.collision()){
   if(!raw||raw.blocksMovement===false)continue;const c=collisionShape(raw);if(!c||!c.half.every(n=>Number.isFinite(n)&&n>0))continue;
   const [cx,cy,cz]=c.center,[hx,hy,hz]=c.half,co=Math.cos(c.yaw),si=Math.sin(c.yaw);
   const x=local[0]-cx,z=local[2]-cz,ox=co*x-si*z,oy=local[1]-cy,oz=si*x+co*z;
   const near=Math.hypot(Math.max(0,Math.abs(ox)-hx),Math.max(0,Math.abs(oy)-hy),Math.max(0,Math.abs(oz)-hz));
   if(near>=limit)continue;
   if(!forward){limit=Math.min(limit,near);continue;}
   for(const [dx,dy,dz] of dirs){
    const hit=rayBox(ox,oy,oz,co*dx-si*dz,dy,si*dx+co*dz,hx,hy,hz,limit);if(hit<limit)limit=hit;
   }
  }
 }
 return Math.max(0,limit<range?limit-.015:range);
}
/* Static opaque parts may be combined per material without changing the
 * donor's vertices, normals, UVs, transparent optics or semantic sockets. */
export function batchStoredLamp(handle){
 const groups=new Map(),root=handle.root;root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
 root.traverseVisible(o=>{if(o.isMesh&&o.geometry.index&&!Array.isArray(o.material)&&!o.material.transparent&&o.geometry.attributes.normal&&o.geometry.attributes.uv){const key=[o.material.id,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,o.frustumCulled].join(':');const entry=groups.get(key)??{material:o.material,meshes:[]};entry.meshes.push(o);groups.set(key,entry);}});
 const batch=new T.Group(),hidden=[],v=new T.Vector3(),n=new T.Vector3();
 for(const {material,meshes} of groups.values()){if(meshes.length<2)continue;const positions=[],normals=[],uvs=[],indices=[];let offset=0;
  for(const m of meshes){const g=m.geometry,a=g.attributes,matrix=inverse.clone().multiply(m.matrixWorld),normal=new T.Matrix3().getNormalMatrix(matrix);
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);uvs.push(a.uv.getX(i),a.uv.getY(i));}
   for(let i=0;i<g.index.count;i++)indices.push(offset+g.index.getX(i));offset+=a.position.count;
   hidden.push(m);m.visible=false;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,material),source=meshes[0];m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;m.renderOrder=source.renderOrder;m.layers.mask=source.layers.mask;m.frustumCulled=source.frustumCulled;batch.add(m);
 }
 root.add(batch);return {dispose(){for(const m of hidden)m.visible=true;for(const m of batch.children)m.geometry.dispose();batch.removeFromParent();}};
}
// Host-only near-field response for the held AA torch. The native donor
// has already set the exact cutoff, angle and base intensity for this update.
export function softenHeldTorchHotspot(manager,torch,sourceRange){
 if(!torch||torch.assetId!=='LIGHT_HandheldFlashlight'||!Number.isFinite(sourceRange))return;
 const light=manager.active.get(torch)?.light,r=light?.distance;
 if(!light?.isSpotLight||r<=.02||r>=sourceRange-.02||r>=1.70)return;
 const close=1-T.MathUtils.smoothstep(r,.40,1.70);
 light.intensity*=1-.57*close;light.penumbra+=.25*close;
}
export function createPortableLightingView(camera,{scene,world,onError=()=>{},render=true}={}){
 const manager=render?new ADAPTER.PortableLightManager(T,scene,{budget:PORTABLE_BUDGET,shadowBudget:0}):null;
 const kit=render?ADAPTER.createPortableLightingKit({THREE:T,mode:'host',lightManager:manager}):null;
 const plans=new Map(),planIndex=new Map(),live=new Map(),errors=new Set();let state=null,closed=false,initialized=false,nextPlan=0,held=null,elapsed=0,peak=0,clipped=0,occlusionCache=new Map();
 function fail(id,e){if(!errors.has(id)){errors.add(id);onError('portable-light',id,e);}}
 function release(id){const v=live.get(id);if(!v)return;v.batch?.dispose();v.handle.dispose();live.delete(id);occlusionCache.delete(id);}
 function releaseHeld(){if(held){held.handle.dispose();occlusionCache.delete(held.id);held=null;}}
 function bindState(s){state=s;migrateLegacyLights(s);}
 function capture(){if(state)migrateLegacyLights(state);}
 function nearApproach(q,max=1.10){
  const p=state.player.position;if(!q||Math.abs(q[1]-p[1])>.32||dist(p,q)>max)return false;
  for(let i=0;i<=5;i++){const k=i/5,r=p.map((v,j)=>v+(q[j]-v)*k);if(!canOccupy(world,r))return false;}return true;
 }
 function refreshPlans(){
  const sites=world.stream.activeBuildings(),active=new Set(sites.map(s=>s.id));let changed=false;for(const id of plans.keys())if(!active.has(id)){plans.delete(id);changed=true;}
  for(const s of sites){const p=state.player.position;if(s.bounds.distanceToPoint(new T.Vector3(...p))>16)continue;const parent=s.group.floorFurniture?s.group.floorFurniture(0):s.group;
   if(!parent)continue;const old=plans.get(s.id);if(old?.site===s&&old.parent===parent)continue;
   try{const rows=lightPlans(s);plans.set(s.id,{site:s,parent,rows});changed=true;for(const row of rows)if(own(LIGHT_HOMES,row.id)){seedLight(state,row.id);const spec=LIGHT_HOMES[row.id],item=BATTERY_ITEMS[LIGHT_DEFS[row.asset].battery];if(spec.spares&&item)registerContainer(state,'spares:'+row.id,{[item]:spec.spares});}}catch(e){fail(s.id,e);}
  }
  if(changed){planIndex.clear();for(const {site,rows} of plans.values())for(const row of rows)planIndex.set(row.id,{site,row});}
 }
 function planEntries(){return [...planIndex.values()];}
 function getPlan(id){return planIndex.get(id);}
 function planForRecord(id,r){
  const p=getPlan(id);if(!p)return null;
  if(r.location==='home'||r.location==='stock'&&p.row.container===r.container)return p;return null;
 }
 function chooseLOD(p,d,prev=2){
  const pixels=(camera?.fov?1/Math.tan(camera.fov*Math.PI/360):1.5)*Math.max(p.footprint?.[0]??.25,p.footprint?.[1]??.25,.14)*450/Math.max(.2,d);
  return pixels>(prev===0?100:140)?0:pixels>(prev===2?42:26)?1:2;
 }
 function alignStored(v,r,p){
  const h=v.handle,root=h.root,parent=p?p.row.parent:world.root;const yaw=p?p.row.yaw:0,b=lightBounds(r.visual.assetId,r.visual,h.state.lod,yaw);
  root.rotation.set(0,yaw,0);root.position.fromArray(p?p.row.center:r.position).sub(new T.Vector3(b.center.x,b.box.min.y,b.center.z));if(root.parent!==parent)parent.add(root);
 }
 function syncStored(id,r,p){
  if(!kit)return;const pos=p?p.site.localToWorld(p.row.center):r.position;if(!pos)return;
  const d=Math.hypot(pos[0]-camera.position.x,pos[1]-camera.position.y,pos[2]-camera.position.z);
  if(d>18||p&&!isVisible(p.row.parent)){release(id);return;}
  const old=live.get(id),lod=chooseLOD(p?.row??{},d,old?.lod),key=poseKey(r.visual);
  let v=old;
  if(v&&(v.lod!==lod||v.key!==key||v.parent!==(p?p.row.parent:world.root))){release(id);v=null;}
  if(!v){
   let h;try{h=kit.create(r.visual.assetId,{instanceId:id,lod,condition:r.visual.condition});if(!h.syncHostState(r.visual))throw Error('Rejected stored host state');v={handle:h,lod,key,parent:p?p.row.parent:world.root,batch:null,position:pos};alignStored(v,r,p);if(!h.isPowered)v.batch=batchStoredLamp(h);live.set(id,v);}catch(e){h?.dispose();fail(id,e);return;}
  }else if(v.handle.isPowered)v.handle.syncHostState(r.visual);
 }
 function syncHeld(){
  const e=equippedLight(state);if(!kit||!e){releaseHeld();return;}
  const [id,r]=e;release(id);if(!held||held.id!==id||held.mount!==r.mount){releaseHeld();let h;try{h=kit.create(r.visual.assetId,{instanceId:id,lod:0,condition:r.visual.condition});h.root.name='Player portable '+id;camera.add(h.root);held={id,mount:r.mount,handle:h};h.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});}catch(e){h?.dispose();fail(id,e);return;}}
  // The host ledger replaces visual records on commands and charge ticks.
  // An unchanged record needs no pose/anchor traversal. The camera parent and
  // light manager still update the world-space emitter every rendered frame.
  const h=held.handle;if(held.visual===r.visual)return;if(!h.syncHostState(r.visual)){fail(id,Error('Rejected equipped host state'));return;}
  // Charge-only changes affect intensity, not the native pose or mount socket.
  // The light manager still follows the camera and the current charge.
  held.visual=r.visual;const key=geometryPoseKey(r.visual);if(held.poseKey===key)return;held.poseKey=key;
  const root=h.root,head=r.mount==='head',sockets=h.sockets,socket=sockets[head?'SOCKET_HEAD_MOUNT':'SOCKET_GRIP']??sockets.SOCKET_CARRY??sockets.SOCKET_PICKUP;
  const anchor=socket?.position??new T.Vector3();root.rotation.set(0,Math.PI,0);
  const desired=new T.Vector3(...(head?[0,.115,.015]:[.24,-.24,-.47]));
  root.position.copy(desired).sub(anchor.clone().applyQuaternion(root.quaternion));
  // The first-person camera represents the existing player's head. Its
  // own head-mounted geometry is intentionally not rendered across the eyes.
  if(head)root.traverse(o=>{if(o.isMesh)o.visible=false;});
  root.updateWorldMatrix(true,true);
 }
 function activePlaced(id){const r=state.world.portableLights[id],p=planForRecord(id,r),pos=p?p.site.localToWorld(p.row.center):r.position;return !!pos&&dist(pos,state.player.position)<=16&&(r.location==='drop'||p&&isVisible(p.row.parent));}
 function canCharge(){return !!(world.workshop?.nearFixture('charger',world)&&state.world.power&&!state.world.workshopCharging);}
 function tick(dt){if(!state||!initialized)return;tickPortableLights(state,dt,carriedLights(state).some(([,r])=>r.visual.charging)&&canCharge(),activePlaced);}
 function update(s,dt=.016){
  if(closed)return;if(state!==s)bindState(s);elapsed+=Math.max(0,dt);
  if(elapsed>=nextPlan){nextPlan=elapsed+.30;capture();refreshPlans();const wanted=new Set();
   for(const [id,r] of lightRecords(state)){if(r.location==='carried')continue;const p=planForRecord(id,r);if(p||r.location==='drop'){wanted.add(id);syncStored(id,r,p);}}
   for(const id of live.keys())if(!wanted.has(id))release(id);
  }
  syncHeld();initialized=true;
  if(manager){
   // Recompute collision cutoff at most 10 times per second per active emitter,
   // or on significant aim movement. Always update optical orientation.
   manager.update(camera.getWorldPosition(new T.Vector3()),held?.handle,{host:true,maxDistance:18,clipRange:(h,p,f,range,angle)=>{
    const old=occlusionCache.get(h.instanceId);if(old&&old.inputRange===range&&old.angle===angle&&elapsed-old.at<.10&&old.p.distanceToSquared(p)<.0025&&(!f&&!old.f||f&&old.f&&f.dot(old.f)>.999))return old.range;
    const r=clipPortableRange(world,p,f,range,angle);occlusionCache.set(h.instanceId,{at:elapsed,p:p.clone(),f:f?.clone(),inputRange:range,angle,range:r});if(r<range-.02)clipped++;return r;
   }});softenHeldTorchHotspot(manager,held?.mount==='hand'?held.handle:null,held?.visual?.range);peak=Math.max(peak,manager.stats.active);
  }
 }
 function nearby(){
  if(!state)return [];const rows=[];
  for(const [id,r] of lightRecords(state)){
   const p=planForRecord(id,r);if(p&&isVisible(p.row.parent)&&nearApproach(p.site.localToWorld(p.row.approach))||r.location==='drop'&&nearApproach(r.position,1.2))rows.push({id,record:r,definition:LIGHT_DEFS[r.visual.assetId]});
  }
  return rows;
 }
 function spares(){return planEntries().filter(({site,row})=>nearApproach(site.localToWorld(row.approach))&&isVisible(row.parent)).flatMap(({row})=>Object.entries(state.world.containers['spares:'+row.id]??{}).filter(([,n])=>n>0).map(([item,count])=>({id:'spares:'+row.id,item,count})));}
 function take(id){if(!nearby().some(v=>v.id===id)||!takeLight(state,id,carriedWeight(state)))return false;release(id);return true;}
 function takeSpare(id,item){return spares().some(v=>v.id===id&&v.item===item)&&transfer(state,id,item,1);}
 function takeStock(id,container){const r=state.world.portableLights?.[id];if(!r||r.location!=='stock'||r.container!==container)return false;const ok=takeLight(state,id,carriedWeight(state));if(ok)release(id);return ok;}
 function store(id,container){const ok=storeLight(state,id,container);if(ok&&held?.id===id)releaseHeld();return ok;}
 function drop(id){
  const r=state.world.portableLights?.[id];if(!r||r.location!=='carried')return false;
  const b=lightBounds(r.visual.assetId,r.visual,2),radius=Math.hypot(b.size.x,b.size.z)/2+.045,p=state.player.position;
  for(const d of [.28,.47,.7,1])for(const a of [0,.75,-.75,Math.PI/2,-Math.PI/2,Math.PI]){
   const yaw=state.player.yaw+a,x=p[0]-Math.sin(yaw)*d,z=p[2]-Math.cos(yaw)*d,y=groundAt(world,x,z,p[1],.16),q=[x,y,z];
   if(Math.abs(y-p[1])>.12||!canOccupy(world,q,{radius,height:b.size.y+.035})||!nearApproach(q,1.15))continue;
   if([[-1,-1],[-1,1],[1,-1],[1,1]].some(([sx,sz])=>Math.abs(groundAt(world,x+sx*b.size.x/2,z+sz*b.size.z/2,y,.15)-y)>.045))continue;
   if(lightRecords(state).some(([k,v])=>k!==id&&v.location==='drop'&&Math.abs(v.position[1]-y)<.4&&dist(v.position,q)<radius+.22))continue;
   if(dropLight(state,id,q)){if(held?.id===id)releaseHeld();nextPlan=0;return true;}
  }return false;
 }
 function control(id,c){return controlLight(state,id,c);}
 function placed(id,mode){const ok=controlPlacedLight(state,id,mode,nearby().some(v=>v.id===id));if(ok){release(id);nextPlan=0;}return ok;}
 return {bindState,capture,tick,update,nearby,spares,take,takeSpare,takeStock,store,drop,control,placed,
  mount:(id,m)=>mountLight(state,id,m),switch:()=>switchLight(state),replace:id=>replaceLightCells(state,id),
  canCharge,charge:id=>chargeLight(state,id,canCharge()),stopCharge:id=>stopLightCharge(state,id),
  rows:()=>carriedLights(state).map(([id,record])=>({id,record,definition:LIGHT_DEFS[record.visual.assetId],mass:LIGHT_MASS[record.visual.assetId]})),
  stock:container=>lightRecords(state).filter(([,r])=>r.location==='stock'&&r.container===container).map(([id,record])=>({id,record,definition:LIGHT_DEFS[record.visual.assetId]})),
  stats:()=>({on:!!held?.handle.isPowered,nativeModel:!!held,held:held?.id??null,active:manager?.stats?.active??0,spots:manager?.stats?.spots??0,points:manager?.stats?.points??0,shadows:manager?.stats?.shadows??0,pool:manager?.stats?.pool??0,peak,clipped,resources:kit?.resources??null,plans:planEntries().map(({row})=>({id:row.id,site:row.site,center:row.center,approach:row.approach,support:row.support})),visible:[...live].map(([id,v])=>({id,lod:v.lod,position:v.position})),carried:carriedLights(state).map(([id,r])=>({id,mount:r.mount,mode:r.visual.mode,charge:r.visual.charge})),failed:[...errors]}),
  close(){closed=true;releaseHeld();for(const id of live.keys())release(id);kit?.dispose();manager?.dispose();plans.clear();planIndex.clear();occlusionCache.clear();}
 };
}
