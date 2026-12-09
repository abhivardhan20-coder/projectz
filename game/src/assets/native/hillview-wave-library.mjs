import * as T from '../../vendor/three.mjs';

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
export function createWaveLibrary(){
 const pools=new Map(),pending=new Map(),instances=new Set();let closed=false;
 function getPool(key,create){if(!pools.has(key))pools.set(key,create());return pools.get(key);}
 function moduleFor(key){if(!pending.has(key))pending.set(key,loadPack(key));return pending.get(key);}
 async function create(key,id,opts={}){
  if(closed)throw Error('Wave library closed');
  const m=await moduleFor(key);
  if(closed)throw Error('Wave library closed');
  const {lod=2,...settings}=opts, level=Math.max(0,Math.min(2,lod));
  if(!m.models.some(x=>x.id===id))throw Error('Unknown model '+key+':'+id);
  let h,tick,blocks=[];
  if(key==='grassland'){
   const lib=getPool(key,()=>new m.Runtime.BotanicalLibrary(T,{atlasTile:64})), mesh=lib.createAsset(id,{...settings,lod:level});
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
   if(key==='conifer-r02'){
    const g=m.models.find(x=>x.id===id);blocks=[{base:[0,0,0],radius:g.diameter/2,height:Math.min(g.height,2.2)}];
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
   const skin=m.createSkinnedAsset(T,m.generateGarment(id,{...settings,lod:level}),rig,pool);
   h={group:rig.group,dispose(){skin.dispose();rig.skeleton.dispose();rig.group.clear();}};
  }
  const group=h.group??h.root;if(!group?.isObject3D){h.dispose?.();throw Error('No native Three.js root: '+key+':'+id);}
  group.userData.hillviewAsset={key,id};
  let live=true;const result={group,handle:h,blocks,
   update(dt){if(live){tick?.(dt);if(key!=='grassland')h.update?.(dt);}},
   dispose(){if(!live)return;live=false;instances.delete(result);group.removeFromParent();h.dispose?.();}};
  instances.add(result);return result;
 }
 return {create,async close(){if(closed)return;closed=true;await Promise.allSettled([...pending.values()]);for(const h of [...instances])h.dispose();for(const p of pools.values())p.dispose?.();pools.clear();pending.clear();}};
}
