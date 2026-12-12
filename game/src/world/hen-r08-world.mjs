/* Native R08 rig, one mixer and skeleton per visible actor, shared LOD leases. */
import * as T from '../vendor/three.mjs';
import {collisionShape} from '../player/navigation.mjs';
import {HEN_IDS,HEN_SPAWNS,HEN_GROUND,HEN_RADIUS,HEN_MODES,HEN_ACTIONS,ensureHens,stepHens,inHenRun,henJumpHeight} from '../gameplay/hen-state.mjs';
const getMesh=root=>{let m;root.traverse(o=>{if(o.isSkinnedMesh){if(m)throw Error('Multiple hen meshes');m=o;}});if(!m)throw Error('No hen mesh');return m;};
export function chooseHenLOD(px,previous=-1){if(!Number.isFinite(px))return 0;if(previous===0)return px<42.5?2:px<110.5?1:0;if(previous===1)return px>149.5?0:px<42.5?2:1;if(previous===2)return px>149.5?0:px>57.5?1:2;return px>=130?0:px>=50?1:2;}
export function henStand(site,x,z,lift=0){
 if(!inHenRun(x,z))return false;
 for(const raw of site.collision()){if(!raw||raw.blocksMovement===false)continue;const c=collisionShape(raw);if(!c)continue;
  if(c.center[1]+c.half[1]<=HEN_GROUND+.012||c.center[1]-c.half[1]>=HEN_GROUND+.42+lift)continue;
  const co=Math.cos(c.yaw),si=Math.sin(c.yaw),dx=x-c.center[0],dz=z-c.center[2];
  if(Math.abs(co*dx-si*dz)<c.half[0]+HEN_RADIUS&&Math.abs(si*dx+co*dz)<c.half[2]+HEN_RADIUS)return false;
 }return true;
}
function actionGeometry(){
 const points=[];for(let i=0;i<=12;i++){const a=Math.PI*i/12;points.push(new T.Vector2(.0205*Math.sin(a)*(1+.15*Math.cos(a)),-.0275*Math.cos(a)));}
 const egg=new T.LatheGeometry(points,16),eggMat=new T.MeshStandardMaterial({color:0xead6b4,roughness:.84}),p=[],n=[],c=[];
 function lump(x,y,z,sx,sy,sz,color){const b=new T.SphereGeometry(1,10,6),g=b.toNonIndexed();b.dispose();g.scale(sx,sy,sz);g.translate(x,y,z);const v=g.attributes.position,u=g.attributes.normal,k=new T.Color(color);for(let i=0;i<v.count;i++){p.push(v.getX(i),v.getY(i),v.getZ(i));n.push(u.getX(i),u.getY(i),u.getZ(i));c.push(k.r,k.g,k.b);}g.dispose();}
 lump(-.006,-.001,0,.011,.005,.009,0x554c34);lump(.006,-.001,.003,.010,.005,.008,0x665c38);lump(.003,.003,-.002,.006,.004,.005,0xe8e2cf);
 const drops=new T.BufferGeometry();drops.setAttribute('position',new T.Float32BufferAttribute(p,3));drops.setAttribute('normal',new T.Float32BufferAttribute(n,3));drops.setAttribute('color',new T.Float32BufferAttribute(c,3));
 return {egg:[egg,eggMat],droppings:[drops,new T.MeshStandardMaterial({vertexColors:true,roughness:1})]};
}
export async function createHenFlock(site,library){
 const group=site.group,actors=[],leases=[],props=new Map(),shared=actionGeometry(),tiers=[];let state=null,acc=0,renderAt=0,closed=false,updates=0;
 function close(){if(closed)return;closed=true;for(const v of actors){v.mixer.stopAllAction();v.mixer.uncacheRoot(v.lease.root);v.wrapper.removeFromParent();}for(const p of props.values())p.removeFromParent();props.clear();for(const p of Object.values(shared))p.forEach(v=>v.dispose());for(const l of leases.reverse())l.dispose();group.userData.wildlifeCount=0;}
 try{
  for(const i of [0,1]){const l=await library.acquire('CHICKEN_R08_LOD'+i);leases.push(l);tiers[i]=getMesh(l.root);}
  for(let i=0;i<HEN_IDS.length;i++){
   const l=await library.acquire('CHICKEN_R08_LOD2');leases.push(l);const mesh=getMesh(l.root),wrapper=new T.Group();wrapper.name=HEN_IDS[i];wrapper.add(l.root);group.add(wrapper);tiers[2]??=mesh;
   const bounds=new T.Box3().setFromObject(l.root,true);l.root.position.y-=bounds.min.y;
   mesh.castShadow=false;mesh.receiveShadow=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.19,0),.42);mesh.frustumCulled=true;
   const v={id:HEN_IDS[i],lease:l,mesh,wrapper,mixer:new T.AnimationMixer(l.root),action:null,mode:null,lod:2};actors.push(v);
   const [x,z]=HEN_SPAWNS[i];wrapper.position.set(x,HEN_GROUND,z);wrapper.rotation.y=i*2.399963;
  }
  const base=tiers[2].skeleton;for(const m of tiers){if(m.skeleton.bones.map(b=>b.name).join('|')!==base.bones.map(b=>b.name).join('|')||m.skeleton.boneInverses.some((v,i)=>v.elements.some((x,k)=>Math.abs(x-base.boneInverses[i].elements[k])>1e-6)))throw Error('R08 LOD bind mismatch');}
  function pose(v,a,phase=a.phase){
   v.wrapper.position.set(a.x,HEN_GROUND,a.z);v.wrapper.rotation.y=a.heading;v.wrapper.visible=a.health>0;
   if(v.mode!==a.mode){v.mixer.stopAllAction();const name=HEN_MODES[a.mode][0],clip=v.lease.clips.find(c=>c.name===name);if(!clip)throw Error('Missing source hen clip '+name);v.action=v.mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1);v.action.clampWhenFinished=true;v.action.play();v.mode=a.mode;}
   v.action.enabled=true;v.action.paused=false;v.action.time=Math.min(v.action.getClip().duration,phase);v.mixer.update(0);v.wrapper.updateWorldMatrix(true,true);
  }
  function sample(id,a,m){
   const v=actors[HEN_IDS.indexOf(id)];pose(v,a,m.releaseTime);
   const body=v.lease.root.getObjectByName('Hen_Body');if(!body)throw Error('R08 body socket missing');
   const start=body.localToWorld(new T.Vector3(...m.bodyOffset)),rear=new T.Vector3(-1,0,0).transformDirection(v.wrapper.matrixWorld),end=start.clone().addScaledVector(rear,.018);
   const p=site.worldToLocal(start.toArray()),q=site.worldToLocal(end.toArray());q[1]=HEN_GROUND+m.groundOffset;
   return {start:p,end:q};
  }
  function syncProps(){
   if(!state)return;const live=new Set();
   for(const e of Object.values(state.world.henEvents??{})){if(e.kind==='egg'&&!(state.world.containers[e.id]?.egg>0))continue;live.add(e.id);let p=props.get(e.id);if(!p){p=new T.Mesh(...shared[e.kind]);p.name=e.id;p.receiveShadow=true;group.add(p);props.set(e.id,p);}
    const meta=HEN_ACTIONS[e.kind==='egg'?'lay':'defecate'],u=Math.min(1,e.age/meta.fallDuration);p.position.fromArray(e.start).lerp(new T.Vector3(...e.end),u);p.position.y=e.start[1]+(e.end[1]-e.start[1])*u*u;
    if(e.kind==='egg'){p.rotation.z=-Math.PI/2*Math.min(1,u*1.4);const r=Math.hypot(.0275*Math.cos(p.rotation.z),.0205*Math.sin(p.rotation.z));p.position.y=Math.max(HEN_GROUND+r,p.position.y);}
   }
   for(const [id,p] of props)if(!live.has(id)){p.removeFromParent();props.delete(id);}
  }
  function step(s,dt){if(closed)return;state=s;ensureHens(s);const p=site.worldToLocal(s.player.position);if(Math.hypot(p[0],p[2])>40)return;acc+=dt;while(acc>=.1-1e-9){acc=Math.max(0,acc-.1);stepHens(s,.1,{player:p,canStand:(x,z,lift)=>henStand(site,x,z,lift),sample});updates++;}}
  function render(camera,viewport=700,dt=.016){if(closed||!state)return;renderAt-=dt;const far=renderAt<=0;if(far)renderAt=.2;
   for(const v of actors){const a=state.world.actors[v.id],pos=site.localToWorld([a.x,HEN_GROUND,a.z]);const d=camera?camera.position.distanceTo(new T.Vector3(...pos)):10;
    if(d>45){v.wrapper.visible=false;continue;}v.mesh.castShadow=d<11;if(far||d<8){pose(v,a);if(far){const px=.38*viewport/(2*Math.tan((camera?.fov??60)*Math.PI/360)*Math.max(.15,d)),lod=chooseHenLOD(px,v.lod);if(lod!==v.lod){v.mesh.geometry=tiers[lod].geometry;v.mesh.material=tiers[lod].material;v.lod=lod;}}}
   }syncProps();
  }
  function nearbyEgg(p,best=null){if(!state)return best;const local=site.worldToLocal(p);if(!inHenRun(local[0],local[2],0)||Math.abs(local[1]-HEN_GROUND)>.55)return best;
   for(const e of Object.values(state.world.henEvents??{})){if(e.kind!=='egg'||e.age<.25||!state.world.containers[e.id]?.egg)continue;const d=Math.hypot(local[0]-e.end[0],local[2]-e.end[2]);if(d<1.15&&(!best||d<best.distance)&&[0,.25,.5,.75,1].every(t=>henStand(site,local[0]+(e.end[0]-local[0])*t,local[2]+(e.end[2]-local[2])*t)))best={id:e.id,type:'container',label:'Fresh egg',distance:d};}
   return best;
  }
  group.userData.wildlifeCount=actors.length;
  return {step,render,nearbyEgg,close,stats:()=>({actors:actors.length,active:actors.filter(v=>v.wrapper.visible).length,lods:[0,1,2].map(i=>actors.filter(v=>v.wrapper.visible&&v.lod===i).length),triangles:actors.reduce((n,v)=>n+(v.wrapper.visible?v.mesh.geometry.index.count/3:0),0),updates,props:props.size,records:state?HEN_IDS.map(id=>({id,...state.world.actors[id]})):[]}),actors};
 }catch(e){close();throw e;}
}
