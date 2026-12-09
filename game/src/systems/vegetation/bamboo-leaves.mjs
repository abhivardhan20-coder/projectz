import * as T from '../../vendor/three.mjs';
import {bambooLeaf} from './laboratory-kernels.mjs';

// Interactive Bamboo V1's folded quad and settling/tumbling coefficients.
// One visual-only instance pool for the world instead of one pool per culm.
export function createBambooLeaves(groundAt,{capacity=16,seed=0x2404}={}){
 const v=()=>new T.Vector3(),wind=v(),dummy=new T.Object3D(),start=v();
 const slots=Array.from({length:capacity},()=>({life:0,p:v(),v:v(),rot:v(),spin:v()}));
 let mesh=null, clock=0, expired=false;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rand();
 function emit(plant){
  if(!plant||expired)return false;
  const p=slots.find(p=>p.life<=0);if(!p)return false;
  const {group,handle}=plant.asset, culms=handle.structure?.culms??[];
  const stems=culms.filter(c=>c.height>1.5&&!c.fallen);
  if(!stems.length)return false;
  const culm=stems[Math.min(stems.length-1,Math.floor(rand()*stems.length))];
  start.set(culm.base[0]+range(-.7,1.3),culm.base[1]+culm.height*range(.56,.82),culm.base[2]+range(-.8,.8));
  p.life=range(3,8);p.p.copy(group.localToWorld(start));p.v.set(range(-.15,.15),range(-.8,-.35),range(-.2,.2));
  p.rot.set(rand()*6,rand()*6,rand()*6);p.spin.set(range(-3,3),range(-3,3),range(-2,2));
  if(!mesh){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(bambooLeaf.positions,3));
   g.setIndex([...bambooLeaf.index]);g.computeVertexNormals();
   mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x78a153,roughness:.8,side:T.DoubleSide}),capacity);
   mesh.name='Hillview bamboo leaf drift';mesh.frustumCulled=false;mesh.count=0;
  }
  if(!mesh.parent)group.parent?.parent?.add(mesh);
  return true;
 }
 function tick(dt,time,weather,plant){
  if(plant){
   clock+=dt*(.2+weather.speed*.5+weather.gust*2);
   if(clock>=1){clock-=1;emit(plant);}
  }else clock=0;
  if(!mesh)return;
  wind.set(Math.cos(weather.angle),0,Math.sin(weather.angle));
  let count=0;
  for(let i=0;i<capacity;i++){
   const p=slots[i];if(p.life<=0)continue;
   p.life-=dt;p.p.addScaledVector(p.v,dt);p.p.addScaledVector(wind,dt*(.28+.42*weather.speed));
   p.p.x+=Math.sin(time*4+i)*dt*.25;p.rot.addScaledVector(p.spin,dt);
   if(p.life<=0||p.p.y<=groundAt(p.p.x,p.p.z)+.02){p.life=0;continue;}
   dummy.position.copy(p.p);dummy.rotation.set(p.rot.x,p.rot.y,p.rot.z);dummy.updateMatrix();
   mesh.setMatrixAt(count++,dummy.matrix);
  }
  mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true;
 }
 return {emit,tick,get count(){return mesh?.count??0;},dispose(){
  if(expired)return;expired=true;if(!mesh)return;mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
 }};
}
