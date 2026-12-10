/* Offline technical reference generator. Not imported by the browser host. */
import * as T from '../../game/src/vendor/three.mjs';
import {scale,size,chunkSize,districts,sites,roads,roadNodes,roadSection,logicalToWorld,worldToLogical,validateLayout,physicalRoadBounds,cellsFor,ownerOf} from '../../game/src/world/layout.mjs';
import {heightAt,shorelineAt,WORLD_METRES,CELL_METRES} from '../../game/src/world/civil-mesh.mjs';
import {terrainRegions,TERRAIN_BLUEPRINT} from '../../game/src/world/terrain-regions.mjs';
import {B_EXTERIOR} from '../../game/src/world/district-b-exterior.mjs';
import {HILLVIEW_WATER_BODIES} from '../../game/src/systems/water/water-system.mjs';
import {makeSiteLibrary} from '../../game/src/world/native-sites.mjs';
import {createExtensionSite} from '../../game/src/world/district-extensions.mjs';
import {collisionShape} from '../../game/src/player/navigation.mjs';
import {createWaveLibrary} from '../../game/src/assets/native/hillview-wave-library.mjs';
import {makeInfectedModel} from '../../game/src/world/infected-view.mjs';
import {createMaterialPool} from '../../game/src/assets/characters/clothing/clothing-r01/index.mjs';
import {createUrbanDumpster} from '../../game/src/assets/infrastructure/dumpster.mjs';
import {createStreetFurnitureKit} from '../../game/src/assets/infrastructure/street.mjs';
import {createNativeTemplate} from '../../game/src/assets/native/native-asset.mjs';
import {installCanvasDouble} from '../../tests/fixtures/canvas-double.mjs';
import {readFile} from 'node:fs/promises';
export const sourceRoot=new URL('../../',import.meta.url);
const metres=arr=>arr.map(n=>n*scale), round=(n,d=3)=>typeof n==='number'&&Number.isFinite(n)?(Math.round(n*10**d)/10**d||0):n;
const ints=(n,step=1)=>Array.from({length:Math.floor(n/step)+1},(_,i)=>i*step);
const xyz=v=>v?.map(n=>round(n));
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o&&o[k]!==undefined).map(k=>[k,o[k]]));
export const xyOrder='bounds [minX,minZ,maxX,maxZ]; positions [X,Y,Z]';
export function collectWorld(){
 const layout=validateLayout();if(!layout.ok)throw Error(layout.errors.join('; '));
 const zSteps=ints(WORLD_METRES,6),xSteps=ints(WORLD_METRES,30),heightSteps=ints(WORLD_METRES,30);
 const nodeData=Object.entries(roadNodes).map(([id,[x,z]])=>({id,logical:[x,z],world:xyz(logicalToWorld(x,z,heightAt(x*scale,z*scale)))}));
 return {schema:1,threeRevision:T.REVISION,referenceStatus:'Runtime-derived technical reference; no new blueprint or visual lock approved',
  blueprintSource:pick(TERRAIN_BLUEPRINT,['revision','image','imageSHA256','raster','mapFrame','status','printedRoadBands']),
  coordinateSystem:{origin:'NW',axes:['east','up','south'],logicalSize:[size,size],physicalSizeM:[WORLD_METRES,WORLD_METRES],metresPerLogicalUnit:scale,chunkLogical:chunkSize,chunkM:CELL_METRES,boundsOrder:xyOrder},
  districts:districts.map(d=>({id:d.id,label:d.name,boundsLogical:d.bounds,boundsM:metres(d.bounds)})),
  parcels:sites.map(s=>({id:s.id,district:s.district,family:s.family,variant:s.variant,storeys:s.storeys,entryDirection:s.entry,quarterTurns:s.quarterTurns,centerLogical:s.center,centerM:metres(s.center),boundsLogical:s.bounds,boundsM:metres(s.bounds),ownerChunk:ownerOf(s.id),overlappingChunks:cellsFor(s.bounds)})),
  roadSectionM:roadSection,roadNodes:nodeData,roads:roads.map(r=>({id:r.id,from:r.a,to:r.b,boundsM:xyz(physicalRoadBounds(r)),lengthM:round(Math.hypot((r.to[0]-r.from[0])*scale,(r.to[1]-r.from[1])*scale)),axis:r.from[0]===r.to[0]?'Z':'X'})),
  terrainRegions:terrainRegions.map(r=>({id:r.id,type:r.type,interpretation:r.kind,boundsM:xyz(r.bounds),rasterBounds:r.pixels})),
  apartmentExterior:pick(B_EXTERIOR,['id','court','entryPath','center','parking','segments','ringRadius']),
  shorelineM:zSteps.map(z=>[round(shorelineAt(z)),z]),waterBodies:HILLVIEW_WATER_BODIES,
  elevationSamplesM:{order:'rows at each Z; columns at each X',x:xSteps,z:heightSteps,rows:heightSteps.map(z=>xSteps.map(x=>round(heightAt(x,z))))},
  circulation:'Road graph and floor-plan references are baseline topology only; not an end-to-end walk-through.'};
}

function normalizedBounds(a){return a?.length===4&&a.every(Number.isFinite)?xyz([a[0],a[2],a[1],a[3]]):null;}
function surfaces(nav){return (nav.surfaces??[]).map((s,i)=>{
  const bounds=s.polygon?.length?xyz([Math.min(...s.polygon.map(v=>v[0])),Math.min(...s.polygon.map(v=>v[2])),Math.max(...s.polygon.map(v=>v[0])),Math.max(...s.polygon.map(v=>v[2]))]):xyz([s.x0,s.z0,s.x1,s.z1]);
  return {id:s.id??`surface-${i}`,kind:s.kind??(s.ramp?'ramp':'walkable'),boundsM:bounds,
   levelM:round(s.y??s.height??s.polygon?.[0]?.[1]),...(s.floor!==undefined&&{floor:s.floor}),...(s.polygon&&{polygon:s.polygon.map(xyz)}),
   ...(s.ramp&&{ramp:s.ramp}),...(s.axis&&{slope:pick(s,['axis','start','end','rise'])})};
 }).filter(s=>s.boundsM.every(Number.isFinite)&&Number.isFinite(s.levelM));}
function collectSite(a,s){
 const g=a.group,h=g.userData.houseModel,m=g.model,u=g.userData.utility,n=a.navigation()??{},localSurfaces=surfaces(n);
 const get=s=>s.id==='C01'?'native clinic extension':s.id==='G01'?'native farm exterior extension':s.family;
 const family=get(s), apartment=s.family==='apartment';
 const rooms=(m?.rooms??n.rooms??[]).filter(r=>r.bounds).map(r=>({
   id:r.id,label:r.name??r.label??r.type??r.id,floor:r.floor??0,
   boundsM:normalizedBounds(r.bounds),...(r.polygon&&{polygon:r.polygon.map(xyz)}),
   ...(r.regions&&{regions:r.regions.map(normalizedBounds)}),...(Array.isArray(r.connections)&&{connections:r.connections.map(c=>pick(c,['room','component']))})
 })).filter(r=>r.boundsM);
 const openings=h?[...h.interactions.values()].filter(c=>/^[DW]/.test(c.type)).map(c=>({id:c.id,kind:c.type[0]==='D'?'door':'window',positionM:xyz(c.pos),type:c.type})):
 m?.components?.filter(c=>['door','window','glazing'].includes(c.kind)).map(c=>({id:c.id,kind:c.kind,positionM:xyz([c.x,c.y,c.z]),...pick(c,['floor','w','h','ry','fromRoom','toRoom'])}))??
 (u?.connectors??[]).map(c=>({id:c.id,kind:c.kind,positionM:xyz(c.localPosition),w:c.width,h:c.height}));
 const levels=apartment?Array.from({length:s.storeys},(_,f)=>localSurfaces.find(q=>q.floor===f&&q.kind==='slab')?.levelM):
   s.family==='house'?Array.from({length:s.storeys},(_,f)=>localSurfaces.find(q=>q.id===`F${f}`)?.levelM):[localSurfaces[0]?.levelM??0];
 if(levels.some(x=>!Number.isFinite(x)))throw Error(a.id+': storey lacks native walkable surface');
 // A structural plan slice. Filter to the factory-authored wall colliders;
 // shelves, counters, blockers, movable doors and helpers remain separate.
 const walls=[];
 for(const c of a.collision()){
  if(c.kind!=='wall'&&!/(wall segment|side wall|wall_|F\d+_(?:FRONT|REAR|BACK|LEFT|RIGHT)|^F\d+:.+Wall|^(?:shell:)?(?:Front|Side|Rear|Left|Right)Wall)/i.test(c.id??''))continue;
  const x=collisionShape(c);if(!x||!x.center.every(Number.isFinite)||!x.half.every(Number.isFinite))continue;
  const floor=c.floor??levels.findIndex(y=>x.center[1]-x.half[1]<=y+.22&&x.center[1]+x.half[1]>y+.8);
  if(floor<0||floor>=s.storeys)continue;
  walls.push([floor,...xyz(x.center),...xyz(x.half.map(v=>2*v)),round(x.yaw)]);
 }
 return {id:a.id,family,configuredStoreys:s.storeys,floorLevelsLocalM:levels,entryDirection:s.entry,
  spatial:{groupOriginM:xyz(g.position.toArray()),yawRadians:round(g.rotation.y,6),entryWorld:a.entry&&{position:xyz(a.entry.position),direction:xyz(a.entry.direction)},worldBoundsM:{min:xyz(a.bounds.min.toArray()),max:xyz(a.bounds.max.toArray())},asMountedSizeM:xyz(a.bounds.getSize(new T.Vector3()).toArray())},
  rooms,openings:openings.filter(x=>x.positionM?.every(Number.isFinite)),surfaceSections:localSurfaces,
  walls:{tuple:['floor','centerX','centerY','centerZ','width','height','depth','yaw'],entries:walls},
  stairs:(n.stairs??[]).map(s=>pick(s,['id','floor','from','to','risers','tread','width','headroom','offsetX','offsetZ'])),
  apartmentUnits:apartment?m.units.map(x=>({id:x.id,floor:x.floor,entry:x.entry,boundsM:normalizedBounds(x.bounds),rooms:x.rooms,areaM2:x.netArea??x.area})):[],
  furnishings:(a.furnishings??[]).map(f=>({id:f.id,asset:f.asset,positionM:xyz(f.localPosition),hasStock:!!Object.keys(f.loot??{}).length})).filter(f=>f.positionM?.every(Number.isFinite)),
  navigationCounts:{nodes:n.nodes?.length??0,edges:n.edges?.length??0,surfaces:localSurfaces.length},
  floorPlanSource:typeof a.coverage==='string'?a.coverage:null};
}
export async function collectFloorPlans(){
 const restore=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),data=[];
 let restoring=restore;
 try{
  for(const s of sites){
   // C01 can provide exact geometry under Node without image decoding. Other
   // factories need the repository's geometry-only canvas double.
   if(s.id==='C01'){restoring();restoring=null;}
   let a;
   try{a=['C01','G01'].includes(s.id)?await createExtensionSite(s.id):lib.instantiate(s.id);data.push(collectSite(a,s));}
   finally{a?.dispose();if(s.id==='C01'&&!restoring)restoring=installCanvasDouble();}
  }
 }finally{lib.dispose();restoring?.();}
 return {schema:1,coordinateSystem:'Y up; floor tiles in factory-local X/Z metres',coordinateData:xyOrder,status:'Baseline floor, collision and opening drawings from native factory descriptors (not certified architectural or accessibility plans)',sites:data};
}

const geometryBounds=(root)=>{root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true);if(b.isEmpty())throw Error('Empty geometry for '+root.name);return xyz(b.getSize(new T.Vector3()).toArray());};
export function validateReferenceDimensions(rows){
 const fails=[];for(const r of rows){
   if(!r.sizeM||r.sizeM.length!==3||!r.sizeM.every(n=>Number.isFinite(n)&&n>0)){fails.push(`${r.id}: invalid dimensions`);continue;}
   if(r.expectedSizeM&&r.sizeM.some((n,j)=>Math.abs(n-r.expectedSizeM[j])>(r.toleranceM??.018)))fails.push(`${r.id}: actual XYZ differs from declared expectations`);
   if(r.heightRangeM&&(r.sizeM[1]<r.heightRangeM[0]||r.sizeM[1]>r.heightRangeM[1]))fails.push(`${r.id}: height outside range`);
 }return fails;
}
export function validateRegistryDimensions(registry){
 const fail=[];const seen=new Set();
 if(registry.units!=='m'&&registry.units!=='metres'&&registry.units!=='meters')fail.push('registry units must be metres');
 for(const a of registry.assets??[]){
  if(seen.has(a.id))fail.push(a.id+': duplicate asset ID');seen.add(a.id);
  const dim=a.dimensions??[],min=a.bounds?.min??[],max=a.bounds?.max??[];
  if(dim.length!==3||min.length!==3||max.length!==3||!dim.every((n,j)=>Number.isFinite(n)&&n>0&&Number.isFinite(min[j])&&Number.isFinite(max[j])&&Math.abs(max[j]-min[j]-n)<.002))fail.push(a.id+': size does not match registry bounds');
 }
 return fail;
}
export async function collectScale(floors){
 const read=async path=>JSON.parse(await readFile(new URL(path,sourceRoot),'utf8'));
 const registry=await read('game/data/public-native-registry.json'),data=[],unverified=['Independent approved human sculpt','Husky','Cow','Bull','Horse','Sedan','SUV','Delivery van'];
 const add=(id,category,sizeM,source,extra={})=>data.push({id,category,sizeM,source,...extra});
 add('Player standing collision','human reference',[.46,1.68,.46],'canOccupy default capsule envelope (no player visual mesh)',{expectedSizeM:[.46,1.68,.46]});
 const pool=createMaterialPool(T),wave=createWaveLibrary(),restore=installCanvasDouble(),street=createStreetFurnitureKit(T);let infected,trash;
 try{
  infected=makeInfectedModel(0,pool);add('Infected baseline','mounted character',geometryBounds(infected.root),'Current skinned infected authoring pose from makeInfectedModel',{heightRangeM:[1.4,2.15]});
  for(const [id,category] of [['CHICKEN_R08_LOD0','wildlife'],['LR_Sofa_3Seat_LOD0','furniture']]){
   const a=registry.assets.find(x=>x.id===id);if(!a)continue;
   const url=new URL('public/assets/native/',sourceRoot);
   const file=JSON.parse(await readFile(new URL(a.manifest,url),'utf8'));
   const bytes=await readFile(new URL(file.geometryBuffer,url));
   const images=(file.images??[]).map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1));
   const temp=createNativeTemplate(file,bytes,{images});const object=temp.instantiate();
   try{add(id,category,geometryBounds(object.root),'Instantiated public converted native template',{expectedSizeM:a.dimensions,toleranceM:.027});}
   finally{object.dispose();temp.dispose();for(const i of images)i.dispose();}
  }
  for(const [label,key,id,category,heightRangeM] of [
   ['Deciduous tree','woodland-r03','T1-02','vegetation',[3,25]],['Shrub','shrubs-r02','SW-05-01','vegetation',[.1,3]],['Grass clump','grassland','G2-02','vegetation',[.04,2]],
   ['Bed','bedroom-foundry-r02','BR-02-01','furniture',[.2,2]],['Office desk','office-r01','DESK-01','furniture',[.3,1.5]]
  ]){
   const h=await wave.create(key,id,{lod:key==='woodland-r03'?3:2});try{add(label,category,geometryBounds(h.group),`${key}:${id}`,{heightRangeM});}finally{h.dispose();}
  }
  for(const id of ['URBAN_Streetlight','URBAN_UtilityPole']){
   const a=street.create(id,{instanceId:'scale-'+id,lod:2});try{add(id,'municipal',geometryBounds(a.root??a.group),'Native standalone factory; not current placement approval');}finally{a.release();}
  }
  trash=createUrbanDumpster({THREE:T,lod:2,instanceId:'scale-dumpster'});add('HVR14 dumpster','waste',geometryBounds(trash.root),'Native standalone factory; not current world placement approval');
  for(const id of ['A01','B01','C01','D01','E01','F01']){const rec=floors.sites.find(s=>s.id===id);add(id,'site bounds',rec.spatial.asMountedSizeM,'Current native site AABB; may include roof attachments and yard elements');}
  const a=floors.sites.find(s=>s.id==='B01'),portal=a.openings.find(o=>o.id==='F00_AP01_ENTRY'),stair=a.stairs[0];
  add('B01 unit entry','clear opening',[round(portal.w),round(portal.h),.04],'Native opening width and height; diagram thickness is schematic');
  add('B01 first stair','circulation',[round(stair.width),round(stair.to-stair.from),round(stair.tread*(stair.risers-1))],'Native stair descriptor; horizontal flight estimate (risers − 1) × tread');
 }finally{trash?.dispose();street.dispose();infected?.dispose();pool.dispose();await wave.close();restore();}
 const errs=[...validateReferenceDimensions(data),...validateRegistryDimensions(registry)];
 if(errs.length)throw Error(errs.join('\n'));
 return {schema:1,threeRevision:T.REVISION,units:'metres',axes:'XYZ size; X/Z orientation is asset-local except site bounds',registryAssetCount:registry.assets.length,validation:'Native bounds of measured sample and consistency of public registry envelopes. Not a whole-catalog calibration or artwork signoff.',samples:data,unverified};
}
export function verifyCoordinateRoundTrip(){
 for(const [x,z,y] of [[0,0,0],[21,25,-.3],[100,100,8]])if(worldToLogical(...logicalToWorld(x,z,y)).some((v,j)=>Math.abs(v-[x,z,y][j])>1e-9))throw Error('Coordinate round trip failed');
}
