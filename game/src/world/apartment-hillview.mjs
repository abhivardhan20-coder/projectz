/* Host adaptation of the original Apartment Kit V1.6. The donor factory is
 * untouched. Blueprint four-unit floors use a common, central switchback core. */
import {Model} from '../assets/architecture/apartment.mjs';
import * as T from '../vendor/three.mjs';
// The donor shares a module-wide template cache between the apartment
// shell, streamed floors, homes and staff fixtures. Its InstancedMesh
// disposer releases instance buffers only. Retire each uploaded template
// after its last live host lease. The CPU template remains reusable.
const templateUsers=new WeakMap();
export function ownApartmentTemplates(instance){
 const shapes=new Set(instance.dynamic.map(({mesh})=>mesh.geometry));
 for(const shape of shapes)templateUsers.set(shape,(templateUsers.get(shape)??0)+1);
 // Moving batches opt out of frustum culling in the standalone viewer.
 // Invalidate Three's cached bounds on every native pose write instead.
 for(const {mesh} of instance.dynamic){
  if(!mesh.isInstancedMesh)continue;
  mesh.frustumCulled=true;
  const write=mesh.setMatrixAt;
  mesh.setMatrixAt=function(index,matrix){
   write.call(this,index,matrix);
   this.boundingBox=this.boundingSphere=null;
  };
 }
 const release=instance.dispose.bind(instance);
 let closed=false;
 instance.dispose=()=>{
  if(closed)return;
  closed=true;
  try{release();}finally{
   for(const shape of shapes){
    const n=templateUsers.get(shape)-1;
    if(n)templateUsers.set(shape,n);
    else{templateUsers.delete(shape);shape.dispose();}
   }
   shapes.clear();
  }
 };
 return instance;
}

const pad=n=>String(n).padStart(2,'0');
const core=Object.freeze({dx:-13.61,dz:3.65,x0:-2.01,x1:2.01,z0:2.15,z1:5.15});
export const apartmentCore=core;
const conditions=['occupied','abandoned','looted','barricaded'];
// Host-radius room-flood audit (18cm grid) corrected these donor walk points.
const auditedWalkPoints={B01:{F00_AP03_BED1:[-10.35,6.03],F02_AP03_BED1:[-10.35,6.03]},B02:{F02_AP02_BED1:[10.35,-6.03]}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const facadeSides=new Set(['front','rear','left','right']);
const exteriorZones=new Set([...facadeSides,'balcony','roof','entry','base','slab','service']);
const rounded=v=>Math.round((v??0)*1e6);
// Identical static parts at connected railing ends are one visible post,
// even when the two rail calls assign different LODs. Keep the earliest
// visible detail level. Collision descriptors are deliberately not edited.
export function uniqueExteriorParts(parts){
 const seen=new Map(),out=[];
 for(const p of parts){
  if(!exteriorZones.has(p.zone)||p.shape!=='box'||p.lightId||p.furnitureId){out.push(p);continue;}
  const key=[p.floor,p.zone,p.mat,...['x','y','z','w','h','d','rx','ry','rz'].map(k=>rounded(p[k])),p.order??'XYZ'].join('|');
  if(seen.has(key)){const i=seen.get(key);if(p.lod<out[i].lod)out[i]={...out[i],lod:p.lod};continue;}
  seen.set(key,out.length);out.push(p);
 }
 return out;
}
function finishFacadeJoins(model){
 // The donor door surround and ground-floor plinth both have an outer
 // surface at 8.065 / 16.065 m. Extend the non-colliding surround by
 // 8 mm along its actual facade normal; preserve the original back face.
 for(const p of model.parts){
  if(p.floor!==0||!facadeSides.has(p.zone)||p.mat!=='concrete'||Math.abs(p.w-.11)>1e-7||Math.abs(p.d-.10)>1e-7||p.h<1)continue;
  const axis=p.zone==='front'||p.zone==='rear'?'z':'x',sign=p.zone==='front'||p.zone==='left'?-1:1;
  p[axis]+=sign*.004;p.d+=.008;
 }
 model.parts=uniqueExteriorParts(model.parts);
}

export class HillviewApartmentModel extends Model{
 constructor(options={}){super({...options,unitsPerFloor:4,roofAccess:false});}
 // Butt-jointed frame rails, rather than four overlapping full-width
 // rectangular bars. The clear opening, thickness and component ID stay fixed.
 frame(x,y,z,w,h,ry,mat,win){
  const f=.055;for(const s of [-1,1])this.local(mat,x,y,z,s*(w/2-f/2),h/2,0,f,h,.16,ry);
  this.local(mat,x,y,z,0,h-f/2,0,w-2*f,f,.16,ry);
  if(win)this.local(mat,x,y,z,0,f/2,0,w-2*f,f,.16,ry);
 }
 facadeWall(axis,c,...args){
  const start=this.parts.length,result=super.facadeWall(axis,c,...args);
  for(let i=start;i<this.parts.length;i++){
   const p=this.parts[i];if(p.mat!=='revealPaint')continue;
   // Join to the frame at local depth .08 rather than overlapping it.
   const normalAxis=axis==='x'?'z':'x',sign=Math.sign(p[normalAxis]-c);
   p[normalAxis]=c+sign*.121;p.d=.082;
   // The header fits exactly between the two 18 mm reveal jambs.
   if(Math.abs(p.h-.018)<1e-7)p.w-=.006;
  }
  return result;
 }
 stairHole(){return {x0:core.x0,x1:core.x1,z0:core.z0,z1:core.z1};}
 floorSlab(y,holes,mat){return super.floorSlab(y,holes.length?[this.stairHole()]:[],mat);}
 floorPlan(level){super.floorPlan(level);this.floors.at(-1).holes=level>0?[this.stairHole()]:[];}
 // Keep source end-service walls and stable legacy door IDs, not end stair flights.
 stairCore(s,y,level){super.stairCore(s,y,level,true);const n=this.nodes.find(n=>n.id==='F'+pad(level)+'_STAIR_'+(s<0?'A':'B'));if(n)n.kind='service-alcove';}
 apartment(spec,y,level){this._rearBalcony=spec.side==='rear';try{const u=super.apartment({...spec,balcony:true},y,level);if(this._rearBalcony){const node=this.nodes.find(n=>n.id===u.id+'_BALCONY_NODE');if(node)node.z=-node.z;}return u;}finally{this._rearBalcony=false;}}
 balcony(...args){const a=this.parts.length,b=this.solids.length,c=this.surfaces.length;super.balcony(...args);if(!this._rearBalcony)return;for(const p of [...this.parts.slice(a),...this.solids.slice(b)]){p.z=-p.z;if(p.ry!=null)p.ry=-p.ry;}for(const s of this.surfaces.slice(c)){[s.z0,s.z1]=[-s.z1,-s.z0];}}
 wall(axis,c,a,b,y,h,t,mat,openings=[],opt={}){if(this._corePortal&&axis==='x'&&Math.abs(c-.975)<1e-6&&mat==='plaster')openings=openings.map(o=>({...o,at:-2.72}));return super.wall(axis,c,a,b,y,h,t,mat,openings,opt);}
 door(id,x,y,z,...args){if(this._corePortal&&id.includes('_service_rear_')&&id.endsWith('_ENTRY'))x=-2.72;
  // Open the hall leaf into the living room, not across the bathroom/bedroom approach.
  if(id.endsWith('_HALL_DOOR'))args[2]+=Math.PI;return super.door(id,x,y,z,...args);}
 common(a,b,side,y,level,kind){const central=side==='rear'&&kind==='service'&&a<0&&b>0;this._corePortal=central;try{super.common(a,b,side,y,level,kind);}finally{this._corePortal=false;}if(!central)return;
  const room=this.rooms.at(-1),id='F'+pad(level)+'_STAIR_C',oldZone=this.zone;
  // Full approach, switchback and landing are excluded from furniture placement.
  room.regions=[[a,-3.78,1.05,7.7],[2.40,b,1.05,7.7],[-3.78,2.40,1.05,1.62],[-3.78,2.40,5.52,7.7]];
  room.area=+room.regions.reduce((n,r)=>n+(r[1]-r[0])*(r[3]-r[2]),0).toFixed(2);
  this.zone='interior';this.wall('z',-3.55,1.76,5.31,y,2.8,.15,'plaster');this.wall('z',2.16,1.76,5.31,y,2.8,.15,'plaster');this.wall('x',5.31,-3.55,2.16,y,2.8,.15,'plaster');
  this.node(id,-2.72,y,2.82,'stair');this.edge(room.id,id);this.light(id+'_LIGHT',-2.75,y+2.65,3.65);
  if(level<this.cfg.floors-1){
   const m=new Model(this.cfg);m.floor=level;m.zone='stairs';m.buildStairs(1,y,level,false);
   for(const p of m.parts)this.parts.push({...p,x:p.x+core.dx,z:p.z+core.dz});
   for(const p of m.solids)this.solids.push({...p,x:p.x+core.dx,z:p.z+core.dz});
   for(const s of m.surfaces)this.surfaces.push({...s,x0:s.x0+core.dx,x1:s.x1+core.dx,z0:s.z0+core.dz,z1:s.z1+core.dz,...(s.axis==='x'?{start:s.start+core.dx,end:s.end+core.dx}:{})});
   for(const s of m.stairs)this.stairs.push({...s,id,offsetX:core.dx,offsetZ:core.dz});
   const rename=s=>s.replace(/_STAIR_B/g,'_STAIR_C');
   for(const n of m.nodes)this.node(rename(n.id),n.x+core.dx,n.y,n.z+core.dz,n.kind);
   for(const e of m.edges)this.edge(rename(e.a),rename(e.b),e.component);
  }
  this.zone=oldZone;
 }
 validate(){const r=super.validate();r.errors=r.errors.filter(e=>!/^((upper )?stair (ramp )?mismatch) F\d+_STAIR_C$/.test(e));for(const st of this.stairs)for(let f=0;f<2;f++)for(let i=0;i<=9;i++){const x=core.dx+(f?14.12-2.52*i/9:11.6+2.52*i/9),z=core.dz+(f?.825:-.825),y=st.from+f*1.5+i/6;if(Math.abs(this.support(x,z,y,.02,.02)-y)>1e-6)r.errors.push('Central stair support mismatch '+st.id);}return r;}
}
// Use the same floor residency and material batches as the native units.
// All additions are static. Door states and the stair ramps stay authoritative.
function finishApartments(m){
 const zone=m.zone,floor=m.floor;
 for(let f=0;f<m.cfg.floors;f++){
  const h=.30+3*f;
  m.floor=f;m.zone='furniture';
  for(const side of [-1,1]){
   const z=side*.975;
   const doors=m.components.filter(d=>d.floor===f&&d.kind==='door'&&Math.abs(d.z-z)<.01).sort((a,b)=>a.x-b.x);
   let start=-14.2;
   for(const door of [...doors,{x:14.2,w:0}]){
    const end=door.x-door.w/2-.1;
    if(end>start){
     const x=.5*(start+end);
     m.box('toeKick',x,h+.083,z-side*.095,end-start,.16,.046);
     // Recessed wainscot and narrow floor edging reuse the floor kit.
     // The 8 mm paint layer ends 85 mm from the partition centre.
     // The terrazzo surface ends 12 mm above the slab.
     const finish=(f+(m.cfg.seed%3)+Number(side>0))%3;
     m.box(['wood','concrete','metal'][finish],x,h+.527,z-side*.099,end-start,.723,.016);
     m.box('toeKick',x,h+.014,z-side*.173,end-start,.006,.09);
     m.box('wood',x,h+.971,z-side*.101,end-start,.093,.055);
     // Capped handrail with recessed clips, ending at each jamb.
     m.box('wood',x,h+1.033,z-side*.115,end-start,.027,.078);
     if(end-start>.65)for(const u of [start+.19,end-.19])
      m.box('metal',u,h+.925,z-side*.126,.039,.166,.027);
     m.box('concrete',x,h+2.628,z-side*.099,end-start,.076,.044);
    }
    if(door.w){
     // An architrave on each apartment entry, on the corridor side.
     for(const edge of [-1,1])m.box('wood',door.x+edge*(door.w*.5+.063),h+1.074,z-side*.099,.069,2.146,.041);
     m.box('wood',door.x,h+2.182,z-side*.099,door.w+.194,.067,.041);
     const x=door.x+door.w*.5+.28;
     m.box('metal',x,h+1.49,z-side*.102,.31,.157,.055);
     m.box('paper',x,h+1.497,z-side*.134,.244,.091,.01);
     for(let i=0;i<=f;i++)m.box('toeKick',x-.061+i*.052,h+1.49,z-side*.141,.022,.064,.008);
    }
    start=door.x+door.w/2+.1;
   }
   // Mid-landing coping on either side of the protected stair volume.
   m.box('wood',side===1?2.065:-3.456,h+1.725,3.86,.048,.075,2.62);
  }
  for(const unit of m.units.filter(u=>u.floor===f)){
   const front=unit.id.endsWith('AP01')||unit.id.endsWith('AP02'),s=front?-1:1;
   const entry=m.components.find(d=>d.id===unit.entry);
   if(!entry)continue;
   const x=entry.x+Math.sign(entry.x)*1.38;
   m.box('wood',x,h+1.595,s*1.074,.908,.063,.21);
   if(unit.condition!=='looted'){
    m.box('wood',x,h+1.989,s*1.055,.55,.421,.032);
    m.box(f%2?'paper':'book',x,h+1.989,s*1.073,.46,.326,.013);
   }
   if(unit.condition!=='looted')for(let i=0;i<6;i++){
    const height=.126+.031*((i+f+unit.id.charCodeAt(unit.id.length-1))%5);
    if(unit.condition==='barricaded'&&i>2)continue;
    m.box(i%3?'book':'paper',x+(front?1:-1)*(-.318+i*.055),h+1.627+height*.5,s*1.087,.048,height,.144,{lod:1});
   }
  }
 }
 m.zone=zone;m.floor=floor;
}
// Keep donor cutaway zones and floor leases separate. A common opaque
// finish can carry linear paint tints in its existing vertex colours.
// Repack the three cumulative index prefixes, never dropping an LOD.
export function joinApartmentPaint(instance){
 const groups=new Map(),retired=new Set();
 for(const mesh of instance.meshes){
  const m=mesh.material;
  if(!mesh.userData.lodCounts||!mesh.geometry.index||!m.vertexColors||m.transparent||
     m.map||m.normalMap||m.bumpMap||m.roughnessMap||m.metalnessMap||m.emissive.getHex()||
     m.roughness!==.92||m.metalness!==0||!mesh.castShadow||!mesh.receiveShadow||
     m.color.r*m.color.g*m.color.b===0)continue;
  const key=mesh.parent.id+'|'+m.side;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(mesh);
 }
 for(const list of groups.values()){
  if(list.length<2)continue;
  const first=list[0],geo=new T.BufferGeometry(),base=first.material.color;
  const total=list.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  for(const [name,attr] of Object.entries(first.geometry.attributes)){
   const data=new Float32Array(total*attr.itemSize);
   let offset=0;
   for(const m of list){
    const a=m.geometry.attributes[name].array;
    data.set(a,offset);
    if(name==='color'){
     const t=m.material.color;
     for(let i=offset;i<offset+a.length;i+=3){data[i]*=t.r/base.r;data[i+1]*=t.g/base.g;data[i+2]*=t.b/base.b;}
    }
    offset+=a.length;
   }
   geo.setAttribute(name,new T.BufferAttribute(data,attr.itemSize));
  }
  const counts=[],indices=[];
  for(let tier=2;tier>=0;tier--){
   let baseVertex=0;
   for(const m of list){
    const c=m.userData.lodCounts;
    for(let i=c[tier+1]??0;i<c[tier];i++)indices.push(m.geometry.index.getX(i)+baseVertex);
    baseVertex+=m.geometry.attributes.position.count;
   }
   counts[tier]=indices.length;
  }
  geo.setIndex(indices);geo.computeBoundingSphere();geo.computeBoundingBox();
  for(const m of list){
   m.geometry.dispose();
   if(m!==first){m.removeFromParent();retired.add(m);}
  }
  first.geometry=geo;first.userData.lodCounts=counts;
 }
 instance.meshes=instance.meshes.filter(m=>!retired.has(m));
 instance.refreshVisibility();
 return instance;
}
export function prepareHillviewApartment(spec,seed){
 const m=new HillviewApartmentModel({floors:spec.storeys,seed,quality:'low',vegetation:0}).build();
 m.parts=m.parts.filter(p=>!['ground','landscape'].includes(p.zone));m.surfaces=m.surfaces.filter(p=>!['grade','curb','wheelStop'].includes(p.kind));m.anchors=m.anchors.filter(a=>!['parking','landscape','front_sidewalk'].includes(a.id));
 const unitById=new Map(m.units.map((u,i)=>{u.condition=conditions[(i+u.floor+(spec.id==='B02'?2:0))%4];return [u.id,u];})),roomById=new Map(m.rooms.map(r=>[r.id,r]));
 const itemById=new Map(m.furnitureItems.map(it=>{it.condition=unitById.get(roomById.get(it.room)?.unit)?.condition??'common';return [it.id,it];}));
 // Vary small non-colliding belongings; keep every installed kitchen, bed,
 // bathroom, native furniture family and its clearance-tested collision.
 m.parts=m.parts.filter(p=>{const it=itemById.get(p.furnitureId);if(!it||it.condition!=='looted'||p.lod<1)return true;return !['book','paper','cardboard','throwFabric'].includes(p.mat);});
 for(const u of m.units){if(u.condition==='barricaded'){m.setState(u.entry,'barricaded');const w=m.components.find(c=>c.kind==='window'&&c.id.startsWith(u.id+'_'));if(w)m.setState(w.id,'boarded');}else if(u.condition==='looted'){const w=m.components.find(c=>c.kind==='window'&&c.id.startsWith(u.id+'_'));if(w)m.setState(w.id,'broken');}}
 for(const [key,[x,z]] of Object.entries(auditedWalkPoints[spec.id]??{})){const room=m.rooms.find(r=>r.id===key),node=m.nodes.find(n=>n.id===key);if(!room||!node)throw Error('Missing audited walk point '+key);room.walkPoint=[x,node.y,z];node.x=x;node.z=z;}
 finishApartments(m);
 finishFacadeJoins(m);
 return m;
}
function snapshotItem(it){return {motions:Object.fromEntries(Object.entries(it.motions??{}).map(([k,v])=>[k,[v.value,v.target]])),functions:Object.fromEntries(Object.entries(it.functions??{}).map(([k,v])=>[k,!!v.value])),sim:Object.fromEntries(Object.entries(it.sim??{}).filter(([,v])=>typeof v==='boolean'||Number.isFinite(v)))};}
// Keep all collision/room/fixture descriptors. Instantiate the original
// batched furniture and moving meshes only for requested floors.
export function registerHillviewApartment(factory,model,id){
 const parts=model.parts,items=model.furnitureItems;
 model.parts=parts.filter(p=>p.zone!=='furniture');model.furnitureItems=[];
 let shell;try{shell=joinApartmentPaint(ownApartmentTemplates(factory.register(model,false,id)));}finally{model.parts=parts;model.furnitureItems=items;}
 // The animated leaf's original top/bottom bars also intersect the
 // side bars. Correct their local X length after every native matrix update,
 // without replacing the donor's hinge, sliding, collision or save logic.
 const sync=shell.syncComponent.bind(shell),matrix=new T.Matrix4();
 shell.syncComponent=c=>{
  sync(c);
  for(const slot of c._slots??[]){
   if(slot.spec.style!=='borderT'&&slot.spec.style!=='borderB')continue;
   slot.mesh.getMatrixAt(slot.index,matrix);const e=matrix.elements,w=Math.hypot(e[0],e[1],e[2]);
   if(w<=.10)continue;const k=(w-.10)/w;e[0]*=k;e[1]*=k;e[2]*=k;
   slot.mesh.setMatrixAt(slot.index,matrix);slot.mesh.instanceMatrix.needsUpdate=true;
  }
 };
 for(const c of model.components)shell.syncComponent(c);
 const floors=new Map(),baseline=new Map(items.map(it=>[it.id,JSON.stringify(snapshotItem(it))]));let wanted=[],active=-1,disposed=false,lastBuildMs=0,maxBuildMs=0;
 const oldAnimate=shell.animate.bind(shell),oldRefresh=shell.refreshVisibility.bind(shell),oldDispose=shell.dispose.bind(shell),oldActive=shell.setActiveFloor.bind(shell),originalCollision=shell.getCollision.bind(shell),oldOperate=shell.operateFurniture.bind(shell),oldDoor=shell.setDoorState.bind(shell),oldWindow=shell.setWindowState.bind(shell);
 const staticByFloor=new Map(),partsByFloor=new Map(),itemsByFloor=new Map(),componentsByFloor=new Map();const index=(map,array)=>{for(const v of array){const f=v.floor??-1;if(!map.has(f))map.set(f,[]);map.get(f).push(v);}};index(staticByFloor,model.solids);index(partsByFloor,parts.filter(p=>p.zone==='furniture'));index(itemsByFloor,items);index(componentsByFloor,model.components);
 const unload=f=>{const g=floors.get(f);if(!g)return;floors.delete(f);factory.instances.delete(g);g.dispose();};
 const visibility=()=>{for(const [f,g] of floors){g.visible=wanted.includes(f)&&shell.interior!==false&&shell.furniture!==false&&(shell.activeFloor<0||f<=shell.activeFloor)&&(!shell.isolate||f===shell.activeFloor);if(g.lod!==shell.lod){g.lod=shell.lod;g.refreshVisibility();}}};
 const ensure=f=>{if(disposed||f<0||f>=model.cfg.floors||floors.has(f))return;const t=performance.now();const v=Object.assign(Object.create(model),{parts:partsByFloor.get(f)??[],furnitureItems:itemsByFloor.get(f)??[],solids:[],components:[],lights:[],isAsset:true});const g=ownApartmentTemplates(factory.register(v,true,id+':floor:'+f+':furniture'));g.lightPreset=shell.lightPreset;g.position.set(0,0,0);shell.add(g);floors.set(f,g);lastBuildMs=performance.now()-t;maxBuildMs=Math.max(maxBuildMs,lastBuildMs);visibility();};
 shell.setFloorView=(floor,near=true,adjacent=null)=>{active=near?clamp(floor,0,model.cfg.floors-1):-1;wanted=active<0?[]:[active,...(Number.isInteger(adjacent)&&adjacent>=0&&adjacent<model.cfg.floors&&adjacent!==active?[adjacent]:[])];if(active>=0)ensure(active);for(const f of [...floors.keys()])if(!wanted.includes(f))unload(f);visibility();};
 shell.floorFurniture=f=>floors.get(f)??null;
 shell.floorStats=()=>({floor:active,resident:[...floors.keys()].sort((a,b)=>a-b),furnishedUnits:model.units.length,descriptors:items.length,lastBuildMs,maxBuildMs});
 shell.refreshVisibility=(camera=null)=>{oldRefresh(camera);visibility();};
 shell.setActiveFloor=f=>{oldActive(f);if(f>=0)shell.setFloorView(f,true);else shell.setFloorView(0,false);};
 shell.updateLOD=(camera,force='auto')=>{const p=shell.worldToLocal(camera.position.clone()),near=Math.abs(p.x)<20&&Math.abs(p.z)<13,f=clamp(Math.floor((p.y-1.62-.3)/3),0,model.cfg.floors-1);shell.interior=near;shell.furniture=near;shell.lod=force==='auto'?(near?1:2):+force;shell.setFloorView(f,near);shell.refreshVisibility(camera);};
 shell.animate=dt=>{if(disposed)return;model.furnitureItems=[];try{oldAnimate(dt);}finally{model.furnitureItems=items;}for(const g of floors.values()){g.lightPreset=shell.lightPreset;g.animate(dt);}const f=wanted.find(f=>!floors.has(f));if(f!==undefined)ensure(f);};
 shell.operateFurniture=(key,action,walker=null)=>{const result=oldOperate(key,action,walker);if(result.ok){const it=items.find(i=>i.id===key);floors.get(it?.floor)?.syncFurniture(it);}return result;};
 shell.setDoorState=(key,state)=>{const c=model.components.find(c=>c.id===key);if(c&&['locked','barricaded'].includes(c.state)&&['open','partial'].includes(state))return false;return oldDoor(key,state);};
 shell.setWindowState=(key,state)=>{const c=model.components.find(c=>c.id===key);if(c&&['locked','boarded','barricaded','broken','destroyed'].includes(c.state)&&['open','partial'].includes(state))return false;return oldWindow(key,state);};
 shell.getCollision=originalCollision;
 shell.collisionNear=(y,height=1.68)=>{const lo=Math.floor((y-.35)/3)-1,hi=Math.floor((y+height-.3)/3)+1,range=map=>[...map.entries()].filter(([f])=>f<0&&y<3||f>=lo&&f<=hi).flatMap(([,v])=>v);const full=shell.model;try{shell.model={...full,solids:range(staticByFloor).filter(s=>y+height>s.y-s.h/2&&y+.025<s.y+s.h/2),components:range(componentsByFloor).filter(c=>y+height>c.y&&y+.025<c.y+c.h),furnitureItems:range(itemsByFloor)};return originalCollision();}finally{shell.model=full;}};
 shell.captureApartmentState=()=>({version:1,furniture:items.flatMap(it=>{const s=snapshotItem(it);return JSON.stringify(s)===baseline.get(it.id)?[]:[{id:it.id,...s}];}),lights:model.lights.filter(l=>l.manualActive!==undefined).map(l=>({id:l.id,active:l.manualActive}))});
 shell.restoreApartmentState=save=>{if(save?.version!==1)throw Error('Unsupported apartment state');for(const x of save.furniture??[]){const it=items.find(i=>i.id===x.id);if(!it)continue;for(const [k,v] of Object.entries(x.motions??{}))if(it.motions[k]&&Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1)){it.motions[k].value=v[0];it.motions[k].target=v[1];}for(const [k,v] of Object.entries(x.functions??{}))if(it.functions[k]&&typeof v==='boolean')it.functions[k].value=v;for(const [k,v] of Object.entries(x.sim??{}))if(Object.hasOwn(it.sim,k)&&(typeof v==='boolean'||Number.isFinite(v)&&Math.abs(v)<1e8))it.sim[k]=v;floors.get(it.floor)?.syncFurniture(it);}for(const l of save.lights??[])if(typeof l.active==='boolean')shell.setLightState(l.id,l.active);};
 shell.restoreApartmentComponents=rows=>{for(const row of rows){let c=model.components.find(c=>c.id===row.id),state=row.state;if(!c&&row.id==='ROOF_ACCESS')continue;if(!c&&/_AP0[34]_WIN01$/.test(row.id)){c=model.components.find(c=>c.id===row.id.replace(/_WIN01$/,'_BALCONY'));if(state==='broken')state='destroyed';if(state==='boarded')state='barricaded';}if(!c)throw Error('Unknown apartment component '+id+':'+row.id);const fn=c.kind==='door'?oldDoor:oldWindow;if(c.state==='locked'&&['open','partial'].includes(state))fn(c.id,'closed');if(!fn(c.id,state))throw Error('Invalid apartment component '+row.id);c.angle=c.target;shell.syncComponent(c);}};
 shell.dispose=()=>{if(disposed)return;disposed=true;for(const f of [...floors.keys()])unload(f);oldDispose();};
 shell.interior=false;shell.furniture=false;shell.lod=2;shell.refreshVisibility();return shell;
}
