import {initialHomeStock} from '../gameplay/food-equipment-r03.mjs';
/* Native converted furniture plus the supplied apartment fixture factories. */
import * as T from '../vendor/three.mjs';
import {createWaveLibrary} from '../assets/native/hillview-wave-library.mjs';
import {ApartmentBuildingFactory} from '../assets/architecture/apartment.mjs';
import {planExtraFurniture,roomObstacles} from './home-extra-placement.mjs';
import {makeUtilityFactory,createGarageComponent} from './utility-hillview.mjs';
import {createFurnishingScope,releaseFurnishingSteps} from './furnishing-ownership.mjs';
import {acquireOakFixture,createOakSiteControls} from './oak-kitchen-placement.mjs';
import {createOfficeSiteControls} from './office-site-controls.mjs';
const plans={LIVING:[['native','LR_Sofa_3Seat_LOD0','sofa',{}],['fixture','FUR15','television',{}],['fixture','FUR22','coffee-table',{flashlight:1,battery:1}]],KITCHEN:[['fixture','FUR02','sink',{water:1}],['fixture','FUR03','pantry',{beans:2,cloth:1}],['fixture','FUR04','fridge',{water:1,beans:1}]],BEDROOM:[['fixture','FUR17','bed',{}],['fixture','FUR06','wardrobe',{cloth:2}],['fixture','FUR08','bedside',{bandage:1}]],BATHROOM:[['native','BA_ShowerEnclosure_LOD1','shower',{}],['native','BA_Toilet_LOD1','toilet',{}],['native','BA_SinkVanity_LOD1','vanity',{bandage:1}]],UTILITY:[['native','LU_Washer_FrontLoad_LOD0','washer',{}],['fixture','FUR24','storage',{cloth:1}]],GARAGE:[['utility','shelf','shelf',{scrap:2,wood:1}],['utility','bench','workbench',{tool:1,scrap:1}]],STUDY:[['office','DESK-01','study-desk',{}],['office','CHR-01','study-chair',{}],['office','FIL-01','study-file',{paper_goods:1}]]};
// Existing furniture placement and save IDs stay intact. Add only original
// native apartment modules that fit the remaining reachable space.
const extras=Object.freeze({KITCHEN:[['FUR01','range',{}],['FUR23','dining-table',{beans:1,soup:1}]],LIVING:[['FUR21','armchair',{}],['FUR27','houseplant',{}]],BEDROOM:[['FUR07','dresser',{cloth:1}]],STUDY:[['FUR27','houseplant',{}]]});
const existingFixtures=Object.freeze({LR_Sofa_3Seat_LOD0:'FUR19',BA_ShowerEnclosure_LOD1:'FUR12',BA_Toilet_LOD1:'FUR11',BA_SinkVanity_LOD1:'FUR09',LU_Washer_FrontLoad_LOD0:'FUR05'});
const roomKind=room=>{const id=room.id;return /Bedroom/i.test(room.label)?'BEDROOM':/study/i.test(room.label)?'STUDY':id.includes('LIVING')?'LIVING':id.includes('KITCHEN')?'KITCHEN':id.includes('BATHROOM')?'BATHROOM':id.includes('UTILITY')?'UTILITY':id.includes('GARAGE')?'GARAGE':null;};
const overlaps=(a,b,margin=.18)=>a[0]<b[2]+margin&&a[2]>b[0]-margin&&a[1]<b[3]+margin&&a[3]>b[1]-margin;
function placement(room,bounds,blocked,used){const [x0,x1,z0,z1]=room.bounds,w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z;for(const q of [0,1,2,3]){const hx=(q%2?d:w)/2,hz=(q%2?w:d)/2;const xa=x0+hx+.15,xb=x1-hx-.15,za=z0+hz+.15,zb=z1-hz-.15;if(xa>xb||za>zb)continue;const xs=[xa,xb],zs=[za,zb];for(let x=xa+.25;x<xb;x+=.25)xs.push(x);for(let z=za+.25;z<zb;z+=.25)zs.push(z);const candidates=[];for(const x of xs){candidates.push([x,za],[x,zb]);}for(const z of zs){candidates.push([xa,z],[xb,z]);}for(const [x,z] of candidates){const rect=[x-hx,z-hz,x+hx,z+hz];if(blocked.some(b=>overlaps(rect,b,.05))||used.some(b=>overlaps(rect,b,.24)))continue;return {x,z,rect,yaw:q*Math.PI/2};}}return null;}
// Use the donor's actual desk sockets; fit every prop in desk-local space.
async function mountOfficeDesktop(desk,acquire,scope,logicalId,condition){
 const {root,def,sockets}=desk,[w,d,h]=def.dimensions,occupied=[],mounted=[],powered=[];
 const specs=[['MON-01','monitor'],['KBD-01','keyboard'],['MSE-01','mouse'],['PC-01','tower'],['TEL-03','telephone'],['DOC-01',[w*.34,h,-d*.25]]];
 for(const [id,key] of specs){
  const socket=Array.isArray(key)?key:sockets[key];if(!socket)continue;
  const lease=await acquire(id,{lod:2,condition,logicalId:logicalId+':'+id});
  const g=lease.group,release=scope.own(g,()=>lease.dispose());g.position.fromArray(socket);
  let b=new T.Box3().setFromObject(g,true);g.position.y+=socket[1]+.002-b.min.y;g.updateMatrixWorld(true);b=new T.Box3().setFromObject(g,true);
  const min=b.min,max=b.max,valid=[min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isFinite);
  if(!valid||min.x< -w/2+.012||max.x>w/2-.012||min.z< -d/2+.012||max.z>d/2-.012||(socket[1]<h/2?max.y>h-.04:min.y<h-.005)||occupied.some(a=>a.intersectsBox(b))){release();continue;}
  root.add(g);g.name=logicalId+':'+id;occupied.push(b);mounted.push(id);
  if(/^MON-|^PC-|^TEL-/.test(id))powered.push(lease.handle);
 }
 return {mounted,powered};
}
const bedroomWave=Object.freeze({FUR17:'BR-02-01',FUR06:'BR-07-01',FUR08:'BR-06-01'});
export function createHomeFurnisher(nativeLibrary,{useConverted=true,useWave=false,oakLibrary=null}={}){let fixtures,wave,utility;const live=new Map();
const waveAsset=(pack,id,options)=>(wave??=createWaveLibrary()).create(pack,id,options);
 async function furnish(site){const house=site.group.userData.houseModel;if(!house)return {placed:[],skipped:[]};if(live.has(site.id))throw Error('Duplicate furnishings '+site.id);const placed=[],skipped=[],scope=createFurnishingScope(),used=new Map(),baseCollision=site.collision(),oak=oakLibrary?createOakSiteControls(site):null;let office=null;
 // Reserve the site before the first asynchronous acquisition.
 live.set(site.id,{placed,skipped});
 const destroy=()=>{try{scope.close();}finally{live.delete(site.id);}};try{fixtures??=new ApartmentBuildingFactory({quality:'low'});for(const room of house.recipe.rooms){const kind=roomKind(room);if(!kind||!room.bounds||(!useWave&&kind==='STUDY'))continue;const floor=kind==='GARAGE'?(house.recipe.surfaces.find(s=>s.id==='garage_floor')?.y??.08):house.recipe.surfaces.filter(s=>s.id==='F'+room.floor).map(s=>s.y)[0]??(room.floor?room.floor*3+.3:.3);const blocked=[...house.interactions.values()].filter(i=>i.type.startsWith('D')&&Math.abs(i.pos[1]-floor)<.4).map(i=>[i.pos[0]-.85,i.pos[2]-.85,i.pos[0]+.85,i.pos[2]+.85]);const current=used.get(room.id)??[];used.set(room.id,current);const requiredApproaches=[];
 const extraPlans=(extras[kind]??[]).map(([id,name,loot])=>['extra',id,name,loot]);
 for(const [type,id,name,loot] of [...plans[kind],...extraPlans]){let root,release,asset=id,box,fit,oakHandle;
 const choose=()=>{box=new T.Box3().setFromObject(root,true);fit=type==='extra'||type==='office'?planExtraFurniture(room,box.getSize(new T.Vector3()).toArray(),blocked,current,roomObstacles(baseCollision,floor),{center:name==='dining-table',frontClearance:name==='study-file'?.80:name==='study-desk'?.66:name==='range'?.72:.52,requiredApproaches}):placement(room,box,blocked,current);};
 let donor;
 if(oak&&kind==='KITCHEN'){
  oakHandle=acquireOakFixture(oakLibrary,name,site.id+':'+room.id+':'+name);
  if(oakHandle){
   root=oakHandle.root;release=scope.own(root,()=>oakHandle.release());box=new T.Box3().setFromObject(root,true);
   fit=planExtraFurniture(room,box.getSize(new T.Vector3()).toArray(),blocked,current,roomObstacles(baseCollision,floor),{frontClearance:name==='fridge'?1.05:.85,requiredApproaches});
   if(fit)asset='oak:'+oakHandle.asset;
   else{release();oakHandle=null;root=null;skipped.push({room:room.id,id,reason:'Oak candidate lacks safe clearance; legacy fixture retained'});}
  }
 }
 if(useWave&&(type==='office'||(kind==='BEDROOM'&&site.id==='A01'&&room.id==='F0_RIGHT_FRONT'&&bedroomWave[id]))){
  const pack=type==='office'?'office-r01':'bedroom-foundry-r02',variant=type==='office'?id:bedroomWave[id];
  const condition=type==='office'?(site.id==='A05'?'worn':'used'):undefined;
  donor=await waveAsset(pack,variant,{lod:2,...(condition?{condition,logicalId:site.id+':'+room.id+':'+name}:{})});root=donor.group;release=scope.own(root,()=>donor.dispose());asset=variant;if(type==='office')for(const m of donor.handle.moving.values())if(/^(drawer|door)-/.test(m.id)&&!m.locked)donor.handle.set(m.id,0);choose();
  if(!fit){release();root=null;donor=null;}
 }
 if(!root&&type==='utility'){utility??=makeUtilityFactory('mobile');const h=createGarageComponent(utility,id,site.id+':'+room.id+':'+id);root=h;release=scope.own(root,()=>h.dispose());asset='UTIL_U02:'+id;choose();if(!fit){release();skipped.push({room:room.id,id,reason:'no safe native garage component placement'});continue;}}
 if(!root&&type==='office'){skipped.push({room:room.id,id,reason:'no collision-free wall placement'});continue;}
 if(!root&&type==='native'&&useConverted&&nativeLibrary?.entries?.has(id)){const i=await nativeLibrary.acquire(id);root=i.root;release=scope.own(root,()=>i.dispose());}
 if(!root){asset=type==='native'?existingFixtures[id]:id;if(!asset)throw Error('No published fixture for '+id);const fixture=fixtures.create(asset,{quality:'low'});root=fixture;release=scope.own(root,()=>{fixtures.instances.delete(fixture);fixture.dispose();});}
 if(!fit)choose();if(!fit){release();skipped.push({room:room.id,id,reason:'no collision-free wall placement'});continue;}
 root.rotation.y=fit.yaw;const center=box.getCenter(new T.Vector3());center.y=box.min.y;center.applyAxisAngle(new T.Vector3(0,1,0),fit.yaw);root.position.set(fit.x-center.x,floor-center.y,fit.z-center.z);root.name=site.id+':'+room.id+':'+name;site.group.add(root);root.updateMatrixWorld(true);current.push(fit.rect);const h=box.max.y-box.min.y,collider={id:root.name,center:[fit.x,floor+h/2,fit.z],size:[fit.rect[2]-fit.rect[0],h,fit.rect[3]-fit.rect[1]],group:room.id};if(oakHandle){oak.add(oakHandle,[fit.front[0],floor,fit.front[1]]);requiredApproaches.push(fit.front);}
 let officeDesktop,officeStorage=false;if(type==='office'&&donor){const approach=[fit.front[0],floor,fit.front[1]];if(name==='study-desk'){office??=createOfficeSiteControls(site);const desktop=await mountOfficeDesktop(donor.handle,(id,opts)=>waveAsset('office-r01',id,opts),scope,root.name,site.id==='A05'?'worn':'used');officeDesktop=desktop.mounted;office.addDevice(root.name+':workstation',desktop.powered,approach);requiredApproaches.push(fit.front);}else if(name==='study-file'){office??=createOfficeSiteControls(site);officeStorage=office.addFurniture(root.name,donor.handle,approach,room.bounds);requiredApproaches.push(fit.front);}}
 placed.push({id:root.name,asset,room:room.id,localPosition:[fit.x,floor,fit.z],loot:name==='coffee-table'&&site.id!=='A01'?{}:initialHomeStock(site.id,name,loot),collider,...(type==='extra'||type==='office'||oakHandle?{extra:type==='extra',approach:[fit.front[0],floor,fit.front[1]],circulation:{before:fit.reachableBefore,after:fit.reachableAfter}}:{}),...(oakHandle?{oak:true}:{}),...(officeDesktop?{officeDesktop}:{}),...(officeStorage?{officeStorage:true}:{})});}}
 const collision=site.collision.bind(site),dispose=site.dispose.bind(site);site.collision=()=>[...collision(),...placed.map(x=>x.collider).filter(Boolean),...(oak?.collision()??[]),...(office?.collision()??[])];site.furnishings=placed;if(oak)site.oakKitchen=oak;if(office)site.officeControls=office;let retired=false;site.dispose=()=>{if(retired)return;retired=true;releaseFurnishingSteps([destroy,dispose]);};return {placed,skipped};}catch(e){try{destroy();}catch(cleanup){throw new AggregateError([e,cleanup],'Furnishing placement rollback failed');}throw e;}}
 return {furnish,dispose(){if(live.size)throw Error('Dispose furnished sites first');fixtures?.dispose();utility?.dispose();oakLibrary?.dispose();return wave?.close();},stats:()=>({sites:live.size,objects:[...live.values()].reduce((n,v)=>n+v.placed.length,0)})};}
