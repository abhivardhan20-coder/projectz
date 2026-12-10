// Metric inspection presets over the canonical Hillview botanical donor.
// No scene placement, renderer, scheduler or save ownership.
import {Botany,Field,Runtime} from './index.mjs';

const definitions=[
 ['lawn','Short suburban lawn','G1-03',.105,1.30,1.32,25],
 ['meadow','Mixed woodland-edge meadow','G2-04',.275,1.08,1.17,20,'G7-02',.10],
 ['tall','Tall summer wild grass','G3-06',.525,.92,.84,7],
 ['dry','Sparse dry roadside grass','G4-02',.535,.96,.83,6,'G6-01',.49],
 ['weeds','Broadleaf weeds','G5-02',.265,1,1,6],
 ['clover','Clover','G7-02',.113,1.04,1.05,12],
 ['seed-heads','Seed heads','G6-03',.53,1,1,5],
 ['verge','Dense roadside verge','G8-02',.47,.89,.9,8]
];
const FOOTPRINT=.8, MODES=Object.freeze(['normal','wind','displaced','trampled','severely-trampled','cut','damaged','dry','dead','regrowing']);
const freeze=a=>Object.freeze(a);
export const forgeGrassPresets=freeze(definitions.map(([id,label,botanicalId,height,width,radius,count,companion,companionHeight])=>
 freeze({id,label,botanicalId,height,width,radius,count,companion,companionHeight,footprint:freeze([FOOTPRINT,FOOTPRINT])})));
const byId=new Map(forgeGrassPresets.map(v=>[v.id,v]));
const rootAngle=Math.PI*(3-Math.sqrt(5));
const get=(id)=>{const p=byId.get(id);if(!p)throw Error('Unknown G33 preset: '+id);return p;};
function buildOptions({height,width=1,radius=1,botanicalId},lod,state,seed){
 const botanical=Botany.getVariant(botanicalId);
 return {lod,state,seed,heightScale:height/botanical.height,widthScale:width,radiusScale:radius};
}
function specs(preset){
 if(!preset.companion)return [preset];
 const count=Math.max(1,Math.floor(preset.count*.26));
 return [{...preset,count:preset.count-count},{...preset,count,botanicalId:preset.companion,height:preset.companionHeight,width:1,radius:1}];
}
function locations(total){
 // To preserve wider variation at lower detail, subsample fixed positions by spread.
 return Array.from({length:total},(_,i)=>{
  const angle=i*rootAngle;
  const radius=Math.sqrt((i+.15)/total)*(.8/2);
  return [Math.cos(angle)*radius,Math.sin(angle)*radius,angle];
 });
}
function sampleCount(n,lod){return lod===0?n:Math.max(1,Math.ceil(n*(lod===1?.52:.32)));}
function check({lod,state,seed}){
 if(![0,1,2].includes(lod)||!MODES.includes(state)||!Number.isSafeInteger(seed))throw Error('Invalid G33 clump options');
}
export function describeForgeGrass(id,{lod=0,state='normal',seed=18312}={}){
 check({lod,state,seed});const p=get(id);
 const pattern=locations(p.count);const batches=[];let cursor=0;
 for(const s of specs(p)){
  const options=buildOptions(s,lod,state,seed);
  const data=Botany.makeBotanicalData(s.botanicalId,options);
  const {min,max}=Botany.bounds(data);
  let radial=0;
  for(let j=0;j<data.positions.length;j+=3)radial=Math.max(radial,Math.hypot(data.positions[j],data.positions[j+2]));
  const count=sampleCount(s.count,lod),xs=[];
  // Keep nominal undisturbed silhouettes within the authored square clump.
  // Runtime wind can bend plant tips beyond that rest footprint.
  const radiusLimit=Math.max(.035,FOOTPRINT/2-radial);
  const scale=Math.min(1,(FOOTPRINT/2-.035)/Math.max(.0001,radial));
  for(let i=0;i<count;i++){
   const which=Math.floor((i+.5)*s.count/count);const [x,z,angle]=pattern[cursor+which];
   xs.push(freeze([x*radiusLimit/(FOOTPRINT/2),0,z*radiusLimit/(FOOTPRINT/2),angle,scale]));
  }
  cursor+=s.count;
  batches.push(freeze({id:s.botanicalId,options:freeze(options),rows:freeze(xs),min:freeze(min),max:freeze(max),triangles:count*data.indices.length/3}));
 }
 return freeze({id,preset:p.label,lod,state,seed,pivot:freeze([0,0,0]),footprint:p.footprint,collision:'none',
  batches:freeze(batches),counts:freeze({instances:batches.reduce((n,b)=>n+b.rows.length,0),triangles:batches.reduce((n,b)=>n+b.triangles,0),drawCalls:batches.length})});
}
export function createForgeGrassKit(T,{library=null}={}){
 const ownedLibrary=!library;
 library??=new Runtime.BotanicalLibrary(T,{field:new Field.InteractionField({size:128,extent:5,origin:[-2.5,-2.5]}),atlasTile:96});
 const active=new Set();
 const tmp=new T.Object3D();
 let disposed=false;
 function create(id,{lod=0,state='normal',seed=18312}={}){
  if(disposed)throw Error('Grass kit disposed');
  const group=new T.Group();group.name='PZ-VEG-GRASS-'+id+'-R01';
  let record,closed=false;
  function rebuild(next){
   if(closed)throw Error('Grass clump disposed');
   const d=describeForgeGrass(id,next);
   const meshes=d.batches.map(b=>{
    const geometry=library.geometry(b.id,b.options),isCard=d.lod===2;
    const mesh=new T.InstancedMesh(geometry,library.materials[+isCard],b.rows.length);
    mesh.name=b.id;mesh.customDepthMaterial=library.depthMaterials[+isCard];
    mesh.receiveShadow=true;mesh.castShadow=false;
    b.rows.forEach(([x,y,z,angle,scale],ix)=>{
     tmp.position.set(x,y,z);tmp.rotation.set(0,angle,0);tmp.scale.set(scale,1,scale);tmp.updateMatrix();mesh.setMatrixAt(ix,tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.6;
    return mesh;
   });
   disposeMeshes();group.add(...meshes);record=d;
  }
  function disposeMeshes(){for(const m of group.children)m.dispose();group.clear();}
  const handle={group,get metadata(){return record;},setLOD(l){rebuild({lod:l,state:record.state,seed:record.seed});},setState(s){rebuild({lod:record.lod,state:s,seed:record.seed});},
   dispose(){if(closed)return;closed=true;active.delete(handle);disposeMeshes();group.removeFromParent();}};
  rebuild({lod,state,seed});active.add(handle);return handle;
 }
 return {create,library,get field(){return library.field;},
  dispose(){if(disposed)return;disposed=true;for(const h of [...active])h.dispose();if(ownedLibrary)library.dispose();}};
}
