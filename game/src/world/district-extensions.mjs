/* Blueprint districts formerly omitted by the initial playable host.
 * The shell is authored to the C01 floor plan. Props use the original native Alpha kit.
 * Farm buildings, enclosure panels and animals are the supplied reusable assets.
 */
import * as T from '../vendor/three.mjs';
import {sites,scale,grade,fitSite} from './layout.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {makeSurfaceTexture} from './surface-detail.mjs';
import {makeUtilityFactory,attachUtilityAssembly,UTILITY_SITE_PLAN} from './utility-hillview.mjs';
export const extensionSiteIds=Object.freeze(['C01','G01']);
const yawByEntry={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2};
function assembly(id){
 const s=sites.find(x=>x.id===id),group=new T.Group(),resources=[],leases=[],solids=[],doors=[],furnishings=[],surfaces=[],geos=new Map(),mats=new Map();let dead=false;
 group.name=id;
 const material=(name,color,extra={})=>{if(!mats.has(name))mats.set(name,new T.MeshStandardMaterial({name,color,roughness:.86,...extra}));return mats.get(name);};
 const mat={floor:material('floor',0xb9b5a4),concrete:material('concrete',0x8c8d82),wall:material('painted masonry',0xd2cbbb),partition:material('clinical walls',0xdbdcd1),trim:material('trim',0x506269),roof:material('weathered roofing',0x555c59),door:material('clinic doors',0x899e9a),glass:material('window glazing',0x92b4bf,{transparent:true,opacity:.34,depthWrite:false}),soil:material('garden soil',0x69533c),metal:material('roof edge',0x7b8179),sign:material('clinic cross',0xa83b32),white:material('sign backing',0xe9e4d8),crop:material('planted beds',0x63743d)};
 const textured=(name,kind,repeat,color=0xffffff,extra={})=>{
  const t=makeSurfaceTexture(kind);t.repeat.set(...repeat);resources.push(()=>t.dispose());return material(name,color,{map:t,...extra});
 };
 const box=(name,center,size,mat,collision=false,parent=group)=>{
  const key=size.join(':');let geometry=geos.get(key);if(!geometry){geometry=new T.BoxGeometry(...size);geos.set(key,geometry);}
  const mesh=new T.Mesh(geometry,mat);mesh.name=name;mesh.position.fromArray(center);mesh.receiveShadow=true;parent.add(mesh);
  if(collision)solids.push({id:name,center:[...center],size:[...size]});return mesh;
 };
 const local=(p)=>group.localToWorld(new T.Vector3(...p)).toArray();
 const worldToLocal=(p)=>group.worldToLocal(new T.Vector3(...p)).toArray();
 const addProp=(assetId,h,name,p,{loot={},blocking=true,yaw=0}={})=>{
  const root=h.root??h.group??h.mesh??h;if(!root?.isObject3D)throw Error('Invalid native prop '+assetId);
  root.rotation.y=yaw;root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root,true);const midpoint=bb.getCenter(new T.Vector3());midpoint.y=bb.min.y;
  root.position.x+=p[0]-midpoint.x;root.position.y+=p[1]-midpoint.y;root.position.z+=p[2]-midpoint.z;root.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(root,true),size=b.getSize(new T.Vector3()).toArray(),center=b.getCenter(new T.Vector3()).toArray();
  if(!size.every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid authored prop bounds '+assetId);
  root.name=id+':'+name;group.add(root);leases.push(()=>{root.removeFromParent();(h.release??h.dispose)?.call(h);});
  const collider={id:root.name,center,size};if(blocking)solids.push(collider);
  if(Object.keys(loot).length)furnishings.push({id:root.name,asset:assetId,localPosition:p,loot,collider});
  return root;
 };
 function door(id,x,z,axis='x',w=1.35){
  const pivot=new T.Group();pivot.name=id;const center=[x,1.19,z],left=[x-(axis==='x'?w/2:0),.14,z-(axis==='z'?w/2:0)];
  pivot.position.fromArray(left);group.add(pivot);
  const part=box(id+' leaf',[w/2,1.05,0],[w,2.10,.075],mat.door,false,pivot);
  box(id+' glazing',[w*.64,1.53,-.043],[w*.35,.46,.012],mat.glass,false,pivot);
  box(id+' handle',[w-.13,.92,-.085],[.12,.035,.08],mat.trim,false,pivot);
  const base=axis==='x'?0:-Math.PI/2; pivot.rotation.y=base;
  doors.push({id,kind:'door',x,y:.14,z,state:'closed',pivot,base,w,axis,center});
 }
 function wallX(z,start,end,holes=[],thick=.17,material=mat.partition){
  const h=2.9;let p=start;
  for(const [x,width,bottom,top] of holes.sort((a,b)=>a[0]-b[0])){
   const a=x-width/2,b=x+width/2;if(a>p)box('wall segment',[.5*(a+p),.14+h/2,z],[a-p,h,thick],material,true);
   if(bottom>0)box('wall sill',[x,.14+bottom/2,z],[width,bottom,thick],material,true);
   if(top<h)box('wall lintel',[x,.14+(top+h)/2,z],[width,h-top,thick],material,true);
   if(bottom>0){box('window',[x,.14+(top+bottom)/2,z],[width-.04,top-bottom-.04,.035],mat.glass,true);box('window frame',[x,.14+bottom,z],[width+.08,.06,.23],mat.trim);}
   p=b;
  }if(end>p)box('wall segment',[.5*(p+end),.14+h/2,z],[end-p,h,thick],material,true);
 }
 function wallZ(x,start,end,material=mat.partition){box('side wall',[x,1.59,(start+end)/2],[.17,2.9,end-start],material,true);}
 const finalize=({entry=[0,0,-1],entryPos=[0,.14,-4.8],update=()=>{}}={})=>{
  group.model={components:doors,fixtures:[]};group.setDoorState=(id,state)=>{const d=doors.find(v=>v.id===id);if(!d||!['open','closed'].includes(state))return false;d.state=state;d.pivot.rotation.y=d.base+(state==='open'?-Math.PI/2:0);return true;};
  group.animate=update;group.rotation.y=yawByEntry[s.entry];group.position.set(s.center[0]*scale,grade(...s.center),s.center[1]*scale);group.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(group,true),dimensions=bounds.getSize(new T.Vector3()).toArray(),[x0,z0,x1,z1]=s.bounds.map(n=>n*scale);
  if(bounds.min.x<x0-.01||bounds.min.z<z0-.01||bounds.max.x>x1+.01||bounds.max.z>z1+.01)throw Error('Extension exceeds parcel '+id);
  return {id,group,bounds,dimensions,entry:{position:local(entryPos),direction:new T.Vector3(...entry).applyQuaternion(group.quaternion).toArray()},coverage:'native authored district extension',furnishings,localToWorld:local,worldToLocal,collision:()=>[...solids,...doors.filter(d=>d.state==='closed').map(d=>({id:d.id,center:d.center,size:d.axis==='x'?[d.w,2.1,.075]:[.075,2.1,d.w]}))],navigation:()=>({surfaces,nodes:[],edges:[]}),dispose};
 };
 function dispose(){if(dead)return;dead=true;for(const f of leases.reverse())f();for(const f of resources.reverse())f();for(const g of geos.values())g.dispose();for(const m of mats.values())m.dispose();group.removeFromParent();group.clear();}
 return {group,mat,material,textured,box,solids,surfaces,furnishings,resources,leases,addProp,door,wallX,wallZ,finalize,dispose};
}
export async function createClinic(){
 const a=assembly('C01'),{group,mat,box,wallX,wallZ,door,addProp,surfaces,resources,material,textured}=a;
 try{
  const w=18,d=9.6;
  const floor=textured('clinic terrazzo','clinicFloor',[30,16]),ceiling=textured('suspended ceiling','clinicCeiling',[30,16],0xffffff,{emissive:0xc5c9c0,emissiveIntensity:.42}),light=material('diffused fluorescent',0xf1f4ed,{emissive:0xe9f1e8,emissiveIntensity:1.15});
  box('Clinic slab',[0,.02,0],[w+.28,.24,d+.28],floor);surfaces.push({id:'clinic-floor',x0:-w/2,x1:w/2,z0:-d/2,z1:d/2,y:.14});
  wallX(-d/2,-w/2,w/2,[[-6.4,2.15,.88,2.18],[0,1.7,0,2.15],[5.9,2.25,.88,2.18]],.22,mat.wall);
  wallX(d/2,-w/2,w/2,[[-6.6,1.65,1.05,2.22],[-2.2,1.65,1.05,2.22],[2.2,1.65,1.05,2.22],[6.6,1.65,1.05,2.22]],.22,mat.wall);
  wallZ(-w/2,-d/2,d/2,mat.wall);wallZ(w/2,-d/2,d/2,mat.wall);
  const centers=[-6.75,-2.25,2.25,6.75];
  wallX(.15,-w/2,w/2,centers.map(x=>[x,1.12,0,2.10]));
  for(const x of [-4.5,0,4.5])wallZ(x,.15,d/2);
  door('MAIN_ENTRY',0,-d/2,'x',1.7);for(const [i,x] of centers.entries())door('ROOM_'+(i+1),x,.15,'x',1.12);
  box('roof slab',[0,3.12,0],[w+.35,.18,d+.35],mat.roof);
  box('Suspended clinic ceiling',[0,2.99,0],[w-.25,.08,d-.25],ceiling);
  for(const x of [-w/2,w/2])box('roof parapet',[x,3.42,0],[.14,.42,d+.35],mat.metal);
  for(const z of [-d/2,d/2])box('roof parapet',[0,3.42,z],[w+.35,.42,.14],mat.metal);
  box('entrance canopy',[0,2.63,-d/2-.62],[4,.13,1.4],mat.trim);box('entry step',[0,.07,-d/2-.47],[2.9,.14,.78],mat.concrete);
  box('clinic sign backing',[0,2.91,-d/2-.135],[1.1,.63,.045],mat.white);
  box('red cross vertical',[0,2.91,-d/2-.169],[.15,.48,.04],mat.sign);box('red cross horizontal',[0,2.91,-d/2-.171],[.48,.15,.04],mat.sign);
  for(const x of [-6.75,-2.25,2.25,6.75])for(const z of [-2.4,2.55]){
   box('Fluorescent housing',[x,2.91,z],[1.3,.09,.29],mat.trim);
   box('Fluorescent diffuser',[x,2.855,z],[1.22,.025,.22],light);
  }
  const skirting=material('clinical skirting',0x58746f,{emissive:0x35433e,emissiveIntensity:.07});
  for(const x of [-8.86,8.86])box('Hygienic wall base',[x,.2,0],[.045,.12,9.28],skirting);
  for(const z of [-4.67,4.67]){if(z<0){box('Hygienic wall base',[-4.98,.2,z],[7.98,.12,.045],skirting);box('Hygienic wall base',[4.98,.2,z],[7.98,.12,.045],skirting);}else box('Hygienic wall base',[0,.2,z],[17.7,.12,.045],skirting);}
  // Room signage uses only a small texture atlas when a real browser canvas exists.
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;const ctx=cv.getContext('2d');
   if(ctx){const labels=['EXAM 01','EXAM 02','TREATMENT','SUPPLIES'];ctx.fillStyle='#dfe7de';ctx.fillRect(0,0,512,256);ctx.font='bold 34px sans-serif';ctx.textBaseline='middle';ctx.fillStyle='#36554f';labels.forEach((label,i)=>ctx.fillText(label,13,32+i*64));const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;resources.push(()=>tex.dispose());
    for(let i=0;i<4;i++){const geometry=new T.PlaneGeometry(.96,.12),uv=geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*.25+(3-i)*.25);const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const mesh=new T.Mesh(geometry,m);mesh.name='Clinic room identification';mesh.position.set(centers[i],2.40,.045);mesh.rotation.y=Math.PI;group.add(mesh);resources.push(()=>{geometry.dispose();m.dispose();});}
   }
  }
  const {createMedicalAssetKit}=await import('../assets/equipment/medical.mjs');
  const kit=createMedicalAssetKit({THREE:T,mode:'host'});resources.push(()=>kit.dispose());
  const medical=(id,name,p,loot={},blocking=true,yaw=0)=>addProp(id,kit.create(id,{instanceId:'C01:'+name,lod:2,seed:118,cosmeticCondition:'clean'}),name,p,{loot,blocking,yaw});
  for(let i=0;i<3;i++){
   const x=centers[i];medical('MED_ExaminationBed','exam-bed-'+i,[x-.95,.14,2.7],{},true,Math.PI/2);
   medical('MED_IVStand','iv-stand-'+i,[x+1.20,.14,3.6]);
   medical('MED_TreatmentCart','treatment-cart-'+i,[x+1.25,.14,1.4],{bandage:2});
   medical('MED_FirstAidCase','first-aid-'+i,[x+1.25,1.04,1.4],{bandage:2},false);
  }
  medical('MED_WasteBin','clinical-bin',[centers[0]-1.2,.14,4.1]);
  medical('MED_TraumaBag','trauma-supplies',[6.0,.14,3.5],{bandage:3});
  medical('MED_TreatmentCart','medicine-storage',[7.75,.14,3.15],{bandage:5,cloth:2,plastic:2});
  medical('MED_AntisepticBottle','antiseptic',[7.75,1.05,3.15],{},false);
  a.furnishings.find(f=>f.id==='C01:medicine-storage').approach=[7.0,.14,3.15];
  const wave=createWaveLibrary();resources.push(()=>{void wave.close();});
  const office=async(id,name,p,loot={},yaw=0)=>addProp(id,await wave.create('office-r01',id,{lod:2}),name,p,{loot,yaw});
  await office('DESK-01','reception',[-6.4,.14,-2.4],{cloth:1},0);await office('CHR-01','reception-chair',[-6.4,.14,-.95],{},Math.PI);
  await office('FIL-01','records',[-8.2,.14,-1.25],{bandage:1});
  for(let i=0;i<4;i++)await office('CHR-01','waiting-chair-'+i,[3.2+i*1.23,.14,-3.8],{},Math.PI);
  return a.finalize({entryPos:[0,.14,-d/2-.1]});
 }catch(error){a.dispose();throw error;}
}
export async function createFarm(nativeLibrary){
 const a=assembly('G01'),{mat,box,group,addProp,resources,surfaces,leases,textured}=a;
 try{
  const utility=makeUtilityFactory('mobile');resources.push(()=>utility.dispose());
  const plan=UTILITY_SITE_PLAN.G01,shed=utility.create('UTIL_U01',{instanceId:'G01:coop',seed:880,lod:1,width:plan.width,depth:plan.depth,condition:'D3',vegetationDensity:0,clutterDensity:0});shed.position.fromArray(plan.shed);shed.updateMatrix();group.add(shed);
  leases.push(()=>shed.dispose());
  const {createBoundaryConstructionKit}=await import('../assets/architecture/boundary.mjs'),boundary=createBoundaryConstructionKit({THREE:T});resources.push(()=>boundary.dispose());
  const fence=(x,z,yaw,len)=>{const h=boundary.create('BOUNDARY_ChainLinkFence',{instanceId:'G01:fence:'+x+':'+z,lod:2,length:len,height:1.35});addProp('BOUNDARY_ChainLinkFence',h,'fence:'+x+':'+z,[x,0,z],{yaw});};
  // Open 2m passage at the west-facing entrance; continuous remaining perimeter.
  for(const x of [-6,-2,2,6]){fence(x,6,0,4);if(x!==-2)fence(x,-6,0,4);else{fence(-3.5,-6,0,1);fence(-.5,-6,0,1);}}
  for(const x of [-8,8])for(const z of [-4,0,4])fence(x,z,Math.PI/2,4);
  const runSoil=textured('compacted chicken run','soil',[10,8]),bedSoil=textured('cultivated loam','soil',[2,4],0xd0c6ad);
  box('chicken run',[0,.018,0],[15.8,.035,11.8],runSoil);
  for(let i=0;i<5;i++){const x=-6+i*3;box('garden bed',[x,.035,9.5],[2.35,.07,4.6],bedSoil);for(let j=0;j<3;j++)box('garden furrow',[x-.76+j*.76,.083,9.5],[.32,.10,4.2],bedSoil);}
  // New procedural crop foliage where no compatible crop model is supplied.
  // 5 beds x 3 rows x 7 plants x 5 leaves, one shared geometry/material batch.
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.075,.10,.07,-.09,.20,.19,0,.31,.28,.09,.20,.19,.075,.10,.07,0,.16,.13],3));geometry.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);geometry.computeVertexNormals();
  const cropMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,side:T.DoubleSide,emissive:0x26341b,emissiveIntensity:.08}),leaves=new T.InstancedMesh(geometry,cropMat,525),dummy=new T.Object3D(),color=new T.Color();let leaf=0;
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)for(let k=0;k<7;k++)for(let l=0;l<5;l++){
   dummy.position.set(-6+i*3-.76+j*.76,.135,7.65+k*.60);dummy.rotation.y=l*2.399+(i*13+j*7+k)*.47;dummy.scale.setScalar(.77+.23*Math.sin((i*23+j*11+k*7+l)*3.41));dummy.updateMatrix();leaves.setMatrixAt(leaf,dummy.matrix);color.setHex([0x5b743a,0x708e45,0x3d632c,0x8a9c58][(i+j+k+l)%4]);leaves.setColorAt(leaf++,color);
  }
  leaves.name='Cultivated crop leaves';leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;leaves.computeBoundingSphere();group.add(leaves);resources.push(()=>{leaves.removeFromParent();leaves.dispose();geometry.dispose();cropMat.dispose();});
  const {createResourceAssetKit}=await import('../assets/equipment/resources.mjs'),res=createResourceAssetKit({THREE:T});resources.push(()=>res.dispose());
  const firewood=res.create('RES_FirewoodBundle',{instanceId:'G01:wood',lod:1,quantity:4,arrangement:'bundle',cosmeticCondition:'weathered'});
  const woodRoot=addProp('RES_FirewoodBundle',firewood,'wood-pile',[-8.6,0,3],{loot:{wood:4},blocking:false});
  group.syncFarmResources=contents=>{const inv=contents?.['G01:wood-pile'];if(!inv)return;const n=Math.min(4,inv.wood??0);if(n!==firewood.state.quantity.value){const result=firewood.command({type:'setQuantity',value:n});if(!result.ok)throw Error('Farm firewood sync failed');if(n>0){const b=firewood.getBounds();woodRoot.position.set(-8.6-b.center[0],-b.min[1],3-b.center[2]);}}woodRoot.visible=n>0;};
  group.farmResourceQuantity=()=>firewood.state.quantity.value;
  const actors=[];let time=0;
  if(nativeLibrary?.entries.has('CHICKEN_R08_LOD2')){
   for(let i=0;i<4;i++){
    const lease=await nativeLibrary.acquire('CHICKEN_R08_LOD2'),wrapper=new T.Group();wrapper.name='G01:hen-'+i;wrapper.add(lease.root);group.add(wrapper);
    const b=new T.Box3().setFromObject(lease.root,true);lease.root.position.y-=b.min.y;
    const mixer=new T.AnimationMixer(lease.root),idle=mixer.clipAction(lease.clips.find(c=>c.name==='Chicken_IdlePecking')??lease.clips[0]),walk=mixer.clipAction(lease.clips.find(c=>c.name==='Chicken_Walk')??lease.clips[0]);idle.play();
    const origin=[-4+i*2.2,-2+(i%2)*2.5];wrapper.position.set(origin[0],.035,origin[1]);actors.push({wrapper,origin,mixer,idle,walk,moving:false,phase:i*1.7});
    leases.push(()=>{mixer.stopAllAction();mixer.uncacheRoot(lease.root);wrapper.removeFromParent();lease.dispose();});
   }
  }
  function update(dt){
   time+=Math.min(.1,dt);
   for(const v of actors){const phase=time*.25+v.phase,moving=Math.sin(time*.65+v.phase)>.15;
    if(moving!==v.moving){v.moving=moving;(moving?v.walk:v.idle).reset().play();(moving?v.idle:v.walk).fadeOut(.15);(moving?v.walk:v.idle).fadeIn(.15);}
    if(moving){v.wrapper.position.x=v.origin[0]+Math.cos(phase)*1.0;v.wrapper.position.z=v.origin[1]+Math.sin(phase)*.8;v.wrapper.rotation.y=-phase;}
    v.mixer.update(Math.min(.1,dt));
   }
  }
  group.userData.wildlifeCount=actors.length;const site=a.finalize({entryPos:[-2,0,-6.2],update});const baseCollision=site.collision,baseNav=site.navigation;
  const attached=attachUtilityAssembly(group,utility,[{key:'shed',asset:shed}],{extraSurfaces:baseNav().surfaces});delete group.model;
  site.collision=()=>[...baseCollision(),...group.getCollisionShapes()];site.navigation=()=>group.getNavigation();
  for(const l of attached.metadata.lootContainers)site.furnishings.push({id:'G01:coop',asset:'UTIL_U01',localPosition:l.interactionPosition,approach:l.interactionPosition,loot:{egg:4,wood:2,rope:1}});
  const shelf=site.collision().find(c=>/shed:shelf_/.test(c.id)),stock=site.furnishings.find(f=>f.id==='G01:coop');
  if(shelf&&stock){const [x,cy,z]=shelf.center,[w,h,d]=shelf.size;site.furnishings.push({id:'G01:garden-shears',asset:'TOOL_GardenShears',localPosition:[x-.36,cy-h/2+.1425+(h-.22)/3,z-.03],approach:[x-.46,stock.approach[1],stock.approach[2]],loot:{tool:1}});}
  group.animate=dt=>{update(dt);utility.update(dt);};return site;
 }catch(error){a.dispose();throw error;}
}
export function createExtensionSite(id,nativeLibrary){if(id==='C01')return createClinic();if(id==='G01')return createFarm(nativeLibrary);throw Error('Unknown extended site '+id);}
