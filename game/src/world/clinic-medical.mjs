/* HVR09 R04: one C01 shell, metric native fixtures, no preview room.
 * Source model origins are ground contacts. The shell faces south (yaw PI),
 * so local +X is blueprint west and local +Z is blueprint north. */
import * as T from '../vendor/three.mjs';
import {createMedicalAssetKit} from '../assets/equipment/medical.mjs';
import {batchStoredTool} from './workshop-world.mjs';

export const CLINIC_ROOMS=Object.freeze([
 {id:'treatment',bounds:[3.8,9,.15,4.8],door:'ROOM_4'},
 {id:'exam-1',bounds:[-.15,3.8,.15,4.8],door:'ROOM_3'},
 {id:'exam-2',bounds:[-3.9,-.15,.15,4.8],door:'ROOM_2'},
 {id:'staff',bounds:[-5.55,-3.9,.15,4.8],door:'STAFF_ENTRY'},
 {id:'storage',bounds:[-9,-5.55,.15,4.8],door:'ROOM_1'},
 {id:'reception',bounds:[3.8,9,-4.8,.15],door:null},
 {id:'waiting',bounds:[-9,3.8,-4.8,.15],door:null}
]);
export const CLINIC_CENTERS=Object.freeze([6.75,2.25,-2.25,-6.75]);
const P=Math.PI, floor=.14;
const idFor=name=>'C01:'+name;
const spec=(name,family,room,p,extra={})=>({id:idFor(name),asset:'MED_'+family,room,position:p,yaw:0,condition:'used',wear:.35,loot:{},...extra});
const socketPosition=(handle,id)=>Object.values(handle.sockets).find(o=>o.userData.id===id)?.position.toArray();
const transform=(p,yaw)=>new T.Vector3(...p).applyAxisAngle(new T.Vector3(0,1,0),yaw).toArray();
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const boxFrom=(b,p,yaw)=>{
 const corners=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]])corners.push(add(p,transform([x,y,z],yaw)));
 const min=[0,1,2].map(i=>Math.min(...corners.map(v=>v[i]))),max=[0,1,2].map(i=>Math.max(...corners.map(v=>v[i])));return {min,max,center:min.map((v,i)=>(v+max[i])/2),size:min.map((v,i)=>max[i]-v)};
};
const intersects=(a,b)=>a.min.every((v,i)=>v<b.max[i]-.001&&a.max[i]>b.min[i]+.001);
const disposeBatch=b=>{if(!b)return;b.removeFromParent();b.traverse(o=>{if(o.userData.workshopMerged)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});b.clear();};
export function activateMedicalRecord(record){disposeBatch(record.batch);record.batch=null;record.handle.root.visible=true;}
export function refreshMedicalBatch(record){
 disposeBatch(record.batch);record.handle.root.visible=true;
 const batch=batchStoredTool(record.handle.root);batch.name='R04 static material batch';
 record.root.add(batch);record.batch=batch;record.handle.root.visible=false;
}
export function createMedicalRecord(kit,spec,parent,lod=2){
 const h=kit.create(spec.asset,{instanceId:spec.id,lod,position:[0,0,0],seed:spec.seed??118,cosmeticCondition:spec.condition??'used',wear:spec.wear??.35});
 const initial=h.state;for(const [k,v] of Object.entries(spec.channels??{}))initial.channels[k]=v;
 if(!h.restore(initial)){h.dispose();throw Error('Invalid R04 initial channels '+spec.id);}
 const root=new T.Group();root.name=spec.id;root.position.fromArray(spec.position);root.rotation.y=spec.yaw??0;root.add(h.root);parent.add(root);
 const rec={spec,handle:h,root,lod,dynamic:!!spec.interactive,batch:null};
 // Stable articulation envelope is authored once. Native target pose and
 // contact sockets stay unchanged; no invisible second blocking body.
 const b=boxFrom(h.measuredBounds,spec.position,spec.yaw??0);rec.bounds=b;
 rec.activate=()=>activateMedicalRecord(rec);rec.rebatch=()=>refreshMedicalBatch(rec);
 rec.dispose=()=>{if(rec.dead)return;rec.dead=true;disposeBatch(rec.batch);h.dispose();root.removeFromParent();};
 refreshMedicalBatch(rec);
 return rec;
}
export function clinicRoomAt(local){
 return CLINIC_ROOMS.find(r=>local[0]>=r.bounds[0]&&local[0]<=r.bounds[1]&&local[2]>=r.bounds[2]&&local[2]<=r.bounds[3])?.id??null;
}
export function mountClinicMedical(a){
 const {group,resources,leases,solids,furnishings}=a,kit=createMedicalAssetKit({THREE:T,mode:'host',services:{}}),records=[],pending=[],supports=new Map(),rejected=[];
 resources.push(()=>kit.dispose());
 function mount(s){
  const r=createMedicalRecord(kit,s,group);records.push(r);leases.push(r.dispose);
  if(s.blocking){
   // Furniture remains collidable in both open and closed states. Reserve
   // the drawer sweep as an exact union of native closed/open bounds.
   const prev=r.handle.state;const extreme={...prev,channels:{...prev.channels}};
   for(const k of Object.keys(extreme.channels))if(k.startsWith('drawer_'))extreme.channels[k]=1;
   if('backrest'in extreme.channels)extreme.channels.backrest=60;
   if('height'in extreme.channels)extreme.channels.height=2200;
   if(s.asset==='MED_WasteBin')extreme.channels.lid=1;
   r.handle.restore(extreme);const sweep=boxFrom(r.handle.measuredBounds,s.position,s.yaw);
   r.handle.restore(prev);const min=r.bounds.min.map((v,i)=>Math.min(v,sweep.min[i])),max=r.bounds.max.map((v,i)=>Math.max(v,sweep.max[i]));
   const collider={id:s.id,center:min.map((v,i)=>(v+max[i])/2),size:min.map((v,i)=>max[i]-v)};solids.push(collider);r.collider=collider;
  }
  if(Object.keys(s.loot).length&&!s.ledger)furnishings.push({id:s.id,asset:s.asset,room:s.room,localPosition:s.position,approach:s.approach,loot:{...s.loot},...(r.collider?{collider:r.collider}:{})});
  return r;
 }
 function atSocket(parent,id,offset=[0,0,0]){
  const p=socketPosition(parent.handle,id);if(!p)throw Error('Missing R04 socket '+parent.spec.id+':'+id);
  return add(parent.spec.position,transform(add(p,offset),parent.spec.yaw));
 }
 function top(parent,name,family,offset,extra={}){
  return mount(spec(name,family,parent.spec.room,atSocket(parent,'worktop',offset),{support:parent.spec.id+':worktop',approach:parent.spec.approach,...extra}));
 }
 function small(parent,name,family,offset,extra={}){
  const center=atSocket(parent,'usable_surface'),yaw=parent.spec.yaw;const rect=boxFrom({min:[-.194,0,-.144],max:[.194,.5,.144]},center,yaw);const s=spec(name,family,parent.spec.room,atSocket(parent,'usable_surface',offset),{support:parent.spec.id+':usable_surface',supportRect:rect,approach:parent.spec.approach,...extra});pending.push(s);
 }
 for(let i=0;i<3;i++){
  const x=CLINIC_CENTERS[i],bedX=x+(i===1?.4:.55),serviceX=x-(i===2?1.10:1.42),ivX=x-(i===2?1.05:1.55),binX=x+(i===2?1.63:1.82),room=CLINIC_ROOMS[i].id,condition=i===0?'used':'clean',wear=i===0?.55:.18;
  mount(spec('exam-bed-'+i,'ExaminationBed',room,[bedX,floor,3.7],{condition,wear,blocking:true,interactive:true,approach:[bedX,floor,2.85],channels:{backrest:i===0?20:0,paper:i===0?0:1}}));
  mount(spec('iv-stand-'+i,'IVStand',room,[ivX,floor,4.05],{condition,wear,blocking:true,interactive:true,approach:[ivX,floor,3.25],channels:{height:i===0?1800:1450,stocked:i===0?1:0,brake:1}}));
  const cart=mount(spec('treatment-cart-'+i,'TreatmentCart',room,[serviceX,floor,1.75],{condition,wear,yaw:P,blocking:true,interactive:true,approach:[serviceX,floor,.82],loot:{bandage:2},channels:{stocked:1,brake:1,drawer_01:i===0?.35:0}}));
  const first=top(cart,'first-aid-'+i,'FirstAidCase',[.195,0,0],{yaw:P,condition,wear,interactive:true,loot:{bandage:2},channels:i===0?{latch:0,lid:.6,stocked:1}:{stocked:1}});
  const tray=top(cart,'tray-'+i,'StainlessTray',[-.175,0,0],{yaw:P/2,condition,wear,channels:{stocked:0}});
  // Loose packs represent the existing cart ledger; no extra loot containers.
  const stocked={stock:{ledger:cart.spec.id,item:'bandage',index:0}};
  small(tray,'bandage-'+i,'BandageRoll',[-.09,0,.085],stocked);
  small(tray,'gauze-'+i,'GauzePack',[.075,0,-.075],{stock:{ledger:cart.spec.id,item:'bandage',index:1}});
  if(i===0){
   small(tray,'trauma-shears','TraumaScissors',[.035,0,.065],{yaw:0,condition:'used'});
   small(tray,'capped-syringe','DisposableSyringe',[-.10,0,-.095],{yaw:P/2,condition:'clean'});
  }else if(i===1){
   small(tray,'thermometer','DigitalThermometer',[-.10,0,-.09],{yaw:P/2,condition:'clean'});
   small(tray,'glove','NitrileGloves',[.025,0,.08],{yaw:P/2,condition:'clean'});
  }else{
   small(tray,'adhesive-dressing','AdhesiveDressingBox',[.045,0,.09],{condition:'clean'});
   small(tray,'blister','BlisterPack',[-.07,0,-.09],{condition:'clean'});
  }
  if(i!==1)mount(spec(i===0?'clinical-bin':'exam-bin-'+i,'WasteBin',room,[binX,floor,1.03],{condition:'used',wear:.48,yaw:P,blocking:true,interactive:true,approach:[x+1.05,floor,1.03],channels:{stocked:i===0?1:0}}));
 }
 const storage=mount(spec('medicine-storage','TreatmentCart','storage',[-8.12,floor,3.25],{yaw:P,blocking:true,interactive:true,approach:[-8.12,floor,2.30],loot:{bandage:5,cloth:2,plastic:2},channels:{stocked:1,brake:1}}));
 top(storage,'trauma-supplies','TraumaBag',[.12,0,.035],{yaw:P,interactive:true,loot:{bandage:3},condition:'used',channels:{stocked:1}});
 // This bottle is deliberately a visual-only supply; host has no antiseptic action.
 top(storage,'antiseptic','AntisepticBottle',[-.245,0,-.095],{condition:'clean'});
 top(storage,'medicine-bottle','MedicineBottle',[-.255,0,.04],{condition:'clean'});
 // Storage surface, native tray reference; contents not additional inventory.
 // The new native storage cart provides a second supported sealed-stock surface.
 const sealed=mount(spec('sealed-stock-cart','TreatmentCart','storage',[-6.20,floor,3.72],{yaw:P,blocking:true,interactive:true,condition:'clean',approach:[-6.2,floor,2.80],channels:{stocked:0,brake:1}}));
 top(sealed,'glove-dispenser','GloveBox',[.205,0,0],{condition:'clean'});
 const sealedTray=top(sealed,'sealed-tray','StainlessTray',[-.15,0,0],{condition:'clean',channels:{stocked:0}});
 small(sealedTray,'trauma-arrangement','TraumaSupplies',[0,0,0],{condition:'clean'});
 // Reception retains its pre-existing C01:records bandage ledger.
 const cabinet=group.getObjectByName('C01:records');
 if(cabinet){cabinet.updateMatrixWorld(true);const b=new T.Box3().setFromObject(cabinet,true),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
  if(size.x>=.33&&size.z>=.24&&b.max.y<1.65)mount(spec('reception-kit','FirstAidCase','reception',[center.x,b.max.y,center.z],{condition:'used',yaw:P,interactive:true,approach:[center.x-.80,floor,center.z],ledger:'C01:records',support:'C01:records',loot:{bandage:1}}));
 }
 const service={kit,records,pending,rejected,
  mountNext(room){
   const i=pending.findIndex(s=>!room||s.room===room);if(i<0)return false;
   const s=pending.splice(i,1)[0];try{
    const r=mount(s);const peers=records.filter(p=>p!==r&&p.spec.support===s.support),rect=s.supportRect;
    // Native asymmetrical bounds are kept at their original origin. Search
    // only the tray's actual usable-surface socket, not the enclosing room.
    const original=s.position.slice();let best=null;
    for(const yaw of [s.yaw,s.yaw+Math.PI/2]){
     const b=boxFrom(r.handle.measuredBounds,[0,0,0],yaw),x0=rect.min[0]-b.min[0]+.003,x1=rect.max[0]-b.max[0]-.003,z0=rect.min[2]-b.min[2]+.003,z1=rect.max[2]-b.max[2]-.003;
     for(const x of [Math.min(x1,Math.max(x0,original[0])),...Array.from({length:16},(_,i)=>x0+(x1-x0)*i/15)])for(const z of [Math.min(z1,Math.max(z0,original[2])),...Array.from({length:16},(_,i)=>z0+(z1-z0)*i/15)]){
      if(x1<x0||z1<z0)continue;const p=[x,original[1]-b.min[1],z],candidate=boxFrom(r.handle.measuredBounds,p,yaw);if(peers.some(q=>intersects(q.bounds,candidate)))continue;
      const cost=Math.hypot(x-original[0],z-original[2])+(yaw!==s.yaw?.025:0);if(!best||cost<best.cost)best={p,yaw,candidate,cost};
     }
    }
    if(!best){rejected.push({id:s.id,reason:'no non-overlapping native tray socket'});r.dispose();records.splice(records.indexOf(r),1);return false;}
    s.position=best.p;s.yaw=best.yaw;r.bounds=best.candidate;r.root.position.fromArray(best.p);r.root.rotation.y=best.yaw;
    return true;
   }catch(e){rejected.push({id:s.id,reason:e.message});throw e;}
  },
  mountAll(){while(pending.length)this.mountNext(null);},
  stats(){return {records:records.map(r=>({id:r.spec.id,asset:r.spec.asset,room:r.spec.room,position:r.spec.position,approach:r.spec.approach,stock:r.spec.stock??null,interactive:r.dynamic,lod:r.lod,visible:r.root.visible,channels:r.handle.state.channels})),pending:pending.length,rejected:[...rejected],sourceFamilies:new Set([...records.map(r=>r.spec.asset),...pending.map(r=>r.asset)]).size,resources:kit.resourceCounts};}
 };
 group.medical=service;group.clinicRooms=CLINIC_ROOMS;return service;
}
