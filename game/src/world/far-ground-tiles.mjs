/* Spatially culled distant terrain with exact canonical geometry.
 * Omit cells that already have their authoritative near mesh. No gameplay
 * state, terrain heights, material assignments or road positions are changed. */
import * as T from '../vendor/three.mjs';
import {MATERIALS,makeCivilChunk} from './civil-mesh.mjs';
import {size,chunkSize} from './layout.mjs';
import {foundryAttributes,foundryFarChunk} from './foundry-render.mjs';

// Synchronous callers drain exactly the same deterministic construction steps.
export function createTiledFarGround(...args){
 const jobs=buildFarGround(...args);
 let result;
 do{result=jobs.next();}while(!result.done);
 return result.value;
}
export function* buildFarGround(materials,{span=2,foundry=null}={}){
 const count=size/chunkSize;
 if(!Number.isInteger(span)||span<1||span>count||materials.length!==MATERIALS.length)throw Error('Invalid far terrain configuration');
 const group=new T.Group();group.name='Spatial distant terrain';const tiles=[];let disposed=false,coarseCells=0,savedTriangles=0,maxSampleError=0;
 const total=Math.ceil(count/span)**2;
 const message='Building distant terrain…',label='Terrain tiles';
 let published=false;
 function dispose(){
  if(disposed)return;
  disposed=true;
  for(const t of tiles)t.mesh.geometry.dispose();
  group.removeFromParent();group.clear();tiles.length=0;
 }
 try{
 yield {message,measurement:{completed:0,total,label}};
 for(let z=0;z<count;z+=span)for(let x=0;x<count;x+=span){
  const p=[],n=[],uv=[],cells=[],fields={terrainMat0:[],terrainMat1:[],terrainMat2:[],terrainAux:[]};
  for(let j=z;j<Math.min(z+span,count);j++)for(let i=x;i<Math.min(x+span,count);i++){
   const full=makeCivilChunk(i,j),d=foundry?foundryFarChunk(full):full,offset=p.length/3,parts=MATERIALS.map(()=>null);if(d!==full){coarseCells++;savedTriangles+=(full.index.length-d.index.length)/3;maxSampleError=Math.max(maxSampleError,d.maxSampleError);}
   for(let k=0;k<d.position.length;k+=3)p.push(d.position[k],d.position[k+1]-(foundry?0:.07),d.position[k+2]);
   if(foundry)for(const [key,values] of Object.entries(foundryAttributes(d)))for(const v of values)fields[key].push(v);
   for(const a of d.normal)n.push(a);for(const a of d.uv)uv.push(a);
   for(const g of d.groups){const indices=new Uint32Array(g.count);for(let k=0;k<g.count;k++)indices[k]=d.index[g.start+k]+offset;parts[g.materialIndex]=indices;}
   cells.push({id:d.id,parts});
  }
  const length=cells.reduce((sum,c)=>sum+c.parts.reduce((n,a)=>n+(a?.length??0),0),0);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(foundry)for(const [key,values] of Object.entries(fields))geo.setAttribute(key,new T.Float32BufferAttribute(values,4));
  const index=new T.BufferAttribute(new Uint32Array(length),1).setUsage(T.DynamicDrawUsage);geo.setIndex(index);geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,foundry?.material??materials);mesh.name='Far ground '+x+':'+z;mesh.receiveShadow=true;group.add(mesh);
  tiles.push({mesh,cells,mask:null,triangles:0});
  yield {message,measurement:{completed:tiles.length,total,label}};
 }
 function setActiveCells(ids){
  if(disposed)return;const active=new Set(ids??[]);
  for(const tile of tiles){
   const mask=tile.cells.map(c=>active.has(c.id)?'1':'0').join('');if(mask===tile.mask)continue;
   tile.mask=mask;const {mesh,cells}=tile,geo=mesh.geometry,index=geo.index;geo.clearGroups();let cursor=0;
   for(let m=0;m<MATERIALS.length;m++){
    const start=cursor;for(let i=0;i<cells.length;i++){if(mask[i]==='1')continue;const src=cells[i].parts[m];if(!src)continue;index.array.set(src,cursor);cursor+=src.length;}
    if(cursor>start&&!foundry)geo.addGroup(start,cursor-start,m);
   }
   if(foundry&&cursor)geo.addGroup(0,cursor,0);geo.setDrawRange(0,cursor);index.needsUpdate=true;mesh.visible=cursor>0;tile.triangles=cursor/3;
  }
 }
 setActiveCells([]);published=true;
 return {group,setActiveCells,stats:()=>({tiles:tiles.length,coarseCells,savedTriangles,maxSampleError,visibleTiles:tiles.filter(t=>t.mesh.visible).length,triangles:tiles.reduce((n,t)=>n+t.triangles,0)}),dispose};
 }finally{if(!published)dispose();}
}
