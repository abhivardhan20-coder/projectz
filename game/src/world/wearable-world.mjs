/* Authoritative shell ownership is in wearable-state; this is a streamed
 * projection of those records. No new inventory capacity or preview actors. */
import * as T from '../vendor/three.mjs';
import {createWearableStorageKit,requireBag,buildBagModel,bagLODForPixels,sampleBagCarryMotion,reduceBagState,wearableMount,initialBagState} from '../assets/equipment/wearable.mjs';
import {WEARABLE_HOMES,seedWearable,wearableRecords,carriedWearables,equippedWearable,takeWearable,dropWearable,equipWearable,adjustWearable,ropeAttachment,wearableMass} from '../gameplay/wearable-state.mjs';
import {carriedWeight} from '../gameplay/survival-state.mjs';
import {canOccupy,groundAt} from '../player/navigation.mjs';
import {wearablePlan} from './wearable-layout.mjs';

const homeSites=new Set(Object.values(WEARABLE_HOMES).map(x=>x.site));
const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const attrs=['position','normal','uv','color'];
/* Merge source mesh parts by material, preserving the fabric-tone attribute.
 * The source kit retains ownership of all original geometry and materials. */
// The cosmetic copy alone receives these fittings. Axes are the pack's
// own (+Z faces out), before the existing chest socket transform.
function fitDaypack(batch){
 for(const m of batch.group.children){
  const g=m.geometry,p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i),y=p.getY(i),x=p.getX(i);
   const free=T.MathUtils.smoothstep(z,-.075,0);
   const bulge=.034+.013*Math.sin(y*9.6)+.0028*Math.sin(y*67+x*23);
   p.setZ(i,z+free*(bulge-.013*(x/.12)**2));
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
 }
 const color=new T.Color(),xyz=[],rgb=[],index=[];
 function strap(path,w,d,tint){
  for(const [j,[x,y,z]] of path.entries()){
   const v=xyz.length/3;
   color.setHex(tint);
   for(const [dx,dz] of [[-w,-d],[w,-d],[w,d],[-w,d]]){
    xyz.push(x+dx,y,z+dz);rgb.push(color.r,color.g,color.b);
   }
   if(j)for(let k=0;k<4;k++){
    const a=v+k,b=v+(k+1)%4;
    index.push(a-4,a,b,b,b-4,a-4);
   }
   if(!j||j===path.length-1)index.push(v,v+1,v+2,v,v+2,v+3);
  }
 }
 for(const s of [-1,1]){
  // Over-shoulder padding with a continuous return along the rib cage.
  strap([[s*.082,.044,-.064],[s*.151,.06,-.137],[s*.163,.123,-.262],
   [s*.147,.28,-.325],[s*.136,.357,-.266],[s*.119,.377,-.197],
   [s*.104,.357,-.13],[s*.081,.29,-.052]],.02,.008,0x63583c);
  // Side compression web and its sliding keeper on the cosmetic bag.
  for(const y of [.083,.207]){
   strap([[s*.105,y-.008,.038],[s*.12,y-.006,.014],[s*.121,y+.009,-.046]],.009,.005,0x584e36);
   strap([[s*.12,y-.011,.016],[s*.12,y+.004,.016]],.011,.006,0x393a30);
  }
  const x=s*.078;
  strap([[x,.027,.051],[x,.07,.072],[x,.145,.073],[x,.181,.055],[x,.247,.049],[x,.299,.032]],.011,.0035,0x867852);
  strap([[x,.114,.076],[x,.144,.076]],.015,.005,0x2e3026);
  strap([[x,.124,.082],[x,.131,.082]],.010,.002,0x998a69);
  // Contrasting side piping follows the rounded outer zip.
  strap([[s*.092,.016,.034],[s*.113,.047,.039],[s*.114,.239,.038],[s*.107,.276,.035],[s*.078,.306,.031],[0,.312,.033]],.003,.004,0x403b2b);
  for(let j=0;j<4;j++){
   const y=.17+j*.021;
   strap([[s*.108,y,.033],[s*.05,y+.002,.054],[0,y,.052]],.002,.005,0x716442);
  }
 }
 strap([[.054,.254,.055],[.048,.29,.047],[.036,.298,.04]],.004,.003,0xaba28b);
 const g=new T.BufferGeometry(),m=new T.MeshStandardMaterial({roughness:.8,vertexColors:true,side:T.DoubleSide});
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setIndex(index);g.computeVertexNormals();
 const mesh=new T.Mesh(g,m);mesh.name='Daypack webbing';mesh.receiveShadow=true;batch.group.add(mesh);
 const original=batch.release;
 batch.release=()=>{mesh.removeFromParent();m.dispose();g.dispose();original();};
}

export function batchWearable(handle,materialFor=null){
 const root=handle.root,g=new T.Group(),sets=new Map();
 const source=root.getObjectByName('visual');
 const surfaces=materialFor?new Map(handle.model.parts.map(p=>[p.name,p.mat])):null;
 if(!source)throw Error('Wearable visual missing');
 for(const m of source.children){
  if(!m.isMesh||Array.isArray(m.material))continue;
  const mat=materialFor?.(surfaces.get(m.name))??m.material;
  // Only the cosmetic adapter has fixed dyes. All other handles retain
  // their material identity for later wear and equipment changes.
  const k=materialFor&&mat.vertexColors&&mat.map&&mat.bumpMap?
   [mat.map.uuid,mat.bumpMap.uuid,mat.bumpScale,mat.roughness,mat.metalness,mat.side].join(':'):mat.uuid;
  let row=sets.get(k);if(!row)sets.set(k,row={mat,meshes:[],dyes:[]});
  // Retain the canonical olive shell as the primary fabric material.
  if(surfaces?.get(m.name)==='charcoal')row.mat=mat;
  row.meshes.push(m);row.dyes.push(mat.color);
 }
 for(const {mat,meshes,dyes} of sets.values()){
  let vertices=0,indices=0;for(const m of meshes){vertices+=m.geometry.attributes.position.count;indices+=m.geometry.index.count;}
  const a={position:new Float32Array(vertices*3),normal:new Float32Array(vertices*3),uv:new Float32Array(vertices*2),color:new Float32Array(vertices*3)},ix=new (vertices>65535?Uint32Array:Uint16Array)(indices);
  let v=0,i=0;for(const [part,m] of meshes.entries()){const geo=m.geometry;for(const k of attrs){const src=geo.attributes[k];if(!src)throw Error('Missing native bag attribute '+k);a[k].set(src.array,v*src.itemSize);}
   if(dyes[part]!==mat.color){
    // Keep linear albedo identical after the shared material multiply.
    const ratio=dyes[part].toArray().map((x,j)=>x/mat.color.toArray()[j]);
    for(let j=v*3;j<(v+geo.attributes.position.count)*3;j++)a.color[j]*=ratio[j%3];
   }
   for(const n of geo.index.array)ix[i++]=n+v;v+=geo.attributes.position.count;}
  const geo=new T.BufferGeometry();for(const k of attrs)geo.setAttribute(k,new T.BufferAttribute(a[k],k==='uv'?2:3));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 }
 source.visible=false;root.add(g);
 let closed=false;return {group:g,draws:g.children.length,release(){if(closed)return;closed=true;g.removeFromParent();for(const m of g.children)m.geometry.dispose();g.clear();source.visible=true;}};
}
/* Bind the donor's semantic pose to the existing named bones, using its
 * actual rest-frame transform rather than introducing a preview skeleton. */
export function mountWearableOnRig(handle,rig){
 const mount=handle.state.mount,d=handle.definition,pose=wearableMount(d,handle.state);
 const name=mount==='hand'?'handL':['waist','leftHip','rightHip'].includes(mount)?'hips':'chest';
 const bone=rig.bones.find(b=>b.name===name);if(!bone||mount==='stored')throw Error('Unsupported rig mount');
 const pivot=new T.Group();pivot.name='Wearable mount:'+mount;
 rig.group.updateMatrixWorld(true);
 if(mount==='hand'){
  const grip=handle.attachment('CARRY_HANDLE')?.position??new T.Vector3(0,handle.bounds.max[1],0);
  pivot.rotation.y=Math.PI/2;pivot.position.copy(grip.clone().applyQuaternion(pivot.quaternion).negate()).add(new T.Vector3(.035,-.025,.035));
 }else{
  const matrix=new T.Matrix4().compose(new T.Vector3(...pose.position),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pose.yaw),new T.Vector3(1,1,1));
  bone.matrixWorld.clone().invert().multiply(rig.group.matrixWorld).multiply(matrix).decompose(pivot.position,pivot.quaternion,pivot.scale);
 }
 bone.add(pivot);pivot.add(handle.root);return pivot;
}
export function createWearableWorld({parent,onError=()=>{},equipmentProvider=null}={}){
 const sites=new Map(),plans=new Map(),live=new Map(),failed=new Set(),actorMounts=new Map();let state=null,kit=null,closed=false,elapsed=0,recheck=0,lastActor=null,held=null;
 const getKit=()=>kit??=createWearableStorageKit(T,{preview:false,maxTemplates:18});
 const report=(id,e)=>{if(!failed.has(id)){failed.add(id);onError('wearable',id,e);}};
 function registerSite(site){if(homeSites.has(site.id))sites.set(site.id,site);}
 function removeSite(id){sites.delete(id);plans.delete(id);for(const [key,x] of live)if(x.site===id)release(key);}
 function bindState(s){state=s;}
 function release(id){const x=live.get(id);if(!x)return;live.delete(id);x.cancelled=true;x.gear?.release();x.batch.release();x.handle.release();x.root.removeFromParent();}
 function clearHeld(){if(!held)return;held.cancelled=true;held.gear?.release();held.batch.release();held.handle.release();held.root.removeFromParent();held=null;}
 function addRope(x,r,lod){
  if(!r.visual.equipment.front||!equipmentProvider)return;
  Promise.resolve().then(equipmentProvider).then(equipment=>{
   if(!equipment||x.cancelled||closed)return;
   const marker=x.handle.attachment('GEAR_FRONT');if(!marker)throw Error('Native front socket missing');
   const gear=equipment.create('SURV_RopeCoil',{instanceId:r.visual.equipment.front.instanceId,lod,seed:42});
   const b=new T.Box3().setFromObject(gear.root),c=b.getCenter(new T.Vector3());
   gear.root.rotation.x=Math.PI/2;gear.root.position.copy(c.applyAxisAngle(new T.Vector3(1,0,0),Math.PI/2).negate());gear.root.position.z+=.028;
   marker.add(gear.root);x.gear=gear;
  }).catch(e=>report(r.visual.instanceId+':rope',e));
 }
 function createVisual(r,lod,root,materialFor=null){
  const h=getKit().create(r.visual.assetId,{state:r.visual,lod});
  try{const batch=batchWearable(h,materialFor);root.add(h.root);const x={handle:h,batch,root,revision:r.visual.revision,lod,cancelled:false,gear:null};addRope(x,r,lod);return x;}
  catch(e){h.release();throw e;}
 }
 function floorParent(site){return site.group.floorFurniture?site.group.floorFurniture(0):site.group;}
 function getPlan(site,actor){
  if(plans.has(site.id))return plans.get(site.id);
  // Apartments do not instantiate floor furniture until the player is nearby.
  const p=floorParent(site);if(!p)return null;
  if(actor){const b=site.bounds,x=Math.max(b.min.x,Math.min(b.max.x,actor[0])),z=Math.max(b.min.z,Math.min(b.max.z,actor[2]));if(Math.hypot(actor[0]-x,actor[2]-z)>14)return null;}
  const plan=wearablePlan(site,{floorParent:p});if(plan){plans.set(site.id,plan);seedWearable(state,plan.id);return plan;}
  plans.set(site.id,null);report(site.id,Error('No clear wearable support'));return null;
 }
 function projected(camera,environment,d,size,prev){
  const fov=Number.isFinite(camera?.fov)?camera.fov:65;
  const pixels=(environment?.viewportHeight??720)*size/(2*Math.max(.3,d)*Math.tan(fov*Math.PI/360));
  return bagLODForPixels(pixels,prev);
 }
 function syncObject(id,r,plan,site,camera,environment,actor){
  const home=r.location==='home',attach=home?floorParent(site):parent;if(!attach){release(id);return;}
  const center=home?site.localToWorld(plan.center):r.drop;
  const d=Math.hypot(...center.map((n,i)=>n-(camera?.position?.toArray?.()??actor)[i]));
  if(d>24){release(id);return;}
  const prev=live.get(id),lod=projected(camera,environment,d,Math.max(...requireBag(r.visual.assetId).dimensions),prev?.lod??2);
  if(prev&&prev.lod===lod&&prev.revision===r.visual.revision&&prev.location===r.location&&prev.root.parent===attach)return;
  release(id);
  try{
   const root=new T.Group();root.name='Alpha detail:wearable:'+id;root.rotation.y=home?plan.yaw:0;
   const x=createVisual(r,lod,root),b=x.handle.bounds,c=new T.Vector3((b.min[0]+b.max[0])/2,b.min[1],(b.min[2]+b.max[2])/2).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y);
   root.position.fromArray(home?plan.center:r.drop).sub(c);attach.add(root);
   Object.assign(x,{site:home?site.id:null,location:r.location,center,approach:home?site.localToWorld(plan.approach):null,support:home?plan.support:'ground'});live.set(id,x);
  }catch(e){report(id,e);}
 }
 function syncHeld(camera,actor,dt){
  const entry=equippedWearable(state);if(!entry||entry[1].visual.mount!=='hand'||!camera){clearHeld();return;}
  const [id,r]=entry;if(!held||held.id!==id||held.revision!==r.visual.revision||held.root.parent!==camera){
   clearHeld();try{const root=new T.Group();root.name='Wearable held model';held=createVisual(r,1,root);held.id=id;camera.add(root);}catch(e){report(id,e);return;}
  }
  const speed=lastActor&&dt>0?horizontal(actor,lastActor)/dt:0,pace=speed>3.4?'run':speed>.3?'walk':'idle';
  const motion=sampleBagCarryMotion('hand',elapsed,pace),root=held.root,b=held.handle.bounds;
  const h=held.handle.attachment('CARRY_HANDLE'),grip=h?.position??new T.Vector3(0,b.max[1],0);
  root.rotation.set(-.08+motion.pitch,-.30+motion.yaw,-.10+motion.roll);
  const q=grip.clone().applyQuaternion(root.quaternion);root.position.set(.43,-.30,-.73).sub(q).add(new T.Vector3(...motion.offset));
 }
 function tick(dt,camera,environment,world){
  if(closed||!state)return;const actor=state.player.position;if(!finite(actor))return;elapsed+=Math.max(0,dt);
  syncHeld(camera,actor,dt);lastActor=actor.slice();recheck-=dt;if(recheck>0)return;recheck=.20;
  const wanted=new Set();
  for(const site of sites.values()){
   try{const plan=getPlan(site,actor);if(!plan)continue;const r=state.world.wearables[plan.id];if(r.location!=='home')continue;wanted.add(plan.id);syncObject(plan.id,r,plan,site,camera,environment,actor);}catch(e){report(site.id,e);}
  }
  for(const [id,r] of wearableRecords(state))if(r.location==='drop'){wanted.add(id);syncObject(id,r,null,null,camera,environment,actor);}
  for(const id of live.keys())if(!wanted.has(id))release(id);
 }
 function approachClear(p,q,world){
  if(!finite(p)||!finite(q)||Math.abs(p[1]-q[1])>.20||horizontal(p,q)>1.15)return false;
  for(let i=0;i<=5;i++){const t=i/5,r=p.map((n,k)=>n+(q[k]-n)*t);if(!canOccupy(world,r))return false;}
  return true;
 }
 function near(id,p,world){
  if(!state||!world||state.player.health<=0)return false;const r=state.world.wearables?.[id],x=live.get(id);if(!r||!x||!x.root.parent||r.location==='carried')return false;
  if(x.approach)return approachClear(p,x.approach,world);
  if(Math.abs(p[1]-r.drop[1])>.20||horizontal(p,r.drop)>1.15)return false;
  return approachClear(p,r.drop,world);
 }
 function nearby(p,world){return [...live.keys()].filter(id=>near(id,p,world)).map(id=>({id,name:requireBag(state.world.wearables[id].visual.assetId).name,distance:horizontal(p,live.get(id).center)})).sort((a,b)=>a.distance-b.distance);}
 function take(id,world){if(!near(id,state.player.position,world)||!takeWearable(state,id,carriedWeight(state)))return false;release(id);return true;}
 function drop(id,world){
  const r=state?.world.wearables?.[id];if(!r||r.location!=='carried'||!world)return false;
  const stored=reduceBagState(requireBag(r.visual.assetId),r.visual,{type:'setMount',mount:'stored'}),b=buildBagModel(stored.assetId,stored,2).bounds;
  const radius=Math.hypot(b.size[0],b.size[2])/2+.045+(stored.equipment.front?.assetId?.length ? .08:0),height=b.size[1]+.04,p=state.player.position;
  for(const distance of [Math.max(.12,radius*.5),.35,.54+radius])for(const a of [0,.65,-.65,1.3,-1.3,Math.PI,Math.PI/2,-Math.PI/2]){
   const yaw=state.player.yaw+a,d=distance,x=p[0]-Math.sin(yaw)*d,z=p[2]-Math.cos(yaw)*d,y=groundAt(world,x,z,p[1],.20),q=[x,y,z];
   if(!finite(q)||Math.abs(y-p[1])>.16||!canOccupy(world,q,{radius,height})||!approachClear(p,q,world))continue;
   if([[-1,-1],[-1,1],[1,-1],[1,1]].some(([sx,sz])=>Math.abs(groundAt(world,x+sx*b.size[0]/2,z+sz*b.size[2]/2,y,.16)-y)>.06))continue;
   if([...live.values()].some(v=>Math.abs(v.center[1]-y)<.5&&horizontal(v.center,q)<radius+.42))continue;
   if(dropWearable(state,id,q)){clearHeld();recheck=0;return true;}
  }
  return false;
 }
 function equip(id,mount){const ok=equipWearable(state,id,mount);if(ok)clearHeld();return ok;}
 function adjust(id,cmd){const ok=adjustWearable(state,id,cmd);if(ok&&held?.id===id)clearHeld();return ok;}
 function rope(id,attach){const ok=ropeAttachment(state,id,attach);if(ok&&held?.id===id)clearHeld();return ok;}
 function rows(){return carriedWearables(state).map(([id,r])=>({id,name:requireBag(r.visual.assetId).name,mass:wearableMass(r),mount:r.visual.mount,definition:requireBag(r.visual.assetId),visual:r.visual,detached:r.detached}));}
 function stats(){return {plans:[...plans.values()].filter(Boolean).map(p=>({id:p.id,site:p.site,room:p.roomId,support:p.support,center:p.center,approach:p.approach})),visible:[...live].map(([id,x])=>({id,lod:x.lod,draws:x.batch.draws,site:x.site,center:x.center,rope:!!x.gear})),carried:rows().map(({id,mass,mount})=>({id,mass,mount})),held:held?.id??null,actorMounts:[...actorMounts.keys()],failed:[...failed],kit:kit?.stats?.()??null};}
 // A cosmetic daypack carries no inventory. An equipped record always
 // supersedes it. Mount in the canonical rest pose even on a mid-walk swap.
 function survivorPack(rig){
  let current=null,key=null;
  function clear(){
   if(!current)return;
   current.cancelled=true;current.gear?.release();current.root.removeFromParent();
   current.batch.release();current.handle.release();current=null;
  }
  const cosmetic=initialBagState(requireBag('BAG_SmallCivilianBackpack'),{instanceId:'survivor:daypack',seed:35,fullness:.26,mount:'rear',wear:.32,durability:79});
  const anchors=new Map();
  for(const bone of rig.bones)anchors.set(bone.name,bone.matrixWorld.clone().invert());
  function sync(transfer=0,duck=0,swim=0){
   const equipped=state&&equippedWearable(state),visual=equipped?.[1].visual??cosmetic;
   const next=visual.instanceId+':'+visual.mount+':'+visual.revision;
   if(next===key){
    if(current&&visual===cosmetic){
     current.root.rotation.z=transfer*.026;
     current.root.rotation.x=.025*duck+.028*swim+.014*Math.abs(transfer);
    }
    return;
   }
   clear();key=next;
   if(visual.mount==='hand')return;
   const name=['waist','leftHip','rightHip'].includes(visual.mount)?'hips':'chest';
   const bone=rig.bones.find(b=>b.name===name),pivot=new T.Group(),pose=wearableMount(requireBag(visual.assetId),visual);
   pivot.position.fromArray(pose.position).applyMatrix4(anchors.get(name));
   if(visual===cosmetic){
    pivot.scale.set(1.16,1.13,1.04);
    pivot.position.y-=.03;pivot.position.z+=.026;
   }
   // Keep the canonical daypack, mounts, topology and wearable inventory.
   // Only the cosmetic survivor copy uses the reference's olive ripstop;
   // actual acquired packs retain their definition's original dye.
   const dye=visual===cosmetic?k=>k==='charcoal'||k==='charcoalDark'?getKit().material(k==='charcoal'?'olive':'oliveDark',visual.wear):null:null;
   pivot.rotation.y=pose.yaw;current=createVisual({visual},1,pivot,dye);if(visual===cosmetic)fitDaypack(current.batch);bone.add(pivot);
  }
  sync();return {sync,dispose:clear};
 }
 function mountActor(id,rig){
  // One existing road-patrol actor has an empty, non-lootable worn daypack.
  // Its stable cosmetic identity is distinct from all collectible records.
  if(closed||id!=='infected:8'||actorMounts.has(id))return null;
  let h,batch,pivot;
  try{
   const d=requireBag('BAG_SmallCivilianBackpack');
   h=getKit().create(d.id,{state:initialBagState(d,{instanceId:id+':cosmetic-bag',seed:83,fullness:0,mount:'rear',wear:.85,durability:22}),lod:2});
   batch=batchWearable(h);pivot=mountWearableOnRig(h,rig);
   let done=false;const release=()=>{if(done)return;done=true;actorMounts.delete(id);pivot.removeFromParent();batch.release();h.release();};actorMounts.set(id,release);return release;
  }catch(e){pivot?.removeFromParent();batch?.release();h?.release();report(id,e);return null;}
 }
 function close(){closed=true;for(const release of actorMounts.values())release();clearHeld();for(const id of [...live.keys()])release(id);sites.clear();plans.clear();kit?.dispose();kit=null;}
 return {registerSite,removeSite,bindState,tick,nearby,take,drop,equip,adjust,rope,rows,stats,mountActor,survivorPack,close};
}
