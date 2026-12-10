import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../game/src/vendor/three.mjs';
import {RK} from '../game/src/assets/infrastructure/roads.mjs';
import {RK as JunctionKit} from '../game/src/assets/infrastructure/road-junction-core.mjs';
import {deriveConnectedRoadCore} from '../tools/extraction/derive-road-junction-core.mjs';
import {roadModulePlan,validateRoadPlan,createModularRoadSystem,roadPorts,transformRoadPoint} from '../game/src/world/modular-roads.mjs';
import {roads,roadNodes,scale,roadSection} from '../game/src/world/layout.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {movePlayer} from '../game/src/player/navigation.mjs';
test('supplied 32 road assets pass geometry and seams; derivative preserves source',()=>{
 const source=fs.readFileSync(new URL('../game/src/assets/infrastructure/roads.mjs',import.meta.url),'utf8'),derived=fs.readFileSync(new URL('../game/src/assets/infrastructure/road-junction-core.mjs',import.meta.url),'utf8');assert.equal(derived,deriveConnectedRoadCore(source));
 assert.equal(Object.keys(RK.defs).length,32);const v=RK.validate();assert.deepEqual(v.errors,[]);assert.equal(v.configurations,192);assert.ok(v.seams.tests>36000);console.log('Original road-kit QA',v.configurations,'configurations,',v.seams.tests,'seam samples');
 for(const openPorts of [['N','E'],['E','S'],['S','W'],['W','N']]){const d=JunctionKit.build('R03',{openPorts,lod:1});assert.equal(d.ports.length,2);assert.ok(d.metadata.triangles>0);assert.deepEqual(d.ports.map(p=>p.direction),openPorts.map(k=>({N:[0,0,-1],E:[1,0,0],S:[0,0,1],W:[-1,0,0]})[k]));}
});
test('all authored road edges covered by connected metric modules',()=>{
 const p=roadModulePlan(),v=validateRoadPlan(p);assert.deepEqual(v.errors,[]);assert.equal(v.connected,p.length);assert.equal(p.filter(q=>q.junction).length,Object.keys(roadNodes).length-2);assert.equal(p.filter(q=>q.corner).length,4);
 for(const r of roads){const rows=p.filter(q=>q.road===r.id),d=Math.hypot(r.to[0]-r.from[0],r.to[1]-r.from[1])*scale,margin=(['NR','SR'].includes(r.a)?0:roadSection.total/2)+(['NR','SR'].includes(r.b)?0:roadSection.total/2);assert.ok(Math.abs(rows.reduce((n,q)=>n+q.length,0)-(d-margin))<1e-6);}
 for(const q of p)for(const a of roadPorts(q))assert.ok(a.position.every(Number.isFinite));
 const q=p.find(q=>q.road==='WR-MR'&&q.asset==='R01'),edge=transformRoadPoint(q,[3.5,0,0]),walk=transformRoadPoint(q,[3.65,.15,0],'concrete');assert.ok(Math.abs(Math.hypot(edge[0]-q.x,edge[2]-q.z)-3.25)<1e-6);assert.ok(Math.abs(Math.hypot(walk[0]-q.x,walk[2]-q.z)-4.25)<1e-6);
});
test('native roads are sector-batched and their rendered curbs walkable',()=>{
 const materials=new Map(),keys=['asphalt2','asphaltSide','gutter','curb','concrete','joint','concreteSide','yellow2','white2','drainDark','iron','rust','repair','grateTexture','tactile','tactileDome'];for(const k of keys)materials.set(k,new T.MeshBasicMaterial());
 const parent=new T.Group(),r=createModularRoadSystem({parent,materials});
 try{const s=r.stats();assert.ok(s.triangles<180000&&s.triangles>50000);assert.ok(s.draws<350&&s.sectors<=25);assert.ok(s.features['storm-drain']>0&&s.features.pothole>0);
  const q=r.plan.find(q=>q.road==='WR-MR'&&q.asset==='R01'),c=transformRoadPoint(q,[0,0,0]),w=transformRoadPoint(q,[4.4,.15,0],'concrete');assert.ok(r.heightAt(c[0],c[2])>heightAt(c[0],c[2]));assert.ok(Math.abs(r.heightAt(w[0],w[2])-w[1])<.03);
  const world={modularRoads:r,stream:{activeBuildings:()=>[],canEnterCell:()=>true}},start=[c[0],r.heightAt(c[0],c[2]),c[2]],end=movePlayer(world,start,w[0]-c[0],w[2]-c[2]);assert.ok(Math.hypot(end[0]-w[0],end[2]-w[2])<.01);assert.ok(Math.abs(end[1]-r.heightAt(w[0],w[2]))<.01);
  assert.equal(r.heightAt(65,75),null);console.log('Hillview native roads',JSON.stringify(s));
 }finally{r.dispose();r.dispose();for(const m of materials.values())m.dispose();}assert.equal(parent.children.length,0);
});
