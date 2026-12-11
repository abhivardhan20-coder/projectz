import * as T from '../../vendor/three.mjs';
import {restoreClimbingArchive} from './climbing-revisions.mjs';

// One shared engine. Donors are importable on demand, never at game bootstrap.
const load={
 'grassland':()=>import('../environment/vegetation/grassland/index.mjs'),
 'woodland-r03':()=>import('../environment/vegetation/woodland-r03/index.mjs'),
 'conifer-r02':()=>import('../environment/vegetation/conifer-r02/index.mjs'),
 'bamboo-r01':()=>import('../environment/vegetation/bamboo-r01/index.mjs'),
 'climbing-r01':()=>import('../environment/vegetation/climbing-r01/index.mjs'),
 'climbing-r02':()=>import('../environment/vegetation/climbing-r02/index.mjs'),
 'shrubs-r02':()=>import('../environment/vegetation/shrubs-r02/index.mjs'),
 'ground-clutter':()=>import('../environment/natural-clutter/ground-clutter/index.mjs'),
 'bedroom-lab':()=>import('../interiors/bedroom/bedroom-lab/index.mjs'),
 'bedroom-realistic-r02':()=>import('../interiors/bedroom/bedroom-realistic-r02/index.mjs'),
 'bedroom-foundry-r02':()=>import('../interiors/bedroom/bedroom-foundry-r02/index.mjs'),
 'office-r01':()=>import('../interiors/office/office-r01/index.mjs'),
 'clothing-r01':()=>import('../characters/clothing/clothing-r01/index.mjs')
};
export const packKeys=Object.freeze(Object.keys(load));
export function loadPack(key){if(!Object.hasOwn(load,key))throw Error('Unknown Hillview pack '+key);return load[key]();}
export function createWaveLibrary({grassTrail=null,loadModule=loadPack}={}){
 const pools=new Map(),pending=new Map(),instances=new Set();let closed=false,closeJob=null;
 function getPool(key,create){if(!pools.has(key))pools.set(key,create());return pools.get(key);}
 function grassPool(m){return getPool('grassland',()=>{
  const field=grassTrail&&{size:grassTrail.size,data:grassTrail.data,extent:grassTrail.extent,origin:[0,0],clear(){},tick(){}};
  const atlasCanvas=m.Runtime.buildRuntimeGrassAtlas?.();
  const lib=new m.Runtime.BotanicalLibrary(T,{atlasTile:64,atlasCanvas,...(field?{field}:{})});
  if(field)lib.uniforms.vegField.value=grassTrail.texture;
  return lib;
 });}
 function moduleFor(key){if(!pending.has(key)){const job=Promise.resolve().then(()=>key==='ground-clutter:chunk'?import('../environment/natural-clutter/ground-clutter/chunk.mjs'):key==='climbing-r02:hosted'?import('../environment/vegetation/climbing-r02/hosted.mjs'):loadModule(key));pending.set(key,job);job.catch(()=>{if(pending.get(key)===job)pending.delete(key);});}return pending.get(key);}
 async function create(key,id,opts={}){
  if(closed)throw Error('Wave library closed');
  const m=await moduleFor(key);
  if(closed)throw Error('Wave library closed');
  const {lod=2,...settings}=opts, level=Math.max(0,Math.min(key==='ground-clutter'||key==='climbing-r02'||key==='conifer-r02'?3:2,lod));
  const primary=m.models.find(x=>x.id===id),support=key==='conifer-r02'&&m.Geometry.SUPPORT.some(x=>x.id===id);
  if(!primary&&!support)throw Error('Unknown model '+key+':'+id);
  let h,tick,blocks=[];
  if(key==='grassland'){
   const lib=grassPool(m),mesh=lib.createAsset(id,{...settings,lod:level});
   h={group:mesh,dispose(){mesh.removeFromParent();}};tick=(dt)=>lib.update(dt);
  }else if(key==='woodland-r03'){
   h=m.createBlueprintWoodlandTree(T,{id,...settings,lod});blocks=h.collider?[{...h.collider,base:[0,0,0]}]:[];
  }else if(key==='bamboo-r01'){
   h=m.createBambooAsset(T,{id,...settings,lod});blocks=h.colliders.filter(c=>!c.fallen);
  }else if(key.startsWith('climbing')){
   h=m.createClimbingAsset(T,{id,...settings,lod});
  }else if(key==='conifer-r02'||key==='shrubs-r02'||key==='ground-clutter'){
   const C=m.Runtime.ConiferLibrary??m.Runtime.PlantLibrary??m.Runtime.ClutterLibrary;
   const lib=getPool(key,()=>new C(T));h=lib.create(id,level,settings);
   // Support modules and catalog-only fallen trunks must not acquire an
   // upright trunk collider. No world loot or collision is implied by inspection.
   if(key==='conifer-r02'&&primary&&primary.family!=='C6'&&!h.graph?.fallen){
    blocks=[{base:[0,0,0],radius:primary.diameter/2,height:Math.min(primary.height,2.2)}];
   }
  }else if(key==='bedroom-foundry-r02'){
   const pool=getPool(key,()=>m.Materials.createMaterialLibrary(T));
   h=m.Furniture.createFurniture(T,id,{...settings,lod:level,materials:pool});
  }else if(key.startsWith('bedroom-')){
   const pool=getPool(key,()=>m.createBedroomLibrary(T));
   h=pool.create(id,{...settings,lod:level});
  }else if(key==='office-r01'){
   const pool=getPool(key,()=>m.OfficeMaterials.createOfficeMaterials(T));
   h=m.Office.createOfficeAsset(T,id,{...settings,lod:level,materials:pool});
  }else{
   // Inspection rig only. Never bind garments to an unverified live character.
   const pool=getPool(key,()=>m.createMaterialPool(T)),rig=m.createRig(T);
   let skin;try{skin=m.createSkinnedAsset(T,m.generateGarment(id,{...settings,lod:level}),rig,pool);}
   catch(e){rig.skeleton.dispose();rig.group.clear();throw e;}
   // Keep the existing single-garment options, including custom belt/fit offsets.
   h={group:rig.group,rig,dispose(){try{skin.dispose();}finally{try{rig.skeleton.dispose();}finally{rig.group.clear();}}}};
  }
  const group=h.group??h.root;if(!group?.isObject3D){h.dispose?.();throw Error('No native Three.js root: '+key+':'+id);}
  group.userData.hillviewAsset={key,id};
  let live=true;const result={group,handle:h,blocks,
   update(dt){if(live){tick?.(dt);if(key!=='grassland')h.update?.(dt);}},
   dispose(){if(!live)return;live=false;instances.delete(result);group.removeFromParent();h.dispose?.();}};
  instances.add(result);return result;
 }
 // Explicit archive loading is separate from default R02 hosted placement.
 async function restoreClimbing(input,{lod=2,season='summer'}={}){
  if(closed)throw Error('Wave library closed');
  if(!Number.isInteger(lod)||lod<0||lod>3||!['spring','summer','autumn','winter'].includes(season))throw Error('Invalid climbing archive presentation');
  const {archive,pack,graph}=await restoreClimbingArchive(input,moduleFor);
  if(closed)throw Error('Wave library closed');
  const h=await create(pack,archive.source.variantId,{lod,season,structure:graph});
  h.archive=archive;h.group.userData.climbingArchive={registryId:archive.registryId,stateId:archive.stateId,version:archive.source.version};
  return h;
 }
 async function grassBatch(id,points){
  if(closed)throw Error('Wave library closed');
  const m=await moduleFor('grassland');if(closed)throw Error('Wave library closed');
  const lib=grassPool(m),dummy=new T.Object3D(),color=new T.Color();
  const mesh=new T.InstancedMesh(lib.geometry(id,{lod:2}),lib.materials[1],points.length);
  mesh.name='Streamed meadow '+id;mesh.customDepthMaterial=lib.depthMaterials[1];mesh.receiveShadow=true;
  for(let i=0;i<points.length;i++){
   const p=points[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.scale.setScalar(p.size);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);color.setRGB(p.tint,p.tint,p.tint);mesh.setColorAt(i,color);
  }
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1.7;
  let live=true;const result={group:mesh,dispose(){if(!live)return;live=false;instances.delete(result);mesh.removeFromParent();mesh.dispose();}};
  instances.add(result);return result;
 }
 async function groundClutterBatch(rows,opts={}){
  if(closed)throw Error('Wave library closed');
  const m=await moduleFor('ground-clutter'),{createGroundClutterChunk}=await moduleFor('ground-clutter:chunk');
  if(closed)throw Error('Wave library closed');
  const pool=getPool('ground-clutter',()=>new m.Runtime.ClutterLibrary(T)),handle=createGroundClutterChunk(T,pool,rows,opts);
  let live=true;const result={group:handle.group,handle,dispose(){if(!live)return;live=false;instances.delete(result);handle.dispose();}};
  instances.add(result);return result;
 }
 async function prepareGroundResourceProjection(){
  if(closed)throw Error('Wave library closed');const m=await moduleFor('ground-clutter'),{fitGroundResource}=await moduleFor('ground-clutter:chunk');if(closed)throw Error('Wave library closed');const pool=getPool('ground-clutter',()=>new m.Runtime.ClutterLibrary(T));return (spec,bounds)=>fitGroundResource(T,pool,m.models,m.Geometry,spec,bounds);
 }
 async function hostedClimbing(){
  if(closed)throw Error('Wave library closed');const m=await moduleFor('climbing-r02:hosted');if(closed)throw Error('Wave library closed');
  return getPool('climbing-r02:hosted',()=>m.createHostedClimbingPool(T));
 }
 function setGroundClutterMoisture(value){if(Number.isFinite(value))pools.get('ground-clutter')?.setMoisture(Math.max(0,Math.min(1,value)));}
 function advanceGrass(time,wind,angle,gust){
  const lib=pools.get('grassland');if(!lib)return;
  lib.uniforms.vegTime.value=time;
  lib.setWind(wind,angle,gust);
 }
 return {create,restoreClimbing,grassBatch,groundClutterBatch,prepareGroundResourceProjection,hostedClimbing,setGroundClutterMoisture,advanceGrass,close(){if(closeJob)return closeJob;closed=true;closeJob=(async()=>{await Promise.allSettled([...pending.values()]);const errors=[];for(const h of [...instances])try{h.dispose();}catch(error){errors.push(error);}for(const p of pools.values())try{p.dispose?.();}catch(error){errors.push(error);}pools.clear();pending.clear();if(errors.length)throw new AggregateError(errors,'Wave library cleanup failed');})();return closeJob;}};
}
