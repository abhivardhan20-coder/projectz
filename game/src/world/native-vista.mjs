/* Native woodland instances: a shared low-detail silhouette layer for the entire town.
 * Each tree uses one of three authored source templates, with conservative placement.
 * It supplies collision independently of the terrain cache.
 */
import * as T from '../vendor/three.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,surfaceAt} from './civil-mesh.mjs';
import {dressingPlan} from './hillview-terrain-dressing.mjs';
import {townPlan} from './town-dressing.mjs';
import {createDiscIndex,vistaObstructs} from './disc-index.mjs';
const envelopes=sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds));
const ids=['T3-04','T4-01','T4-09'];
const overlaps=(x,z,p,b)=>x+p>b[0]&&x-p<b[2]&&z+p>b[1]&&z-p<b[3];
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function overlapsFootprint(index,x,z,pad,margin){
 for(const p of index.candidates(x,z,pad+margin))if(Math.hypot(x-p.x,z-p.z)<pad+p.pad+margin)return true;
 return false;
}
export function vistaPlan(specs){
 const existing=createDiscIndex({extent:'pad'}),placed=createDiscIndex({extent:'pad'});
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){const id=x+':'+z;for(const p of dressingPlan(id))if(p.key!=='grassland')existing.add(p);for(const p of townPlan(id))if(!p.road)existing.add(p);}
 const rand=rng(953921),out=[],ordered=specs.filter(s=>s.pad>0&&s.pad<10);
 if(!ordered.length)return out;
 // Woodland belt is deliberately denser; town trees fill green strips, never paved lanes.
 for(let ix=0;ix<10;ix++)for(let iz=0;iz<10;iz++){
  const target=ix===0?5:ix===9?0:ix===1||ix===8?2:2;
  let count=0;for(let i=0;i<90&&count<target;i++){
   const spec=ordered[(ix*7+iz*3+i)%ordered.length],factor=.79+rand()*.17,pad=spec.pad*factor+.25;
   const x=ix*30+1+rand()*28,z=iz*30+1+rand()*28,y=heightAt(x,z);
   if(x-pad<0||z-pad<0||x+pad>=300||z+pad>=300||y<.25||!['grass','woodland'].includes(surfaceAt(x,z))||envelopes.some(b=>overlaps(x,z,pad,b))||overlapsFootprint(existing,x,z,pad,.4)||overlapsFootprint(placed,x,z,pad,1.0))continue;
   const row={id:spec.id,x,y,z,pad,scale:factor,yaw:rand()*Math.PI*2,radius:spec.radius*factor,height:spec.height*factor};out.push(row);placed.add(row);count++;
  }
 }return out;
}
// Keep one draw per native species part. The original matrices and collision
// index never change. Before Three uploads the instance buffer, compact just
// the visible rows, using a padded world-space sphere for each actual part.
export function createVistaCuller(meshes){
 const clip=new T.Matrix4(),frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere();
 const batches=meshes.map(mesh=>{
  const source=mesh.instanceMatrix.array.slice(),n=mesh.count;
  const ids=Int32Array.from({length:n},(_,i)=>i);
  mesh.geometry.computeBoundingSphere();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const bounds=Array.from({length:n},(_,i)=>{
   mesh.getMatrixAt(i,matrix);
   const b=mesh.geometry.boundingSphere.clone().applyMatrix4(matrix);
   b.radius+=.65;return b;
  });
  return {mesh,source,bounds,ids};
 });
 return camera=>{
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {mesh,source,bounds,ids} of batches){
   let count=0,dirty=false;
   for(let i=0;i<bounds.length;i++){
    if(!frustum.intersectsSphere(sphere.copy(bounds[i]).applyMatrix4(mesh.matrixWorld)))continue;
    if(ids[count]!==i){
     mesh.instanceMatrix.array.set(source.subarray(i*16,i*16+16),count*16);
     ids[count]=i;dirty=true;
    }
    count++;
   }
   if(dirty)mesh.instanceMatrix.needsUpdate=true;
   mesh.count=count;
  }
 };
}

export function createVista({parent,onError=()=>{}}={}){
 let cull=null,closed=false,job=null,plan=[],leases=[],instanced=[],collisionIndex=createDiscIndex();const group=new T.Group();group.name='Native woodland skyline';parent?.add(group);
 async function build(){
  // Collision, rendered instances and source leases belong to the same
  // publication. Do not publish any of them until all batches are valid.
  const pendingLeases=[],pendingMeshes=[];let published=false;
  try{
   const {createBlueprintWoodlandTree}=await import('../assets/environment/vegetation/woodland-r03/index.mjs');
   if(closed)return;
   const specs=[];
   for(const id of ids){
    await new Promise(resolve=>setTimeout(resolve,0));if(closed)return;
    const lease=createBlueprintWoodlandTree(T,{id,lod:3,season:'summer'});pendingLeases.push(lease);
    const b=new T.Box3().setFromObject(lease.group,true),pad=Math.max(Math.abs(b.min.x),Math.abs(b.max.x),Math.abs(b.min.z),Math.abs(b.max.z));
    specs.push({id,pad,radius:lease.collider.radius,height:lease.collider.height,lease});
   }
   if(closed)return;const next=vistaPlan(specs),index=createDiscIndex();for(const row of next)index.add(row);
   for(const spec of specs){const rows=next.filter(p=>p.id===spec.id);if(!rows.length)continue;const dummy=new T.Object3D();
    for(const src of spec.lease.group.children){if(!src.isMesh)continue;const mesh=new T.InstancedMesh(src.geometry,src.material,rows.length);pendingMeshes.push(mesh);mesh.name='Vista '+spec.id+' '+src.name;mesh.receiveShadow=true;mesh.castShadow=false;for(const [i,p] of rows.entries()){dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
   }
   if(closed)return;
   const prepare=createVistaCuller(pendingMeshes);
   for(const mesh of pendingMeshes)group.add(mesh);
   cull=prepare;
   plan=next;collisionIndex=index;leases=pendingLeases;instanced=pendingMeshes;published=true;
  }finally{
   if(!published){const errors=[];for(const mesh of pendingMeshes)try{mesh.removeFromParent();mesh.dispose();}catch(error){errors.push(error);}for(const lease of pendingLeases)try{lease.dispose();}catch(error){errors.push(error);}if(errors.length)onError('vista','rollback',new AggregateError(errors,'Vista allocation rollback failed'));}
  }
 }
 function tick(){if(!closed&&!job)job=build().catch(error=>onError('vista','woodland',error));}
 function obstructs(p,config){return vistaObstructs(collisionIndex,p,config);}
 return {tick,obstructs,prepareCamera:camera=>cull?.(camera),placements:()=>plan,whenIdle:()=>job??Promise.resolve(),stats:()=>({trees:plan.length,draws:instanced.length}),async close(){closed=true;await job;cull=null;for(const mesh of instanced){mesh.removeFromParent();mesh.dispose();}for(const lease of leases)lease.dispose();instanced=[];leases=[];plan=[];collisionIndex.clear();group.removeFromParent();group.clear();}};
}
