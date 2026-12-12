import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {inspectFaces,overlapArea} from '../tools/validation/site-overlaps.mjs';
import {createClinic} from '../game/src/world/district-extensions.mjs';
import {groundAt,canOccupy,movePlayer} from '../game/src/player/navigation.mjs';

test('coplanar clipping distinguishes butt joints, interpenetration and common exposed area',()=>{
 const a=[[0,0],[1,0],[0,1]];
 assert.equal(overlapArea(a,[[1,1],[1,0],[0,1]]),0);
 assert.equal(overlapArea(a,[[0,0],[0,1],[1,0]]),.5);
 assert.equal(overlapArea(a,[[.5,0],[1,0],[.5,1]]),.125);
 const root=new T.Group(),g=new T.BoxGeometry(1,1,1),m=new T.MeshBasicMaterial(),b=new T.Mesh(g,m);
 root.rotation.y=Math.PI/2;root.position.set(120,2,70);root.add(new T.Mesh(g,m),b);
 try{
  b.position.x=1;assert.equal(inspectFaces(root).candidates,0);
  b.position.set(.4,.4,.4);assert.equal(inspectFaces(root).candidates,0);
  b.position.set(.4,0,0);assert.ok(inspectFaces(root).candidates>0);
  b.visible=false;assert.equal(inspectFaces(root).candidates,0);
 }finally{m.dispose();g.dispose();}
});

test('C01 clinic landing and parapets join without double faces and support the full approach',async()=>{
 const site=await createClinic(),world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
 try{
  const parts=site.group.children.filter(o=>['Clinic slab','roof parapet','entry step'].includes(o.name));
  assert.equal(parts.length,6);
  const shell=new T.Group();for(const p of parts)shell.add(p.clone());
  shell.position.copy(site.group.position);shell.quaternion.copy(site.group.quaternion);
  assert.equal(inspectFaces(shell,{minArea:.0001}).candidates,0);
  const at=z=>site.localToWorld([0,.14,z]);
  for(const z of [-5.65,-5.27,-4.95,-4.9,-4.8,-4.7]){
   const [x,y,w]=at(z);
   assert.ok(Math.abs(groundAt(world,x,w,y)-y)<1e-6,'missing support at '+z);
  }
  assert.equal(canOccupy(world,at(-4.8)),false);
  assert.equal(site.group.setDoorState('MAIN_ENTRY','open'),true);
  assert.equal(canOccupy(world,at(-4.8)),true);
  const start=at(-5.6),end=at(-4.1),p=movePlayer(world,start,end[0]-start[0],end[2]-start[2]);
  assert.ok(Math.hypot(...p.map((v,i)=>v-end[i]))<.001);
 }finally{site.dispose();}
});

test('D01 roof terminates against all four facade interiors without sharing any exposed wall',async()=>{
 const {prepareHillviewMarket}=await import('../game/src/world/market-hillview.mjs');
 const model=prepareHillviewMarket(48291);
 const roof=model.parts.find(p=>p.mat==='roof'&&p.zone==='RoofAssembly');
 const walls=model.parts.filter(p=>p.zone.endsWith('Facade')&&p.kind==='wall'&&p.y+p.h/2>=6.5-1e-6);
 const overlap=(p,q,axis,size)=>Math.max(0,Math.min(p[axis]+p[size]/2,q[axis]+q[size]/2)-Math.max(p[axis]-p[size]/2,q[axis]-q[size]/2));
 assert.equal(new Set(walls.map(p=>p.zone)).size,4);
 let exposed=0;
 for(const wall of walls){
  const side=wall.d>wall.w,[a,w,b,d]=side?['x','w','z','d']:['z','d','x','w'];
  const outer=wall[a]+Math.sign(wall[a])*wall[w]/2;
  if(Math.abs(Math.abs(outer)-roof[w]/2)<1e-6)exposed+=overlap(roof,wall,b,d)*overlap(roof,wall,'y','h');
 }
 assert.equal(exposed,0,'coplanar exterior square metres');
 assert.deepEqual([roof.x,roof.y+roof.h/2,roof.z,roof.w,roof.d],[0,6.5,0,35.4,23.4]);
 for(const wall of walls){
  const [axis,size]=wall.d>wall.w?['x','w']:['z','d'];
  assert.ok(Math.abs(Math.abs(wall[axis])-wall[size]/2-roof[size]/2)<1e-6,'gap at '+wall.zone);
 }
});
