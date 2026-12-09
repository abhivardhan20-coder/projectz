/* Native woodland instances: a shared low-detail silhouette layer for the entire town.
 * Each tree uses one of three authored source templates, with conservative placement.
 * It supplies collision independently of the terrain cache.
 */
import * as T from '../vendor/three.mjs';
import {sites,roads,scale,physicalRoadBounds} from './layout.mjs';
import {heightAt,surfaceAt} from './civil-mesh.mjs';
import {dressingPlan} from './hillview-terrain-dressing.mjs';
import {townPlan} from './town-dressing.mjs';
const envelopes=sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds));
const ids=['T3-04','T4-01','T4-09'];
const overlaps=(x,z,p,b)=>x+p>b[0]&&x-p<b[2]&&z+p>b[1]&&z-p<b[3];
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
export function vistaPlan(specs){
 const existing=[];for(let x=0;x<10;x++)for(let z=0;z<10;z++){const id=x+':'+z;existing.push(...dressingPlan(id).filter(p=>p.key!=='grassland'),...townPlan(id).filter(p=>!p.road));}
 const rand=rng(953921),out=[],ordered=specs.filter(s=>s.pad>0&&s.pad<10);
 if(!ordered.length)return out;
 // Woodland belt is deliberately denser; town trees fill green strips, never paved lanes.
 for(let ix=0;ix<10;ix++)for(let iz=0;iz<10;iz++){
  const target=ix===0?5:ix===9?0:ix===1||ix===8?2:2;
  let count=0;for(let i=0;i<90&&count<target;i++){
   const spec=ordered[(ix*7+iz*3+i)%ordered.length],factor=.79+rand()*.17,pad=spec.pad*factor+.25;
   const x=ix*30+1+rand()*28,z=iz*30+1+rand()*28,y=heightAt(x,z);
   if(x-pad<0||z-pad<0||x+pad>=300||z+pad>=300||y<.25||!['grass','woodland'].includes(surfaceAt(x,z))||envelopes.some(b=>overlaps(x,z,pad,b))||existing.some(p=>Math.hypot(x-p.x,z-p.z)<pad+p.pad+.4)||out.some(p=>Math.hypot(x-p.x,z-p.z)<pad+p.pad+1.0))continue;
   out.push({id:spec.id,x,y,z,pad,scale:factor,yaw:rand()*Math.PI*2,radius:spec.radius*factor,height:spec.height*factor});count++;
  }
 }return out;
}
export function createVista({parent,onError=()=>{}}={}){
 let closed=false,job=null,plan=[],leases=[],instanced=[];const group=new T.Group();group.name='Native woodland skyline';parent?.add(group);
 async function build(){
  const {createBlueprintWoodlandTree}=await import('../assets/environment/vegetation/woodland-r03/index.mjs');
  if(closed)return;
  const specs=[];
  for(const id of ids){
   await new Promise(resolve=>setTimeout(resolve,0));if(closed)return;
   const lease=createBlueprintWoodlandTree(T,{id,lod:3,season:'summer'});leases.push(lease);
   const b=new T.Box3().setFromObject(lease.group,true),pad=Math.max(Math.abs(b.min.x),Math.abs(b.max.x),Math.abs(b.min.z),Math.abs(b.max.z));
   specs.push({id,pad,radius:lease.collider.radius,height:lease.collider.height,lease});
  }
  if(closed)return;plan=vistaPlan(specs);
  for(const spec of specs){const rows=plan.filter(p=>p.id===spec.id);if(!rows.length)continue;const dummy=new T.Object3D();
   for(const src of spec.lease.group.children){if(!src.isMesh)continue;const mesh=new T.InstancedMesh(src.geometry,src.material,rows.length);mesh.name='Vista '+spec.id+' '+src.name;mesh.receiveShadow=true;mesh.castShadow=false;for(const [i,p] of rows.entries()){dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);instanced.push(mesh);}
  }
 }
 function tick(){if(!closed&&!job)job=build().catch(error=>onError('vista','woodland',error));}
 function obstructs(p,{radius,height,from=null}){for(const b of plan){if(p[1]+height<=b.y||p[1]+.025>=b.y+b.height)continue;const d=Math.hypot(p[0]-b.x,p[2]-b.z);if(d>=radius+b.radius)continue;if(from&&d>Math.hypot(from[0]-b.x,from[2]-b.z)+1e-6)continue;return true;}return false;}
 return {tick,obstructs,placements:()=>plan,whenIdle:()=>job??Promise.resolve(),stats:()=>({trees:plan.length,draws:instanced.length}),async close(){closed=true;await job;for(const mesh of instanced){mesh.removeFromParent();mesh.dispose();}for(const lease of leases)lease.dispose();instanced=[];leases=[];plan=[];group.removeFromParent();group.clear();}};
}
