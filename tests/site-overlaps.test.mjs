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
