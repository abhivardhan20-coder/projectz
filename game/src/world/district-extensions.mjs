import {ownApartmentTemplates} from './apartment-hillview.mjs';
import {masonryBatch} from './distant-sites.mjs';
import {createHenFlock} from './hen-r08-world.mjs';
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
export const G01_CULTIVATED_BEDS=Object.freeze(Array.from({length:5},(_,i)=>{
 const x=-6+i*3,id='G01:bed:'+i;
 return Object.freeze({id,x,z:9.5,width:2.35,depth:4.6,rows:Object.freeze(Array.from({length:3},(_,j)=>Object.freeze({id:id+':row:'+j,x:x-.76+j*.76})) )});
}));
const yawByEntry={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2};
function assembly(id){
 const s=sites.find(x=>x.id===id),group=new T.Group(),resources=[],leases=[],solids=[],doors=[],furnishings=[],surfaces=[],geos=new Map(),mats=new Map();let dead=false;
 group.name=id;
 const material=(name,color,extra={})=>{if(!mats.has(name))mats.set(name,new T.MeshStandardMaterial({name,color,roughness:.86,...extra}));return mats.get(name);};
 const mat={floor:material('floor',0xb9b5a4),concrete:material('concrete',0x8c8d82),wall:material('painted masonry',0xd2cbbb),partition:material('clinical walls',0xdbdcd1),trim:material('trim',0x506269),roof:material('weathered roofing',0x555c59),door:material('clinic doors',0x899e9a),glass:material('window glazing',0x92b4bf,{transparent:true,opacity:.31,roughness:.17,depthWrite:false}),soil:material('garden soil',0x69533c),metal:material('roof edge',0x7b8179),sign:material('clinic cross',0xa83b32),white:material('sign backing',0xe9e4d8),crop:material('planted beds',0x63743d)};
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
  if(id==='MAIN_ENTRY'){
   // The frame, sight rail, kick plate and both pulls swing with the single
   // persisted leaf. Only the clear panes use the transparent material.
   const frame=masonryBatch(),aluminum=0x435754;
   for(const u of [.042,w-.042])frame.block(u,0,0,.084,2.10,.075,aluminum);
   for(const [bottom,h] of [[0,.238],[.93,.098],[2.01,.09]])
    frame.block(w/2,bottom,0,w-.168,h,.075,aluminum);
   frame.block(w/2,.026,-.039,w-.22,.17,.008,0x979d96);
   for(const side of [-1,1]){
    frame.block(w-.174,.73,side*.109,.037,.545,.039,0xb3bbaf);
    for(const y of [.76,1.195])frame.block(w-.174,y,side*.057,.043,.032,.112,aluminum);
   }
   const leaf=frame.mesh(id+' leaf',material('anodized aluminium',0xffffff,{vertexColors:true,metalness:.43,roughness:.39}));
   pivot.add(leaf);resources.push(()=>leaf.geometry.dispose());
   box(id+' glazing',[w/2,1.124,0],[w-.17,1.77,.024],mat.glass,false,pivot);
  }else{
   box(id+' leaf',[w/2,1.05,0],[w,2.10,.075],mat.door,false,pivot);
   box(id+' glazing',[w*.64,1.53,-.043],[w*.35,.46,.012],mat.glass,false,pivot);
   box(id+' handle',[w-.13,.92,-.085],[.12,.035,.08],mat.trim,false,pivot);
  }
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
  const floor=textured('clinic terrazzo','clinicFloor',[30,16]),ceiling=textured('suspended ceiling','clinicCeiling',[30,16],0xffffff,{emissive:0xc5c9c0,emissiveIntensity:.34}),light=material('diffused fluorescent',0xf1f4ed,{emissive:0xe9f1e8,emissiveIntensity:1.15});
  // Fine terrazzo aggregate and a low-sheen sealed walking surface.
  // Use the existing periodic panel map, without additional texture leases.
  floor.roughness=.48;floor.bumpMap=floor.map;floor.bumpScale=.0017;
  mat.trim.roughness=.41;mat.trim.metalness=.17;
  // Coherent metre-scale finish across the native blocks. The same stain
  // continues over the sill subdivisions; no extra façade surface or map.
  mat.wall.onBeforeCompile=shader=>{
   shader.uniforms.clinicOrigin={value:group.position};
   shader.vertexShader='varying vec3 clinicMasonryPoint,clinicMasonryNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    clinicMasonryPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    clinicMasonryNormal=mat3(modelMatrix)*objectNormal;
   `);
   shader.fragmentShader='varying vec3 clinicMasonryPoint,clinicMasonryNormal; uniform vec3 clinicOrigin;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 pzWall=clinicMasonryPoint;
    vec3 pzRelative=pzWall-clinicOrigin;
    float pzWallH=pzRelative.y;
    float pzExterior=smoothstep(0.,.65,dot(pzRelative.xz,clinicMasonryNormal.xz));
    float pzPlaster=sin(dot(pzWall,vec3(2.4,.9,1.93)))*cos(dot(pzWall,vec3(4.18,3.,-2.19)));
    float pzRunoff=.5+.5*sin(dot(pzWall,vec3(4.9,.08,4.2))+1.6*sin(dot(pzWall.xz,vec2(1.43,-1.17))));
    float pzSplash=(1.-smoothstep(.20,.69,pzWallH))*(.34+.66*pzRunoff);
    diffuseColor.rgb*= mix(vec3(1.),(1.+.042*pzPlaster)*(vec3(1.)-pzSplash*vec3(.14,.19,.24)),pzExterior);
   `);
  };
  mat.glass.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 clinicEye=normalize(vViewPosition);
    float clinicEdge=pow(1.-clamp(abs(dot(normal,clinicEye)),0.,1.),4.);
    diffuseColor.a=clamp(diffuseColor.a+clinicEdge*.44,0.,.84);
    // Broad sky/ground reflection follows the existing day/night lights.
    // This leaves normal-incidence glass transmissive and adds no source.
    #if NUM_HEMI_LIGHTS > 0
     vec3 clinicHemi=getHemisphereLightIrradiance(hemisphereLights[0],reflect(-clinicEye,normal));
     outgoingLight=mix(outgoingLight,clinicHemi*vec3(.62,.72,.76),.09+.21*clinicEdge);
    #endif
    #include <opaque_fragment>
   `);
  };
  // Reuse the sealed floor and partition materials to catch fluorescent
  // bounce. The electrical grid controls these surfaces and the diffusers
  // together. No ambient change outside C01 or additional light passes.
  const bounce={value:0};
  for(const receiver of [floor,mat.partition]){
   const compile=receiver.onBeforeCompile,key=receiver.customProgramCacheKey();
   receiver.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.pzClinicalPower=bounce;
    shader.uniforms.pzClinicCentre={value:group.position};
    shader.vertexShader='varying vec3 pzClinicPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n pzClinicPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform vec3 pzClinicCentre; uniform float pzClinicalPower; varying vec3 pzClinicPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 pos=pzClinicCentre-pzClinicPoint;
     vec2 delta=vec2(mod(pos.x,4.5)-2.25,mod(pos.z-.075,4.95)-2.475);
     float shape=1.-smoothstep(0.,3.45,length(delta));
     outgoingLight+=pzClinicalPower*diffuseColor.rgb*vec3(.074,.087,.083)*(.32+.68*shape);
     #include <opaque_fragment>`);
   };
   receiver.customProgramCacheKey=()=>key+'-clinic-bounce-1';
  }
  group.clinicPower=power=>{
   bounce.value=power?1:0;
   ceiling.emissiveIntensity=power?.34:0;
   light.emissiveIntensity=power?1.15:0;
  };
  box('Clinic slab',[0,.02,0],[w+.28,.24,d+.28],floor);surfaces.push({id:'clinic-floor',x0:-w/2,x1:w/2,z0:-d/2,z1:d/2,y:.14});
  wallX(-d/2,-w/2,w/2,[[-6.4,2.15,.88,2.18],[0,1.7,0,2.15],[5.9,2.25,.88,2.18]],.22,mat.wall);
  wallX(d/2,-w/2,w/2,[[-6.6,1.65,1.05,2.22],[-2.2,1.65,1.05,2.22],[2.2,1.65,1.05,2.22],[6.6,1.65,1.05,2.22]],.22,mat.wall);
  wallZ(-w/2,-d/2,d/2,mat.wall);wallZ(w/2,-d/2,d/2,mat.wall);
  const centers=[-6.75,-2.25,2.25,6.75],staffX=-4.725;
  // Original saved door anchors remain unchanged. The additional staff
  // partition is traced from the supplied C01 plan, not the donor gallery.
  wallX(.15,-w/2,w/2,[...centers.map(x=>[x,1.12,0,2.10]),[staffX,.88,0,2.10]]);
  for(const x of [-5.55,-3.9,-.15,3.8])wallZ(x,.15,d/2);
  door('MAIN_ENTRY',0,-d/2,'x',1.7);for(const [i,x] of centers.entries())door('ROOM_'+(i+1),x,.15,'x',1.12);door('STAFF_ENTRY',staffX,.15,'x',.88);
  box('roof slab',[0,3.12,0],[w+.35,.18,d+.35],mat.roof);
  box('Suspended clinic ceiling',[0,2.99,0],[w-.25,.08,d-.25],ceiling);
  for(const x of [-w/2,w/2])box('roof parapet',[x,3.42,0],[.14,.42,d-.14],mat.metal);
  for(const z of [-d/2,d/2])box('roof parapet',[0,3.42,z],[w+.35,.42,.14],mat.metal);
  box('entrance canopy',[0,2.63,-5.93],[4.9,.16,2.36],mat.trim);
  // Short glazed returns form an open, sheltered entry outside the hinge
  // sweep. The 2.90 m landing and door coordinates are unchanged.
  for(const side of [-1,1])
   box('Lobby windscreen',[1.51*side,1.325,-5.58],[.056,2.40,1.31],mat.glass,true);
  // The slab projects 14 cm beyond the wall. Butt the landing against
  // that edge, retaining the original outer edge and supporting the threshold.
  const front=-d/2-.86,join=-d/2-.14;
  box('entry step',[0,.07,(front+join)/2],[2.9,.14,join-front],mat.concrete);
  surfaces.push({id:'clinic-landing',x0:-1.45,x1:1.45,z0:front,z1:-d/2,y:.14});
  // The approach climbs 11 cm over 1.95 m. Share endpoints between the
  // visible slope and navigation so feet follow the actual concrete.
  const run=1.95,start=front-run,base=.03,rise=.14-base;
  const ramp=box('Apron incline',[0,(base+.14)/2-.06,(start+front)/2],
   [2.9,.12,Math.hypot(run,rise)],textured('broom finish','sidewalk',[1,1]));
  ramp.material.bumpMap=ramp.material.map;ramp.material.bumpScale=.004;
  ramp.rotation.x=-Math.atan2(rise,run);
  surfaces.push({id:'clinic-ramp',x0:-1.45,x1:1.45,z0:start,z1:front,y:base,ramp:{start,end:front,y0:base,y1:.14}});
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
   const cv=document.createElement('canvas');cv.width=512;cv.height=320;const ctx=cv.getContext('2d');
   if(ctx){const labels=['SUPPLIES','STAFF','EXAM 02','EXAM 01','TREATMENT'],signX=[centers[0],staffX,...centers.slice(1)];ctx.fillStyle='#dfe7de';ctx.fillRect(0,0,512,320);ctx.font='bold 34px sans-serif';ctx.textBaseline='middle';ctx.fillStyle='#36554f';labels.forEach((label,i)=>ctx.fillText(label,13,32+i*64));const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;resources.push(()=>tex.dispose());
    for(let i=0;i<5;i++){const geometry=new T.PlaneGeometry(.78,.12),uv=geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*.2+(4-i)*.2);const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const mesh=new T.Mesh(geometry,m);mesh.name='Clinic room identification';mesh.position.set(signX[i],2.40,.045);mesh.rotation.y=Math.PI;group.add(mesh);resources.push(()=>{geometry.dispose();m.dispose();});}
   }
  }
  const wave=createWaveLibrary();resources.push(()=>{void wave.close();});
  const office=async(id,name,p,loot={},yaw=0)=>addProp(id,await wave.create('office-r01',id,{lod:2}),name,p,{loot,yaw});
  await office('DESK-01','reception',[6.4,.14,-2.4],{cloth:1},0);await office('CHR-01','reception-chair',[6.4,.14,-.95],{},Math.PI);
  await office('FIL-01','records',[8.2,.14,-1.25],{bandage:1});
  for(const [i,x] of [3.15,1.9,-1.9,-3.12,-4.34,-5.56,-6.78,-8.0].entries())await office('CHR-01','waiting-chair-'+i,[x,.14,-3.8],{},0);
  const {ApartmentBuildingFactory}=await import('../assets/architecture/apartment.mjs');
  const staff=new ApartmentBuildingFactory({quality:'low'});resources.push(()=>staff.dispose());
  const staffProp=(id,name,p,yaw)=>{const h=ownApartmentTemplates(staff.create(id,{quality:'low'}));return addProp(id,{root:h,dispose(){staff.instances.delete(h);h.dispose();}},name,p,{yaw});};
  staffProp('FUR09','staff-washbasin',[staffX,.14,4.12],Math.PI);
  staffProp('FUR11','staff-toilet',[-5.03,.14,2.56],Math.PI/2);
  const {mountClinicMedical}=await import('./clinic-medical.mjs');mountClinicMedical(a);
  return a.finalize({entryPos:[0,.14,-d/2-.1]});
 }catch(error){a.dispose();throw error;}
}
// Visual soil only: the fenced run, shelter and navigation keep their
// original geometry and persistent state. Coordinates are metres at the pad.
function weatherHenRun(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 henRunPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   henRunPosition=position;
  `);
  shader.fragmentShader='varying vec3 henRunPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=henRunPosition.xz;
   float nearFence=min(7.9-abs(p.x),5.9-abs(p.y));
   float grain=.5+.22*sin(dot(p,vec2(1.96,1.17)))+.17*cos(dot(p,vec2(3.45,-.83)))+.11*sin(dot(p,vec2(-2.61,4.23)));
   float verge=(1.-smoothstep(.15,1.67,nearFence+.73*grain))*smoothstep(.19,.61,grain);
   float path=1.-smoothstep(.37,1.28,abs(p.x+2.- .48*sin(p.y*.53+.95)-.11*(p.y+5.9)));
   float dry=smoothstep(.38,.78,grain)*(1.-.57*path);
   float shoulder=max(0.,1.-1.28*path);
   float surface=smoothstep(.008,.017,henRunPosition.y);
   vec3 soil=diffuseColor.rgb*mix(.80,1.12,dry);
   // Broken green ground cover remains on low-traffic edges; the clear
   // passage stays dark compacted soil rather than the middle of a lawn.
   soil=mix(soil,vec3(.111,.120,.050),.76*verge*shoulder);
   diffuseColor.rgb=mix(diffuseColor.rgb,soil,surface);
  `);
 };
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
  weatherHenRun(runSoil);
  box('chicken run',[0,.018,0],[15.8,.035,11.8],runSoil);
  for(const bed of G01_CULTIVATED_BEDS){box('garden bed',[bed.x,.035,bed.z],[bed.width,.07,bed.depth],bedSoil);for(const row of bed.rows)box('garden furrow',[row.x,.083,bed.z],[.32,.10,4.2],bedSoil);}
  // New procedural crop foliage where no compatible crop model is supplied.
  // 5 beds x 3 rows x 7 plants x 5 leaves, one shared geometry/material batch.
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.075,.10,.07,-.09,.20,.19,0,.31,.28,.09,.20,.19,.075,.10,.07,0,.16,.13],3));geometry.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);geometry.computeVertexNormals();
  const cropMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,side:T.DoubleSide,emissive:0x26341b,emissiveIntensity:.08}),leaves=new T.InstancedMesh(geometry,cropMat,G01_CULTIVATED_BEDS.reduce((n,bed)=>n+bed.rows.length*7*5,0)),dummy=new T.Object3D(),color=new T.Color();let leaf=0;
  for(const [i,bed] of G01_CULTIVATED_BEDS.entries())for(const [j,row] of bed.rows.entries())for(let k=0;k<7;k++)for(let l=0;l<5;l++){
   dummy.position.set(row.x,.135,7.65+k*.60);dummy.rotation.y=l*2.399+(i*13+j*7+k)*.47;const size=.77+.23*Math.sin((i*23+j*11+k*7+l)*3.41);
   dummy.scale.set(size*(.89+.11*Math.sin(i*2+j)),size*(.87+.25*Math.sin(i*3+k*.76)),size);dummy.updateMatrix();leaves.setMatrixAt(leaf,dummy.matrix);color.setHex([0x5b743a,0x708e45,0x3d632c,0x8a9c58][(i+j+k+l)%4]);leaves.setColorAt(leaf++,color);
  }
  leaves.name='Cultivated crop leaves';leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;leaves.computeBoundingSphere();group.add(leaves);resources.push(()=>{leaves.removeFromParent();leaves.dispose();geometry.dispose();cropMat.dispose();});
  const {createResourceAssetKit}=await import('../assets/equipment/resources.mjs'),res=createResourceAssetKit({THREE:T});resources.push(()=>res.dispose());
  const firewood=res.create('RES_FirewoodBundle',{instanceId:'G01:wood',lod:1,quantity:4,arrangement:'bundle',cosmeticCondition:'weathered'});
  const woodRoot=addProp('RES_FirewoodBundle',firewood,'wood-pile',[-8.6,0,3],{loot:{wood:4},blocking:false});
  group.syncFarmResources=contents=>{const inv=contents?.['G01:wood-pile'];if(!inv)return;const n=Math.min(4,inv.wood??0);if(n!==firewood.state.quantity.value){const result=firewood.command({type:'setQuantity',value:n});if(!result.ok)throw Error('Farm firewood sync failed');if(n>0){const b=firewood.getBounds();woodRoot.position.set(-8.6-b.center[0],-b.min[1],3-b.center[2]);}}woodRoot.visible=n>0;};
  group.farmResourceQuantity=()=>firewood.state.quantity.value;
  group.userData.wildlifeCount=0;const site=a.finalize({entryPos:[-2,0,-6.2]});const baseCollision=site.collision,baseNav=site.navigation;
  const attached=attachUtilityAssembly(group,utility,[{key:'shed',asset:shed}],{extraSurfaces:baseNav().surfaces});delete group.model;
  site.collision=()=>[...baseCollision(),...group.getCollisionShapes()];site.navigation=()=>group.getNavigation();
  for(const l of attached.metadata.lootContainers)site.furnishings.push({id:'G01:coop',asset:'UTIL_U01',localPosition:l.interactionPosition,approach:l.interactionPosition,loot:{egg:4,wood:2,rope:1}});
  const shelf=site.collision().find(c=>/shed:shelf_/.test(c.id)),stock=site.furnishings.find(f=>f.id==='G01:coop');
  if(shelf&&stock){const [x,cy,z]=shelf.center,[w,h,d]=shelf.size;site.furnishings.push({id:'G01:garden-shears',asset:'TOOL_GardenShears',localPosition:[x-.36,cy-h/2+.1425+(h-.22)/3,z-.03],approach:[x-.46,stock.approach[1],stock.approach[2]],loot:{tool:1}});}
  if(nativeLibrary?.entries.has('CHICKEN_R08_LOD2')){const flock=await createHenFlock(site,nativeLibrary);group.hens=flock;leases.push(()=>flock.close());}group.animate=dt=>utility.update(dt);return site;
 }catch(error){a.dispose();throw error;}
}
export function createExtensionSite(id,nativeLibrary){if(id==='C01')return createClinic();if(id==='G01')return createFarm(nativeLibrary);throw Error('Unknown extended site '+id);}
