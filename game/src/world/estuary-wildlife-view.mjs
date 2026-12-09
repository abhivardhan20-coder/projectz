/* Streamed R04 wildlife. Uses the original authored skinned geometry/poses and
 * a deterministic smaller derivative of its procedural texture atlas. */
import * as T from '../vendor/three.mjs';
import {habitats,ensureCrocodile,advanceCrocodile,crocodilePose,crocodileHeight} from '../gameplay/estuary-wildlife.mjs';
import {createThree,pose,B} from '../assets/animals/crocodile-game.mjs';
export function createEstuaryWildlife({parent,onError=()=>{}}={}){
 const root=new T.Group();root.name='Estuary crocodile habitat';parent?.add(root);
 const live=new Map();let template=null,closed=false,failed=false,lastWarning='',stateRef=null;
 function create(h){
  template??=createThree(T,{lod:2,clips:false});
  const mesh=new T.SkinnedMesh(template.mesh.geometry,template.mesh.material),bones=B.map(b=>{const node=new T.Bone();node.name=b.name;node.position.fromArray(b.local);return node;});
  B.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});mesh.add(bones[0]);mesh.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);mesh.bind(skeleton);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=h.id;
  root.add(mesh);const v={h,mesh,bones,skeleton,visible:true,lastClip:-1,lastPose:-1};live.set(h.id,v);return v;
 }
 function remove(id){const v=live.get(id);if(!v)return;v.mesh.removeFromParent();v.skeleton.dispose();live.delete(id);}
 function step(dt,state,water,playerNoise=0){
  if(closed||!water||failed)return;stateRef=state;lastWarning='';
  const [x,,z]=state.player.position;
  for(const h of habitats){
   const nearby=x>237&&Math.abs(z-h.z)<46;
   if(!nearby){remove(h.id);continue;}
   // Ensure the actor has a visible mesh before its AI can harm the player.
   let v=live.get(h.id);if(!v){try{v=create(h);}catch(e){failed=true;onError('estuary wildlife',h.id,e);return;}}
   const a=advanceCrocodile(state,h,water,dt,{playerNoise,active:!!v});
   if(a&&['alert','approach','bite'].includes(a.mode))lastWarning=a.mode==='bite'?'Crocodile strike — move away!':'Crocodile nearby — retreat to land';
  }
 }
 function render(state,water){
  if(closed||!water)return;
  for(const v of live.values()){
   const a=ensureCrocodile(state,v.h),wet=water.sample(a.x,a.z).depth>.42,anim=crocodilePose(a,wet);
   v.mesh.position.set(a.x,crocodileHeight(a,water),a.z);v.mesh.rotation.y=a.heading;
   const stamp=Math.floor(anim.time*20);if(v.lastClip===anim.clip&&v.lastPose===stamp)continue;
   v.lastClip=anim.clip;v.lastPose=stamp;const p=pose(anim.clip,anim.time);
   v.bones.forEach((b,i)=>{b.position.set(B[i].local[0]+p.trans[i][0],B[i].local[1]+p.trans[i][1],B[i].local[2]+p.trans[i][2]);b.rotation.set(...p.rot[i],'XYZ');});
  }
 }
 function markers(){if(!stateRef)return [];return [...live.values()].map(v=>{const a=ensureCrocodile(stateRef,v.h);return {id:v.h.id,x:a.x,z:a.z,heading:a.heading,mode:a.mode};});}
 return {step,render,markers,warning:()=>lastWarning,stats:()=>({active:live.size,triangles:template?.stats.triangles??0,bones:template?.stats.bones??0,atlas:template?.mesh.material.map.image.width??0,actors:markers()}),close(){if(closed)return;closed=true;for(const id of [...live.keys()])remove(id);template?.dispose();template=null;root.removeFromParent();root.clear();stateRef=null;}};
}
