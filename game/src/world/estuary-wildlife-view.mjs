/* Streamed R04 wildlife. Exact native geometry and source poses, a shared
 * near atlas generated in a worker, and a single rig per active actor. */
import * as T from '../vendor/three.mjs';
import {habitats,ensureCrocodile,readCrocodile,advanceCrocodile,crocodilePose,crocodileSupport,crocodileWater} from '../gameplay/estuary-wildlife.mjs';
import {createThree,build,pose,B} from '../assets/animals/crocodile-game.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
export function chooseCrocodileLOD(px,previous=-1){
 if(previous===0)return px<76?2:px<155?1:0;if(previous===1)return px>205?0:px<76?2:1;if(previous===2)return px>205?0:px>104?1:2;
 return px>=180?0:px>=90?1:2;
}
export function createEstuaryWildlife({parent,onError=()=>{},atlasWorker=typeof Worker==='function'}={}){
 const root=new T.Group();root.name='Estuary crocodile habitat';parent?.add(root);
 const live=new Map(),geometries=new Map();let template=null,high=null,worker=null,atlasStatus='idle',closed=false,failed=false,lastWarning='',stateRef=null,quality='auto',steps=0;
 function geometry(lod){
  if(geometries.has(lod))return geometries.get(lod);
  if(lod===2){template??=createThree(T,{lod:2,clips:false});geometries.set(2,template.mesh.geometry);return template.mesh.geometry;}
  const d=build(lod),g=new T.BufferGeometry();
  for(const [k,field,size] of [['position','positions',3],['normal','normals',3],['color','colors',3],['uv','uv',2],['skinIndex','joints',4],['skinWeight','weights',4],['surfaceMask','flags',1]])g.setAttribute(k,new T.BufferAttribute(d[field],size));
  g.setIndex(new T.BufferAttribute(d.indices,1));g.computeBoundingBox();g.computeBoundingSphere();geometries.set(lod,g);return g;
 }
 function requestAtlas(){
  if(!atlasWorker||atlasStatus!=='idle'||closed)return;atlasStatus='loading';
  try{
   worker=new Worker(new URL('../assets/animals/crocodile-atlas-worker.mjs',import.meta.url),{type:'module'});
   worker.onmessage=({data:d})=>{
    worker?.terminate();worker=null;if(closed)return;
    if(d.error||d.width!==2048||d.height!==2048||d.color?.length!==2048*2048*4||d.bumps?.length!==2048*2048*4){atlasStatus='failed';onError('estuary atlas',null,d.error??'Invalid source atlas');return;}
    const make=(data,srgb)=>{const t=new T.DataTexture(data,d.width,d.height);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
    high=template.mesh.material.clone();high.onBeforeCompile=template.mesh.material.onBeforeCompile;high.map=make(d.color,true);high.bumpMap=make(d.bumps,false);atlasStatus='ready';
   };
   worker.onerror=e=>{worker?.terminate();worker=null;atlasStatus='failed';onError('estuary atlas',null,e.message);};
   worker.postMessage({lod:2});
  }catch(e){atlasStatus='failed';onError('estuary atlas',null,e);}
 }
 function create(h){
  const g=geometry(2),mesh=new T.SkinnedMesh(g,template.mesh.material),bones=B.map(b=>{const node=new T.Bone();node.name=b.name;node.position.fromArray(b.local);return node;});
  B.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);});mesh.add(bones[0]);mesh.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);mesh.bind(skeleton);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-.25,.30,0),3.7);mesh.frustumCulled=true;mesh.castShadow=false;mesh.receiveShadow=true;mesh.name=h.id;
  root.add(mesh);const v={h,mesh,bones,skeleton,lod:2,lastClip:-1,lastPose:-1,from:null,blend:1,acc:0};live.set(h.id,v);return v;
 }
 function remove(id){const v=live.get(id);if(!v)return;v.mesh.removeFromParent();v.skeleton.dispose();live.delete(id);}
 function step(dt,state,water,playerNoise=0){
  if(closed||!water||failed)return;stateRef=state;lastWarning='';
  const [x,,z]=state.player.position;
  for(const h of habitats){
   const nearby=x>237&&Math.abs(z-h.z)<46;
   if(!nearby){remove(h.id);continue;}
   let v=live.get(h.id),a0;try{a0=ensureCrocodile(state,h);if(!v)v=create(h);}catch(e){failed=true;onError('estuary wildlife',h.id,e);return;}
   v.acc+=dt;const dist=Math.hypot(x-a0.x,z-a0.z),stride=dist<18?1/30:.1;let a=a0;
   while(v.acc>=stride-1e-9){v.acc=Math.max(0,v.acc-stride);const x=a.x,z=a.z;
    a=advanceCrocodile(state,h,water,stride,{playerNoise,active:true})??a;steps++;
    const dx=a.x-x,dz=a.z-z,d=Math.hypot(dx,dz);
    if(d>.0001&&d<1&&water.sample(x,z)?.depth>.25){
     v.wake=(v.wake??0)+d;
     if(v.wake>.42){v.wake%=.42;water.impulse?.(x-.64*dx/d,z-.64*dz/d,{radius:.38,strength:Math.min(.14,d/stride*.048),foamGain:.012});}
    }}
   if(['alert','approach','bite'].includes(a.mode))lastWarning=a.mode==='bite'?'Crocodile strike — move away!':'Crocodile nearby — retreat to land';
  }
 }
 function render(state,water,camera=null,dt=1/30,options={}){
  if(closed||!water)return;quality=options.quality??quality;
  for(const v of live.values()){
   const a=readCrocodile(state,v.h);v.mesh.visible=!!a;if(!a)continue;
   const support=crocodileSupport(a,water),anim=crocodilePose(a,support.swim>.5);
   v.mesh.position.set(a.x,support.y,a.z);v.mesh.rotation.set(0,a.heading,support.pitch,'YXZ');
   const p=camera?.position??new T.Vector3(...state.player.position),distance=p.distanceTo(v.mesh.position),px=4.97*(options.viewportHeight??700)/(2*Math.tan((camera?.fov??60)*Math.PI/360)*Math.max(.5,distance));
   const lod=chooseCrocodileLOD(px,v.lod);if(lod!==v.lod){v.mesh.geometry=geometry(lod);v.lod=lod;}
   if(distance<17&&quality!=='low')requestAtlas();
   v.mesh.material=distance<20&&high&&quality!=='low'?high:template.mesh.material;
   const stamp=Math.floor(anim.time*(distance<15?30:distance<30?15:5));
   if(v.lastClip!==anim.clip){v.from=v.lastClip<0?null:v.bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}));v.blend=v.from?0:1;}
   const blend=Math.min(1,v.blend+Math.max(0,dt)/.22);
   if(v.lastClip===anim.clip&&v.lastPose===stamp&&blend===1&&v.blend===1)continue;
   v.lastClip=anim.clip;v.lastPose=stamp;v.blend=blend;
   const po=pose(anim.clip,anim.time);
   // Original analytic poses and short cross-fade; actor movement and
   // attack authority remain in the simulation, not in the source rig.
   const q=new T.Quaternion(),e=new T.Euler(),pos=new T.Vector3();
   v.bones.forEach((b,i)=>{pos.fromArray(B[i].local).add(new T.Vector3(...po.trans[i]));q.setFromEuler(e.set(...po.rot[i],'XYZ'));if(v.from&&blend<1){b.position.copy(v.from[i].p).lerp(pos,blend);b.quaternion.copy(v.from[i].q).slerp(q,blend);}else{b.position.copy(pos);b.quaternion.copy(q);}});
   if(blend===1)v.from=null;
  }
 }
 function markers(){if(!stateRef)return [];return [...live.values()].map(v=>{const a=readCrocodile(stateRef,v.h);return a?{id:v.h.id,x:a.x,z:a.z,heading:a.heading,mode:a.mode,lod:v.lod}:null;}).filter(Boolean);}
 return {step,render,markers,warning:()=>lastWarning,stats:()=>({active:live.size,triangles:[...live.values()].reduce((n,v)=>n+v.mesh.geometry.index.count/3,0),bones:B.length,atlas:high?2048:template?512:0,atlasStatus,lods:[0,1,2].map(i=>[...live.values()].filter(v=>v.lod===i).length),steps,actors:markers()}),
 close(){if(closed)return;closed=true;worker?.terminate();worker=null;for(const id of [...live.keys()])remove(id);for(const [i,g] of geometries)if(i!==2)g.dispose();geometries.clear();if(high){high.map.dispose();high.bumpMap.dispose();high.dispose();high=null;}template?.dispose();template=null;root.removeFromParent();root.clear();stateRef=null;}};
}
