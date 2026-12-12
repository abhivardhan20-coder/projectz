/* D01 R02.1: native source parts, a single physical owner per locked socket.
 * Batch in building-local coordinates; detach only actively moving pivots.
 */
import * as T from '../vendor/three.mjs';
import {SupermarketInteriorAssetFactory,ASSET_REGISTRY,PRODUCE} from '../assets/retail/checkout.mjs';
import {RetailShelvingFactory} from '../assets/retail/shelving.mjs';
import {shelfSpec,SHELF_IDS} from './market-shelving-plan.mjs';
import {indexMarketSolids} from './market-collision-index.mjs';
import {mergeParts,productInstances} from '../assets/retail/checkout-shelving.mjs';
const zero=new T.Matrix4().makeScale(0,0,0);
const P=Math.PI, F=.158, idFor=s=>'D01:stock:'+s;
const food={8:'cleaner',9:'detergent',10:'bandage',11:'medical_supplies',19:'shipping_case',20:'rice_sack',21:'dry_goods_case',22:'produce_crate',26:'flour_sack',27:'paper_goods',0:'beans',1:'tomatoes',2:'pasta',3:'cereal',4:'crackers',5:'water',6:'juice',7:'soda',12:'milk',13:'yogurt',14:'meal',15:'chips',16:'chocolate',17:'mints',18:'jam',23:'lentils',24:'coffee',25:'cheese',28:'pickles',29:'toffee',30:'vegetables',31:'rice'};
const stockItem=s=>s.kind==='produce'?PRODUCE[s.produceIndex]?.[0]:food[s.tile];
const clear=g=>{for(const o of [...g.children]){if(o.userData.ownedGeometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();g.remove(o);}};
const point=(a,p)=>new T.Vector3(...p).applyMatrix4(a.matrix).toArray();
const poseMatrix=(a,p)=>{if(!p.motion)return a.matrix;let g=a.motion.get(p.motion).g,m=new T.Matrix4();while(g!==a){g.updateMatrix();m.premultiply(g.matrix);g=g.parent;}return m.premultiply(a.matrix);};
const coll=(a,b,zone,owner)=>{const [x,y,z]=point(a,b.center),[w,h,d]=b.size;return {id:a.instanceId+':'+b.id,x,y,z,w,h,d,ry:a.rotation.y+(b.rotation?.[1]??0),zone,kind:'retail '+b.id,fixture:owner,retailAsset:a.instanceId};};
export const retailDefinitionIds=Object.freeze(Object.keys(ASSET_REGISTRY));
export function makeMarketRetail(m){
 const shelfFactory=new RetailShelvingFactory({seed:m.cfg.seed}),factory=new SupermarketInteriorAssetFactory({seed:m.cfg.seed,quality:'balanced',retailFactory:shelfFactory}),root=new T.Group();root.name='D01 R02.1 equipment';const assets=[],sections=new Map(),rows=[],replaced=new Set(),containers=new Map();
 // Keep the original colour wear, label atlases and fittings. The fine
 // relief of a powder coat depends on finish and wear, not its pigment.
 // The R02 resources own every map, including the shared pair.
 const relief=new Map(),resources=factory.res.r;
 const surface=resources.surface.bind(resources);
 resources.surface=(type,wear,tint)=>{
  const material=surface(type,wear,tint);
  if(!material.bumpMap||!material.roughnessMap)return material;
  const key=material.name;
  const prior=relief.get(key);
  if(!prior)relief.set(key,material);
  else if(prior.bumpMap!==material.bumpMap){
   for(const channel of ['bumpMap','roughnessMap']){
    const obsolete=material[channel],i=resources.maps.indexOf(obsolete);
    if(i<0)continue;
    resources.maps.splice(i,1);obsolete.dispose();material[channel]=prior[channel];
   }
  }
  return material;
 };
 // Batch along the length of each aisle strip. Keep transverse culling
 // and rebuild only the affected strip when a fixture changes LOD.
 function section(zone,x,shelf){const key=zone==='Aisles'&&shelf?zone+':'+Math.floor((x+10)/8):zone;if(!sections.has(key)){const group=new T.Group(),structure=new T.Group(),stock=new T.Group();group.name=key;group.add(structure,stock);root.add(group);sections.set(key,{zone,group,structure,stock,assets:[],stockRows:[],structureDirty:true,stockDirty:true});}return sections.get(key);}
 function add(assetId,owner,suffix,zone,x,y,z,yaw=0,opts={}){
  const instanceId='D01:'+owner+':'+suffix,asset=assetId.startsWith('SH')?shelfFactory.create(assetId,{instanceId,lod:1,seed:m.cfg.seed+assets.length*101,stockingLevel:.24,deterioration:.35,...opts}):factory.create(assetId,{instanceId,lod:1,seed:m.cfg.seed+assets.length*101,stockingLevel:.36,deterioration:.35,...opts});
  // Trim overlapping proxy seam volumes without merging independent fixtures.
  if(assetId==='SMI_A08'){const a=asset.colliders[0],b=asset.colliders[3];a.size[0]-=.035;a.center[0]-=.0175;b.size[0]-=.015;b.center[0]+=.0075;const c=asset.colliders[1];c.size[1]=.814;c.center[1]=.407;}
  if(assetId==='SMI_A11'){const pole=asset.colliders[1];pole.size[1]-=.046;pole.center[1]+=.023;}
  asset.position.set(x,y,z);asset.rotation.y=yaw;asset.updateMatrix();asset.name=instanceId;const sec=section(zone,x,assetId.startsWith('SH')),record={asset,assetId,owner,suffix,zone,sec,container:null,active:false,shelving:assetId.startsWith('SH')};assets.push(record);sec.assets.push(record);sec.group.add(asset);
  return record;
 }
 for(const f of m.fixtures){const {id,x,z,w,d,zone}=f;
  if(f.type==='checkout'){
   replaced.add(id);add('SMI_A08',id,'counter',zone,x,F,z,P/2,{width:2.8,depth:1.1,height:.9,stockingLevel:0,deterioration:id.endsWith('02')?.55:.28});
   add('SH06',id,'impulse',zone,x,F,z+1.68,P,{width:.8,depth:.35,height:1.2,stockingLevel:.24,merchandiseCategory:'snacks'});
   add('SMI_A11',id,'sign',zone,x,F,z+2.55,0,{signText:'CHECKOUT '+id.slice(-2),stockingLevel:0});
  }else if(f.type==='refrigeration'){
   replaced.add(id);if(+id.slice(-2)<=5){const width=(w-.12)/2;for(let i=0;i<2;i++)add('SMI_A03',id,'freezer'+(i+1),zone,x+(i-.5)*(width+.06),F,z,0,{width,depth:.78,height:2,stockingLevel:.28+(i%2)*.12,deterioration:id==='REF_03'?.55:.28,maxDoorAngle:95});}
   else add('SMI_A04',id,'island',zone,x,F,z,0,{width:w-.12,depth:.88,height:.9,stockingLevel:.32});
  }else if(f.type==='produce'){
   replaced.add(id);for(let i=0;i<2;i++)add('SMI_A05',id,'stand'+(i+1),zone,x+(i-.5)*1.48,F,z,P,{width:1.43,depth:1.12,height:1.16,produceOffset:(+id.slice(-1)*4+i*6)%15,stockingLevel:.30+i*.11,deterioration:i?.44:.24});
  }else if(id==='PALLET_01'){
   replaced.add(id);add('SMI_A09',id,'pallet',zone,x,F,z,0,{stockingLevel:0});
   add('SMI_A10',id,'carton1',zone,x-.29,F+.15,z,0,{width:.54,depth:.43,height:.34,stockingLevel:.5,open:true,sealed:false});
   add('SMI_A10','PALLET_01_CARTON2','carton',zone,x+.29,F+.15,z,0,{width:.54,depth:.43,height:.34,stockingLevel:.35,sealed:false,deterioration:.5});
  }
 }
 add('SMI_A09','RECEIVING_PALLET','pallet','Receiving',12.5,F,5.65,0,{stockingLevel:0,deterioration:.55});
 add('SMI_A10','RECEIVING_PALLET','carton','Receiving',12.5,F+.15,5.65,0,{width:.7,depth:.52,height:.38,stockingLevel:.48,sealed:false});
 for(let i=0;i<3;i++)add('SMI_A06','ENTRY_BASKET_'+(i+1),'basket','Vestibule',-8.86,F,-11.05+i*.42,0,{color:i===1?'blue':'red',stockingLevel:0,deterioration:.35});
 add('SMI_A06','ABANDONED_BASKET','basket','Checkout',-17.05,F,-7.1,.32,{stockingLevel:.18,damageState:'cracked',color:'gray',deterioration:.52});
 for(let i=0;i<3;i++)add('SMI_A07','TROLLEY_BAY_'+(i+1),'trolley','Site',-3+i,.15,-13.1,0,{stockingLevel:0,deterioration:.32});
 add('SMI_A07','ABANDONED_TROLLEY','trolley','Aisles',-16.9,F,.6,.04,{stockingLevel:.12,deterioration:.56});
 // Add dedicated shelves after the original R02 sequence, retaining R02 seeds and IDs.
 for(const f of m.fixtures){const spec=shelfSpec(f);if(!spec)continue;replaced.add(f.id);add(spec.id,f.id,'shelf',f.zone,spec.x,F,spec.z,spec.yaw,spec.opts);}
 m.parts=m.parts.filter(p=>!replaced.has(p.fixture)&&p.fixture!=='V5_CARTS');m.solids=m.solids.filter(p=>!replaced.has(p.fixture)&&p.kind!=='trolley corral');m.components=m.components.filter(c=>!replaced.has(c.owner));m.products=m.products.filter(p=>!replaced.has(p.fixture));m.stockContainers=m.stockContainers.filter(f=>!replaced.has(f.id.slice('D01:stock:'.length)));
 for(const socket of m.fixtureSockets)if(replaced.has(socket.localId)){socket.owner=shelfSpec(m.fixtures.find(f=>f.id===socket.localId))?'05-shelving':'04-retail-interior';socket.fallback=false;socket.nativeInstances=assets.filter(r=>r.owner===socket.localId).map(r=>r.asset.instanceId);}
 // Keep independent physical colliders and one host container per stocked fixture.
 // Store each stock row in authored order in both the ledger view and its visual sector.
 for(const r of assets){const a=r.asset,boxes=a.colliders??a.collisionShapes;for(const [i,b] of boxes.entries())m.solids.push(coll(a,{id:b.id??'body'+i,...b},r.zone,r.owner));
  const ss=a.stockSlots??a.slots;for(const s of ss){const item=stockItem(s);if(!s.occupied||!s.lootable||!item){s.occupied=false;continue;}const secondary=['stand2','freezer2'].includes(r.suffix),cid=idFor(r.owner)+(secondary?':'+r.suffix:'');let c=containers.get(cid);if(!c){c={id:cid,asset:r.assetId,room:r.zone,localPosition:[a.position.x,F,a.position.z],approaches:[],loot:{},...(secondary?{legacySource:idFor(r.owner)}:{}),refrigerated:['SMI_A03','SMI_A04'].includes(r.assetId)};containers.set(cid,c);}
   const ord=c.loot[item]??0;c.loot[item]=ord+1;const row={record:r,slot:s,item,cid,ordinal:ord};rows.push(row);r.sec.stockRows.push(row);r.container=c;
  }
  if(r.shelving&&r.assetId!=='SH06'){const cid=idFor(r.owner);if(!r.container){r.container={id:cid,asset:r.assetId,room:r.zone,localPosition:[a.position.x,F,a.position.z],loot:{},approaches:[],refrigerated:false};containers.set(cid,r.container);}r.container.approaches=a.interactionZones.map(v=>{const p=point(a,v.approach);p[1]=F;return p;});r.approach=r.container.approach=r.container.approaches[0];}
  else if(r.container){const front=(a.anchors?.front??[0,0,-a.config.depth/2-.5]).slice();if(r.assetId==='SMI_A10'&&r.zone==='Backroom')front[2]=a.config.d/2+.65;if(r.assetId==='SH06')front[0]=-.52;r.approach=point(a,front);r.approach[1]=F;r.container.approaches.push(r.approach);r.container.approach=r.container.approaches[0];}
 }
 for(const owner of replaced)if(!containers.has(idFor(owner))){const f=m.fixtures.find(f=>f.id===owner);containers.set(idFor(owner),{id:idFor(owner),asset:'R02-empty',room:f.zone,localPosition:[f.x,F,f.z],loot:{}});}
 m.stockContainers.push(...containers.values());m.loot=m.stockContainers.map(f=>({id:f.id,position:f.localPosition,category:'host stock',refrigerated:f.refrigerated,slots:Object.values(f.loot).reduce((a,b)=>a+b,0)}));
 m.retailRevision=5;m.retailReplaced=replaced;m.retailInstances=assets.map(r=>({id:r.asset.instanceId,definitionId:r.assetId,socketId:'D01:'+r.owner,room:r.zone,localPosition:r.asset.position.toArray(),yaw:r.asset.rotation.y,owner:r.shelving?'05-shelving':'04-retail-interior',damage:r.asset.config.damageState}));m.buildNav();
 function bind(r){const a=r.asset,orig=a.renderStructure.bind(a);clear(a.visual);clear(a.stock??a.stockGroup);if(a.animated)for(let i=0;i<35;i++)a.update(.1);a.renderStructure=()=>{const all=a.parts;a.parts=r.active?all.filter(p=>p.motion):[];try{orig();}finally{a.parts=all;}r.sec.structureDirty=true;};a.renderStock=()=>{r.sec.stockDirty=true;};a.renderStructure();}
 for(const r of assets)bind(r);
 // Preserve a stable identity per loot slot. Submit only the occupied
 // prefix, keeping atlas offsets in the same order as the instance data.
 const batches=new WeakMap();
 function packStock(mesh){
  const batch=batches.get(mesh);
  const inView=r=>r.slot.occupied&&(!r.nativeReplacement||r.record.asset.currentLOD===2);
  const shown=batch.list.filter(inView),order=shown.concat(batch.list.filter(r=>!inView(r)));
  for(const [i,r] of order.entries()){
   r.index=i;
   mesh.setMatrixAt(i,i<shown.length?r.baseMatrix:zero);
   mesh.userData.slotRefs[i]=r.ref;
   if(mesh.userData.slotIds)mesh.userData.slotIds[i]=r.slot.id;
   for(const {attribute,values} of batch.channels){
    const n=attribute.itemSize;
    attribute.array.set(values.subarray(r.sourceIndex*n,(r.sourceIndex+1)*n),i*n);
    attribute.needsUpdate=true;
   }
  }
  mesh.count=shown.length;mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
  mesh.boundingSphere=mesh.boundingBox=null;
 }
 function bindStock(list,mesh){
  const channels=Object.values(mesh.geometry.attributes).filter(a=>a.isInstancedBufferAttribute);
  if(mesh.instanceColor)channels.push(mesh.instanceColor);
  batches.set(mesh,{list,channels:channels.map(attribute=>({attribute,values:attribute.array.slice()}))});
  for(const [i,r] of list.entries()){
   r.mesh=mesh;r.sourceIndex=i;r.ref=mesh.userData.slotRefs[i];
   r.baseMatrix=new T.Matrix4();mesh.getMatrixAt(i,r.baseMatrix);
  }
  packStock(mesh);
 }
 function repackStock(list){
  for(const mesh of new Set(list.map(r=>r.mesh)))if(mesh)packStock(mesh);
 }
 function flush(){for(const s of sections.values()){
  if(s.structureDirty){clear(s.structure);const groups=new Map();for(const r of s.assets){const a=r.asset;for(const p of a.parts){if(p.motion&&r.active||!(a.includePart?a.includePart(p):p.detail<=2-a.currentLOD))continue;const key=p.mat.uuid+(p.mat.transparent?'|'+a.instanceId:'');const list=groups.get(key)??{mat:p.mat,parts:[]};list.parts.push({...p,g:a.lodGeometry?a.lodGeometry(p):p.g,matrix:p.matrix.clone().premultiply(poseMatrix(a,p))});groups.set(key,list);}}for(const {mat,parts} of groups.values()){const mesh=new T.Mesh(mergeParts(parts),mat);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;s.structure.add(mesh);}s.structureDirty=false;}
  if(s.stockDirty){clear(s.stock);const packed=new Map(),produce=new Map(),fronts=new Map();for(const r of s.assets)if(r.shelving&&r.asset.currentLOD===2)fronts.set(r,new Set(r.asset.visualSlots(2).map(slot=>slot.id)));for(const r of s.stockRows){r.mesh=null;r.index=-1;if(fronts.has(r.record)&&!fronts.get(r.record).has(r.slot.id))continue;const a=r.record.asset,slot=r.slot,l=a.currentLOD,key=slot.kind==='produce'?slot.produceIndex+'|'+l+'|'+Math.round(a.config.deterioration*4):(l===2?'box':slot.kind)+'|'+l,map=slot.kind==='produce'?produce:packed,list=map.get(key)??[];list.push(r);map.set(key,list);}
   for(const list of packed.values()){const first=list[0],a=first.record.asset,mesh=productInstances(factory.res.r,a.currentLOD===2?'box':first.slot.kind,a.currentLOD,list.map(r=>({shelf:{config:r.record.asset.config,matrixWorld:r.record.asset.matrix},slot:r.slot})),true);mesh.userData.slotRefs=list.map(r=>({shelf:r.record.asset,id:r.slot.id}));s.stock.add(mesh);bindStock(list,mesh);}
   for(const list of produce.values()){const first=list[0],a=first.record.asset,i=first.slot.produceIndex,l=a.currentLOD,wear=a.config.deterioration,mesh=new T.InstancedMesh(factory.res.produce(i,l,wear),factory.res.produceMat(i,wear),list.length);for(const [j,r] of list.entries()){const slot=r.slot;mesh.setMatrixAt(j,new T.Matrix4().compose(new T.Vector3(...slot.localPosition),slot.q,new T.Vector3(...slot.dimensions)).premultiply(r.record.asset.matrix));}mesh.userData.slotRefs=list.map(r=>({shelf:r.record.asset,id:r.slot.id}));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;s.stock.add(mesh);bindStock(list,mesh);}s.stockDirty=false;}
 }}
 flush();
 // Fixture membership is static even as loot counts and doors change.
 const containerAssets=new Map();for(const r of assets)if(r.container){const id=r.container.id,list=containerAssets.get(id)??[];list.push(r);containerAssets.set(id,list);}
 const dynamic=()=>assets.flatMap(r=>{const a=r.asset;if(!a.getLocalCollision)return [];return a.getLocalCollision().slice(a.colliders.length).map(b=>coll(a,b,r.zone,r.owner));});
 const stockVisualListeners=new Set(),notifyStockVisual=()=>{for(const fn of stockVisualListeners)fn();};
 let lastContents=null;const stockGroups=new Map();for(const row of rows){const list=stockGroups.get(row.cid)??[];list.push(row);stockGroups.set(row.cid,list);}const signatures=new Map();
 function syncStock(contents=lastContents,force=false){const changedRows=[];let dirty=force;if(contents)lastContents=contents;for(const [cid,list] of stockGroups){const inv=contents?.[cid],signature=JSON.stringify(inv??null);if(!force&&signatures.get(cid)===signature)continue;signatures.set(cid,signature);for(const r of list){const visible=inv===undefined?r.slot.occupied:r.ordinal<(inv[r.item]??0);if(force||r.slot.occupied!==visible){const changed=r.slot.occupied!==visible;dirty||=changed;r.slot.occupied=visible;if(changed&&r.record.shelving&&r.record.asset.currentLOD===2){r.record.sec.stockDirty=true;}else if(r.mesh){changedRows.push(r);}}}}repackStock(changedRows);flush();if(dirty)notifyStockVisual();}

 const controls=[];
 function control(r,key,pos,label,read,write){const a=r.asset;controls.push({id:a.instanceId+':'+key,owner:r.owner,pos:point(a,pos),label,read,write(v,actor=null){const before=[...a.motion.values()].map(p=>({p,target:p.target,value:p.value})),was=a.animated,ok=write(v);if(ok&&actor&&a.getLocalCollision&&before.some(({p,target})=>p.target!==target)){const pose=(p,v)=>{if(p.axis[0]==='p'){const ax=p.axis[1];p.g.position[ax]=p.base['xyz'.indexOf(ax)]+v;}else p.g.rotation[p.axis]=v;};let blocked=false;for(let k=1;k<=12&&!blocked;k++){for(const {p,value} of before)pose(p,value+(p.target-value)*k/12);for(const b of a.getLocalCollision().slice(a.colliders.length).map(b=>coll(a,b,r.zone,r.owner))){const dx=actor[0]-b.x,dz=actor[2]-b.z,co=Math.cos(b.ry),si=Math.sin(b.ry);if(actor[1]+1.68>b.y-b.h/2&&actor[1]+.025<b.y+b.h/2&&Math.abs(dx*co-dz*si)<b.w/2+.23&&Math.abs(dx*si+dz*co)<b.d/2+.23){blocked=true;break;}}}for(const {p,value,target} of before){pose(p,value);if(blocked)p.target=target;}if(blocked){a.animated=was;return false;}}if(ok&&!r.active){r.active=true;a.renderStructure();flush();}return ok;},record:r,key});}
 for(const r of assets){const a=r.asset;if(!a.motion)continue;const opened=k=>Math.abs(a.motion.get(k)?.target??0)>.001;
  if(r.assetId==='SMI_A08'){control(r,'CASH_DRAWER',a.anchors.drawer,'cash drawer',()=>opened('CASH_DRAWER'),v=>a.setDrawerState(v));control(r,'STORAGE_DOOR',a.anchors.storage,'storage door',()=>opened('STORAGE_DOOR'),v=>a.setStorageDoor(v));control(r,'BELT',a.anchors.conveyor,'conveyor',()=>a.belt.target>0,v=>{if(v&&!a.state.power)return false;return a.setConveyor(v);});}
  for(const k of ['LEFT_DOOR','RIGHT_DOOR','LEFT_LID','RIGHT_LID'])if(a.motion.has(k))control(r,k,a.anchors[k+'_handle'],k.includes('LID')?'freezer lid':'freezer door',()=>opened(k),v=>k.includes('LID')?a.setLidState(k,v?'open':'closed'):a.setDoorState(k,v?'open':'closed'));
  if(r.assetId==='SMI_A10')control(r,'FLAPS',[0,a.config.h,0],'shipping carton',()=>opened('FLAP_FRONT'),v=>!!a.setBoxOpen(v));
  if(r.assetId==='SMI_A06')control(r,'HANDLES',[0,.27,0],'basket handles',()=>Math.abs(a.motion.get('HANDLE_FRONT')?.target??1.18)<.5,v=>!!a.setHandleState(v?'raised':'lowered'));
  if(r.assetId==='SMI_A07')control(r,'GATE',a.anchors.push,'trolley gate',()=>opened('REAR_GATE'),v=>a.setGateState(v));
 }
 function update(dt){for(const r of assets){const a=r.asset;if(a.animated)for(let n=Math.max(1,Math.ceil(dt/.1)),i=0;i<n;i++)a.update(Math.min(dt/n,.1));if(r.active&&!a.animated){r.active=false;a.renderStructure();}}flush();}
 function setPower(on){for(const r of assets)if(['SMI_A03','SMI_A04','SMI_A08'].includes(r.assetId)&&r.asset.state.power!==on)r.asset.setPowerState(on);flush();}
 function capture(){return controls.map(c=>({id:c.id,open:!!c.read()}));}
 function canUse(c,p){const a=c.record.asset,q=new T.Vector3(...p).applyMatrix4(a.matrix.clone().invert());return c.record.assetId==='SMI_A03'||c.record.assetId==='SMI_A04'?q.z<-.1:c.record.assetId==='SMI_A08'?c.key==='BELT'?q.z<-.1:q.z>.1:true;}
 function rayClear(r,p){const a=r.asset,near=r.container?.approaches.reduce((best,q)=>!best||Math.hypot(p[0]-q[0],p[2]-q[2])<Math.hypot(p[0]-best[0],p[2]-best[2])?q:best,null),local=near&&r.shelving?new T.Vector3(...near).applyMatrix4(a.matrix.clone().invert()):null,target=local?point(a,[local.x,Math.min(1.2,a.config.height*.55),0]):[a.position.x,a.position.y+Math.min(1.2,(a.config.h??a.config.height)*.55),a.position.z],start=[p[0],p[1]+1.15,p[2]],shapes=m.getColliders().filter(s=>s.fixture!==r.owner);for(let t=.1;t<.98;t+=.075){const [x,y,z]=start.map((v,i)=>v+(target[i]-v)*t);for(const s of shapes){const dx=x-s.x,dz=z-s.z,co=Math.cos(s.ry??0),si=Math.sin(s.ry??0);if(Math.abs(y-s.y)<s.h/2-.01&&Math.abs(dx*co-dz*si)<s.w/2-.01&&Math.abs(dx*si+dz*co)<s.d/2-.01)return false;}}return true;}
 function canLoot(id,p){const rs=containerAssets.get(id);if(!rs)return true;return rs.some(r=>r.container.approaches.some(q=>Math.hypot(p[0]-q[0],p[2]-q[2])<1.25)&&(r.assetId==='SMI_A03'?['LEFT_DOOR','RIGHT_DOOR'].every(k=>Math.abs(r.asset.motion.get(k).value)>.9):r.assetId==='SMI_A04'?['LEFT_LID','RIGHT_LID'].some(k=>Math.abs(r.asset.motion.get(k).value)>.2):r.assetId==='SMI_A10'?Math.abs(r.asset.motion.get('FLAP_FRONT').value)>.8:true)&&rayClear(r,p));}
 function restore(states){const byId=new Map(controls.map(c=>[c.id,c]));for(const s of states??[]){const c=byId.get(s.id);if(!c||typeof s.open!=='boolean')throw Error('Invalid R02 control '+s.id);c.write(s.open);}update(2);}
 function visible(g){for(const s of sections.values()){const layer=g.zoneLayers.get(s.zone);s.group.visible=s.zone==='Site'?g.siteVisible:g.interior&&(layer?.visible??true);}}
 const shelves=assets.filter(r=>r.shelving);
 let lastLOD=-Infinity;function view(local,quality='auto',now=performance.now()){if(now-lastLOD<650)return;lastLOD=now;let dirty=false;for(const r of shelves){const a=r.asset,d=Math.hypot(local[0]-a.position.x,local[2]-a.position.z),l=a.currentLOD,next=quality==='high'&&d<(l===0?8:6)?0:d>(l===2?10:14)?2:1;if(next!==l){dirty=true;a.currentLOD=next;r.sec.structureDirty=true;r.sec.stockDirty=true;}}flush();if(dirty)notifyStockVisual();}
 function dispose(){stockVisualListeners.clear();for(const s of sections.values()){clear(s.structure);clear(s.stock);}for(const r of assets)r.asset.dispose();root.removeFromParent();root.clear();factory.dispose();shelfFactory.dispose();}
 return {root,assets,rows,sections,controls,replaced,dynamic,syncStock,repackStock,subscribeStockVisual(fn){stockVisualListeners.add(fn);return ()=>stockVisualListeners.delete(fn);},update,setPower,capture,restore,canUse,canLoot,visible,view,dispose,stats:()=>({fixtures:assets.length,shelves:assets.filter(r=>r.shelving).length,shelfDefinitions:SHELF_IDS.length,checkouts:assets.filter(r=>r.assetId==='SMI_A08').length,sourceStock:rows.length,definitions:[...new Set(assets.map(r=>r.assetId))],staticBatches:[...sections.values()].reduce((n,s)=>n+s.structure.children.length,0),stockBatches:[...sections.values()].reduce((n,s)=>n+s.stock.children.length,0)})};
}
export function mountMarketRetail(g,r){
 g.add(r.root);g.retail=r;g.userData.marketRevision=5;const collision=g.getCollision.bind(g),animate=g.animate.bind(g),power=g.setPowerState.bind(g),stock=g.syncMarketStock.bind(g),refresh=g.refreshVisibility.bind(g),dispose=g.dispose.bind(g),stats=g.marketStats.bind(g),restore=g.restoreMarketState.bind(g);
 let solidIndex=null;
 g.getCollision=()=>[...collision(),...r.dynamic()];
 g.collisionCandidates=(q,radius)=>{
  solidIndex??=indexMarketSolids(g.model.solids);
  // Only fixed solids enter the grid. Doors and moving equipment use their
  // current descriptors even mid-animation; full collision exports are unchanged.
  return [...solidIndex(q[0],q[2],radius),...collision().slice(g.model.solids.length),...r.dynamic()];
 };
 const nav=g.getNavigation();g.getNavigation=()=>nav;
 g.animate=(dt,player)=>{animate(dt,player);r.update(dt);};g.setPowerState=v=>{const result=power(v);r.setPower(['on','partial'].includes(result));return result;};g.syncMarketStock=(contents,force)=>{stock(contents,force);r.syncStock(contents,force);};g.refreshVisibility=(...args)=>{refresh(...args);r.visible(g);};g.marketStats=()=>({...stats(),revision:5,stockInstances:r.rows.length,retail:r.stats()});const shelfOwners=new Set(r.assets.filter(a=>a.shelving&&a.assetId!=='SH06').map(a=>a.owner)),rawFixture=g.setFixtureState.bind(g);g.setFixtureState=(id,state)=>{if(shelfOwners.has(id))return g.getFixture(id)?.state===state;const changed=rawFixture(id,state);if(changed)solidIndex=null;return changed;};g.restoreMarketState=s=>{solidIndex=null;const shelves=shelfOwners;const expected=new Map(g.captureMarketShelves().map(v=>[v.id,v]));for(const row of s.shelfDamage??[]){const v=expected.get(row.id);if(!v||v.damage!==row.damage||v.seed!==row.seed)throw Error('Invalid authored shelf state '+row.id);}restore({...s,fixtures:s.fixtures?.filter(f=>!shelves.has(f.id)),components:s.components?.filter(c=>!Array.from(r.replaced).some(id=>c.id.startsWith(id+'_')))});r.restore(s.retail);};g.captureMarketRetail=()=>r.capture();g.captureMarketShelves=()=>r.assets.filter(a=>a.shelving).map(a=>({id:a.asset.instanceId,damage:a.asset.config.damageState,seed:a.asset.config.seed}));g.refrigerationStatus=()=>g.model.fixtures.filter(f=>f.type==='refrigeration').map(f=>({id:f.id,powered:r.assets.filter(a=>a.owner===f.id).every(a=>a.asset.state.power),doors:r.controls.filter(c=>c.owner===f.id).map(c=>({id:c.id,state:c.read()?'open':'closed'}))}));g.dispose=()=>{r.dispose();dispose();};r.visible(g);return g;
}
