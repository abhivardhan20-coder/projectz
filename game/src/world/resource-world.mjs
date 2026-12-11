/* Host-owned, quantity-backed resource populations. Source models are
 * visual projections of one ledger, never independent inventory ledgers. */
import * as T from '../vendor/three.mjs';
import {createResourceAssetKit} from '../assets/equipment/resources.mjs';
import {registerContainer,transfer} from '../gameplay/survival-state.mjs';
import {siteResourcePlan,terrainResourcePlan,resourceBounds} from './resource-layout.mjs';
import {collisionShape} from '../player/navigation.mjs';
const visibleCount=o=>Object.values(o??{}).some(n=>n>0);
const countMesh=root=>{let calls=0,triangles=0;root.traverseVisible(o=>{if(o.isMesh){calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});return {calls,triangles};};
export function createResourceWorld({onError=()=>{}}={}){
 let state=null,closed=false;
 const owners=new Map(),ledgers=new Map(),active=new Set();
 function register(l){if(!state||l.legacy)return;registerContainer(state,l.id,l.initial);}
 function bindState(s){state=s;for(const l of ledgers.values())register(l);syncInventory();}
 function qty(r){return r.spec.decorative?r.spec.quantity:state&&Object.hasOwn(state.world.containers,r.ledger.id)?Math.min(r.spec.quantity,state.world.containers[r.ledger.id][r.spec.item]??0):r.spec.quantity;}
 function anchor(r){
  const b=r.handle.getBounds();if(!b.meshes)return;
  const mid=new T.Vector3(b.center[0],b.min[1],b.center[2]).applyAxisAngle(new T.Vector3(0,1,0),r.spec.worldYaw);
  r.handle.root.position.fromArray(r.spec.worldPosition).sub(mid);
 }
 function visibility(r){r.handle.root.visible=r.viewVisible&&(r.current>0||r.spec.asset==='RES_FastenerBox');}
 function sync(r){
  const n=qty(r);if(n!==r.current){
   const result=r.handle.command({type:'setQuantity',value:n});if(!result.ok)throw Error('Resource quantity projection failed '+r.spec.id+': '+result.reason);r.current=n;anchor(r);
  }visibility(r);
 }
 function syncInventory(){for(const o of owners.values())for(const r of o.rows)sync(r);}
 function activeLedger(l){return active.has(l.owner.id);}
 function canSearch(id,p){
  const l=ledgers.get(id);if(!l||!state||!activeLedger(l)||!Array.isArray(p))return false;
  if(!l.rows.some(r=>Math.hypot(...r.spec.worldApproach.map((v,i)=>v-p[i]))<1.20))return false;
  const site=l.owner.site;if(!site)return true;
  // Test a segment to an authored interaction approach (not inside a shelf).
  const start=site.worldToLocal([p[0],p[1]+.7,p[2]]);
  return l.rows.some(r=>{
   const q=r.spec.worldApproach;if(Math.hypot(...q.map((v,i)=>v-p[i]))>=1.20)return false;
   const end=site.worldToLocal([q[0],q[1]+.7,q[2]]);
   for(const c of site.collision()){
    if(c.walkable||c.blocksMovement===false)continue;const b=collisionShape(c);if(!b)continue;const co=Math.cos(b.yaw),si=Math.sin(b.yaw);
    for(let t=.05;t<.98;t+=.09){const [x,y,z]=start.map((v,i)=>v+(end[i]-v)*t),dx=x-b.center[0],dz=z-b.center[2];if(Math.abs(y-b.center[1])<b.half[1]&&Math.abs(co*dx-si*dz)<b.half[0]&&Math.abs(si*dx+co*dz)<b.half[2])return false;}
   }return true;
  });
 }
 function transact(id,item,n,direction='take',p=state?.player.position){
  const l=ledgers.get(id);if(!l||!canSearch(id,p)||!Object.hasOwn(l.initial,item)||!Number.isSafeInteger(n)||n<=0)return false;
  const inv=state.world.containers[id];if(!inv)return false;
  if(direction==='put'&&(inv[item]??0)+n>l.initial[item])return false;
  if(!transfer(state,id,item,n,direction))return false;
  // The original transfer is authoritative and atomic. A render failure
  // cannot duplicate or refund an already committed inventory transaction.
  for(const r of l.rows)try{sync(r);}catch(e){onError('resource visual',r.spec.id,e);}return true;
 }
 function nearbyLoot(p,best){
  for(const l of ledgers.values()){
   if(l.legacy||!canSearch(l.id,p)||(!visibleCount(state.world.containers[l.id])&&!l.rows.some(r=>r.spec.asset==='RES_FastenerBox')))continue;
   const distance=Math.min(...l.rows.map(r=>Math.hypot(...r.spec.worldApproach.map((v,i)=>v-p[i]))));
   if(!best||distance<best.distance)best={id:l.id,distance,label:'Materials · '+l.id.split(':').at(-1),type:'container'};
  }return best;
 }
 function mount(id,parent,site=null,clutter=[],{specs:planned=null,project=null}={}){
  if(closed||owners.has(id))return null;
  const specs=planned??(site?siteResourcePlan(site,clutter):terrainResourcePlan(id.replace(/^cell:/,''),clutter));
  if(!specs.length)return null;const root=new T.Group();root.name='Hillview resource R01 '+id;parent.add(root);
  const o={id,root,site,rows:[],ledgers:new Set(),kit:null};owners.set(id,o);active.add(id);
  const adapter={requestExistingAction(action,{instanceId,context}){const r=o.rows.find(r=>r.spec.id===instanceId);if(!r?.ledger||action!=='gather')return {ok:false,reason:'Unsupported host action'};return {ok:transact(r.ledger.id,r.spec.item,context.quantity??1,'take',state?.player.position)};}};
  o.kit=createResourceAssetKit({THREE:T,gatheringAdapter:adapter,inventoryAdapter:adapter});
  try{
   for(const spec of specs){
    let l=null;if(!spec.decorative){
     const lid=spec.ledger??spec.id;l=ledgers.get(lid);
     if(!l){l={id:lid,owner:o,legacy:!!spec.legacy,initial:{},rows:[]};ledgers.set(lid,l);o.ledgers.add(lid);}
     if(l.owner!==o||Object.hasOwn(l.initial,spec.item))throw Error('Duplicate resource ownership '+lid+' '+spec.item);
     l.initial[spec.item]=spec.quantity;
    }
    const projected=!site&&project?project(spec,(lod,quantity)=>resourceBounds(spec,lod,quantity)):null;
    const handle=projected??o.kit.create(spec.asset,{instanceId:spec.id,quantity:spec.quantity,arrangement:spec.arrangement,variantId:spec.variantId,seed:spec.seed,cosmeticCondition:spec.cosmeticCondition,lod:1});
    const r={spec,ledger:l,handle,projected:!!projected,current:spec.quantity,lod:1,viewVisible:true};o.rows.push(r);l?.rows.push(r);
    const h=handle.root;h.rotation.y=spec.worldYaw;anchor(r);root.add(h);
   }
   for(const lid of o.ledgers)register(ledgers.get(lid));for(const r of o.rows)sync(r);
   return o;
  }catch(e){remove(id);throw e;}
 }
 function remove(id){const o=owners.get(id);if(!o)return;owners.delete(id);active.delete(id);for(const lid of o.ledgers)ledgers.delete(lid);const errors=[];for(const r of o.rows)if(r.projected)try{r.handle.dispose();}catch(e){errors.push(e);}try{o.kit?.dispose();}catch(e){errors.push(e);}o.root.removeFromParent();o.root.clear();if(errors.length)throw new AggregateError(errors,'Resource owner disposal failed '+id);}
 let nextSync=0;
 function tick(activeIds,environment={}){
  active.clear();for(const id of activeIds)active.add(id);const actor=environment.actorPosition,now=environment.resourceTime??performance.now();
  for(const o of owners.values()){o.root.visible=active.has(o.id);for(const r of o.rows)if(r.spec.indoor){const near=actor&&Math.hypot(actor[0]-r.spec.worldPosition[0],actor[2]-r.spec.worldPosition[2])<22;
    const floorOK=o.site?.group.floorStats?Math.abs((o.site.worldToLocal(actor??[0,0,0]))[1]-r.spec.position[1])<2.7:true;
    r.viewVisible=!!near&&floorOK&&o.site?.group.interior!==false;visibility(r);}}
  if(now<nextSync)return;nextSync=now+350;
  syncInventory(); // Only changed counts trigger native geometry updates.
  if(!actor)return;
  let refresh=null;for(const o of owners.values())if(active.has(o.id))for(const r of o.rows){const d=Math.hypot(actor[0]-r.spec.worldPosition[0],actor[2]-r.spec.worldPosition[2]),lod=r.lod===1?(d>25?2:1):(d<18?1:2);if(lod!==r.lod&&(!refresh||d<refresh.d))refresh={r,lod,d};}
  if(refresh){const {r,lod}=refresh,v=r.handle.command({type:'setLOD',value:lod});if(v.ok){r.lod=lod;anchor(r);visibility(r);}}
 }
 function stats(){
  const a=[...owners.values()].filter(o=>active.has(o.id)),rows=a.flatMap(o=>o.rows),resources=a.reduce((n,o)=>{const r=o.kit.resources();for(const k of Object.keys(r))n[k]=(n[k]??0)+r[k];return n;},{});
  return {owners:a.length,nodes:rows.length,naturalProjections:rows.filter(r=>r.projected).length,ledgers:[...ledgers.values()].filter(activeLedger).length,logicalPieces:rows.reduce((n,r)=>n+r.current,0),calls:a.reduce((n,o)=>n+countMesh(o.root).calls,0),triangles:a.reduce((n,o)=>n+countMesh(o.root).triangles,0),resources,rows:rows.map(r=>({id:r.spec.id,ledger:r.ledger?.id??null,asset:r.spec.asset,...(r.projected?{visualAsset:r.handle.visualAsset}:{}),item:r.spec.item,quantity:r.current,position:r.spec.worldPosition,approach:r.spec.worldApproach,lod:r.lod}))};
 }
 return {mount,remove,tick,bindState,syncInventory,canSearch,nearbyLoot,transact,owns:id=>ledgers.has(id),canStore:(id,item)=>Object.hasOwn(ledgers.get(id)?.initial??{},item),stats,records:id=>owners.get(id)?.rows??[],close(){if(closed)return;closed=true;for(const id of [...owners.keys()])remove(id);active.clear();}};
}
