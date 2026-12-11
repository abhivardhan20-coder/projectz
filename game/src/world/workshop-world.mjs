import {canUsePoweredBench,chargedPercent} from '../gameplay/charging-policy.mjs';
/* Stream-owned native workshop equipment. The inventory ledger is the sole
 * authority for pickup/return/drop; native controls supply visual mechanics.
 * Stored parts are batched by their original materials; only one equipped
 * tool and an in-use charger are dynamic. */
import * as T from '../vendor/three.mjs';
import {W,createWorkshopToolKit} from '../assets/equipment/workshop.mjs';
import {TOOL_ITEMS,isWorkshopItem,controlsFor,mechanicalAsset,equipWorkshop,setWorkshopControl,stopWorkshopCharge,dropId,validToolContainer} from '../gameplay/workshop-state.mjs';
import {transfer,registerContainer} from '../gameplay/survival-state.mjs';
import {workshopPlan,toolEnvelope} from './workshop-layout.mjs';
import {groundAt,canOccupy} from '../player/navigation.mjs';
import {surfaceAt} from './civil-mesh.mjs';

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const closeTo=(a,b,r=1.4)=>distance(a,b)<r;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const triCount=m=>Math.min(m.geometry.index?.count??m.geometry.attributes.position.count,m.geometry.drawRange.count??Infinity)/3*(m.isInstancedMesh?m.count:1);
const meshes=root=>{let n=0,t=0;root.traverseVisible(o=>{if(o.isMesh){n++;t+=triCount(o);}});return {draws:n,triangles:t};};
const disposeBatch=b=>{if(!b)return;b.removeFromParent();b.traverse(o=>{if(o.userData.workshopMerged)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});b.clear();};

// Merge opaque parts without simplifying the donor. Keep transparent
// material sorting and drawRange intact. Repeated identical opaque parts
// can instead share one instanced geometry. Never merge moving held nodes.
export function batchStoredTool(root){
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),group=new T.Group(),sets=new Map(),matrix=new T.Matrix4();
 group.name='Workshop static material batches';
 root.traverseVisible(o=>{
  if(!o.isMesh)return;const g=o.geometry,mat=o.material,local=inverse.clone().multiply(o.matrixWorld);
  const count=Math.min(g.index?.count??g.attributes.position.count,g.drawRange.count??Infinity);
  if(!count)return;
  if(Array.isArray(mat)||mat.transparent||g.drawRange.start!==0||count!==(g.index?.count??g.attributes.position.count)){
   const m=new T.Mesh(g,mat);m.matrix.copy(local);m.matrixAutoUpdate=false;m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;group.add(m);return;
  }
  const key=mat.uuid+':'+o.castShadow+':'+o.receiveShadow,arr=sets.get(key)??[];arr.push({g,mat,local,cast:o.castShadow,receive:o.receiveShadow});sets.set(key,arr);
 });
 for(const entries of sets.values()){
  const byGeo=new Map();for(const e of entries){const a=byGeo.get(e.g)??[];a.push(e);byGeo.set(e.g,a);}
  const remaining=[];
  for(const [g,a] of byGeo){
   if(a.length<5){remaining.push(...a);continue;}
   const im=new T.InstancedMesh(g,a[0].mat,a.length);a.forEach((e,i)=>im.setMatrixAt(i,e.local));im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.castShadow=a[0].cast;im.receiveShadow=a[0].receive;group.add(im);
  }
  if(!remaining.length)continue;
  if(remaining.length===1){const e=remaining[0],m=new T.Mesh(e.g,e.mat);m.matrix.copy(e.local);m.matrixAutoUpdate=false;m.castShadow=e.cast;m.receiveShadow=e.receive;group.add(m);continue;}
  let vc=0,ic=0;for(const e of remaining){vc+=e.g.attributes.position.count;ic+=e.g.index?.count??e.g.attributes.position.count;}
  const p=new Float32Array(vc*3),n=new Float32Array(vc*3),uv=new Float32Array(vc*2),ix=new Uint32Array(ic);
  const v=new T.Vector3(),normal=new T.Vector3(),nm=new T.Matrix3();let vo=0,io=0;
  for(const {g,local} of remaining){
   const pos=g.attributes.position,norm=g.attributes.normal,tex=g.attributes.uv;nm.getNormalMatrix(local);
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(local).toArray(p,(vo+i)*3);
    normal.fromBufferAttribute(norm,i).applyNormalMatrix(nm).toArray(n,(vo+i)*3);
    if(tex){uv[(vo+i)*2]=tex.getX(i);uv[(vo+i)*2+1]=tex.getY(i);}
   }
   const count=g.index?.count??pos.count;for(let i=0;i<count;i++)ix[io+i]=vo+(g.index?g.index.getX(i):i);io+=count;vo+=pos.count;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();g.computeBoundingBox();
  const e=remaining[0],m=new T.Mesh(g,e.mat);m.userData.workshopMerged=true;m.castShadow=e.cast;m.receiveShadow=e.receive;group.add(m);
 }
 return group;
}
export function mountAtGrip(handle,position=[.32,-.29,-.62],rotation=[-.18,-.95,.12]){
 const root=handle.root,socket=handle.getSocket('GRIP')??handle.getSocket('GRIP_-1');
 if(!socket)return false;
 root.updateWorldMatrix(true,true);const from=root.matrixWorld.clone().invert().multiply(socket.matrixWorld),target=new T.Matrix4().compose(new T.Vector3(...position),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(1,1,1));
 target.multiply(from.invert()).decompose(root.position,root.quaternion,root.scale);root.updateMatrix();return true;
}
const supportedSites=new Set(['E01','A01','A06','B01','B02','C01','D01','F01','G01']);
export function createWorkshopWorld({parent,onError=()=>{}}={}){
 const root=new T.Group();root.name='Hillview native workshop drops';parent?.add(root);
 const owners=new Map(),drops=new Map();let state=null,held=null,heldKit=null,dropKit=null,closed=false,activeSites=[],lastSync=0;
 function registerSite(site){if(closed||!supportedSites.has(site.id)||owners.has(site.id))return;owners.set(site.id,{site,plan:null,rows:[],next:0,kit:null});}
 function ensurePlan(o){if(!o.plan)o.plan=workshopPlan(o.site);return o.plan;}
 function ownControls(r){
  if(!state)return r.spec.controls;
  if(r.spec.mechanical)return controlsFor(state,r.spec.mechanical);
  if(r.spec.charger){const charge=controlsFor(state,'tool_drill').charge;return {...r.spec.controls,charge,battery:state.world.workshopCharging?1:0,charging:state.world.workshopCharging?1:0};}
  return r.spec.controls;
 }
 function stockVisible(r){const s=r.spec;if(!s.item||!state)return true;return (state.world.containers[s.ledger]?.[s.item]??0)>0;}
 function rebuild(r){
  r.handle.root.visible=true;disposeBatch(r.batch);r.batch=batchStoredTool(r.handle.root);r.root.add(r.batch);r.handle.root.visible=false;
 }
 function newRow(o,spec,lod=2){
  o.kit??=createWorkshopToolKit({THREE:T});const h=o.kit.create(spec.asset,{instanceId:spec.id,lod,condition:spec.condition,wear:.45,seed:spec.seed,state:spec.controls});
  const wrapper=new T.Group();wrapper.name='Workshop detail:'+spec.id;wrapper.rotation.y=spec.yaw??0;
  // Centre the initial donor envelope on its exact support, then keep its
  // origin fixed through mechanical transitions, including a hinged lid.
  const b=h.getBounds(),base=new T.Vector3(b.center[0],b.min[1],b.center[2]).applyAxisAngle(new T.Vector3(0,1,0),spec.yaw??0);
  wrapper.position.fromArray(spec.position).sub(base);wrapper.add(h.root);o.site.group.add(wrapper);
  const r={spec,handle:h,root:wrapper,batch:null,lod,state:structuredClone(spec.controls),visible:true};o.rows.push(r);rebuild(r);return r;
 }
 function syncRow(r,actor){
  const visible=stockVisible(r),s=r.spec,desired=ownControls(r);let change=!same(r.state,desired);
  if(change){r.handle.root.visible=true;r.handle.restore({...r.handle.serialize(),mechanicalControls:desired,lod:r.lod});r.state=structuredClone(desired);if(s.charger&&desired.charging){disposeBatch(r.batch);r.batch=null;r.handle.root.visible=true;}else rebuild(r);}
  r.visible=visible;r.root.visible=visible;
  if(actor&&s.indoor){const o=owners.get(s.id.split(':')[0]),local=o?.site.worldToLocal(actor);
   if(local){const dist=distance(local,s.approach);r.root.visible=visible&&dist<24&&Math.abs(local[1]-s.approach[1])<3;}
  }
 }
 function sync(){if(!state)return;for(const o of owners.values())for(const r of o.rows)syncRow(r,state.player.position);}
 function removeSite(id){const o=owners.get(id);if(!o)return;owners.delete(id);for(const r of o.rows){disposeBatch(r.batch);r.handle.dispose();r.root.removeFromParent();}o.kit?.dispose();}
 function bindState(s){state=s;stopWorkshopCharge(s);sync();}
 function reachable(world,p,q,r=1.35){
  if(!closeTo(p,q,r))return false;
  if(!world)return true;
  for(let t=.15;t<1;t+=.18){const v=p.map((a,i)=>a+(q[i]-a)*t);if(!canOccupy(world,v,{radius:.10,height:.8}))return false;}return true;
 }
 function siteActive(o){return activeSites.includes(o.site)||o.site.group.visible;}
 function canSearch(id,p,world){
  if(!state||!p)return false;
  if(id.startsWith('workshop:drop:')){const k=id.slice('workshop:drop:'.length),q=state.world.workshopDrops?.[k];return !!q&&reachable(world,p,q,1.4);}
  for(const o of owners.values()){
   if(o.site.id!==id.split(':')[0]||!siteActive(o))continue;
   for(const s of ensurePlan(o).rows)if(s.ledger===id&&reachable(world,p,o.site.localToWorld(s.approach)))return true;
  }return false;
 }
 function canStore(id,item){return validToolContainer(item,id)&&(!id.startsWith('workshop:drop:')||id===dropId(item)&&!!state?.world.workshopDrops?.[item]);}
 function transact(id,item,dir,world){
  if(!state||!canSearch(id,state.player.position,world)||!canStore(id,item))return false;
  if(!transfer(state,id,item,1,dir))return false;sync();return true;
 }
 function nearestDrop(p,best,world){
  for(const [item,q] of Object.entries(state?.world.workshopDrops??{})){if(!reachable(world,p,q,1.4))continue;const d=distance(p,q);if(!best||d<best.distance||!best.id.startsWith('workshop:drop:')&&d<1)best={id:dropId(item),label:TOOL_ITEMS[item].name,distance:d,type:'container'};}
  return best;
 }
 function nearFixture(key,world){
  const p=state?.player.position;if(!p)return null;
  for(const o of owners.values())if(o.site.id==='E01'&&siteActive(o)&&distance(p,o.site.group.position.toArray())<20)for(const s of ensurePlan(o).rows)if((s.mechanical===key||key==='charger'&&s.charger)&&reachable(world,p,o.site.localToWorld(s.approach),1.65))return {o,s};
  return null;
 }
 function inspectKey(world){return state?.player.equippedTool??(nearFixture('E01:toolbox',world)?'E01:toolbox':null);}
 function control(key,channel,value,world){
  if(!state||(!isWorkshopItem(key)&&!nearFixture(key,world)))return {ok:false,reason:'Move to the tool'};
  const current=controlsFor(state,key),before={...current},result=setWorkshopControl(state,key,channel,value);
  if(result.ok&&key==='E01:toolbox'){
   const fixture=nearFixture(key,world),row=fixture.s,e=toolEnvelope(row.asset,result.state,1,row.yaw),sup=row.support,initial=toolEnvelope(row.asset,row.controls,1,row.yaw).bounds;
   const origin=[row.position[0]-initial.center[0],row.position[1]-initial.min[1],row.position[2]-initial.center[2]],candidate={min:e.bounds.min.map((v,i)=>v+origin[i]),max:e.bounds.max.map((v,i)=>v+origin[i])};
   const collision=ensurePlan(fixture.o).rows.some(s=>s.id!==row.id&&candidate.min.every((v,i)=>v<s.bounds.max[i]-.001&&candidate.max[i]>s.bounds.min[i]+.001));
   // Rejected configurations leave the previous mechanical state untouched.
   if(collision||candidate.max[1]>sup.position[1]+sup.height||candidate.min[0]<sup.position[0]-sup.width/2||candidate.max[0]>sup.position[0]+sup.width/2||candidate.min[2]<sup.position[2]-sup.depth/2||candidate.max[2]>sup.position[2]+sup.depth/2){state.world.workshopControls[key]=before;return {ok:false,reason:'Toolbox requires more clearance'};}
  }
  if(result.ok){sync();syncHeld();}
  return result;
 }
 function equip(item){if(!state)return false;stopWorkshopCharge(state);const ok=equipWorkshop(state,item);if(ok)syncHeld();return ok;}
 function releaseHeld(){if(held){held.handle.dispose();held=null;}heldKit?.dispose();heldKit=null;}
 function syncHeld(camera=null){
  const item=state?.player.equippedTool;
  if(!item||!state.player.inventory[item]){releaseHeld();return;}
  if(!held||held.item!==item){releaseHeld();if(!camera)return;heldKit=createWorkshopToolKit({THREE:T});const h=heldKit.create(TOOL_ITEMS[item].asset,{instanceId:'held:'+item,lod:0,condition:'used',wear:.45,state:controlsFor(state,item)});
   if(!mountAtGrip(h)){h.dispose();heldKit.dispose();heldKit=null;throw Error('Native grip socket missing '+item);}
   camera.add(h.root);held={item,handle:h,state:structuredClone(controlsFor(state,item))};
  }else {const s=controlsFor(state,item);if(!same(s,held.state)){held.handle.restore({...held.handle.serialize(),mechanicalControls:s});mountAtGrip(held.handle);held.state=structuredClone(s);}}
 }
 function drop(item,world){
  if(!state||!isWorkshopItem(item)||state.player.inventory[item]!==1||state.world.workshopDrops?.[item])return false;
  const p=state.player.position,yaw=state.player.yaw,span=toolEnvelope(TOOL_ITEMS[item].asset,controlsFor(state,item),2).size;
  let q=null;for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
   const a=yaw+turn,x=p[0]-.75*Math.sin(a),z=p[2]-.75*Math.cos(a),y=groundAt(world,x,z,p[1],.30);
   if(Math.abs(y-p[1])>.25||surfaceAt(x,z)==='estuary-bed'||!canOccupy(world,[x,y,z],{radius:Math.max(.24,Math.hypot(span[0],span[2])/2+.03),height:Math.max(.25,span[1]+.04)})||Object.values(state.world.workshopDrops??{}).some(v=>closeTo(v,[x,y,z],.55)))continue;
   q=[x,y,z];break;
  }
  if(!q)return false;
  stopWorkshopCharge(state);const d=state.world.workshopDrops??={};d[item]=q;const id=dropId(item);registerContainer(state,id,{});
  if(!transfer(state,id,item,1,'put')){delete d[item];return false;}
  if(state.player.equippedTool===item)equipWorkshop(state,null);syncHeld();sync();return true;
 }
 function syncDrops(){
  if(!state)return;
  const source=state.world.workshopDrops??{},p=state.player.position;
  for(const [item,r] of drops)if(!source[item]||!closeTo(p,source[item],27)){disposeBatch(r.batch);r.handle.dispose();r.root.removeFromParent();drops.delete(item);}
  for(const [item,q] of Object.entries(source)){
   if(drops.has(item)||!closeTo(p,q,24))continue;
   dropKit??=createWorkshopToolKit({THREE:T});const h=dropKit.create(TOOL_ITEMS[item].asset,{instanceId:'drop:'+item,lod:1,state:controlsFor(state,item),condition:'used',wear:.45});
   const b=h.getBounds(),g=new T.Group();g.name='Dropped '+item;g.position.fromArray(q).sub(new T.Vector3(b.center[0],b.min[1],b.center[2]));g.add(h.root);root.add(g);
   const r={root:g,handle:h,batch:batchStoredTool(h.root)};g.add(r.batch);h.root.visible=false;drops.set(item,r);
  }
  if(!drops.size&&dropKit){dropKit.dispose();dropKit=null;}
 }
 function beginCharge(world){
  if(!state||!state.player.inventory.tool_drill||!canUsePoweredBench(state,nearFixture('charger',world))||Object.values(state.world.portableLights??{}).some(r=>r.visual.charging))return false;
  const d=controlsFor(state,'tool_drill');if(d.charge>=100)return false;d.trigger=0;d.battery=0;state.world.workshopCharging=true;sync();syncHeld();return true;
 }
 function stopCharge(){if(state){stopWorkshopCharge(state);sync();syncHeld();}}
 function tick(dt,camera,environment,sites,world){
  if(closed||!state)return;activeSites=sites;const actor=state.player.position;
  if(state.world.workshopCharging){
   if(!state.player.inventory.tool_drill||!canUsePoweredBench(state,nearFixture('charger',world))){stopCharge();}
   else {const d=controlsFor(state,'tool_drill');d.charge=chargedPercent(d.charge,dt);if(d.charge>=100)stopCharge();}
  }
  syncHeld(camera);
  if(held&&held.item===state.player.equippedTool){
   const h=held.handle,s=h.state;
   if(held.item==='tool_drill'&&s.trigger&&s.battery&&s.charge>0||held.item==='tool_ratchet'&&s.spin>0){h.update(dt);state.world.workshopControls[held.item]={...h.state};held.state={...h.state};}
  }
  lastSync-=dt;if(lastSync<=0){lastSync=.25;sync();syncDrops();}
  // The game does not wait for a workshop gallery at startup. One nearby
  // native model is admitted per tick; existing site geometry owns collision.
  const eligible=[...owners.values()].filter(o=>sites.includes(o.site)&&distance(actor,o.site.group.position.toArray())<29).sort((a,b)=>distance(actor,a.site.group.position.toArray())-distance(actor,b.site.group.position.toArray()));
  for(const o of eligible){try{const plan=ensurePlan(o);if(o.next<plan.rows.length){const r=newRow(o,plan.rows[o.next++]);syncRow(r,actor);break;}}catch(e){o.next=o.plan?.rows.length??0;onError('workshop mount',o.site.id,e);break;}}
  // One LOD promotion per tick, with hysteresis. Source state remains fixed.
  for(const o of eligible){const r=o.rows.find(r=>r.root.visible&&(r.lod===2?distance(actor,o.site.localToWorld(r.spec.position))<3.8:distance(actor,o.site.localToWorld(r.spec.position))>5.5));
   if(r){try{r.lod=r.lod===2?1:2;r.handle.root.visible=true;r.handle.setLOD(r.lod);if(r.spec.charger&&r.state.charging){disposeBatch(r.batch);r.batch=null;}else rebuild(r);}catch(e){onError('workshop LOD',r.spec.id,e);}break;}}
 }
 function stats(){
  const rows=[...owners.values()].flatMap(o=>o.rows.map(r=>({id:r.spec.id,asset:r.spec.asset,item:r.spec.item,visible:r.root.visible&&o.site.group.visible,position:r.spec.position,worldPosition:o.site.localToWorld(r.spec.position),approach:o.site.localToWorld(r.spec.approach),lod:r.lod,...meshes(r.batch??r.handle.root)})));
  return {rows,owners:owners.size,rejected:[...owners.values()].flatMap(o=>o.plan?.rejected??[]),draws:rows.filter(r=>r.visible).reduce((n,r)=>n+r.draws,0),triangles:rows.filter(r=>r.visible).reduce((n,r)=>n+r.triangles,0),equipped:held?.item??null,charging:!!state?.world.workshopCharging,dropCount:drops.size};
 }
 function close(){if(closed)return;closed=true;for(const id of [...owners.keys()])removeSite(id);for(const r of drops.values()){disposeBatch(r.batch);r.handle.dispose();r.root.removeFromParent();}drops.clear();dropKit?.dispose();releaseHeld();root.removeFromParent();}
 return {registerSite,removeSite,bindState,tick,sync,canSearch,canStore,transact,nearestDrop,inspectKey,nearFixture,control,equip,drop,beginCharge,stopCharge,stats,close};
}
