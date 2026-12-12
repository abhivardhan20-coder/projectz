/* Native woodland instances: a shared low-detail silhouette layer for the entire town.
 * Each tree uses one of three authored source templates, with conservative placement.
 * It supplies collision independently of the terrain cache.
 */
import * as T from '../vendor/three.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,surfaceAt,terrainAllowsVegetation} from './civil-mesh.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {dressingPlan} from './hillview-terrain-dressing.mjs';
import {townPlan} from './town-dressing.mjs';
import {createDiscIndex,vistaObstructs} from './disc-index.mjs';
const envelopes=sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds));
const ids=['T3-04','T4-01','T4-09'];
// The blueprint shows a planted island on the south-east MID approach.
// Use its dry interior, not the opposite parking apron or the road verge.
const midBirch=Object.freeze({identity:'vista:MID-SE:birch',id:'T3-04',x:161.75,z:170,yaw:.1,scale:.9});
// Traced green pockets on the approaches, then the western woodland.
// Use a stable coordinate ID, so adding a row never renumbers a save repair.
const strips=[
 [130,150,.63,2.7],[164,149,.71,4.1],[172,147,.98,1.3],
 [187,173,.92,1.8],[193,150,.63,5.2],[225,150,.62,2.4],
 [166,90,1.08,.4],[158,102,.69,3.1],[170,102,1.13,1.7],
 [190,108,.95,4.3],[205,89,.96,1,1],
 [129,52,1.09,1.9],[166,64,1.07,4.6],[178,104,.94,2,2],
 [23,105,1.1,2],[10,123,.82,3],[4,143,.91,1],[12,147,.68,4.6],
 [21,87,1.04,.7],[12,90,.84,5.6,1],[16,155,1.12,2.5]
].map(([x,z,scale,yaw,i=0])=>({x,z,scale,yaw,id:ids[i],identity:`vista:grove:${x}:${z}`}));
const parking=terrainRegions.filter(r=>r.type==='parking').map(r=>r.bounds);
const overlaps=(x,z,p,b)=>x+p>b[0]&&x-p<b[2]&&z+p>b[1]&&z-p<b[3];
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function overlapsFootprint(index,x,z,pad,margin){
 for(const p of index.candidates(x,z,pad+margin))if(Math.hypot(x-p.x,z-p.z)<pad+p.pad+margin)return true;
 return false;
}
export function vistaPlan(specs,groves=[]){
 const existing=createDiscIndex({extent:'pad'}),placed=createDiscIndex({extent:'pad'}),props=[],trees=[];
 for(let x=0;x<10;x++)for(let z=0;z<10;z++){
  const id=x+':'+z;
  for(const p of dressingPlan(id)){
   if(p.key!=='grassland')existing.add(p);
   if(['woodland-r03','conifer-r02','bamboo-r01'].includes(p.key))trees.push(p);
  }
  for(const p of townPlan(id))if(!p.road){existing.add(p);props.push(p);}
 }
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
 }
 // Add the surveyed row after the seeded population. This cannot move or
 // replace existing trees and shares their batch and collision publication.
 const spec=ordered.find(s=>s.id===midBirch.id);
 if(spec){
  const {x,z,scale:factor}=midBirch,y=heightAt(x,z),pad=spec.pad*factor+.25,radius=spec.radius*factor,root=radius+.55;
  const clear=(rows,margin)=>rows.every(p=>Math.hypot(p.x-x,p.z-z)>=pad+p.pad+margin);
  if(envelopes.every(b=>!overlaps(x,z,pad,b))&&
   [-root,0,root].every(dx=>[-root,0,root].every(dz=>terrainAllowsVegetation(x+dx,z+dz)&&Math.abs(heightAt(x+dx,z+dz)-y)<.16))&&
   !overlapsFootprint(placed,x,z,pad,1)&&clear(trees,1)&&
   clear(props,.2)&&!overlapsFootprint(existing,x,z,root,.2))
   out.push({...midBirch,y,pad,radius,height:spec.height*factor});
 }
 if(out.at(-1)?.identity===midBirch.identity)placed.add(out.at(-1));
 for(const planting of groves){
  const spec=ordered.find(s=>s.id===planting.id);
  if(!spec)continue;
  const {x,z,scale:k}=planting,y=heightAt(x,z),pad=spec.pad*k+.25,radius=spec.radius*k,root=radius+.55;
  if(x<pad||x+pad>=300||z<pad||z+pad>=300||
   parking.some(b=>overlaps(x,z,pad,b))||envelopes.some(b=>overlaps(x,z,pad,b))||
   overlapsFootprint(placed,x,z,pad,.3)||overlapsFootprint(existing,x,z,root,.2)||
   trees.some(p=>Math.hypot(x-p.x,z-p.z)<pad+p.pad+.3)||
   props.some(p=>Math.hypot(x-p.x,z-p.z)<pad+p.pad+.3))continue;
  if(![-root,0,root].every(dx=>[-root,0,root].every(dz=>
   terrainAllowsVegetation(x+dx,z+dz)&&Math.abs(heightAt(x+dx,z+dz)-y)<.16)))continue;
  const row={...planting,y,pad,radius,height:spec.height*k};
  out.push(row);placed.add(row);
 }
 return out;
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
   if(closed)return;const next=vistaPlan(specs,strips),index=createDiscIndex();for(const row of next)index.add(row);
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
 // Legacy saves could stand in any of the previously unplanted strips.
 // Only repair overlap with the new root, before the first playable frame.
 function nearbyRoadsideRoot(p){return [midBirch,...strips].some(q=>Math.hypot(p[0]-q.x,p[2]-q.z)<1);}
 async function restoreRoadsidePosition(p,yaw,supported){
  tick();await job;
  const row=plan.find(q=>q.identity&&Math.hypot(p[0]-q.x,p[2]-q.z)<1);
  if(!row||Math.abs(p[1]-row.y)>.20||Math.hypot(p[0]-row.x,p[2]-row.z)>=row.radius+.23)return null;
  const distance=row.radius+.70;
  for(const offset of [0,Math.PI,Math.PI*.5,-Math.PI*.5,Math.PI*.25,-Math.PI*.25]){
   const a=yaw+offset,x=row.x+Math.cos(a)*distance,z=row.z-Math.sin(a)*distance,y=heightAt(x,z);
   if(terrainAllowsVegetation(x,z)&&Math.hypot(x-p[0],z-p[2])<=1.45&&Math.abs(y-p[1])<=.20&&supported([x,y,z]))return [x,y,z];
  }
  return null;
 }
 return {tick,obstructs,nearbyRoadsideRoot,restoreRoadsidePosition,prepareCamera:camera=>cull?.(camera),placements:()=>plan,whenIdle:()=>job??Promise.resolve(),stats:()=>({trees:plan.length,draws:instanced.length}),async close(){closed=true;await job;cull=null;for(const mesh of instanced){mesh.removeFromParent();mesh.dispose();}for(const lease of leases)lease.dispose();instanced=[];leases=[];plan=[];collisionIndex.clear();group.removeFromParent();group.clear();}};
}
