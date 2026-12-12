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
  const lib=new m.Runtime.BotanicalLibrary(T,{atlasTile:64,atlasCanvas,...(field?{field,fieldTexture:grassTrail.texture}:{})});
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
   const lib=grassPool(m),mesh=lib.createAsset(id,{...settings,lod});
   h={group:mesh,dispose(){mesh.removeFromParent();}};tick=(dt)=>lib.update(dt);
  }else if(key==='woodland-r03'){
   h=m.createBlueprintWoodlandTree(T,{id,...settings,lod});blocks=h.collider?[{...h.collider,base:[0,0,0]}]:[];
  }else if(key==='bamboo-r01'){
   h=m.createBambooAsset(T,{id,...settings,lod});blocks=h.colliders.filter(c=>!c.fallen&&!c.inspectionOnly);
  }else if(key.startsWith('climbing')){
   h=m.createClimbingAsset(T,{id,...settings,lod});
  }else if(key==='conifer-r02'&&primary&&primary.species==='pine'&&primary.family!=='C6'&&settings.presentation==='pine-v1'){
   const {createPinePresentationPool}=await import('../environment/vegetation/conifer-r02/pine-v1-hosted.mjs');
   if(closed)throw Error('Wave library closed');
   const pool=getPool('pine-v1-hosted',()=>createPinePresentationPool(T));h=pool.create(id,level,settings);
   blocks=[{base:[0,0,0],radius:primary.diameter/2,height:Math.min(primary.height,2.2)}];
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
  if(!Array.isArray(points)||!points.every(p=>[p.x,p.y,p.z,p.yaw,p.size,p.tint].every(Number.isFinite)&&p.size>0))throw Error('Invalid grass points');
  const lib=grassPool(m),dummy=new T.Object3D(),color=new T.Color();
  const mesh=new T.InstancedMesh(lib.geometry(id,{lod:2}),lib.materials[1],points.length);
  mesh.name='Streamed meadow '+id;mesh.customDepthMaterial=lib.depthMaterials[1];mesh.receiveShadow=true;mesh.userData.hillviewAsset={key:'grassland',id};
  let largest=1,lod=2;
  for(let i=0;i<points.length;i++){
   const p=points[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.scale.set(p.size,p.zone==='forest'?Math.min(p.size,1.49):p.size,p.size);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);color.setRGB(p.tint,p.tint,p.tint);mesh.setColorAt(i,color);largest=Math.max(largest,p.size);
  }
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  function bounds(){const count=mesh.count;mesh.count=points.length;mesh.computeBoundingSphere();mesh.computeBoundingBox();
   const h=mesh.geometry.attributes.grassHeight.array[0]??0,f=m.Botany.getVariant(id).flexibility;
   const pad=Math.max(1.7,h*(3.1*f*f+largest));mesh.boundingSphere.radius+=pad;mesh.boundingBox.expandByScalar(pad);mesh.count=count;}
  bounds();
  let live=true;const result={group:mesh,count:points.length,setLOD(next){if(!live||next===lod)return;if(![0,1,2,3].includes(next))throw Error('Invalid grass LOD');
   const g=lib.geometry(id,{lod:next});mesh.geometry=g;mesh.material=lib.materials[+(next>=2)];mesh.customDepthMaterial=lib.depthMaterials[+(next>=2)];lod=next;bounds();},
   get lod(){return lod;},dispose(){if(!live)return;live=false;instances.delete(result);mesh.removeFromParent();mesh.dispose();}};
  instances.add(result);return result;
 }
 async function grassBatches(cell,points){
  if(closed)throw Error('Wave library closed');const m=await moduleFor('grassland');if(closed)throw Error('Wave library closed');
  // At most two authored families per terrain zone per cell. Smooth spatial
  // selection retains clumped species patches, never a mesh per blade.
  const bins=new Map(),recipes=new Map(),{Botany:B,Field:F}=m;
  for(const p of points){const zone=p.zone??'meadow';if(!Object.hasOwn(F.zoneWeights,zone))throw Error('Invalid grass zone');
   let ids=recipes.get(zone);if(!ids){let choices=[...F.zoneWeights[zone]],random=B.rng('hillview:'+cell+':'+zone);ids=[];
    for(let i=0;i<Math.min(2,F.zoneWeights[zone].length);i++){let t=random()*choices.reduce((n,x)=>n+x[1],0),idx=choices.findIndex(x=>(t-=x[1])<=0);if(idx<0)idx=choices.length-1;const [family]=choices.splice(idx,1)[0],v=B.REGISTRY.filter(x=>x.family===family);ids.push(v[Math.floor(random()*v.length)].id);}
    recipes.set(zone,ids);}
   const patch=Math.sin(p.x*.51+Math.cos(p.z*.24)*2)+.54*Math.cos(p.z*.57+p.x*.11),id=ids[patch>.1&&ids.length>1?1:0];
   if(!bins.has(id))bins.set(id,[]);bins.get(id).push(p);
  }
  const group=new T.Group(),parts=[];group.name='Hillview grass '+cell;
  let live=true,lod=2;
  const result={group,count:points.length,parts,setView(distance,quality){
   if(!live||!Number.isFinite(distance))return;
   const q=Object.hasOwn(F.QUALITY,quality)?quality:'medium',preset=F.QUALITY[q],max=q==='low'?25:q==='high'?62:q==='ultra'?78:48;
   const next=F.chooseLOD(distance,preset.lod.map(n=>n*max/preset.lod[3]),lod,2);
   lod=next;group.visible=next<4;if(next>=4)return;
   const detail=Math.max(next,q==='low'?2:q==='medium'?1:0);
   for(const p of parts)p.setLOD(detail);
   const full=parts.reduce((n,p)=>n+p.count*p.group.geometry.index.count/3,0);
   const budget=detail===0?(q==='ultra'?24000:12000):detail===1?16000:Infinity;
   const ratio=Math.min(1,budget/Math.max(1,full))*(q==='low'?(cell.startsWith('0:')&&distance<16?.86:.68):1)*[1,.88,.62,.35][detail];
   for(const p of parts){p.group.count=Math.floor(p.count*ratio);p.group.visible=p.group.count>0;p.group.castShadow=q==='ultra'&&detail===0&&distance<8&&!p.group.name.includes('G1-');}
  },dispose(){if(!live)return;live=false;instances.delete(result);for(const p of parts)p.dispose();group.removeFromParent();group.clear();}};
  try{for(const [id,rows] of bins){const h=await grassBatch(id,rows);parts.push(h);group.add(h.group);}if(closed)throw Error('Wave library closed');instances.add(result);return result;}
  catch(error){result.dispose();throw error;}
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
 return {create,restoreClimbing,grassBatch,grassBatches,groundClutterBatch,prepareGroundResourceProjection,hostedClimbing,setGroundClutterMoisture,advanceGrass,close(){if(closeJob)return closeJob;closed=true;closeJob=(async()=>{await Promise.allSettled([...pending.values()]);const errors=[];for(const h of [...instances])try{h.dispose();}catch(error){errors.push(error);}for(const p of pools.values())try{p.dispose?.();}catch(error){errors.push(error);}pools.clear();pending.clear();if(errors.length)throw new AggregateError(errors,'Wave library cleanup failed');})();return closeJob;}};
}
