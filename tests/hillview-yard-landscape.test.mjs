import test from 'node:test';import assert from 'node:assert/strict';
import {yardGrassPlan,yardPointAllowed} from '../game/src/world/yard-landscape.mjs';
import {yardPlan,createTownDressing} from '../game/src/world/town-dressing.mjs';
import {plantGrassClearance} from "../game/src/world/shrub-layout.mjs";
import {heightAt} from "../game/src/world/civil-mesh.mjs";
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('all residential and farm yards use deterministic native planting outside buildings and paths',()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});try{let total=0;for(const id of ['A01','A02','A03','A04','A05','A06','G01-HOUSE']){const a=lib.instantiate(id);try{const grass=yardGrassPlan(a);assert.deepEqual(grass,yardGrassPlan(a));const rows=grass.flatMap(p=>p.points);assert.ok(rows.length>=120&&rows.length<=320,id+': '+rows.length);assert.ok(grass.length>=3&&grass.length<=4);for(const p of rows){assert.ok(yardPointAllowed(a,p.x,p.z,.65));assert.ok(Number.isFinite(p.y+p.yaw+p.size));}assert.ok(yardPlan(a).filter(p=>p.key==='wave:shrubs-r02').length>=4,id);total+=rows.length;}finally{a.dispose();}}console.log('Native yard vegetation instances',total);assert.ok(total>=840);}finally{lib.dispose();reset();}});
test('native yard grass is installed as real instanced mesh and disposed with its parcel',async()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),errors=[],town=createTownDressing({onError:(...e)=>errors.push(e)});let a;try{a=lib.instantiate('A01');town.registerSite(a);town.tick([],[a],{actorPosition:a.entry.position});await town.whenIdle();assert.deepEqual(errors,[]);assert.ok(town.stats().yardGrass>0);let batch;a.group.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Streamed meadow'))batch=o;});assert.ok(batch?.count>0);town.removeSite(a.id);assert.equal(town.stats().yardGrass,0);}finally{await town.close();a?.dispose();lib.dispose();reset();}});
test('residential front drifts move only decorative instances using the same active draw batches',()=>{
 const restore=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});
 const movedBySite={};
 try{
  for(const id of ['A01','A02','A03','A04','A05','A06','G01-HOUSE']){
   const a=lib.instantiate(id),clear=plantGrassClearance(yardPlan(a).filter(p=>p.key==='wave:shrubs-r02'));
   const old=yardGrassPlan(a,{clear,frontageDrifts:false}),next=yardGrassPlan(a,{clear});
   assert.deepEqual(next,yardGrassPlan(a,{clear}));
   assert.deepEqual(next.map(g=>[g.id,g.identity,g.points.filter(clear).length]),old.map(g=>[g.id,g.identity,g.points.filter(clear).length]));
   if(id==='G01-HOUSE')assert.deepEqual(next,old);
   movedBySite[id]=0;
   for(let i=0;i<next.length;i++)for(let j=0;j<next[i].points.length;j++){
    const p=next[i].points[j],oldPoint=old[i].points[j];
    if(!p.frontage){assert.deepEqual(p,oldPoint);continue;}
    assert.ok(clear(p)&&clear(oldPoint)&&yardPointAllowed(a,p.x,p.z,.70));
    const drive=a.group.userData.anchors.find(q=>q.id==='DRIVEWAY');
    if(drive){
     const [x,,z]=a.localToWorld(drive.position),[dx,,dz]=a.entry.direction;
     assert.ok((p.x-x)*dx+(p.z-z)*dz<-.70||Math.abs((p.x-x)*dz-(p.z-z)*dx)>=2.42,id);
    }
    assert.equal(p.y,heightAt(p.x,p.z)-.007);
    assert.ok(a.entry.direction[0]*(p.x-a.entry.position[0])+a.entry.direction[2]*(p.z-a.entry.position[2])>0);
    assert.ok(a.entry.direction[0]*(oldPoint.x-a.entry.position[0])+a.entry.direction[2]*(oldPoint.z-a.entry.position[2])<-3);
    movedBySite[id]++;
   }
   a.dispose();
  }
  assert.deepEqual(movedBySite,{A01:9,A02:39,A03:35,A04:22,A05:18,A06:10,"G01-HOUSE":0});
 }finally{lib.dispose();restore();}
});

test('G01 native fence-edge grass is deterministic, grounded and leaves the run entrance open',async()=>{
 const {createFarm}=await import('../game/src/world/district-extensions.mjs');
 const {HEN_GROUND,inHenRun}=await import('../game/src/gameplay/hen-state.mjs');
 const reset=installCanvasDouble();let farm;
 try{
  farm=await createFarm();
  const rows=yardGrassPlan(farm);
  assert.deepEqual(rows,yardGrassPlan(farm));
  assert.equal(rows.length,1);assert.equal(rows[0].id,'G2-04');
  assert.ok(rows[0].points.length>=20&&rows[0].points.length<=40);
  assert.deepEqual(yardGrassPlan(farm,{clear:()=>false}),[]);
  for(const p of rows[0].points){
   const [x,y,z]=farm.worldToLocal([p.x,p.y,p.z]);
   assert.ok(inHenRun(x,z));
   assert.ok(Math.abs(y-HEN_GROUND+.003)<1e-7);
   assert.ok(Math.abs(x)>6.9||Math.abs(z)>4.9);
   assert.ok(z>=-4.7||Math.abs(x+2)>=1.7);
  }
 }finally{farm?.dispose();reset();}
});
