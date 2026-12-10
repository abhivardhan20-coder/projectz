import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {Botany,Field,Runtime} from '../game/src/assets/environment/vegetation/grassland/index.mjs';
import {forgeGrassPresets,describeForgeGrass,createForgeGrassKit} from '../game/src/assets/environment/vegetation/grassland/forge-clumps.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

test('G33 supplies eight independent measured native presets including the technical clump',()=>{
 assert.equal(forgeGrassPresets.length,8);
 assert.equal(new Set(forgeGrassPresets.map(p=>p.botanicalId)).size,8);
 for(const p of forgeGrassPresets){
  assert.equal(Botany.getVariant(p.botanicalId).id,p.botanicalId);
  assert.deepEqual(describeForgeGrass(p.id),describeForgeGrass(p.id));
  const ds=[0,1,2].map(lod=>describeForgeGrass(p.id,{lod}));
  assert.ok(ds.every(d=>d.counts.drawCalls<=2&&d.counts.triangles>0));
  assert.ok(ds[0].counts.triangles>ds[1].counts.triangles&&ds[1].counts.triangles>ds[2].counts.triangles,p.id);
  assert.ok(Math.abs(Math.max(...ds[0].batches.map(b=>b.max[1]))-p.height)<.002);
  for(const d of ds)for(const b of d.batches){
   const g=Botany.makeBotanicalData(b.id,b.options);
   for(const [x,y,z,a,s] of b.rows)for(let i=0;i<g.positions.length;i+=3){
    const gx=g.positions[i],gz=g.positions[i+2];
    assert.ok(Math.abs(x+(Math.cos(a)*gx+Math.sin(a)*gz)*s)<=.401,p.id);
    assert.ok(Math.abs(z+(-Math.sin(a)*gx+Math.cos(a)*gz)*s)<=.401,p.id);
    assert.equal(y,0);
   }
  }
 }
 assert.throws(()=>describeForgeGrass('nonexistent'));
 assert.throws(()=>describeForgeGrass('lawn',{lod:6}));
});

test('G33 instanced scenes share donor material/geometry and can change or dispose independently',()=>{
 const restore=installCanvasDouble();
 const lib=new Runtime.BotanicalLibrary(T,{field:new Field.InteractionField({size:16,extent:3}),atlasTile:20});
 const kit=createForgeGrassKit(T,{library:lib});const a=kit.create('meadow'),b=kit.create('meadow');
 assert.ok(a.group.children.every(m=>m.isInstancedMesh));assert.notEqual(a.group.children[0],b.group.children[0]);
 assert.equal(a.group.children[0].geometry,b.group.children[0].geometry);
 assert.equal(a.group.children[0].material,b.group.children[0].material);
 let disposed=0;a.group.children[0].addEventListener('dispose',()=>disposed++);
 a.setLOD(2);assert.equal(disposed,1);assert.equal(b.metadata.lod,0);
 a.setState('cut');assert.ok(a.metadata.batches[0].max[1]<b.metadata.batches[0].max[1]*.18);
 kit.dispose();kit.dispose();assert.equal(a.group.children.length,0);assert.equal(b.group.children.length,0);
 assert.equal(lib.disposed,false);lib.dispose();restore();
});

test('native color field retains independent cut and trample, with shape recovery in lab state',()=>{
 const field=new Field.InteractionField({size:24,extent:2,origin:[-1,-1]});
 const paint=kind=>{field.stamp({x:0,z:0,radius:.32,strength:1,kind,dx:1,dt:.35});field.tick(0);};
 paint('trample');paint('cut');const before=field.snapshot();
 assert.ok(before.cells.some(([,crush,cut])=>crush>.35&&cut<.4));
 const loaded=new Field.InteractionField({size:24,extent:2,origin:[-1,-1]});
 loaded.restore(before);assert.deepEqual(loaded.snapshot(),before);
 for(let i=0;i<45;i++)loaded.tick(.15);
 const after=new Map(loaded.snapshot().cells.map(([id,c,u])=>[id,[c,u]]));
 for(const [id,c,u] of before.cells)if(after.has(id)){const [nc,nu]=after.get(id);assert.ok(nc<=c&&nu>=u);}
 assert.ok(loaded.snapshot().cells.some(([,c,u])=>c<.99&&u>.12));
});
