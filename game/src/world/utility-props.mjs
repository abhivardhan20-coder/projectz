/* Native prop provider used only when a streamed utility site requests a real
 * socket. The scene and inventory remain host-owned. */
import * as T from '../vendor/three.mjs';
import {Office,OfficeMaterials} from '../assets/interiors/office/office-r01/index.mjs';
import {createUtilityInfrastructureKit} from '../assets/infrastructure/electrical.mjs';
import {createResourceAssetKit} from '../assets/equipment/resources.mjs';
export function createUtilityPropProvider(){
 let office,electrical,closed=false;const resources=new Map();
 function provide({kind,id,assetId,lod=2,options={}}){
  if(closed)throw Error('Utility prop provider disposed');let h,resourceOwner=null;
  if(kind==='office'){office??=OfficeMaterials.createOfficeMaterials(T);h=Office.createOfficeAsset(T,assetId,{logicalId:id,lod,materials:office,condition:'abandoned',...options});}
  else if(kind==='resource'){const owner=id.split(':')[0];let row=resources.get(owner);if(!row){row={kit:createResourceAssetKit({THREE:T}),refs:0};resources.set(owner,row);}try{h=row.kit.create(assetId,{instanceId:id,lod,...options});row.refs++;resourceOwner=owner;}catch(e){if(!row.refs){row.kit.dispose();resources.delete(owner);}throw e;}}
  else if(kind==='electrical'){electrical??=createUtilityInfrastructureKit(T);h=electrical.create(assetId,{instanceId:id,lod,...options});}
  else return null;const object=h.root??h.group??h;let done=false;
  return {object,handle:h,release(){if(done)return;done=true;object.removeFromParent();(h.release??h.dispose)?.call(h);if(resourceOwner){const row=resources.get(resourceOwner);if(row&&!--row.refs){row.kit.dispose();resources.delete(resourceOwner);}}},setPower:v=>{h.setPowerAvailable?.(!!v);if(kind==='office')h.setPower?.(v?'on':'unpowered');}};
 }
 return {provide,dispose(){if(closed)return;closed=true;office?.dispose();for(const row of resources.values())row.kit.dispose();resources.clear();electrical?.dispose();}};
}
// Never scale a prop to hide a dimensional mismatch. Root bounds are measured
// in the host socket frame after orientation. Floors and shelf tops use real Y.
export function fitUtilityProp(h,socket,yaw=0){
 if(!h?.object?.isObject3D)return null;const o=h.object;
 o.rotation.y=yaw;o.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(o,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 if(!s.toArray().every(v=>Number.isFinite(v)&&v>0)||s.x>socket.width+.005||s.z>socket.depth+.005||(socket.height!==undefined&&s.y>socket.height+.005)){console.warn('Utility socket mismatch',o.name,s.toArray(),[socket.width,socket.height,socket.depth]);return null;}
 c.y=b.min.y;o.position.add(new T.Vector3(...socket.localPosition).sub(c));o.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(o,true);return {center:box.getCenter(new T.Vector3()).toArray(),size:box.getSize(new T.Vector3()).toArray()};
}
