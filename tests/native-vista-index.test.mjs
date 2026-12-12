import test from 'node:test';import assert from 'node:assert/strict';
import {vistaPlan,createVista} from '../game/src/world/native-vista.mjs';
import {sites,roads,scale,physicalRoadBounds} from '../game/src/world/layout.mjs';
import {heightAt,surfaceAt} from '../game/src/world/civil-mesh.mjs';
import {dressingPlan} from '../game/src/world/hillview-terrain-dressing.mjs';
import {townPlan} from '../game/src/world/town-dressing.mjs';
import * as T from '../game/src/vendor/three.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
// Frozen exhaustive reference from the preceding main revision. Compare complete
// ordered records, not only counts: RNG consumption, orientation and scale matter.
const envelopes=sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds));
const ids=['T3-04','T4-01','T4-09'];
const overlaps=(x,z,p,b)=>x+p>b[0]&&x-p<b[2]&&z+p>b[1]&&z-p<b[3];
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function legacyVistaPlan(specs){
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
test('spatially indexed vista produces identical ordered placement records on the real Hillview layout',()=>{
 const samples=[[{id:'T4-01',pad:3,radius:.2,height:5}],[{id:'T3-04',pad:5.3,radius:.42,height:10},{id:'T4-01',pad:2.6,radius:.22,height:5.5},{id:'T4-09',pad:4.8,radius:.34,height:8}],[{id:'large',pad:9.8,radius:.9,height:15},{id:'small',pad:1.7,radius:.12,height:3}]];
 for(const specs of samples){const expected=legacyVistaPlan(specs);assert.ok(expected.length>0);assert.deepEqual(vistaPlan(specs),expected);}
 assert.deepEqual(vistaPlan([]),[]);
});
test('actual native woodland index owns collision only for its live placement lifetime',async()=>{
 const reset=installCanvasDouble(),root=new T.Group(),errors=[],v=createVista({parent:root,onError:(...e)=>errors.push(e)});
 let first;
 try{
  const config={radius:.23,height:1.68};assert.equal(v.obstructs([60,5,60],config),false);
  v.tick();await v.whenIdle();assert.deepEqual(errors,[]);assert.ok(v.placements().length>15);
  for(const b of v.placements())assert.equal(v.obstructs([b.x,b.y,b.z],config),true,b.id);
  const tree=v.placements()[0];first=[tree.x,tree.y,tree.z];
 }finally{await v.close();reset();}
 assert.equal(v.placements().length,0);assert.equal(v.obstructs(first,{radius:.23,height:1.68}),false);assert.equal(root.children.length,0);
});

test('failed woodland instance allocation never publishes invisible colliders or leaks partially built meshes',async()=>{
 const reset=installCanvasDouble(),root=new T.Group(),errors=[],v=createVista({parent:root,onError:(...e)=>errors.push(e)});
 const compute=T.InstancedMesh.prototype.computeBoundingSphere,dispose=T.InstancedMesh.prototype.dispose;let created=0,released=0;
 T.InstancedMesh.prototype.computeBoundingSphere=function(){if(this.name.startsWith('Vista ')){created++;if(created===2)throw Error('Injected vista bounding failure');}return compute.call(this);};
 T.InstancedMesh.prototype.dispose=function(){if(this.name.startsWith('Vista '))released++;return dispose.call(this);};
 try{
  v.tick();await v.whenIdle();
  assert.equal(created,2);assert.equal(released,2);assert.equal(errors.length,1);assert.match(errors[0][2].message,/Injected vista bounding failure/);
  assert.deepEqual(v.stats(),{trees:0,draws:0});assert.deepEqual(v.placements(),[]);
  assert.equal(root.children[0].children.length,0);
  // No published collision can remain anywhere in the failed plan.
  for(let x=1;x<300;x+=3)for(let z=1;z<300;z+=3)assert.equal(v.obstructs([x,heightAt(x,z),z],{radius:.23,height:1.68}),false);
 }finally{await v.close();T.InstancedMesh.prototype.computeBoundingSphere=compute;T.InstancedMesh.prototype.dispose=dispose;reset();}
 assert.equal(root.children.length,0);assert.equal(released,created);
});
test('closing vista during asynchronous construction never publishes late geometry',async()=>{
 const reset=installCanvasDouble(),root=new T.Group(),errors=[],v=createVista({parent:root,onError:(...e)=>errors.push(e)});
 try{v.tick();await v.close();await v.whenIdle();assert.deepEqual(v.stats(),{trees:0,draws:0});assert.equal(root.children.length,0);assert.deepEqual(errors,[]);}finally{await v.close();reset();}
});

test('vista culls only off-camera instances and restores original transforms when the view changes',async()=>{
 const {createVistaCuller}=await import('../game/src/world/native-vista.mjs');
 const T=await import('../game/src/vendor/three.mjs');
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
 for(const [i,z] of [-10,10,-20].entries())mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z));
 mesh.computeBoundingSphere();
 const cull=createVistaCuller([mesh]),camera=new T.PerspectiveCamera(66,16/9,.1,230);
 const visible=angle=>{
  camera.rotation.y=angle;camera.updateMatrixWorld();cull(camera);
  return Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[16*i+14]);
 };
 try{
  assert.deepEqual(visible(0),[-10,-20]);
  const v=mesh.instanceMatrix.version;assert.deepEqual(visible(0),[-10,-20]);assert.equal(mesh.instanceMatrix.version,v);
  assert.deepEqual(visible(Math.PI),[10]);assert.deepEqual(visible(Math.PI/2),[]);
  assert.deepEqual(visible(0),[-10,-20]);
 }finally{mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
});

test('gust culling retains every swept blade and its seeded tint across turns',async()=>{
 const {undergrowth}=await import('../game/src/world/undergrowth.mjs');
 const camera=new T.PerspectiveCamera(42.99566141876367,16/9,.15,230);
 camera.position.set(269.50215467163804,2.541874332846833,150.56);
 const planes=new T.Frustum(),clip=new T.Matrix4(),m=new T.Matrix4(),vertex=new T.Vector3();
 let gustTriangles=0;
 for(const id of ['9:4','9:5']){
  const group=new T.Group(),layer=undergrowth({id,group}),mesh=group.getObjectByName('Estuary sedges');
  const g=mesh.geometry,xyz=g.attributes.position;
  const matrix=mesh.instanceMatrix.array.slice(),tints=mesh.instanceColor.array.slice();
  group.updateMatrixWorld(true);
  try{
   for(const [yaw,wind] of [[-Math.PI/2,[5.2539,1.3116]],[.85,[0,0]],[-2.4,[8,-3]],[-Math.PI/2,[0,0]]]){
    camera.rotation.set(-.36,yaw,0,'YXZ');camera.updateMatrixWorld(true);
    planes.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    layer.tick({camera,quality:'high',wind},1.2);layer.prepareCamera(camera);
    if(yaw===-Math.PI/2&&wind[0])gustTriangles+=mesh.count*g.index.count/3;
    const retained=new Set();
    for(let j=0;j<mesh.count;j++){
     mesh.getMatrixAt(j,m);
     const i=matrix.findIndex((v,k)=>k%16===12&&v===m.elements[12]&&matrix[k+2]===m.elements[14]);
     assert.ok(i>=0);
     const source=(i-12)/16;
     retained.add(source);
     assert.deepEqual(mesh.instanceColor.array.slice(3*j,3*j+3),tints.slice(3*source,3*source+3));
    }
    for(let j=0;j<matrix.length/16;j++){
     if(retained.has(j))continue;
     m.fromArray(matrix,16*j);
     const a=m.elements,dx=.044*(a[0]*wind[0]+a[2]*wind[1]),dz=.044*(a[8]*wind[0]+a[10]*wind[1]);
     // At least one plane must exclude the whole cluster even at both
     // extrema of the wind function, including all connecting triangles.
     assert.ok(planes.planes.some(plane=>{
      for(let k=0;k<xyz.count;k++)for(const swing of [-.28,1]){
       vertex.fromBufferAttribute(xyz,k);
       const amount=vertex.y*vertex.y*swing;
       vertex.x+=amount*dx;vertex.z+=amount*dz;
       if(plane.distanceToPoint(vertex.applyMatrix4(m))>=0)return false;
      }
      return true;
     }),id+' '+j);
    }
   }
  }finally{layer.dispose();}
 }
 assert.ok(gustTriangles>0&&gustTriangles<25000,'gusted sedges '+gustTriangles);
});
