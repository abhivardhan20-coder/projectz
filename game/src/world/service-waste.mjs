/* HVR14 R05 service-world adapter. Host save and inventory are authoritative.
 * One library per world; original static geometry and each lid are packed
 * separately, keeping the donor hinges and semantic anchors intact. */
import * as T from '../vendor/three.mjs';
import {createUrbanDumpsterLibrary} from '../assets/infrastructure/dumpster.mjs';
import {registerContainer} from '../gameplay/survival-state.mjs';
import {compact} from './town-dressing.mjs';
import {WASTE_IDS,serviceWastePlan} from './waste-layout.mjs';
const ids=new Set(Object.values(WASTE_IDS)),V=T.Vector3,Q=T.Quaternion;
const leftKey='leftLidOpenness',rightKey='rightLidOpenness';
const lidNames=['lidLeftPivot','lidRightPivot'];
const copyState=h=>({left:h.state[leftKey],right:h.state[rightKey]});
const finite01=v=>Number.isFinite(v)&&v>=0&&v<=1;
export function validateWasteState(saved){
 if(!saved||typeof saved!=='object'||Array.isArray(saved))throw Error('Invalid waste state');
 for(const [id,v] of Object.entries(saved))if(!ids.has(id)||!v||!finite01(v.left)||!finite01(v.right))throw Error('Invalid waste lid state '+id);
 return saved;
}
function oldWorkshopTarget(state){
 const old=state.world.sites?.E01?.state?.parts?.find(p=>p.key==='waste')?.state?.states?.find(s=>s.id==='DUMPSTER_01');
 const n=old?.target??old?.progress;return finite01(n)?n:0;
}
// Merge exact native vertex attributes in a parent-local frame. Only visible
// static meshes participate; the source nodes remain behind a hidden wrapper
// because its animation sync retains references to them.
function packNodes(parent,nodes){
 parent.updateWorldMatrix(true,true);const temp=new T.Group(),inverse=parent.matrixWorld.clone().invert();
 for(const node of nodes)node.traverseVisible(o=>{if(!o.isMesh)return;const m=o.clone(false);m.matrix.copy(inverse).multiply(o.matrixWorld);m.matrixAutoUpdate=false;temp.add(m);});
 const packed=compact(temp);temp.clear();if(!packed)return null;
 const hidden=new T.Group();hidden.name='R05 packed source nodes';parent.add(hidden);hidden.visible=false;
 for(const node of nodes)hidden.add(node);
 packed.root.name='R05 native material batches';parent.add(packed.root);packed.root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 return ()=>{packed.root.removeFromParent();packed.dispose();hidden.removeFromParent();};
}
function pack(h){
 const r=h.root.getObjectByName('visual')?.children[0];if(!r)return [];
 const lids=lidNames.map(n=>r.getObjectByName(n)),releases=[];
 // Contents are fixed cosmetic fill. Batch only the initially visible pieces.
 const fixed=r.children.filter(n=>!lids.includes(n)&&n.name!=='contentsRoot');
 const body=packNodes(r,fixed);if(body)releases.push(body);
 for(const lid of [...lids,r.getObjectByName('contentsRoot')])if(lid){const p=packNodes(lid,[...lid.children]);if(p)releases.push(p);}
 return releases;
}
const box=(center,size,quaternion=[0,0,0,1])=>({center,size,quaternion});
function transformed(root,b){
 const q=new Q(...(b.quaternion??[0,0,0,1])).premultiply(root.getWorldQuaternion(new Q())),center=root.localToWorld(new V(...b.center));
 return new T.Box3().setFromCenterAndSize(new V(),new V(...(b.size??b.halfSize.map(v=>2*v)))).applyMatrix4(new T.Matrix4().compose(center,q,new V(1,1,1)));
}
function intersects(b,p,r,h){
 return p[1]+.025<b.max.y&&p[1]+h>b.min.y&&p[0]+r>b.min.x&&p[0]-r<b.max.x&&p[2]+r>b.min.z&&p[2]-r<b.max.z;
}
const range=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function createServiceWaste({parent,createEnclosure,onError=()=>{}}={}){
 const root=new T.Group();root.name='Hillview service waste R05';parent?.add(root);
 let library,state,closed=false,searchActor=null;const live=new Map();
 const actualOpen=(r,side)=>r.h.root.getObjectByName(lidNames[side])?.rotation.x<-.33;
 function toWorld(r,x,z,y=0){return r.h.root.localToWorld(new V(x,y,z)).toArray();}
 const nearFront=(r,p)=>{const a=r.h.root.worldToLocal(new V(...p));return a.z>.56&&a.z<2.05&&Math.abs(a.x)<1.13&&Math.abs(a.y)<.65;};
 const searchAllowed=(r,p)=>!!(state&&p&&r.visible&&nearFront(r,p)&&(actualOpen(r,0)||actualOpen(r,1))&&Object.hasOwn(state.world.containers,r.plan.id));
 function bindState(s){
  state=s;s.world.waste??={};validateWasteState(s.world.waste);
  for(const id of ids)if(!Object.hasOwn(s.world.waste,id)){const n=id===WASTE_IDS.E01?oldWorkshopTarget(s):0;s.world.waste[id]={left:n,right:n};}
 }
 function kit(){return library??=createUrbanDumpsterLibrary({THREE:T,inventoryAdapter:{requestExistingAction(action,{instanceId}){const r=live.get(instanceId);return action==='searchContainer'&&r&&searchAllowed(r,searchActor)?{ok:true,containerId:r.plan.id}:{ok:false,reason:'Host access unavailable'};}}});}
 function registerSite(site){
  const p=serviceWastePlan(site);if(!p)return;if(live.has(p.id))throw Error('Duplicate waste owner '+p.id);
  let enclosure=null,h=null,releases=[];
  try{
   if(p.enclosure){
    if(!createEnclosure)throw Error('Missing native waste enclosure factory');
    enclosure=createEnclosure(p.id);enclosure.position.fromArray(p.enclosure.position);enclosure.rotation.y=p.enclosure.yaw;root.add(enclosure);enclosure.updateMatrixWorld(true);
    const anchor=enclosure.getMetadata().anchors.R05_WASTE_BODY;if(!anchor)throw Error('B enclosure missing body socket');p.position=enclosure.localToWorld(new V(...anchor.localPosition)).toArray();
    p.approach=[p.position[0],p.position[1],p.position[2]+1.12];
   }
   const lids=state?.world.waste[p.id]??{left:0,right:0};
   h=kit().create(p.assetId,{instanceId:p.id,seed:p.seed,condition:p.condition,fillFraction:p.fillFraction,lod:1,leftLidOpenness:lids.left,rightLidOpenness:lids.right,movable:false,casterBrakesEnabled:true,drainPlug:true});
   h.root.position.fromArray(p.position);h.root.rotation.y=p.yaw;root.add(h.root);h.root.updateMatrixWorld(true);
   releases=pack(h);const r={plan:p,h,enclosure,releases,visible:site.group.visible!==false,site,animating:false};
   r.staticBoxes=[bodyBox(r),...fenceBoxes(r)];live.set(p.id,r);setVisible(site.id,r.visible);
   if(state)registerContainer(state,p.id,p.loot);
  }catch(e){for(const release of releases)release();h?.dispose();enclosure?.dispose();throw e;}
 }
 function setVisible(siteId,visible){const r=live.get(WASTE_IDS[siteId]);if(!r)return;r.visible=!!visible;r.h.root.visible=r.visible;if(r.enclosure)r.enclosure.visible=r.visible;}
 function removeSite(siteId){const id=WASTE_IDS[siteId],r=live.get(id);if(!r)return;live.delete(id);for(const release of r.releases)release();r.h.dispose();r.enclosure?.dispose();}
 function lidBoxes(r){if(r.collisionRevision!==r.h.revision){r.lidBoxes=r.h.getCollisionDescriptors().filter(b=>b.id.startsWith('lid_')).map(b=>transformed(r.h.root,b));r.collisionRevision=r.h.revision;}return r.lidBoxes;}
 function bodyBox(r){return transformed(r.h.root,box([0,.63,0],[2.03,1.26,.93]));}
 function fenceBoxes(r){return r.enclosure?(r.enclosure.getMetadata().collisionShapes??[]).filter(b=>!b.walkable&&b.blocksMovement!==false&&!b.id.startsWith('floor_')).map(b=>transformed(r.enclosure,b)):[];}
 function obstructs(p,{radius=.23,height=1.68,from=null}={}){
  for(const r of live.values()){if(!r.visible||Math.hypot(p[0]-r.plan.position[0],p[2]-r.plan.position[2])>4.5)continue;
   for(const b of [...r.staticBoxes,...lidBoxes(r)])if(intersects(b,p,radius,height)&&(!from||!intersects(b,from,radius,height)||range(p,b.getCenter(new V()).toArray())<=range(from,b.getCenter(new V()).toArray())))return true;
  }return false;
 }
 function groundAt(x,z){for(const r of live.values()){if(!r.visible||!r.enclosure)continue;const p=r.enclosure.worldToLocal(new V(x,r.enclosure.position.y,z));if(Math.abs(p.x)<=1.8&&Math.abs(p.z)<=1.7)return r.enclosure.position.y+.15;}return null;}
 function nearest(p){
  let best=null;for(const r of live.values()){if(!state||!r.visible||!nearFront(r,p))continue;
   for(let side=0;side<2;side++){const open=r.h.state[side?rightKey:leftKey]>.5,q=toWorld(r,side?.45:-.45,1.12),distance=range(p,q);if(distance>1.2||best&&distance>=best.distance)continue;
    const name=side?'Right':'Left';best={id:r.plan.id+':'+name,site:r.plan.siteId,kind:'equipment',waste:true,distance,open,prompt:'E · '+(open?'Close ':'Open ')+name.toLowerCase()+' dumpster lid',toggle:()=>toggle(r.plan.id,side,p)};
   }
  }return best;
 }
 function toggle(id,side,p){
  const r=live.get(id);if(!state||!r||!r.visible||!nearFront(r,p)||![0,1].includes(side))return false;
  const key=side?rightKey:leftKey,name=side?'Right':'Left',open=r.h.state[key]>.5;
  // Front-access strip stays outside the complete hinge sweep. Do not enable
  // remote manipulation, moving bodies, or undocumented physics.
  const result=r.h.command({type:(open?'close':'open')+name+'Lid'});if(!result.ok)return false;
  state.world.waste[id]=copyState(r.h);r.animating=true;return true;
 }
 function nearbyLoot(p,best=null){for(const r of live.values())if(searchAllowed(r,p)){const d=range(p,toWorld(r,0,1.12));if(d<1.3&&(!best||d<best.distance))best={id:r.plan.id,distance:d,label:'Dumpster',type:'container'};}return best;}
 function search(id,p){const r=live.get(id);if(!r||!searchAllowed(r,p))return false;searchActor=p;try{return r.h.command({type:'searchContainer'}).ok===true;}finally{searchActor=null;}}
 function setLOD(r,lod){if(r.h.lod===lod)return;for(const release of r.releases)release();r.releases=[];r.h.setLOD(lod);r.h.root.updateMatrixWorld(true);r.releases=pack(r.h);}
 function tick(dt,environment={}){
  const actor=environment.actorPosition??environment.camera?.position?.toArray();if(!actor)return;
  for(const r of live.values()){if(!r.visible)continue;const d=range(actor,r.plan.position),l=r.h.lod;
   const next=environment.quality==='high'&&d<(l===0?10:8)?0:d>(l===2?24:30)?2:1;setLOD(r,next);
   if(!r.animating)continue;
   if(d>8){r.h.snap();r.h.syncVisual();r.animating=false;continue;}
   r.h.update(dt);const settled=lidNames.every((n,i)=>{const a=r.h.root.getObjectByName(n)?.rotation.x,target=r.h.state[i?rightKey:leftKey];return Math.abs(a-(Math.atan(60/836)-target*Math.PI/2))<.003;});
   if(settled)r.animating=false;
  }
 }
 return {root,bindState,registerSite,setVisible,removeSite,obstructs,groundAt,nearest,toggle,nearbyLoot,search,markers:()=>[...live.values()].filter(r=>r.visible).map(r=>({id:r.plan.id,position:r.plan.position,yaw:r.plan.yaw,...copyState(r.h)})),owns:id=>ids.has(id),tick,stats:()=>({mounted:live.size,resources:library?.resources()??null,fixtures:[...live.values()].map(r=>({id:r.plan.id,site:r.plan.siteId,position:r.plan.position,yaw:r.plan.yaw,anchor:r.plan.anchor,lod:r.h.lod,state:copyState(r.h),visible:r.visible,draws:(()=>{let n=0;r.h.root.traverseVisible(o=>{if(o.isMesh)n++;});return n;})()}))}),close(){if(closed)return;closed=true;for(const r of [...live.values()])removeSite(r.plan.siteId);library?.dispose();root.removeFromParent();root.clear();}};
}
