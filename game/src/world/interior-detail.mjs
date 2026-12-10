/* Collision-preserving, on-demand use of the supplied Alpha interior models.
 * Authoritative containers and movement descriptors belong to the existing world.
 * The first playable frame never waits for this visual layer.
 */
import * as T from '../vendor/three.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {sites} from './layout.mjs';
import {decorateWorkshop} from './workshop-detail.mjs';
const nativeIds=Object.freeze({FUR19:'LR_Sofa_3Seat_LOD0',FUR12:'BA_ShowerEnclosure_LOD2',FUR11:'BA_Toilet_LOD2',FUR09:'BA_SinkVanity_LOD2',FUR05:'LU_Washer_FrontLoad_LOD0'});
const bedroomIds=Object.freeze({FUR17:'BR-02-01',FUR06:'BR-07-01',FUR08:'BR-06-01'});
const packs=['bedroom-foundry-r02','bedroom-realistic-r02','bedroom-lab'];
const foodKinds=Object.freeze({PRES_CannedBeans:'beans',PRES_CannedSoup:'soup',PRES_CannedTomatoes:'tomatoes',PRES_CannedVegetables:'vegetables',PRES_CannedFruit:'fruit',PRES_TunaCan:'tuna',PRES_CannedMeat:'meat'});
const leaseRelease=h=>(h.release??h.dispose)?.call(h);
const zero=new T.Matrix4().makeScale(0,0,0);
// These native labels are authored for close-up asset inspection. The gameplay
// view has much smaller projected packages; keep one 512px texture per label.
export function reduceLabelResolution(root,maxEdge=512){
 const textures=new Set();root.traverse(m=>{if(m.isMesh)for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat?.map?.isCanvasTexture)textures.add(mat.map);});
 for(const texture of textures){const source=texture.image;if(!source||Math.max(source.width,source.height)<=maxEdge||typeof document==='undefined')continue;const factor=maxEdge/Math.max(source.width,source.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(source.width*factor));c.height=Math.max(1,Math.round(source.height*factor));const ctx=c.getContext('2d');if(!ctx)continue;ctx.drawImage(source,0,0,c.width,c.height);texture.image=c;texture.anisotropy=Math.min(4,texture.anisotropy);texture.needsUpdate=true;}
}
export function fitVisual(root,collider,{minimumScale=.85}={}){
 if(!root?.isObject3D||!collider?.size?.every(v=>Number.isFinite(v)&&v>0)||!collider?.center?.every(Number.isFinite))return null;
 const [w,h,d]=collider.size,[x,y,z]=collider.center;
 root.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(root,true),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0))return null;
 let best=null;for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const swapped=Math.abs(Math.sin(yaw))>.5,factor=Math.min(1,(w-.002)/(swapped?size.z:size.x),(d-.002)/(swapped?size.x:size.z),(h-.002)/size.y);
  if(factor>=minimumScale&&(!best||factor>best.factor+1e-6))best={yaw,factor};
 }
 if(!best)return null;
 const anchor=new T.Group();anchor.name='Native visual replacement';anchor.add(root);
 anchor.rotation.y=best.yaw;anchor.scale.setScalar(best.factor);center.y=b.min.y;center.multiplyScalar(best.factor).applyAxisAngle(new T.Vector3(0,1,0),best.yaw);anchor.position.set(x-center.x,y-h/2-center.y,z-center.z);
 anchor.updateMatrixWorld(true);const result=new T.Box3().setFromObject(anchor,true);
 if(result.min.x<x-w/2-.002||result.max.x>x+w/2+.002||result.min.y<y-h/2-.002||result.max.y>y+h/2+.002||result.min.z<z-d/2-.002||result.max.z>z+d/2+.002){root.removeFromParent();return null;}
 return {root:anchor,bounds:result,scale:best.factor};
}
// Reserve actual, already-authored merchandise slots. There is no second object on top of an existing can.
export function planMarketStock(group,definitions,limit=48){
 const eligible=definitions.filter(d=>Object.hasOwn(foodKinds,d.id)),byFixture=new Map();
 if(group.retail){for(const r of group.retail.rows){if(!r.record.shelving||r.record.zone!=='Aisles'||r.slot.kind!=='can')continue;const d=eligible.find(d=>foodKinds[d.id]===r.item);if(!d)continue;const [w,h,z]=r.slot.dimensions,ratio=Math.min(1,w/d.dimensions[0],h/d.dimensions[1],z/d.dimensions[2]);if(ratio<.85)continue;const p=new T.Vector3(...r.slot.localPosition).applyMatrix4(r.record.asset.matrix),key=r.record.owner,list=byFixture.get(key)??[];if(list.length>=6||list.some(v=>Math.hypot(v.p.x-p.x,v.p.z-p.z,v.p.y-p.y)<.10))continue;
 const q=new T.Quaternion().setFromRotationMatrix(r.record.asset.matrix).multiply(r.slot.q),yaw=new T.Euler().setFromQuaternion(q,'YXZ').y;
 list.push({native:r,batch:{get mesh(){return r.mesh;}},get index(){return r.index;},p:{x:p.x,y:p.y+h/2,z:p.z,w,h,d:z,ry:yaw,fixture:key,hostItem:r.item,stockOrdinal:r.ordinal},asset:d.id,item:r.item,ratio,id:r.cid});byFixture.set(key,list);}
 // Round-robin across SKU variants so the optional detail budget is not swallowed by the first row.
 const out=[],byItem=new Map();for(const list of byFixture.values())for(const row of list){const rows=byItem.get(row.item)??[];rows.push(row);byItem.set(row.item,rows);}while(out.length<limit&&[...byItem.values()].some(v=>v.length)){for(const list of byItem.values()){if(list.length&&out.length<limit)out.push(list.shift());}}return out;}

 for(const batch of group.productMeshes??[])for(const [index,p] of batch.ps.entries()){
  if(p.zone!=='Aisles'||p.kind!==0||!p.fixture||!eligible.length)continue;
  const fit=eligible.filter(d=>{const [w,h,z]=d.dimensions;return (!p.hostItem||foodKinds[d.id]===p.hostItem)&&w<=p.w+.012&&h<=p.h+.008&&z<=p.d+.012;});if(!fit.length)continue;
  const key=p.fixture,rows=byFixture.get(key)??[];if(rows.length>=6)continue;
  if(rows.some(q=>Math.hypot(q.p.x-p.x,q.p.z-p.z,q.p.y-p.y)<.10))continue;
  const choice=fit[(rows.length+byFixture.size)%fit.length],ratio=Math.min(1,p.w/choice.dimensions[0],p.d/choice.dimensions[2],p.h/choice.dimensions[1]);if(ratio<.85)continue;
  rows.push({batch,index,p,asset:choice.id,item:foodKinds[choice.id],ratio,id:'D01:stock:'+key});byFixture.set(key,rows);
 }
 const out=[];for(const rows of byFixture.values()){if(out.length>=limit)break;out.push(...rows.slice(0,limit-out.length));}return out;
}
export function marketContainers(plan,group){
 const map=new Map();for(const row of plan){let f=map.get(row.id);if(!f){const fixture=group.model.fixtures.find(f=>f.id===row.p.fixture);f={id:row.id,asset:'native-market-stock',localPosition:[fixture?.x??row.p.x,.15,fixture?.z??row.p.z],loot:{}};map.set(row.id,f);}f.loot[row.item]=(f.loot[row.item]??0)+1;}
 return [...map.values()];
}
export function createInteriorDetail(nativeLibrary,{onError=()=>{},enabled=true}={}){
 const live=new Map(),wave=createWaveLibrary();let closed=false,current=null,foodPromise=null,bagPromise=null,clutterPromise=null;
 const clutter=()=>clutterPromise??=import('../assets/environment/clutter.mjs').then(m=>m.createEnvironmentalClutterKit(T));
 const bags=()=>bagPromise??=import('../assets/equipment/wearable.mjs').then(m=>m.createWearableStorageKit(T,{preview:false,maxTemplates:6}));
 const food=()=>foodPromise??=import('../assets/equipment/food-equipment.mjs').then(m=>({module:m,kit:m.createPreservedFoodKit(T,{glassQuality:'standard'})}));
 function register(site){
  if(!enabled)return;
  const tasks=[],index=sites.findIndex(s=>s.id===site.id),house=site.group.userData.houseModel;
  if(house)for(const f of site.furnishings??[]){
   if(nativeIds[f.asset]&&nativeLibrary?.entries.has(nativeIds[f.asset]))tasks.push({type:'replace',f,id:nativeIds[f.asset]});
   else if(bedroomIds[f.asset])tasks.push({type:'replace',f,id:bedroomIds[f.asset],pack:packs[Math.max(0,index)%packs.length]});
   // Small toiletries are mounted only on a real vanity's existing top; never over a doorway.
   if(f.id.endsWith(':vanity')&&nativeLibrary?.entries.has('BA_FoldedTowels_LOD2'))tasks.push({type:'surface',f,id:'BA_FoldedTowels_LOD2'});
   if(f.id.endsWith(':coffee-table'))tasks.push({type:'food',f,id:'PRES_CannedBeans',offset:[-.12,-.10]});
   // A few deliberately placed personal belongings. Only clear, flat authored
   // furniture supports are eligible; avoid sinks, TV screens and doorways.
   if(f.id.endsWith(':dresser')&&f.asset==='FUR07')tasks.push({type:'clutter',f,id:'CLUTTER_AbandonedClothing',offset:[0,0]});
   if(f.id.endsWith(':coffee-table')&&site.id!=='A01')tasks.push({type:'clutter',f,id:'CLUTTER_DiscardedNewspaper',offset:[.19,.02]});
   if(f.id.endsWith(':dining-table'))for(const [id,item,offset] of [['PRES_CannedBeans','beans',[-.25,0]],['PRES_CannedSoup','soup',[.25,0]]])tasks.push({type:'food',f,id,item,support:{width:1.16,depth:.63,height:.75},offset});
   if(site.id==='A01'&&f.id.endsWith(':coffee-table'))tasks.push({type:'bag',f,id:'BAG_SmallCivilianBackpack',offset:[.12,.08]});
   if(f.id.endsWith(':study-desk'))for(const [id,offset] of [['MON-01',[-.10,.12]],['KBD-01',[.10,-.15]],['MSE-01',[.34,-.15]]])tasks.push({type:'surface',f,id,pack:'office-r01',offset});
  }
  if(site.id==='D01')tasks.push({type:'market'});
  if(site.id==='E01')tasks.push({type:'workshop'});
  if(tasks.length)live.set(site.id,{site,tasks,index:0,leases:[],models:new Set(),stock:[],props:[],cancelled:false,skipped:0});
 }
 function remove(id){
  const o=live.get(id);if(!o)return;o.cancelled=true;live.delete(id);
  for(const release of o.leases.reverse())release();o.leases=[];o.stock=[];o.props=[];
 }
 async function mount(o,task){
  const {site}=o;if(task.type==='workshop'){const h=await decorateWorkshop(site);if(closed||o.cancelled){h.dispose();return;}o.leases.push(()=>h.dispose());if(h.count)o.models.add('workshop-tools');return;}if(task.type==='market'){
   const {module,kit}=await food();if(closed||o.cancelled)return;
   const plan=planMarketStock(site.group,module.preservedFood.definitions,48);
   // Create the native item meshes before removing any placeholder merchandise.
   const byAsset=new Map();for(const row of plan){const rows=byAsset.get(row.asset)??[];rows.push(row);byAsset.set(row.asset,rows);}
   const mounted=[],accepted=[];
   try{
    for(const [id,rows] of byAsset){
     if(closed||o.cancelled)break;
     await new Promise(resolve=>setTimeout(resolve,0));if(closed||o.cancelled)break;
     const template=kit.create(id,{instanceId:'D01:template:'+id,lod:2,seed:217});
     const source=template.root;reduceLabelResolution(source);source.updateMatrixWorld(true);const meshes=[];source.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&!Array.isArray(m.material))meshes.push(m);});
     if(!meshes.length){leaseRelease(template);continue;}
     const group=new T.Group();group.name='Native shelf stock '+id;const inverse=source.matrixWorld.clone().invert(),batches=meshes.map(m=>{
      const batch=new T.InstancedMesh(m.geometry,m.material,rows.length),relative=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);batch.castShadow=false;batch.receiveShadow=true;group.add(batch);return {batch,relative};
     });
     const transforms=rows.map(r=>new T.Matrix4().compose(new T.Vector3(r.p.x,r.p.y-r.p.h/2,r.p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.p.ry??0),new T.Vector3().setScalar(r.ratio)));
     // Capture original matrices so an interrupted or unloaded detail layer can be safely removed.
     const previous=rows.map(r=>{if(r.native)return null;const m=new T.Matrix4();r.batch.mesh.getMatrixAt(r.index,m);return m;});
     const record={rows,batches,transforms,group,previous,last:null};mounted.push({record,release(){for(const {batch} of batches)batch.dispose();group.removeFromParent();leaseRelease(template);}});
     for(const {batch,relative} of batches){for(let i=0;i<rows.length;i++)batch.setMatrixAt(i,rows[i].native&&(!rows[i].native.slot.occupied||rows[i].native.record.asset.currentLOD===2)?zero:new T.Matrix4().multiplyMatrices(transforms[i],relative));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
     accepted.push(...rows);
    }
    if(closed||o.cancelled){for(const h of mounted)h.release();return;}
    for(const {record} of mounted){for(const r of record.rows){if(r.native){r.native.nativeReplacement=true;if(r.native.record.asset.currentLOD!==2&&r.native.mesh){r.native.mesh.setMatrixAt(r.native.index,zero);r.native.mesh.instanceMatrix.needsUpdate=true;}}else{r.p.nativeReplacement=true;r.batch.mesh.setMatrixAt(r.index,zero);r.batch.mesh.instanceMatrix.needsUpdate=true;}}site.group.add(record.group);o.stock.push(record);o.models.add(record.rows[0].asset);}
    const containers=site.group.model.stockOwner==='host'?[]:marketContainers(accepted,site.group);site.furnishings=[...(site.furnishings??[]),...containers];
    // The host registers these IDs with the existing persistent inventory API.
    o.leases.push(()=>{for(const h of mounted){for(const [i,r] of h.record.rows.entries()){if(r.native){delete r.native.nativeReplacement;}else{delete r.p.nativeReplacement;r.batch.mesh.setMatrixAt(r.index,h.record.previous[i]);r.batch.mesh.instanceMatrix.needsUpdate=true;}}h.release();}site.group.syncMarketStock?.(undefined,true);site.furnishings=site.furnishings.filter(f=>!containers.includes(f));});
   }catch(error){for(const h of mounted)h.release();throw error;}
   return;
  }
  let lease;try{
   if(task.pack)lease=await wave.create(task.pack,task.id,{lod:2});
   else if(task.type==='bag')lease=(await bags()).create(task.id,{instanceId:site.id+':'+task.f.id+':bag',lod:2,fullness:.7,wear:.28});
   else if(task.type==='food')lease=(await food()).kit.create(task.id,{instanceId:task.f.id+':'+task.id,lod:2,seed:119});
   else if(task.type==='clutter')lease=(await clutter()).create(task.id,{instanceId:task.f.id+':'+task.id,lod:2,seed:163,condition:{dirt:.6,fading:.3}});
   else lease=await nativeLibrary.acquire(task.id);
   if(closed||o.cancelled){leaseRelease(lease);return;}
   const f=task.f,original=site.group.getObjectByName(f.id),root=lease.root??lease.group;
   if(task.type==='food'&&root)reduceLabelResolution(root);
   if(!original||!root||!f.collider){leaseRelease(lease);o.skipped++;return;}
   let visual;
   if(task.type==='replace'){
    const fit=fitVisual(root,f.collider);if(!fit){leaseRelease(lease);o.skipped++;return;}
    visual=fit.root;original.visible=false;f.visualAsset=task.id;f.visualPack=task.pack??'converted-alpha';
   }else{
    root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),[x,y,z]=f.collider.center,[w,h,d]=f.collider.size,[dx,dz]=task.offset??[.05,.02];
    const support=task.support;const sw=support?.width??w,sd=support?.depth??d;
    if(Math.abs(dx)+size.x/2>sw/2-.025||Math.abs(dz)+size.z/2>sd/2-.025||size.y>.65||![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0)){leaseRelease(lease);o.skipped++;return;}
    center.y=box.min.y;visual=new T.Group();visual.add(root);
    if(support){original.updateWorldMatrix(true,false);const point=site.worldToLocal(original.localToWorld(new T.Vector3(dx,support.height+.002,dz)).toArray());visual.position.fromArray(point).sub(center);}else visual.position.set(x+dx-center.x,y+h/2+.002-center.y,z+dz-center.z);
   }
   visual.name='Alpha detail:'+task.id+':'+f.id;site.group.add(visual);o.models.add(task.id);if(task.item)o.props.push({container:f.id,item:task.item,root});
   o.leases.push(()=>{visual.removeFromParent();if(task.type==='replace'){original.visible=true;delete f.visualAsset;delete f.visualPack;}leaseRelease(lease);});
  }catch(error){if(lease)leaseRelease(lease);throw error;}
 }
 function syncStock(containers){
  if(!containers)return;
  for(const o of live.values())o.site.group.syncMarketStock?.(containers);
  for(const o of live.values())for(const p of o.props){const contents=containers[p.container];p.root.visible=contents===undefined||(contents[p.item]??0)>0;}
  for(const o of live.values())for(const record of o.stock){
   // Preserve stock identities and reflect the exact persistent quantity. Remaining
   // stock is allocated deterministically within each fixture, never respawned.
   const used=new Map(),mask=record.rows.map(r=>{const key=r.id+':'+r.item,n=used.get(key)??0;used.set(key,n+1);const contents=containers[r.id];return r.native?r.native.slot.occupied&&r.native.record.asset.currentLOD!==2:o.site.group.getFixture?.(r.p.fixture)?.state!=='overturned'&&(contents===undefined||(r.p.stockOrdinal??n)<(contents[r.item]??0));});
   const signature=mask.map(v=>v?'1':'0').join('');if(signature===record.last)continue;record.last=signature;
   for(const {batch,relative} of record.batches){for(let i=0;i<mask.length;i++)batch.setMatrixAt(i,mask[i]?new T.Matrix4().multiplyMatrices(record.transforms[i],relative):zero);batch.instanceMatrix.needsUpdate=true;}
  }
 }
 function tick(active,environment={}){
  if(closed||!enabled)return;syncStock(environment.containers);if(current||!environment.actorPosition)return;
  const p=environment.actorPosition,list=active.map(s=>live.get(s.id)).filter(o=>o&&!o.cancelled&&o.index<o.tasks.length).map(o=>({o,d:Math.hypot(Math.max(o.site.bounds.min.x-p[0],0,p[0]-o.site.bounds.max.x),Math.max(o.site.bounds.min.z-p[2],0,p[2]-o.site.bounds.max.z))})).filter(v=>v.d<=8).sort((a,b)=>a.d-b.d);
  if(!list.length)return;const o=list[0].o,task=o.tasks[o.index++];
  current=new Promise(resolve=>setTimeout(resolve,0)).then(()=>{if(!closed&&!o.cancelled)return mount(o,task);}).catch(error=>{o.skipped++;onError('interior detail',o.site.id+':'+(task.id??task.type),error);}).finally(()=>{current=null;});
 }
 return {register,remove,tick,syncStock,whenIdle:()=>current??Promise.resolve(),stats:()=>({sites:live.size,models:[...new Set([...live.values()].flatMap(o=>[...o.models]))],tableStock:[...live.values()].reduce((n,o)=>n+o.props.length,0),replacements:[...live.values()].reduce((n,o)=>n+(o.site.furnishings??[]).filter(f=>f.visualAsset).length,0),marketSlots:[...live.values()].reduce((n,o)=>n+o.stock.reduce((m,b)=>m+b.rows.length,0),0),skipped:[...live.values()].reduce((n,o)=>n+o.skipped,0)}),async close(){closed=true;for(const id of [...live.keys()])remove(id);await current;await wave.close();if(foodPromise){try{(await foodPromise).kit.dispose();}catch{}}if(bagPromise){try{(await bagPromise).dispose();}catch{}}if(clutterPromise){try{(await clutterPromise).dispose();}catch{}}}};
}
