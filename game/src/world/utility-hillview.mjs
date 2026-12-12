/* Hillview checkpoint 06. Source-native building components, frozen site identities,
 * no gallery renderer or separate structures in A01. Positions are site-local metres. */
import * as T from '../vendor/three.mjs';
import {WORKSHOP_RESOURCE_ROWS} from '../gameplay/resource-stock.mjs';
import {M_UtilityStructuresFactory as Native,M_AssetRegistry as Registry} from '../assets/architecture/utility.mjs';
import {createUtilityPropProvider,fitUtilityProp} from './utility-props.mjs';
const P=Math.PI,parts=Native.hostParts;
export const UTILITY_ROLES=Object.freeze({
 UTIL_U01:'G01 rural outbuilding',UTIL_U02:'A01/A06 attached garage shelf and bench; E01 native sectional door module',
 UTIL_U03:'F01 front compound gate',UTIL_U04:'F01 meter/service enclosure',UTIL_U05:'F01 two utility cabinets',
 UTIL_U06:'E01 modular workshop shell',UTIL_U07:'E01 rear service waste corner'
});
export const UTILITY_SITE_PLAN=Object.freeze({
 E01:{width:28,depth:23,wallHeight:3.55,pitch:1.5,front:'S',waste:[-10.6,0,16.9],office:[-13.7,-8.1,-11.2,-3.5]},
 F01:{width:20,depth:26,gateWidth:4.8,front:'S',enclosure:[4.5,.06,6.5],cabinets:[[-5,.06,6.5],[-1.5,.06,6.5]]},
 G01:{referenceLogical:[33.5158,88.4048],shed:[13.7856,.035,-13.4526],width:3.6,depth:4.2,front:'W'}
});
function workshopSurface(c,source,profile){
 const cache=c.f.hillviewBenchMaterials??=new Map(),variants=cache.get(source)??new Map();
 if(variants.has(profile))return variants.get(profile);
 const m=source.clone(),peg=profile==='pegboard';
 m.name=peg?'E01 perforated hardboard':'E01 worn bench timber';
 m.roughness=peg?.94:.88;
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 pzWorkshopUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pzWorkshopUV=uv;
  `);
  shader.fragmentShader='varying vec2 pzWorkshopUV;\n'+shader.fragmentShader.replace('#include <map_fragment>',peg?`
   #include <map_fragment>
   vec2 pattern=pzWorkshopUV/.032;
   float width=clamp(max(fwidth(pattern.x),fwidth(pattern.y)),.018,.24);
   float hole=(1.-smoothstep(.098-width*.30,.106+width*.30,length(fract(pattern)-.5)))*
     (1.-smoothstep(.3,.75,width));
   vec3 fiber=mix(diffuseColor.rgb,vec3(.304,.239,.171),.52);
   diffuseColor.rgb=fiber*(1.-.72*hole);
  `:`
   #include <map_fragment>
   vec2 wood=pzWorkshopUV;
   float edge=(1.-smoothstep(.012,.073,min(wood.y,abs(.70-wood.y))));
   float wear=smoothstep(.33,.77,.5+.24*sin(wood.x*8.1+wood.y*12.4)+.17*cos(wood.x*3.3-wood.y*9.4));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.279,.202,.125),.12+.19*wear);
   diffuseColor.rgb*=1.+.12*edge*(.42+.58*wear);
  `);
 };
 m.customProgramCacheKey=()=>`workshop-worn-surface-v1:${profile}`;
 variants.set(profile,m);cache.set(source,variants);return m;
}
// Only opt-in host recipes are custom. All default source assemblies are unchanged.
function hostBuilder(c,id){
 if(id==='UTIL_U02'&&c.o.hillviewComponent){
  const group=c.section('Interior');if(c.o.hillviewComponent==='shelf')parts.shelf(c,group,0,0,0,1.35,.42,1.8);
  else {const nativeBox=c.box;c.box=function(...args){if(args[1]==='Toolbox')return null;return nativeBox.apply(this,args);};try{parts.bench(c,group,0,0,0,1.65,.62);}finally{c.box=nativeBox;}}return true;
 }
 if(id!=='UTIL_U06'||!c.o.hillviewWorkshop)return false;
 const {width:w,depth:d,wallHeight:h,floor:f,pitch,wallMaterial:style,roofMaterial}=c.o,t=.13;
 const front=[{id:'PERSONNEL_DOOR',x:-11.2,y:0,w:1.02,h:2.16,type:'door'},
 {id:'FRONT_WINDOW',x:-8.85,y:.94,w:1.25,h:1.13,type:'window'},
 {id:'BAY_01',x:8.4,y:0,w:4.1,h:2.85,type:'garage'},{id:'BAY_02',x:2.35,y:0,w:4.1,h:2.85,type:'garage'}];
 const slab=parts.foundation(c,w,d,f,'concrete',12.25,5.375);parts.floorStains(c,slab,w,d,f,'garage');
 for(const x of [8.4,2.35]){for(const s of [-1,1])c.box(slab,'Worn bay line',.07,.004,12.3,x+s*2.28,f+.003,-4.55,'yellow');c.box(slab,'Bay stop line',4.56,.004,.09,x,f+.004,1.60,'yellow');}
 const ext=c.section('ExteriorShell');
 // The archived corrugated texture encodes clean metal and oxidation.
 // Hillview has no reflection probe for these walls; model their aged,
 // lightly painted finish rather than a nearly black bare conductor.
 const stockMat=c.mat,finish=c.f.hillviewCladding??=new Map();
 c.mat=function(key){
  const src=stockMat.call(this,key);
  if(key!=='corrugated')return src;
  let mat=finish.get(src);
  if(!mat){
   mat=src.clone();mat.name='E01 painted galvanized cladding';
   mat.color.setHex(0xb4bec2);mat.metalness=.43;mat.roughness=.88;
   finish.set(src,mat);
  }
  return mat;
 };
 try{
  c.wallGroups=[
   parts.wall(c,ext,'FrontWall',w,h,t,[0,f,-d/2+t/2],0,front,style),
   parts.wall(c,ext,'RearWall',w,h,t,[0,f,d/2-t/2],P,[{id:'REAR_SERVICE',x:10.5,y:0,w:1.04,h:2.12,type:'door'},{id:'REAR_WINDOW',x:-6,y:1.35,w:1.55,h:.85,type:'window'}],style),
   parts.wall(c,ext,'LeftWall',d-2*t,h,t,[-w/2+t/2,f,0],P/2,[{id:'OFFICE_WINDOW',x:7.3,y:.98,w:1.6,h:1.1,type:'window'}],style),
   parts.wall(c,ext,'RightWall',d-2*t,h,t,[w/2-t/2,f,0],-P/2,[{id:'BAY_WINDOW',x:0,y:1.6,w:1.7,h:.9,type:'window'}],style)
  ];
  for(const x of [-11.2,2.35,8.4])parts.light(c,c.wallGroups[0],x,h-.17,-t/2-.05);
  parts.roof(c,w,d,f+h,pitch,roofMaterial);
 }finally{c.mat=stockMat;}
 const office=c.section('Interior'),oh=2.7;
 // Office / parts partition with true openings; no second shell or footprint.
 const inner=parts.wall(c,office,'Office partition',7.7,oh,t,[-8.1,f,-7.45],-P/2,[{id:'OFFICE_DOOR',x:.8,y:0,w:1.05,h:2.12,type:'door'}],'timber');
 c.box(office,'Office rear partition',5.7,oh,t,-11.0,f+oh/2,-3.60,'interior',true);
 // Bench storage preserves the existing E01:BENCH_STORAGE key. Additional
 // rack IDs derive from the native loot-anchor sequence, not arbitrary random IDs.
 // The R03 native toolbox owns this visual; keep the bench, vise and
 // authored crafting/loot anchors. Suppress only the old host placeholder.
 const nativeBox=c.box;c.box=function(...args){
  if(args[1]==='Toolbox')return null;
  const part=nativeBox.apply(this,args);
  if(args[1]==='Workbench surface')part.material=workshopSurface(this,part.material,'timber');
  return part;
 };
 try{parts.bench(c,office,10.25,f,10.55,2.65,.70);}finally{c.box=nativeBox;}
 parts.shelf(c,office,5.8,f,10.62,2.1,.56,2.0);
 parts.shelf(c,office,1.9,f,10.62,2.1,.56,2.0);
 parts.shelf(c,office,-2.1,f,10.62,2.1,.56,2.0);
 parts.shelf(c,office,-6.0,f,10.62,2.1,.56,2.0);
 parts.shelf(c,office,-10.8,f,10.60,2.35,.65,2.2);
 const board=c.box(office,'Repair pegboard',2.4,.80,.06,10.25,f+1.43,11.21,'wood');
 board.material=workshopSurface(c,board.material,'pegboard');
 for(const x of [8.4,2.35]){if(c.collect)c.vehicles.push({id:'REPAIR_'+(x===8.4?'01':'02'),localPosition:[x,f,-4.8],maxWidth:3.5,maxLength:8.5});}
 // Exact furniture sockets for the original native office and tools kits.
 c.anchor('OFFICE_DESK',office,[-11.5,f,-4.43],'prop-socket',{width:2.15,depth:.95});
 c.anchor('OFFICE_CHAIR',office,[-11.5,f,-5.70],'prop-socket',{width:.95,depth:.95});
 c.anchor('OFFICE_FILE',office,[-13.15,f,-6.75],'prop-socket',{width:.85,depth:.85});
 c.anchor('MATERIAL_STORAGE',office,[-11.30,f+.1425,10.60],'prop-socket',{width:1.13,depth:.57,height:.45});
 c.anchor('SHEET_STORAGE',office,[-10.15,f+.1425,10.60],'prop-socket',{width:1.13,depth:.59,height:.45});
 const attach=c.section('UtilityAttachments');c.box(attach,'Exterior junction',.29,.35,.13,w/2+.065,1.36,d*.2,'green');
 c.beam(attach,'Conduit',[w/2+.09,.2,d*.2],[w/2+.09,1.18,d*.2],.033,.033,'steel',true);
 if(c.collect)c.utility.push({id:'WORKSHOP_POWER',localPosition:[w/2+.15,1.36,d*.2],type:'fictional-power'});
 return true;
}
export function makeUtilityFactory(quality='balanced',opts={}){const provider=createUtilityPropProvider(),f=new Native.UtilityStructuresFactory({THREE:T,quality,hostBuilder,propProvider:provider.provide,...opts}),dispose=f.dispose.bind(f);f.dispose=()=>{dispose();for(const m of f.hillviewCladding?.values()??[])m.dispose();f.hillviewCladding?.clear();for(const profiles of f.hillviewBenchMaterials?.values()??[])for(const m of profiles.values())m.dispose();f.hillviewBenchMaterials?.clear();provider.dispose();};return f;}
const position=(root,p)=>{root.position.fromArray(p);root.updateMatrix();};
const transform=(root,p)=>new T.Vector3(...p).applyMatrix4(root.matrix).toArray();
const aabb=(box)=>({center:box.getCenter(new T.Vector3()).toArray(),size:box.getSize(new T.Vector3()).toArray()});
// Tilted sectional-door panels need yaw-aligned extents in the host's upright
// collision approximation. Preserve exact native quaternions in source metadata.
function collider(root,b,id){
 const q=new T.Quaternion().setFromRotationMatrix(root.matrix).multiply(new T.Quaternion(...(b.quaternion??[0,0,0,1]))).normalize(),e=new T.Euler().setFromQuaternion(q,'YXZ'),yaw=e.y;
 const inv=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-yaw).multiply(q),half=b.halfSize??b.size.map(v=>v/2),extent=[0,0,0];
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const v=new T.Vector3(x*half[0],y*half[1],z*half[2]).applyQuaternion(inv);for(let i=0;i<3;i++)extent[i]=Math.max(extent[i],Math.abs(v.getComponent(i)));}
 return {...b,id:id+':'+b.id,center:transform(root,b.center),size:extent.map(v=>2*v),yaw};
}
const prefix=(row,id)=>row.key==='shell'?id:row.key+':'+id;
// Adapts source collision, controls, walk surfaces and save state to a single
// site-local coordinate system. Child placement is locked; saves store state,
// not authoring transforms. Can also attach to an existing farm assembly.
export function attachUtilityAssembly(group,factory,records,{extraCollision=[],extraSurfaces=[],extraProps=[],entryId=null}={}){
 const controls=[],anchors={},loot=[],crafting=[],connections=[],surfaces=[...extraSurfaces],vehicles=[],utilityPoints=[],staticBoxes=[],byKey=new Map();
 for(const row of records){
  const asset=row.asset;byKey.set(row.key,row);asset.updateMatrix();const m=asset.getMetadata();
  for(const a of Object.values(m.anchors??{})){const id=prefix(row,a.id);anchors[id]={...a,id,localPosition:transform(asset,a.localPosition)};}
  for(const l of m.lootContainers??[]){const id=prefix(row,l.id);loot.push({...l,id,localPosition:transform(asset,l.localPosition),interactionPosition:transform(asset,l.interactionPosition)});}
  for(const c of m.craftingAnchors??[])crafting.push({...c,id:prefix(row,c.id),localPosition:transform(asset,c.localPosition),approach:transform(asset,c.approach)});
  for(const c of m.connectors??[])connections.push({...c,id:prefix(row,c.id),localPosition:transform(asset,c.localPosition),approach:transform(asset,c.approach),interiorApproach:transform(asset,c.interiorApproach)});
  for(const s of m.walkableSurfaces??[])surfaces.push({...s,id:prefix(row,s.id),height:transform(asset,[0,s.height,0])[1],polygon:s.polygon.map(p=>transform(asset,p))});
  for(const c of m.vehicleAnchors??[])vehicles.push({...c,id:prefix(row,c.id),localPosition:transform(asset,c.localPosition)});
  for(const c of m.utilityConnectionPoints??[])utilityPoints.push({...c,id:prefix(row,c.id),localPosition:transform(asset,c.localPosition)});
  for(const d of m.doors??[]){
   const id=prefix(row,d.id),pos=anchors[id].localPosition;
   controls.push({id,kind:d.kind,pos,record:row,localId:d.id,read:()=>asset._states.get(d.id),write(command,actor=null){
    const s=asset._states.get(d.id),ctl=asset._primary.controllers.get(d.id);
    if(actor&&(command==='open'||command==='closed')&&!s.destroyed){
     const p=new T.Vector3(actor[0],actor[1]+.84,actor[2]).applyMatrix4(asset.matrix.clone().invert()).toArray(),from=s.progress,to=command==='open'?1:0;let blocked=false;
     try{for(let k=1;k<=16&&!blocked;k++){s.progress=from+(to-from)*k/16;blocked=ctl.collision().some(b=>parts.pointInBox(T,p,b,.23,1.68));}}finally{s.progress=from;}if(blocked)return false;
    }return asset.setDoorState(d.id,command);
   }});
  }
  for(const b of m.collisionShapes??[])if(!b.dynamic)staticBoxes.push(collider(asset,b,row.key));
 }
 const primary=records.find(r=>r.key==='shell')??records[0],main=connections.find(c=>c.id===entryId)??connections[0],metadata={assetId:primary?.asset.userData.assetId,dimensions:primary?.asset.getMetadata().dimensions,anchors,connectors:main?[main,...connections.filter(c=>c!==main)]:connections,lootContainers:loot,craftingAnchors:crafting,vehicleAnchors:vehicles,utilityConnectionPoints:utilityPoints,walkableSurfaces:surfaces,navigationNodes:connections.flatMap(c=>[{id:c.id+':out',localPosition:c.approach},{id:c.id+':in',localPosition:c.interiorApproach}]),powered:false};
 group.userData.utility=metadata;group.utilityControls=controls;group.utilityRecords=records;group.utilityProps=extraProps;
 Object.defineProperty(metadata,'doors',{get:()=>controls.map(c=>({...c.read(),id:c.id}))});
 Object.defineProperty(metadata,'navigationEdges',{get:()=>records.flatMap(r=>(r.asset.getMetadata().navigationEdges??[]).map(e=>({...e,id:prefix(r,e.id),from:prefix(r,e.from),to:prefix(r,e.to)})))});
 group.getCollisionShapes=()=>[...staticBoxes,...extraCollision,...records.flatMap(r=>(r.asset.getMetadata().collisionShapes??[]).filter(b=>b.dynamic).map(b=>collider(r.asset,b,r.key)))];
 group.getNavigation=()=>({surfaces,nodes:metadata.navigationNodes,edges:metadata.navigationEdges});
 group.setDoorState=(id,command,actor)=>controls.find(c=>c.id===id)?.write(command,actor)??false;
 group.setPowerState=v=>{v=!!v;if(metadata.powered===v)return;metadata.powered=v;for(const r of records)r.asset.setPowerState?.(v);for(const p of extraProps)p.setPower?.(v);};
 group.setRoofVisible=v=>{for(const r of records)r.asset.setRoofVisible?.(v);};
 let interiorVisible=true;group.setInteriorVisible=v=>{v=!!v;if(interiorVisible===v)return;interiorVisible=v;for(const r of records)r.asset.setInteriorVisible?.(v);for(const p of extraProps)if(p.interior)p.object.visible=v&&(p.stockVisible??true);};
 group.syncUtilityStock=contents=>{if(!contents)return;for(const p of extraProps){if(!p.stock)continue;const inv=contents[p.stock.cid];if(inv===undefined)continue;const qty=Math.min(p.stock.max,inv[p.stock.item]??0);if(qty!==p.stockQty){p.stockQty=qty;const result=p.handle.command({type:'setQuantity',value:qty});if(result.ok===false)throw Error('Native resource stock sync '+p.stock.cid);p.stockVisible=qty>0||p.assetId==='RES_FastenerBox';if(p.stockVisible){const b=p.handle.getBounds(),mid=new T.Vector3(b.center[0],b.min[1],b.center[2]).applyAxisAngle(new T.Vector3(0,1,0),p.stockYaw);p.object.position.fromArray(p.stockSocket.localPosition).sub(mid);}}p.object.visible=interiorVisible&&p.stockVisible;}};
 group.utilityStats=()=>({revision:6,components:records.map(r=>({id:r.key,asset:r.asset.userData.assetId,condition:r.asset.getMetadata().condition,lod:r.asset.getMetadata().currentLOD,position:r.asset.position.toArray(),dimensions:r.asset.getMetadata().dimensions})),props:extraProps.map(p=>({asset:p.assetId,id:p.object.name,position:p.object.position.toArray(),...(p.stock?{stock:{...p.stock,quantity:p.handle.state.quantity.value}}:{})})),controls:controls.length,powered:metadata.powered,vehicleBays:vehicles.length,loot:loot.length});
 group.utilityPowerAccess=p=>group.name==='F01'&&controls.some(c=>c.id==='cabinet-01:SERVICE_PANEL'&&c.read().progress>.92&&Math.hypot(p[0]-c.pos[0],p[2]-c.pos[2])<1.65);
 group.serialize=()=>({schemaVersion:3,siteId:group.name,parts:records.filter(r=>r.asset.serialize).map(r=>({key:r.key,state:r.asset.serialize()})),powered:metadata.powered});
 group.restoreState=save=>{
  // Legacy site states had just one preview asset. Carry matching controller
  // state, never the old world transform or small demo construction options.
  if(save?.schemaVersion===3){if(save.siteId!==group.name)throw Error('Utility site save mismatch');for(const v of save.parts??[]){const r=byKey.get(v.key);if(!r?.asset.serialize)throw Error('Unknown utility part '+v.key);const current=r.asset.serialize();r.asset.restoreState({...current,states:v.key==='waste'&&r.asset.getMetadata().anchors.R05_WASTE_BODY?v.state.states.filter(s=>s.id!=='DUMPSTER_01'):v.state.states,powered:!!v.state.powered});}group.setPowerState(!!save.powered);}
  else if(save?.states){const r=primary?.asset;if(r?.serialize){const current=r.serialize(),old=new Map(save.states.map(d=>[d.id,d]));r.restoreState({...current,states:current.states.map(d=>old.has(d.id)&&old.get(d.id).kind===d.kind?{...d,progress:old.get(d.id).progress,target:old.get(d.id).target,locked:old.get(d.id).locked,jammed:old.get(d.id).jammed,destroyed:old.get(d.id).destroyed}:d),powered:!!save.powered});}group.setPowerState(!!save.powered);}
 };
 group.updateUtilityLOD=(camera,quality='auto')=>{for(const r of records){const a=r.asset;if(!a.setLOD)continue;const p=a.getWorldPosition(new T.Vector3()),d=p.distanceTo(camera.position),l=a.getMetadata().currentLOD,next=quality==='high'&&d<(l===0?18:14)?0:d>(l===2?29:37)?2:1;if(l!==next)a.setLOD(next);}};
 return {metadata,controls,records};
}
function servicePadFinish(base){
 const material=base.clone();
 material.name='F01 worn service slab';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 f01Pad;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   f01Pad=position;
  `);
  shader.fragmentShader='varying vec3 f01Pad;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=f01Pad.xz;
   // Grime gathers along the low service perimeter and truck approach.
   // Broken edges cut across the source checker, not through pad geometry.
   float grain=.5+.28*sin(dot(p,vec2(1.54,.74)))+.22*cos(dot(p,vec2(.77,-1.63)));
   float shoulder=smoothstep(6.8,9.97,abs(p.x)+.72*grain);
   float track=(1.-smoothstep(.09,.44,abs(abs(p.x-.54*smoothstep(-5.,7.,p.y))-.84)))*
      (1.-smoothstep(4.3,7.8,p.y))*(.35+.65*grain);
   float runoff=(1.-smoothstep(.15,2.65,abs(p.y-6.46+.44*sin(p.x*.95))))*
      smoothstep(-7.4,-5.1,p.x)*(1.-smoothstep(4.4,6.5,p.x))*(.39+.61*grain);
   float exposure=smoothstep(.021,.03,f01Pad.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.209,.191,.154),exposure*(.08+.21*shoulder));
   diffuseColor.rgb*=1.-exposure*(.16*track+.24*runoff);
  `);
 };
 return material;
}
export function createHillviewUtility(factory,id,{seed,lod=1,serviceWaste=false}={}){
 const root=new T.Group();root.name=id;const records=[],extraCollision=[],extraSurfaces=[],owned=[],props=[];
 const mount=(kind,assetId,key,socket,{yaw=0,blocking=true,interior=true,options={},stock=null}={})=>{const h=factory.propProvider({kind,id:id+':'+key,assetId,lod:2,options,dimensions:[socket.width,socket.height??3,socket.depth],THREE:T});if(!h)throw Error('Missing utility prop '+assetId);if(kind==='office'&&assetId.startsWith('FIL-')){h.handle.set('drawer-1',0);}const box=fitUtilityProp(h,socket,yaw);if(!box){h.release();throw Error('Utility prop exceeds authored socket '+key);}h.assetId=assetId;h.interior=interior;h.stock=stock;if(stock){h.stockQty=stock.max;h.stockVisible=true;h.stockSocket=socket;h.stockYaw=yaw;}h.object.name=id+':'+key;root.add(h.object);props.push(h);owned.push(()=>h.release());if(blocking)extraCollision.push({id:h.object.name,...box});return h;};
 const add=(key,family,p,opts={},yaw=0)=>{const asset=factory.create(family,{seed:seed+records.length*101,instanceId:id+':'+key,lod,vegetationDensity:0,clutterDensity:0,...opts});position(asset,p);asset.rotation.y=yaw;asset.updateMatrix();root.add(asset);records.push({key,asset});return asset;};
 const fence=(key,x,z,width,yaw=0,start=true,end=true)=>{const asset=factory.createFencePanel({width,height:1.8,style:'chain',includeStart:start,includeEnd:end,lod:1,seed});asset.name=id+':'+key;position(asset,[x,.06,z]);asset.rotation.y=yaw;asset.updateMatrix();root.add(asset);records.push({key,asset});};
 try{
  if(id==='E01'){
   const p=UTILITY_SITE_PLAN.E01,shell=add('shell','UTIL_U06',[0,0,0],{width:p.width,depth:p.depth,wallHeight:p.wallHeight,roofPitch:p.pitch,condition:'D2',roofMaterial:'corrugated',hillviewWorkshop:true}),sockets=shell.getMetadata().anchors;
   const desk=mount('office','DESK-03','office-desk',sockets.OFFICE_DESK,{yaw:P});mount('office','CHR-01','office-chair',sockets.OFFICE_CHAIR,{yaw:0});mount('office','FIL-02','office-file',sockets.OFFICE_FILE,{yaw:-P/2});
   const deskTop=new T.Box3().setFromObject(desk.object,true).max.y;mount('office','MON-01','office-monitor',{localPosition:[-11.78,deskTop,-4.55],width:.66,depth:.34,height:.6},{yaw:P,blocking:false});mount('office','DOC-02','office-paper',{localPosition:[-11.10,deskTop,-4.40],width:.35,depth:.36,height:.10},{blocking:false});
   mount('resource','RES_TimberPlank','material-planks',sockets.MATERIAL_STORAGE,{blocking:false,options:{arrangement:'stack',quantity:3},stock:{cid:'E01:SHELF_5',item:'wood',max:3}});mount('resource','RES_SheetMetal','material-sheets',sockets.SHEET_STORAGE,{blocking:false,options:{arrangement:'stack',quantity:2,variantId:'flat'},stock:{cid:'E01:SHELF_5',item:'scrap',max:2}});
   for(const r of WORKSHOP_RESOURCE_ROWS)mount('resource',r.asset,r.key,r.socket,{blocking:false,options:{...r.options,quantity:r.quantity,cosmeticCondition:'weathered',seed:12021+r.key.length},stock:{cid:r.cid,item:r.item,max:r.quantity}});
   add('waste','UTIL_U07',p.waste,{width:3.6,depth:3.4,condition:'D3',fillLevel:'partial',clutterDensity:.15,hostExternalWaste:serviceWaste});
  }else if(id==='F01'){
   const p=UTILITY_SITE_PLAN.F01,w=p.width,d=p.depth,gw=p.gateWidth,geometry=factory.geometry.box(w,.06,d),material=servicePadFinish(factory.materials.get('concrete',.58)),pad=new T.Mesh(geometry,material);
   owned.push(()=>material.dispose());
   pad.name='F01 service pad';pad.position.y=.03;pad.receiveShadow=true;root.add(pad);
   extraSurfaces.push({id:'compound-pad',height:.06,polygon:[[-w/2,.06,-d/2],[w/2,.06,-d/2],[w/2,.06,d/2],[-w/2,.06,d/2]]});
   add('gate','UTIL_U03',[0,.06,-d/2],{width:gw,height:1.8,condition:'D2'});
   fence('front-west',-(w+gw)/4,-d/2,(w-gw)/2,0,true,false);fence('front-east',(w+gw)/4,-d/2,(w-gw)/2,0,false,true);
   fence('rear',0,d/2,w,0,true,true);fence('west',-w/2,0,d,P/2,false,false);fence('east',w/2,0,d,P/2,false,false);
   add('enclosure','UTIL_U04',p.enclosure,{width:2.2,depth:1.5,height:1.8,condition:'D3',bollards:false});
   add('cabinet-01','UTIL_U05',p.cabinets[0],{condition:'D2',pipes:true});
   add('cabinet-02','UTIL_U05',p.cabinets[1],{condition:'D3',pipes:true});
   const transformer=mount('electrical','UTILITY_WoodenPole','transformer-pole',{localPosition:[6.5,.06,10.0],width:3,depth:2,height:11},{interior:false,blocking:false,options:{configuration:'transformer',condition:'weathered',height:10,foundation:false}});for(const c of transformer.handle.colliders)extraCollision.push({id:'F01:transformer-pole',center:c.center.map((v,i)=>v+transformer.object.position.getComponent(i)),size:c.size});
  }else throw Error('Unknown utility site '+id);
  attachUtilityAssembly(root,factory,records,{extraCollision,extraSurfaces,extraProps:props,entryId:id==='E01'?'PERSONNEL_DOOR':'gate:GATE_PASSAGE'});
  let disposed=false;root.dispose=()=>{if(disposed)return;disposed=true;for(const r of records.reverse())r.asset.dispose();for(const h of owned.reverse())h();root.removeFromParent();root.clear();};return root;
 }catch(e){for(const r of records.reverse())r.asset.dispose();for(const h of owned.reverse())h();throw e;}
}
export function createGarageComponent(factory,kind,instanceId){return factory.create('UTIL_U02',{instanceId,lod:1,width:6,depth:6.5,condition:'D2',hillviewComponent:kind,vegetationDensity:0,clutterDensity:0});}
export function sourceFootprints(group){return group.utilityRecords?.map(r=>({id:r.key,asset:r.asset.userData.assetId,position:r.asset.position.toArray(),dimensions:r.asset.getMetadata().dimensions}))??[];}
