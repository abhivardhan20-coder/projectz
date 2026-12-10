/* Streaming host adapter, not a new medical/health simulation.
 * Small non-clinic props are admitted lazily on authored supports.
 * Existing medical supplies and bandages use the existing inventory ledger. */
import * as T from '../vendor/three.mjs';
import {MEDICAL_CHANNELS,fixtureAsset,rememberMedicalFixture} from '../gameplay/medical-state.mjs';
import {canOccupy,groundAt} from '../player/navigation.mjs';
import {registerContainer} from '../gameplay/survival-state.mjs';
const P=Math.PI,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const rotate=(p,yaw)=>new T.Vector3(...p).applyAxisAngle(new T.Vector3(0,1,0),yaw).toArray();
const caseSpec=(site,position,approach,extra={})=>({id:site.id+':medical-case',asset:'MED_FirstAidCase',position,approach,yaw:0,condition:'used',wear:.35,loot:{bandage:1},channels:{stocked:1},interactive:true,...extra});
const bandageSpec=(site,ledger,position,approach,extra={})=>({id:site.id+':medical-bandage',asset:'MED_BandageRoll',position,approach,yaw:0,condition:'clean',wear:.12,loot:{},stock:{ledger,item:'bandage',index:0},...extra});
const siteWorld=site=>({stream:{activeBuildings:()=>[site],canEnterCell:()=>true}});
function approachFor(site,position,floor,offset=.7){
 const world=siteWorld(site);for(const v of [[0,0,offset],[0,0,-offset],[offset,0,0],[-offset,0,0],[offset,0,offset],[-offset,0,-offset]]){
  const p=[position[0]+v[0],floor,position[2]+v[2]],q=site.localToWorld(p);if(canOccupy(world,q)&&Math.abs(groundAt(world,q[0],q[2],q[1])-q[1])<.12)return p;
 }return null;
}
function localTop(site,object){
 if(!object)return null;object.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(object,true),c=b.getCenter(new T.Vector3());c.y=b.max.y;return site.worldToLocal(c.toArray());
}
// Probe actual source-supported flat tops. This excludes basin, tap and mirror.
export function flatSupport(site,object,center,footprint,range){
 if(!object)return null;object.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),normal=new T.Vector3(),nm=new T.Matrix3();
 const points=[[0,0],[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,z])=>[center[0]+x*footprint[0]/2,center[2]+z*footprint[1]/2]);
 const ys=[];
 for(const [x,z] of points){
  ray.set(new T.Vector3(...site.localToWorld([x,range[1]+.06,z])),down);ray.far=range[1]-range[0]+.07;
  const hit=ray.intersectObject(object,true).find(h=>{if(!h.face)return false;normal.copy(h.face.normal).applyNormalMatrix(nm.getNormalMatrix(h.object.matrixWorld));return normal.y>.98;});
  if(!hit)return null;const y=site.worldToLocal(hit.point.toArray())[1];if(y<range[0]-.001||y>range[1]+.001)return null;ys.push(y);
 }
 if(Math.max(...ys)-Math.min(...ys)>.008)return null;return Math.max(...ys);
}
export function medicalExteriorPlan(site){
 const id=site.id,rows=[],furn=site.furnishings??[];
 if(/^A0[1-6]$/.test(id)){
  const washer=furn.find(f=>f.id.endsWith(':washer'));
  if(washer){
   const root=site.group.getObjectByName(washer.id),[x,y,z]=washer.localPosition,p=[x,y+washer.collider.size[1],z-.13],top=flatSupport(site,root,p,[.32,.22],[y+.76,y+1.02]),approach=approachFor(site,p,y);
   if(top!==null&&approach)rows.push(caseSpec(site,[p[0],top,p[2]],approach,{support:washer.id,room:washer.room}));
  }else{
   const f=furn.find(f=>f.id.endsWith(':vanity')&&f.loot.bandage);
   if(f){const root=site.group.getObjectByName(f.id),[x,y,z]=f.localPosition;
    // Actual basin is central; fit only a small sealed roll on a flat side.
    for(const side of [-1,1]){
     const delta=rotate([side*.285,0,.10],root?.rotation.y??0),p=add([x,y+.86,z],delta),top=flatSupport(site,root,p,[.05,.05],[y+.77,y+.94]),approach=approachFor(site,p,y,.65);
     if(top!==null&&approach){rows.push(bandageSpec(site,f.id,[p[0],top,p[2]],approach,{support:f.id,room:f.room}));break;}
    }
   }
  }
 }
 if(id==='B01'||id==='B02'){
  const f=site.group.model?.furnitureItems?.find(f=>f.floor===0&&f.kind==='shelving'&&f.room.includes('service'));
  if(f){const p=add([f.x,f.baseY+.09+2*(f.h-.16)/4+.0225,f.z],rotate([.205,0,.01],f.ry)),approach=add([f.x,f.baseY,f.z],rotate([0,0,.75],f.ry));
   if(canOccupy(siteWorld(site),site.localToWorld(approach)))rows.push(caseSpec(site,p,approach,{yaw:f.ry,support:f.id,room:f.room,channels:{stocked:1}}));
  }
  const v=site.group.model?.furnitureItems?.find(f=>f.floor===0&&f.kind==='vanity'&&f.room.includes('AP'));
  if(v){const ledger=furn.find(f=>f.id===id+':'+v.id);
   const p=add([v.x,v.baseY+.8675,v.z],rotate([-.285,0,.09],v.ry)),approach=add([v.x,v.baseY,v.z],rotate([0,0,.58],v.ry));
   if(ledger?.loot.bandage&&canOccupy(siteWorld(site),site.localToWorld(approach)))rows.push(bandageSpec(site,ledger.id,p,approach,{support:v.id,room:v.room,yaw:v.ry,legacyPrefix:ledger.legacyPrefix}));
  }
 }
 if(id==='E01'){
  const root=site.group.getObjectByName('E01:office-file'),top=localTop(site,root);
  if(top){const y=flatSupport(site,root,top,[.32,.22],[top[1]-.06,top[1]+.03]),approach=approachFor(site,top,.15,.8);if(y!==null&&approach)rows.push(caseSpec(site,[top[0],y,top[2]],approach,{support:'E01:office-file',room:'office',condition:'used',yaw:-P/2}));}
 }
 if(id==='F01'){
  const c=site.collision().find(c=>c.id==='cabinet-02:Cabinet floor_5');
  if(c){const [x,y,z]=c.center,p=[x-.285,y+c.size[1]/2,z],approach=[x,.06,z-.85];
   if(canOccupy(siteWorld(site),site.localToWorld(approach)))rows.push(caseSpec(site,p,approach,{yaw:P/2,support:c.id,requiresDoor:'cabinet-02:SERVICE_PANEL',condition:'used'}));
  }
 }
 if(id==='G01'){
  const c=site.collision().find(c=>/shed:shelf_/.test(c.id)),f=furn.find(f=>f.id==='G01:coop');
  if(c&&f){const [x,cy,z]=c.center,[w,h,d]=c.size,p=[x+.43,cy-h/2+.1425+2*(h-.22)/3,z-.025],approach=[x+.32,f.approach[1],f.approach[2]];
   if(canOccupy(siteWorld(site),site.localToWorld(approach)))rows.push(caseSpec(site,p,approach,{support:c.id,room:'shed',condition:'abandoned',wear:.48}));
  }
 }
 return rows;
}
const sum=inv=>Object.values(inv??{}).reduce((n,v)=>n+v,0);
const controlsOpen=(r)=>{const s=r.handle.state.channels;if(r.spec.asset==='MED_FirstAidCase')return s.lid>=.5;if(r.spec.asset==='MED_TraumaBag')return s.flap>=.5;if(r.spec.asset==='MED_TreatmentCart')return Object.entries(s).some(([k,v])=>k.startsWith('drawer_')&&v>=.5);return true;};
export function createMedicalWorld({onError=()=>{}}={}){
 const owners=new Map();let state=null,closed=false,job=null,modules=null,clock=0;
 function registerSite(site){if(closed||owners.has(site.id))return;const service=site.group.medical;
  const plan=service?[]:medicalExteriorPlan(site);if(!service&&!plan.length)return;
  owners.set(site.id,{site,service,plan,records:service?.records??[],kit:null,dead:false});if(service)for(const r of service.records)bindRow(r);
 }
 function bindState(s){state=s;for(const o of owners.values())for(const r of o.records)bindRow(r);}
 function bindRow(r){
  if(!state)return;
  const s=r.handle.state,saved=state.world.medicalFixtures?.[r.spec.id];if(saved){s.channels={...s.channels,...saved};if(!r.handle.restore(s))throw Error('Invalid saved medical fixture '+r.spec.id);r.rebatch();}
  if(Object.keys(r.spec.loot).length)registerContainer(state,r.spec.ledger??r.spec.id,r.spec.loot);
  syncRow(r);
 }
 function ledgerId(r){
  const s=r.spec.stock;if(!s)return r.spec.ledger??r.spec.id;if(!r.spec.legacyPrefix||Object.hasOwn(state.world.containers,s.ledger))return s.ledger;
  const old=Object.keys(state.world.containers).filter(k=>k.startsWith(r.spec.legacyPrefix)&&/^\d+$/.test(k.slice(r.spec.legacyPrefix.length)));return old.length===1?old[0]:s.ledger;
 }
 function syncRow(r){
  if(!state)return;const s=r.spec,stock=state.world.containers[ledgerId(r)];
  if(Object.keys(s.loot).length&&'stocked'in r.handle.state.channels){const stocked=sum(stock)>0?1:0;if(r.handle.state.channels.stocked!==stocked){r.handle.command({type:'setChannel',key:'stocked',value:stocked});if(!r.motion){r.handle.restore(r.handle.state);r.rebatch();}}}
  r.stockVisible=!s.stock||(stock?.[s.stock.item]??0)>s.stock.index;
 }
 function sync(){for(const o of owners.values())for(const r of o.records){syncRow(r);r.root.visible=!r.unsupported&&(r.viewVisible??true)&&(r.stockVisible??true);}}
 function find(id){for(const o of owners.values()){const r=o.records.find(r=>r.spec.id===id);if(r)return {o,r};}return null;}
 function within(o,r,p,world,limit=1.5){
  if(r.unsupported||!r.spec.approach||!o.site.group.visible)return false;const q=o.site.localToWorld(r.spec.approach);if(dist(p,q)>limit)return false;
  if(r.spec.requiresDoor){const d=o.site.group.utilityControls?.find(c=>c.id===r.spec.requiresDoor);if(!d||d.read().progress<.92)return false;}
  // A closed wall or door never grants an interaction through the other side.
  if(world)for(let f=.15;f<1;f+=.2)if(!canOccupy(world,p.map((v,i)=>v+(q[i]-v)*f),{radius:.09,height:.8}))return false;
  return true;
 }
 function nearby(p,world){const a=[];for(const o of owners.values())for(const r of o.records)if(r.dynamic&&within(o,r,p,world))a.push({id:r.spec.id,label:r.handle.definition.label,distance:dist(p,o.site.localToWorld(r.spec.approach)),asset:r.spec.asset});return a.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));}
 function findLedger(id){for(const o of owners.values()){const r=o.records.find(r=>Object.keys(r.spec.loot).length&&(r.spec.ledger??r.spec.id)===id);if(r)return {o,r};}return null;}
 function owns(id){return !!findLedger(id);}
 function canSearch(id,p,world){const h=findLedger(id);return !!h&&within(h.o,h.r,p,world)&&controlsOpen(h.r);}
 function inspect(id,world){const h=find(id);if(!state||!h||!h.r.dynamic||!within(h.o,h.r,state.player.position,world))return null;const r=h.r;return {id,asset:r.spec.asset,label:r.handle.definition.label,channels:r.handle.state.channels,controls:MEDICAL_CHANNELS[r.spec.asset],ledger:r.spec.ledger??id,canSearch:owns(r.spec.ledger??id)&&canSearch(r.spec.ledger??id,state.player.position,world),hasStock:owns(r.spec.ledger??id)};}
 function control(id,key,value,world){
  const h=find(id),data=inspect(id,world);if(!h||!data||!Object.hasOwn(data.controls,key))return {ok:false,reason:'Unsupported or out of reach'};
  if(key==='organizer'&&data.channels.lid<.5)return {ok:false,reason:'Open the case first'};
  const r=h.r,result=r.handle.command({type:'setChannel',key,value});if(result.ok){rememberMedicalFixture(state,id,r.spec.asset,result.state.channels);r.activate();r.motion=1;}return result;
 }
 async function mountExternal(o){
  const s=o.plan.shift();if(!s)return;modules??=Promise.all([import('./clinic-medical.mjs'),import('../assets/equipment/medical.mjs')]);const [adapter,source]=await modules;if(closed||o.dead)return;
  o.kit??=source.createMedicalAssetKit({THREE:T,mode:'host',services:{}});
  const r=adapter.createMedicalRecord(o.kit,s,o.site.group);o.records.push(r);
  if(Object.keys(s.loot).length)o.site.furnishings.push({id:s.id,asset:s.asset,localPosition:s.position,approach:s.approach,loot:s.loot,room:s.room});
  bindRow(r);
 }
 function tick(dt,camera,environment,sites,world){
  if(closed||!state)return;const p=state.player.position;clock-=dt;
  for(const o of owners.values()){
   const q=o.site.worldToLocal(p),inSite=o.site.group.visible&&dist(o.site.group.position.toArray(),p)<30;
   const room=o.service?o.site.group.clinicRooms.find(r=>q[0]>=r.bounds[0]&&q[0]<=r.bounds[1]&&q[2]>=r.bounds[2]&&q[2]<=r.bounds[3])?.id:null;
   for(const r of o.records){
    const near=dist(q,r.spec.position),sameFloor=Math.abs(q[1]-(r.spec.approach?.[1]??r.spec.position[1]))<2.2;
    let visible=inSite&&sameFloor&&near<18;
    if(o.service&&room&&r.spec.room!==room){const door=o.site.group.clinicRooms.find(v=>v.id===r.spec.room)?.door;visible=visible&&near<5&&(!door||o.site.group.model.components.find(c=>c.id===door)?.state==='open');}
    r.viewVisible=visible;r.root.visible=!r.unsupported&&visible&&(r.stockVisible??true);
    if(r.motion){if(visible&&near<5){r.handle.update(dt);r.motion-=dt;}else r.motion=0;if(r.motion<=0){r.motion=0;r.handle.restore(r.handle.state);r.rebatch();}}
   }
  }
  if(clock>0)return;clock=.15;sync();
  for(const o of owners.values())if(/^A0[1-6]$/.test(o.site.id))for(const r of o.records){
   const f=o.site.furnishings.find(f=>f.id===r.spec.support),original=o.site.group.getObjectByName(r.spec.support);
   const visual=f?.visualAsset?o.site.group.getObjectByName('Alpha detail:'+f.visualAsset+':'+f.id):original;
   if(!f||!visual||r.supportVisual===visual)continue;r.supportVisual=visual;
   const p=r.spec.position,y=f.localPosition[1],top=flatSupport(o.site,visual,p,r.spec.asset==='MED_FirstAidCase'?[.32,.22]:[.05,.05],[y+.70,y+1.06]);
   if(top===null){r.root.visible=false;r.unsupported=true;}else{r.unsupported=false;p[1]=top;r.root.position.y=top;}
  }
  // At most one nonblocking supply or external case is built per interval.
  const sorted=[...owners.values()].filter(o=>sites.includes(o.site)&&o.site.group.visible).sort((a,b)=>dist(a.site.group.position.toArray(),p)-dist(b.site.group.position.toArray(),p));
  for(const o of sorted){
   if(o.service&&o.service.pending.length){
    const q=o.site.worldToLocal(p),room=o.site.group.clinicRooms.find(r=>q[0]>=r.bounds[0]&&q[0]<=r.bounds[1]&&q[2]>=r.bounds[2]&&q[2]<=r.bounds[3])?.id;
    if(room&&o.service.pending.some(s=>s.room===room)){try{const n=o.records.length;o.service.mountNext(room);for(const r of o.records.slice(n))bindRow(r);}catch(e){onError('medical mount',o.site.id,e);}break;}
   }else if(o.plan.length&&!job&&dist(o.site.group.position.toArray(),p)<24){
    job=mountExternal(o).catch(e=>onError('medical mount',o.site.id,e)).finally(()=>{job=null;});break;
   }
  }
  // One LOD transition per tick. Dynamic pivots are not flattened.
  for(const o of sorted){const q=o.site.worldToLocal(p),r=o.records.find(r=>r.dynamic&&!r.motion&&r.root.visible&&(r.lod===2?dist(q,r.spec.position)<2.2:dist(q,r.spec.position)>3.8));
   if(r){r.lod=r.lod===2?1:2;r.handle.setLOD(r.lod);r.handle.restore(r.handle.state);r.rebatch();break;}
  }
 }
 function removeSite(id){const o=owners.get(id);if(!o)return;o.dead=true;owners.delete(id);if(!o.service){for(const r of o.records)r.dispose();o.kit?.dispose();}}
 function close(){closed=true;for(const id of [...owners.keys()])removeSite(id);}
 function stats(){return [...owners.values()].map(o=>({id:o.site.id,records:o.records.map(r=>({id:r.spec.id,asset:r.spec.asset,position:r.spec.position,approach:r.spec.approach,worldApproach:r.spec.approach&&o.site.localToWorld(r.spec.approach),room:r.spec.room,visible:r.root.visible,lod:r.lod,stock:r.stockVisible,channels:r.handle.state.channels})),pending:o.service?.pending.length??o.plan.length,rejected:o.service?.rejected??[],resources:o.service?.kit.resourceCounts??o.kit?.resourceCounts??null}));}
 return {registerSite,removeSite,bindState,tick,sync,owns,canSearch,nearby,inspect,control,stats,close};
}
