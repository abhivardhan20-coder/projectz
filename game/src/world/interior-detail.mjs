/* Collision-preserving, on-demand use of the supplied Alpha interior models.
 * Authoritative containers and movement descriptors belong to the existing world.
 * The first playable frame never waits for this visual layer.
 */
import * as T from '../vendor/three.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {sites} from './layout.mjs';
import {decorateWorkshop} from './workshop-detail.mjs';
import {FOOD_ITEMS as foodKinds,FOOD_VISUALS} from '../gameplay/food-equipment-r03.mjs';
import {mergeParts} from '../assets/retail/checkout-shelving.mjs';
import {houseFoodSupports,apartmentFoodSupports,serviceFoodSupports,chooseFoodSupport} from './food-equipment-layout.mjs';
const nativeIds=Object.freeze({FUR19:'LR_Sofa_3Seat_LOD0',FUR12:'BA_ShowerEnclosure_LOD2',FUR11:'BA_Toilet_LOD2',FUR09:'BA_SinkVanity_LOD2',FUR05:'LU_Washer_FrontLoad_LOD0'});
const bedroomIds=Object.freeze({FUR17:'BR-02-01',FUR06:'BR-07-01',FUR08:'BR-06-01'});
// Keep the original slot assignments for Foundry and R2. Historical Lab was
// erroneously selected by the third slot; R2 is the equivalent authored
// visual candidate, subject to the existing collider fit gate. Save IDs and
// authoritative furniture/container placement remain owned by the host.
const packs=Object.freeze(['bedroom-foundry-r02','bedroom-realistic-r02','bedroom-realistic-r02']);
export const bedroomVisualPackForSiteIndex=index=>packs[Math.max(0,index)%packs.length];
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
 if(group.retail){
  const allowed=new Set(['Aisles','Backroom','Receiving','Checkout']),out=[],byItem=new Map();
  for(const r of group.retail.rows){
   if(!allowed.has(r.record.zone)||r.slot.refrigerationRequired||!['can','tin','jar','bottle'].includes(r.slot.kind))continue;
   const d=eligible.find(d=>foodKinds[d.id]===r.item);if(!d||d.dimensions.some((n,i)=>n>r.slot.dimensions[i]+.0001))continue;
   const [w,h,z]=r.slot.dimensions,p=new T.Vector3(...r.slot.localPosition).applyMatrix4(r.record.asset.matrix),key=r.record.owner;
   const q=new T.Quaternion().setFromRotationMatrix(r.record.asset.matrix).multiply((r.slot.q.isQuaternion?r.slot.q:new T.Quaternion().fromArray(r.slot.q))),yaw=new T.Euler().setFromQuaternion(q,'YXZ').y;
   const row={native:r,batch:{get mesh(){return r.mesh;}},get index(){return r.index;},p:{x:p.x,y:p.y+h/2,z:p.z,w,h,d:z,ry:yaw,fixture:key,hostItem:r.item,stockOrdinal:r.ordinal},asset:d.id,item:r.item,ratio:1,id:r.cid,section:r.record.sec.group.name};
   const rows=byItem.get(r.item)??[];rows.push(row);byItem.set(r.item,rows);
  }
  // Round robin SKU selection for callers imposing a diagnostic budget.
  while(out.length<limit&&[...byItem.values()].some(v=>v.length))for(const rows of byItem.values())if(rows.length&&out.length<limit)out.push(rows.shift());
  return out;
 }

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
 const live=new Map(),smallTemplates=new Map(),wave=createWaveLibrary();let closed=false,current=null,foodPromise=null,clutterPromise=null;
 const clutter=()=>clutterPromise??=import('../assets/environment/clutter.mjs').then(m=>m.createEnvironmentalClutterKit(T));
 const food=()=>foodPromise??=import('../assets/equipment/food-equipment.mjs').then(m=>{const combined=m.createProjectZAssetKit(T,{food:{glassQuality:'standard',inventoryAdapter:{commit:()=>false}},equipment:{preview:false,maxTemplates:10}});return {module:m,combined,kit:combined.food,equipment:combined.equipment};});
 function register(site){
  if(!enabled)return;
  const tasks=[],index=sites.findIndex(s=>s.id===site.id),house=site.group.userData.houseModel;
  if(house)for(const f of site.furnishings??[]){
   if(nativeIds[f.asset]&&nativeLibrary?.entries.has(nativeIds[f.asset]))tasks.push({type:'replace',f,id:nativeIds[f.asset]});
   else if(bedroomIds[f.asset])tasks.push({type:'replace',f,id:bedroomIds[f.asset],pack:bedroomVisualPackForSiteIndex(index)});
   // Small toiletries are mounted only on a real vanity's existing top; never over a doorway.
   if(f.id.endsWith(':vanity')&&nativeLibrary?.entries.has('BA_FoldedTowels_LOD2'))tasks.push({type:'surface',f,id:'BA_FoldedTowels_LOD2'});
   // A few deliberately placed personal belongings. Only clear, flat authored
   // furniture supports are eligible; avoid sinks, TV screens and doorways.
   if(f.id.endsWith(':dresser')&&f.asset==='FUR07')tasks.push({type:'clutter',f,id:'CLUTTER_AbandonedClothing',offset:[0,0]});
   if(f.id.endsWith(':coffee-table')&&site.id!=='A01')tasks.push({type:'clutter',f,id:'CLUTTER_DiscardedNewspaper',offset:[.19,.02]});
   if(f.id.endsWith(':dining-table'))for(const [id,item,offset] of [['PRES_CannedBeans','beans',[-.25,0]],['PRES_CannedSoup','soup',[.25,0]]])tasks.push({type:'food',f,id,item,support:{width:1.16,depth:.63,height:.78},offset});
   if(f.id.endsWith(':study-desk')&&!f.officeDesktop)for(const [id,offset] of [['MON-01',[-.10,.12]],['KBD-01',[.10,-.15]],['MSE-01',[.34,-.15]]])tasks.push({type:'surface',f,id,pack:'office-r01',offset});
  }
  if(house)tasks.push({type:'pack15-house'});
  if(['E01','G01','C01'].includes(site.id))tasks.push({type:'pack15-service'});
  if(site.id==='D01')tasks.push({type:'market'});
  // R01 portable lights own the reserved bench light; no decorative duplicate.
  if(tasks.length||site.group.floorStats)live.set(site.id,{site,tasks,index:0,leases:[],models:new Set(),stock:[],props:[],floorState:new Map(),pack15:[],cancelled:false,skipped:0});
 }
 function remove(id){
  const o=live.get(id);if(!o)return;o.cancelled=true;live.delete(id);
  for(const record of o.pack15)record.release();o.pack15=[];o.floorState.clear();for(const release of o.leases.reverse())release();o.leases=[];o.stock=[];o.props=[];
 }
 function mergeSmallVisual(root,key){
  let template=smallTemplates.get(key);
  if(!template){
   root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),parts=new Map();
   root.traverseVisible(m=>{if(!m.isMesh||m.isSkinnedMesh||Array.isArray(m.material))return;const local=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld),list=parts.get(m.material)??[];
    if(m.isInstancedMesh){for(let i=0;i<m.count;i++){const im=new T.Matrix4();m.getMatrixAt(i,im);list.push({g:m.geometry,matrix:local.clone().multiply(im)});}}
    else list.push({g:m.geometry,matrix:local});parts.set(m.material,list);});
   template={parts:[...parts].map(([mat,ps])=>({mat,g:mergeParts(ps)})),refs:0};smallTemplates.set(key,template);
  }
  template.refs++;const out=new T.Group();for(const {g,mat} of template.parts){const m=new T.Mesh(g,mat);m.receiveShadow=true;out.add(m);}
  let released=false;return {root:out,release(){if(released)return;released=true;out.removeFromParent();out.clear();if(--template.refs===0){for(const {g} of template.parts)g.dispose();smallTemplates.delete(key);}}};
 }
 async function mountPack15(o,task){
  const {site}=o,{module,combined}=await food();if(closed||o.cancelled)return;
  const supports=task.type==='pack15-house'?houseFoodSupports(site):task.type==='pack15-apartment'?apartmentFoodSupports(site,task.floor,task.parent):serviceFoodSupports(site);
  if(task.type==='pack15-apartment'&&site.group.floorFurniture(task.floor)!==task.parent)return;
  const record={floor:task.floor,parent:task.parent,rows:[],release(){for(const r of record.rows){r.visual.release();r.handle.release();}o.props=o.props.filter(p=>!record.rows.some(r=>r.visual.root===p.root));record.rows=[];}};
  o.pack15.push(record);
  try{for(const support of supports){
   const occupied=[];
   // Actual support envelopes from the table's existing owned food props.
   for(const p of o.props)if(p.container===support.id&&p.root.parent){const b=new T.Box3().setFromObject(p.root,true);const min=site.worldToLocal(b.min.toArray()),max=site.worldToLocal(b.max.toArray());occupied.push(new T.Box3(new T.Vector3(...min.map((v,i)=>Math.min(v,max[i]))),new T.Vector3(...min.map((v,i)=>Math.max(v,max[i])))));}
   for(const [i,s] of support.supply.entries()){
    if(closed||o.cancelled||task.floor!==undefined&&site.group.floorFurniture(task.floor)!==task.parent)return;
    await new Promise(resolve=>setTimeout(resolve,0));
    if(closed||o.cancelled||task.floor!==undefined&&site.group.floorFurniture(task.floor)!==task.parent)return;
    const id=support.id+':r03:'+i,opts={instanceId:id,lod:1,seed:217},d=module.ASSET_DEFINITIONS.find(v=>v.id===s.asset);
    if(s.empty){const fs=module.sourceModules.food.state;let state=fs.initialState(d);state=fs.reduceState(d,state,{type:'open'}).state;state=fs.reduceState(d,state,{type:'extract',amount:1}).state;opts.state=state;}
    const h=combined.create(s.asset,opts);let visual;
    try{
     const fit=chooseFoodSupport(site,support,h,occupied);if(!fit){h.release();o.skipped++;continue;}
     reduceLabelResolution(h.root);visual=mergeSmallVisual(h.root,s.asset+':1:'+Boolean(s.empty));if(!visual.root.children.length){visual.release();h.release();continue;}
     visual.root.name='Alpha detail:'+s.asset+':'+id;visual.root.position.fromArray(fit.position);visual.root.rotation.y=fit.yaw;
     support.parent.add(visual.root);occupied.push(fit.bounds);record.rows.push({id,support:support.id,room:support.room,asset:s.asset,item:s.item??null,position:fit.position,visual,handle:h,supportRoot:support.root,ordinal:s.ordinal??0});o.models.add(s.asset);
     if(s.item)o.props.push({container:s.container.id,containerRef:s.container,item:s.item,ordinal:s.ordinal??0,root:visual.root});
    }catch(error){visual?.release();h.release();throw error;}
   }
  }}catch(error){record.release();o.pack15=o.pack15.filter(r=>r!==record);throw error;}
 }
 function refreshFloors(o){
  if(!o.site.group.floorFurniture)return;
  for(const [f,p] of o.floorState)if(o.site.group.floorFurniture(f)!==p){
   for(const r of o.pack15.filter(r=>r.parent===p))r.release();o.pack15=o.pack15.filter(r=>r.parent!==p);o.floorState.delete(f);
  }
  for(const f of o.site.group.floorStats().resident){const p=o.site.group.floorFurniture(f);if(!p||o.floorState.has(f))continue;o.floorState.set(f,p);o.tasks.push({type:'pack15-apartment',floor:f,parent:p});}
 }
 async function mount(o,task){
  const {site}=o;if(task.type.startsWith('pack15-'))return mountPack15(o,task);if(task.type==='workshop'){const h=await decorateWorkshop(site);if(closed||o.cancelled){h.dispose();return;}o.leases.push(()=>h.dispose());if(h.count)o.models.add('workshop-tools');return;}if(task.type==='market'){
   const {module,kit}=await food();if(closed||o.cancelled)return;
   const plan=planMarketStock(site.group,module.preservedFood.definitions,site.group.retail?Infinity:48);
   // One closed model template per SKU and LOD; sectors share its native
   // materials and merged geometry. Do not allocate a unique label per slot.
   const byAsset=new Map();for(const row of plan){const rows=byAsset.get(row.asset)??[];rows.push(row);byAsset.set(row.asset,rows);}
   const mounted=[],templates=[],accepted=[];
   try{
    for(const [id,rows] of byAsset){
     if(closed||o.cancelled)break;
     const bySection=new Map();for(const row of rows){const key=row.section??'legacy',list=bySection.get(key)??[];list.push(row);bySection.set(key,list);}
     for(const lod of [2,1]){
      await new Promise(resolve=>setTimeout(resolve,0));if(closed||o.cancelled)break;
      const template=kit.create(id,{instanceId:'D01:template:'+id+':'+lod,lod,seed:217}),source=template.root;
      const owned=[];templates.push({release(){for(const g of owned)g.dispose();leaseRelease(template);}});
      reduceLabelResolution(source);source.updateMatrixWorld(true);
      const inverse=source.matrixWorld.clone().invert(),parts=new Map();
      source.traverseVisible(m=>{
       if(!m.isMesh||m.isSkinnedMesh||Array.isArray(m.material))return;
       const local=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld),list=parts.get(m.material)??[];
       if(m.isInstancedMesh){for(let i=0;i<m.count;i++){const im=new T.Matrix4();m.getMatrixAt(i,im);list.push({g:m.geometry,matrix:local.clone().multiply(im)});}}
       else list.push({g:m.geometry,matrix:local});parts.set(m.material,list);
      });
      if(!parts.size)throw Error('No native stock parts '+id);
      const geometries=[...parts].map(([mat,ps])=>{const g=mergeParts(ps);owned.push(g);return {mat,g};});
      for(const [section,list] of bySection){
       const group=new T.Group();group.name='Native shelf stock '+id;
       const batches=geometries.map(({mat,g})=>{const batch=new T.InstancedMesh(g,mat,list.length);batch.castShadow=false;batch.receiveShadow=true;group.add(batch);return {batch,relative:new T.Matrix4()};});
       const transforms=list.map(r=>new T.Matrix4().compose(new T.Vector3(r.p.x,r.p.y-r.p.h/2,r.p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.p.ry??0),new T.Vector3().setScalar(r.ratio)));
       const previous=list.map(r=>{if(r.native)return null;const m=new T.Matrix4();r.batch.mesh.getMatrixAt(r.index,m);return m;});
       const record={rows:list,batches,transforms,group,previous,last:null,lod,section,parent:list[0].native?.record.sec.group??site.group};
       for(const {batch} of batches){transforms.forEach((m,i)=>batch.setMatrixAt(i,m));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.count=0;}
       mounted.push({record,release(){for(const {batch} of batches)batch.dispose();group.removeFromParent();}});
      }
     }
     accepted.push(...rows);
    }
    if(closed||o.cancelled){for(const h of mounted)h.release();for(const h of templates)h.release();return;}
    // Atomically suppress only corresponding host slot matrices. Original
    // shelf LOD2 remains the lightweight distant representation.
    for(const r of accepted){if(r.native){r.native.nativeReplacement=true;if(r.native.record.asset.currentLOD!==2&&r.native.mesh){r.native.mesh.setMatrixAt(r.native.index,zero);r.native.mesh.instanceMatrix.needsUpdate=true;}}else{r.p.nativeReplacement=true;r.batch.mesh.setMatrixAt(r.index,zero);r.batch.mesh.instanceMatrix.needsUpdate=true;}}
    for(const {record} of mounted){record.parent.add(record.group);o.stock.push(record);o.models.add(record.rows[0].asset);syncBatch(record,undefined,site);}
    const unsubscribe=site.group.retail?.subscribeStockVisual?.(()=>{for(const {record} of mounted)syncBatch(record,undefined,site);});
    const containers=site.group.model.stockOwner==='host'?[]:marketContainers(accepted,site.group);site.furnishings=[...(site.furnishings??[]),...containers];
    o.leases.push(()=>{unsubscribe?.();for(const {record} of mounted)for(const [i,r] of record.rows.entries()){if(r.native)delete r.native.nativeReplacement;else{delete r.p.nativeReplacement;r.batch.mesh.setMatrixAt(r.index,record.previous[i]);r.batch.mesh.instanceMatrix.needsUpdate=true;}}for(const h of mounted)h.release();for(const h of templates)h.release();site.group.syncMarketStock?.(undefined,true);site.furnishings=site.furnishings.filter(f=>!containers.includes(f));});

   }catch(error){for(const h of mounted)h.release();for(const h of templates)h.release();for(const r of accepted)if(r.native)delete r.native.nativeReplacement;site.group.syncMarketStock?.(undefined,true);throw error;}return;
   return;
  }
  let lease;try{
   if(task.pack)lease=await wave.create(task.pack,task.id,{lod:2});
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
 function syncBatch(record,containers,site){
  const used=new Map(),mask=record.rows.map(r=>{
   if(r.native){const l=r.native.record.asset.currentLOD;return r.native.slot.occupied&&(l===0?record.lod===1:l===1&&record.lod===2);}
   const key=r.id+':'+r.item,n=used.get(key)??0;used.set(key,n+1);const inv=containers?.[r.id];return record.lod===2&&site.group.getFixture?.(r.p.fixture)?.state!=='overturned'&&(inv===undefined||(r.p.stockOrdinal??n)<(inv[r.item]??0));
  });
  const signature=mask.map(v=>v?'1':'0').join('');if(signature===record.last)return;record.last=signature;
  for(const {batch,relative} of record.batches){let count=0;for(let i=0;i<mask.length;i++)if(mask[i])batch.setMatrixAt(count++,new T.Matrix4().multiplyMatrices(record.transforms[i],relative));for(let i=count;i<mask.length;i++)batch.setMatrixAt(i,zero);batch.count=count;batch.instanceMatrix.needsUpdate=true;}
 }
 function syncStock(containers){
  if(!containers)return;
  for(const o of live.values())o.site.group.syncMarketStock?.(containers);
  for(const o of live.values())for(const p of o.props){const contents=containers[p.containerRef?.id??p.container];p.root.visible=contents===undefined||(contents[p.item]??0)>(p.ordinal??0);}
  for(const o of live.values())if(!o.site.group.retail?.subscribeStockVisual)for(const record of o.stock)syncBatch(record,containers,o.site);
  for(const o of live.values())if(o.site.id==='C01')for(const rec of o.pack15)for(const r of rec.rows)r.visual.root.visible=r.supportRoot.visible;
 }
 let held=null,heldSerial=0;
 function releaseHeld(){if(held){held.anchor.removeFromParent();held.handle.release();held=null;}}
 async function showConsumed(item,camera){
  const id=FOOD_VISUALS[item],serial=++heldSerial;if(!id||!camera||closed)return false;
  const {module,kit}=await food();if(closed||serial!==heldSerial)return false;releaseHeld();
  const d=module.preservedFood.byId[id],fs=module.sourceModules.food.state;
  const open=fs.reduceState(d,fs.initialState(d),{type:'open'}).state,empty=fs.reduceState(d,open,{type:'extract',amount:1}).state;
  const handle=kit.create(id,{instanceId:'host:consumed:'+serial,lod:0,state:open});reduceLabelResolution(handle.root);
  const anchor=new T.Group();anchor.name='Native consumed package feedback';anchor.position.set(.19,-.20,-.48);anchor.rotation.set(.24,-.28,-.12);anchor.add(handle.root);camera.add(anchor);
  held={handle,anchor,empty,elapsed:0,emptied:false};return true;
 }
 function tickConsumed(dt){
  if(!held)return;held.elapsed+=dt;
  if(!held.emptied&&held.elapsed>=.55){held.handle.restore(held.empty);held.emptied=true;}
  if(held.elapsed>1.4){held.anchor.removeFromParent();releaseHeld();}
 }
 function textureStats(){
  const seen=new Set();let draws=0,triangles=0,activeSlots=0;
  for(const o of live.values())for(const record of o.stock){
   for(const {batch} of record.batches){for(const t of [batch.material.map,batch.material.bumpMap,batch.material.normalMap,batch.material.roughnessMap])if(t)seen.add(t);if(batch.count&&record.parent.visible){draws++;triangles+=(batch.geometry.index?.count??batch.geometry.attributes.position.count)*batch.count/3;}}
   activeSlots+=record.batches[0]?.batch.count??0;
  }
  let bytes=0;for(const t of seen){const i=t.image;if(i?.width&&i?.height)bytes+=Math.ceil(i.width*i.height*4*(t.generateMipmaps?4/3:1));}
  return {activeSlots,batches:draws,submittedTriangles:triangles,sharedTextures:seen.size,estimatedRGBA8Bytes:bytes};
 }
 function tick(active,environment={}){
  if(closed||!enabled)return;for(const o of live.values())refreshFloors(o);syncStock(environment.containers);if(current||!environment.actorPosition)return;
  const p=environment.actorPosition,list=active.map(s=>live.get(s.id)).filter(o=>o&&!o.cancelled&&o.index<o.tasks.length).map(o=>({o,d:Math.hypot(Math.max(o.site.bounds.min.x-p[0],0,p[0]-o.site.bounds.max.x),Math.max(o.site.bounds.min.z-p[2],0,p[2]-o.site.bounds.max.z))})).filter(v=>v.d<=8).sort((a,b)=>a.d-b.d);
  if(!list.length)return;const o=list[0].o,task=o.tasks[o.index++];
  current=new Promise(resolve=>setTimeout(resolve,0)).then(()=>{if(!closed&&!o.cancelled)return mount(o,task);}).catch(error=>{o.skipped++;onError('interior detail',o.site.id+':'+(task.id??task.type),error);}).finally(()=>{current=null;});
 }
 return {register,remove,tick,syncStock,equipmentKit:async()=>(await food()).equipment,showConsumed,tickConsumed,whenIdle:()=>current??Promise.resolve(),stats:()=>({sites:live.size,foodTextureBudget:{...textureStats(),smallTemplates:smallTemplates.size},consumedFeedback:held?{asset:held.handle.definition.id,pose:held.handle.state.closurePose,quantity:held.handle.state.quantity.value}:null,models:[...new Set([...live.values()].flatMap(o=>[...o.models]))],tableStock:[...live.values()].reduce((n,o)=>n+o.props.length,0),replacements:[...live.values()].reduce((n,o)=>n+(o.site.furnishings??[]).filter(f=>f.visualAsset).length,0),foodEquipmentPlacements:[...live.values()].flatMap(o=>o.pack15.flatMap(r=>r.rows.map(p=>({id:p.id,site:o.site.id,asset:p.asset,item:p.item,position:p.position,support:p.support,room:p.room,visible:p.visual.root.visible})))),marketSlots:[...live.values()].reduce((n,o)=>n+o.stock.reduce((m,b)=>m+(b.lod===2?b.rows.length:0),0),0),skipped:[...live.values()].reduce((n,o)=>n+o.skipped,0)}),async close(){closed=true;++heldSerial;if(held)held.anchor.removeFromParent();releaseHeld();for(const id of [...live.keys()])remove(id);await current;await wave.close();if(foodPromise){try{(await foodPromise).combined.dispose();}catch{}}if(clutterPromise){try{(await clutterPromise).dispose();}catch{}}}};
}
