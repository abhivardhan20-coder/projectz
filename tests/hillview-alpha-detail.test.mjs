import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../game/src/vendor/three.mjs';
import {fitVisual,planMarketStock,marketContainers,createInteriorDetail} from '../game/src/world/interior-detail.mjs';
import {vistaPlan,createVista} from '../game/src/world/native-vista.mjs';
import {createAtmosphere} from '../game/src/host/atmosphere.mjs';
import {heightAt,terrainAllowsVegetation} from '../game/src/world/civil-mesh.mjs';
import {sites,scale,physicalRoadBounds,roads} from '../game/src/world/layout.mjs';
import {makeSiteLibrary,prepareMarket} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {createNativeTemplate} from '../game/src/assets/native/native-asset.mjs';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
import {newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('visual upgrade fits rotated native geometry inside original collider without enlarging it',()=>{const m=new T.Mesh(new T.BoxGeometry(.8,1,1.6),new T.MeshBasicMaterial());const fit=fitVisual(m,{center:[4,1,5],size:[1.65,1.2,.85]});assert.ok(fit);assert.ok(fit.bounds.min.x>=4-.825-.002&&fit.bounds.max.z<=5+.425+.002);assert.equal(fit.scale,1);const big=new T.Mesh(new T.BoxGeometry(3,3,3),m.material);assert.equal(fitVisual(big,{center:[0,0,0],size:[1,1,1]}),null);m.geometry.dispose();big.geometry.dispose();m.material.dispose();});
test('market plan uses original merchandise positions, real variant dimensions and stable container IDs',async()=>{const {preservedFood}=await import('../game/src/assets/equipment/food-equipment.mjs');const model=prepareMarket(42),batch={ps:model.products};const group={model,productMeshes:[batch]};const a=planMarketStock(group,preservedFood.definitions),b=planMarketStock(group,preservedFood.definitions);assert.deepEqual(a,b);assert.ok(a.length>=12&&a.length<=48);assert.ok(new Set(a.map(v=>v.index)).size===a.length);assert.ok(new Set(a.map(v=>v.asset)).size>=3);const containers=marketContainers(a,group),s=newGame([1,1,1]);for(const f of containers)registerContainer(s,f.id,f.loot);const f=containers[0],item=Object.keys(f.loot)[0];assert.equal(transfer(s,f.id,item,1),true);const loaded=validateSave(s);assert.equal(loaded.player.inventory[item],(item==='beans'?1:0)+1);assert.deepEqual(registerContainer(loaded,f.id,f.loot),s.world.containers[f.id]);console.log('Market planned native slots',a.length,'variants',new Set(a.map(v=>v.asset)).size,'containers',containers.length);});
test('vista is deterministic, stays off roads and parcels and retains bounded instance counts',async()=>{const reset=installCanvasDouble(),root=new T.Group(),errors=[],v=createVista({parent:root,onError:(...e)=>errors.push(e)});try{const specs=[{id:'T4-01',pad:3,radius:.2,height:5}];const p=vistaPlan(specs);assert.deepEqual(p,vistaPlan(specs));assert.ok(p.length>=25&&p.length<=220);for(const a of p)for(const b of sites.map(s=>s.bounds.map(n=>n*scale)).concat(roads.map(physicalRoadBounds)))assert.ok(a.x+a.pad<=b[0]||a.x-a.pad>=b[2]||a.z+a.pad<=b[1]||a.z-a.pad>=b[3]);v.tick();await v.whenIdle();assert.deepEqual(errors,[]);assert.ok(v.stats().trees>15);assert.ok(v.stats().draws<=9);assert.ok(root.children[0].children.every(m=>m.isInstancedMesh));console.log('Native skyline',v.stats());}finally{await v.close();reset();}assert.equal(root.children.length,0);});
test('atmosphere updates day and night uniforms, fog and lifetime',()=>{const s=new T.Scene();s.fog=new T.Fog(0xffffff,50,200);const camera=new T.PerspectiveCamera();camera.position.set(12,3,40);const a=createAtmosphere(s);a.update(camera,12,{rain:0});const day=s.fog.color.clone();a.update(camera,0,{rain:0});assert.ok(s.fog.color.r<day.r);assert.deepEqual(s.children[0].position.toArray(),camera.position.toArray());a.dispose();assert.equal(s.children.length,0);});
test('real converted furnishings upgrade inside authored colliders and leave loot and movement descriptors unchanged',async()=>{const reset=installCanvasDouble(),reg=JSON.parse(fs.readFileSync(new URL('../game/data/public-native-registry.json',import.meta.url),'utf8')),lib=createNativeLibrary(reg,{load:async url=>{const name=url.split('/').at(-1),root=new URL('../public/assets/native/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL(name,root),'utf8'));return createNativeTemplate(m,fs.readFileSync(new URL(m.geometryBuffer,root)),{images:m.images.map(()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1))});}});const sitesLib=makeSiteLibrary({textureSize:64}),f=createHomeFurnisher(lib,{useConverted:false,useWave:true}),errors=[],detail=createInteriorDetail(lib,{onError:(...e)=>errors.push(e)});let site;try{site=sitesLib.instantiate('A01');await f.furnish(site);const shapes=structuredClone(site.collision()),loot=site.furnishings.map(x=>[x.id,x.loot]);detail.register(site);for(let i=0;i<32;i++){detail.tick([site],{actorPosition:site.entry.position});await detail.whenIdle();}assert.deepEqual(errors,[]);assert.deepEqual(site.collision(),shapes);assert.deepEqual(site.furnishings.map(x=>[x.id,x.loot]),loot);assert.ok(detail.stats().replacements>=1);console.log('Native interior',detail.stats());detail.remove(site.id);assert.ok(site.furnishings.every(x=>!x.visualAsset));}finally{await detail.close();site?.dispose();f.dispose();sitesLib.dispose();assert.equal(await lib.close(),0);reset();}});

test('native supermarket visual detail mounts shared instances without owning persistent containers or respawning depleted stock',async()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64}),errors=[],detail=createInteriorDetail(null,{onError:(...e)=>errors.push(e)});let site;try{site=lib.instantiate('D01');const originalContainers=structuredClone(site.furnishings);detail.register(site);detail.tick([site],{actorPosition:site.entry.position});await detail.whenIdle();assert.deepEqual(errors,[]);assert.ok(detail.stats().marketSlots>=12);assert.ok(site.furnishings.length>=3);const groups=[];site.group.traverse(g=>{if(g.name.startsWith('Native shelf stock '))groups.push(g);});assert.deepEqual([...new Set(groups.map(g=>g.name))].sort(),['Native shelf stock PRES_CannedBeans','Native shelf stock PRES_CannedTomatoes']);const meshes=groups.flatMap(g=>g.children);assert.ok(meshes.every(m=>m.isInstancedMesh));const textures=new Set(meshes.map(m=>m.material?.map).filter(m=>m?.isCanvasTexture));assert.ok(textures.size>=2);assert.ok([...textures].every(t=>Math.max(t.image.width,t.image.height)<=512));const empty=Object.fromEntries(site.furnishings.map(f=>[f.id,{}]));detail.syncStock(empty);const matrix=new T.Matrix4();for(const m of meshes)for(let i=0;i<m.instanceMatrix.count;i++){m.getMatrixAt(i,matrix);assert.equal(matrix.elements[0],0);assert.equal(matrix.elements[5],0);assert.equal(matrix.elements[10],0);}detail.remove('D01');let remaining=0;site.group.traverse(g=>{if(g.name.startsWith('Native shelf stock '))remaining++;});assert.equal(remaining,0);assert.deepEqual(site.furnishings,originalContainers);for(const r of site.group.retail.rows){assert.equal(r.nativeReplacement,undefined);assert.equal(r.slot.occupied,false);if(!r.mesh)continue;r.mesh.getMatrixAt(r.index,matrix);assert.equal(matrix.elements[0],0);assert.equal(matrix.elements[5],0);assert.equal(matrix.elements[10],0);}console.log('Actual native stock batches',meshes.length,'texture maps',textures.size);}finally{await detail.close();site?.dispose();lib.dispose();reset();}});

test('MID south-east birch has one stable planted root, clear road geometry and the existing vista batches',async()=>{
 const restore=installCanvasDouble(),parent=new T.Group(),v=createVista({parent});
 try{
  v.tick();await v.whenIdle();
  const rows=v.placements().filter(p=>p.identity==='vista:MID-SE:birch');
  assert.equal(rows.length,1);
  const tree=rows[0];assert.equal(tree.id,'T3-04');
  assert.equal(tree.y,heightAt(tree.x,tree.z));
  assert.ok(terrainAllowsVegetation(tree.x,tree.z));
  const envelopes=sites.map(s=>s.bounds.map(v=>v*scale)).concat(roads.map(physicalRoadBounds));
  const clearance=p=>envelopes.every(([l,b,r,t])=>p.x<l||p.x>r||p.z<b||p.z>t);
  const matrix=new T.Matrix4(),at=new T.Vector3(),point=new T.Vector3();
  let parts=0;
  for(const mesh of parent.children[0].children){
   assert.ok(mesh.isInstancedMesh);
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);at.setFromMatrixPosition(matrix);
    if(Math.hypot(at.x-tree.x,at.z-tree.z)>.0001)continue;
    parts++;
    const coords=mesh.geometry.attributes.position;
    for(let n=0;n<coords.count;n++){
     point.fromBufferAttribute(coords,n).applyMatrix4(matrix);
     assert.ok(clearance(point));
    }
   }
  }
  assert.equal(parts,2);
  assert.equal(v.stats().draws,6);
  const camera=new T.PerspectiveCamera(43,16/9,.15,230);
  camera.position.set(149,5.8,194);
  const visibleParts=()=>{
   let count=0;
   for(const mesh of parent.children[0].children)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);at.setFromMatrixPosition(matrix);
    if(Math.hypot(at.x-tree.x,at.z-tree.z)<.0001)count++;
   }
   return count;
  };
  camera.lookAt(tree.x,tree.y+5,tree.z);camera.updateMatrixWorld();v.prepareCamera(camera);
  assert.equal(visibleParts(),2);
  camera.lookAt(149,5.8,214);camera.updateMatrixWorld();v.prepareCamera(camera);
  assert.equal(visibleParts(),0);
  assert.ok(v.obstructs([tree.x,tree.y,tree.z],{height:1.7,radius:.28}));
  assert.ok(!v.obstructs([tree.x,tree.y,tree.z+1.25],{height:1.7,radius:.28}));
  // The existing collision query permits escape, not deeper movement,
  // from a legacy position inside this newly planted root.
  const oldPosition=[tree.x,tree.y,tree.z];
  assert.ok(v.nearbyRoadsideRoot(oldPosition));
  assert.ok(!v.nearbyRoadsideRoot([tree.x,tree.y,tree.z+1.25]));
  const supported=p=>!v.obstructs(p,{height:1.68,radius:.23});
  const safe=await v.restoreRoadsidePosition(oldPosition,0,supported);
  assert.ok(safe[0]>tree.x+.9&&safe[0]<tree.x+1);
  assert.equal(safe[1],heightAt(safe[0],safe[2]));
  assert.equal(await v.restoreRoadsidePosition(safe,0,supported),null);
  assert.equal(await v.restoreRoadsidePosition([tree.x,tree.y+20,tree.z],0,supported),null);
  assert.equal(await v.restoreRoadsidePosition(oldPosition,0,()=>false),null);
  assert.ok(!v.obstructs([tree.x+.1,tree.y,tree.z],{height:1.7,radius:.28,from:oldPosition}));
  assert.ok(v.obstructs(oldPosition,{height:1.7,radius:.28,from:[tree.x+.6,tree.y,tree.z]}));
 }finally{await v.close();restore();}
 assert.equal(parent.children.length,0);
});

test('cloud banks retain the existing filtered sample budget and weather authority',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),atmosphere=createAtmosphere(scene);
 scene.fog=new T.Fog(0xffffff,22,250);
 const sky=scene.getObjectByName('Hillview atmosphere'),mat=sky.material,map=mat.uniforms.cloudMap.value;
 let retired=0;map.addEventListener('dispose',()=>retired++);
 try{
  assert.equal((mat.fragmentShader.match(/texture2D\(cloudMap/g)??[]).length,3);
  const states=[Object.freeze({cloudCover:0,rain:0}),Object.freeze({cloudCover:.43,rain:0,wetness:.33}),Object.freeze({cloudCover:.95,rain:0,wetness:.024}),Object.freeze({cloudCover:.90,rain:.5,wetness:.825})];
  const fog=[];
  for(const w of states){
   atmosphere.update(camera,16.25,w,58500);
   assert.equal(mat.uniforms.overcast.value,w.cloudCover);
   assert.equal(mat.uniforms.cloudMap.value,map);
   assert.equal(scene.getObjectByName('Hillview atmosphere'),sky);
   fog.push([scene.fog.near,scene.fog.far]);
  }
  assert.equal(fog[0][0],22);assert.deepEqual(fog[0],fog[1]);assert.ok(fog[2][1]<fog[1][1]);assert.ok(fog[3][1]<fog[2][1]);
 }finally{atmosphere.dispose();}
 assert.equal(retired,1);assert.equal(scene.children.length,0);
});

test('all added grove roots have clear footprints and permit supported legacy save recovery',async()=>{
 const restore=installCanvasDouble(),v=createVista();
 try{
  const {terrainRegions}=await import('../game/src/world/terrain-regions.mjs');
  const bounds=[...roads.map(physicalRoadBounds),...sites.map(s=>s.bounds.map(x=>x*scale)),
   ...terrainRegions.filter(r=>r.type==='parking').map(r=>r.bounds)];
  v.tick();await v.whenIdle();
  const groves=v.placements().filter(p=>p.identity?.startsWith('vista:grove:'));
  assert.equal(groves.length,21);assert.equal(v.stats().draws,6);
  const supported=p=>!v.obstructs(p,{height:1.68,radius:.23});
  for(const {x,y,z,pad,identity} of groves){
   assert.ok(bounds.every(([l,t,r,b])=>x+pad<=l||x-pad>=r||z+pad<=t||z-pad>=b),identity);
   const p=[x,y,z];assert.equal(y,heightAt(x,z));
   assert.ok(v.nearbyRoadsideRoot(p)&&!supported(p));
   for(const yaw of [0,1.34,3,5.7]){
    const safe=await v.restoreRoadsidePosition(p,yaw,supported);
    assert.ok(safe&&supported(safe)&&terrainAllowsVegetation(safe[0],safe[2]),identity);
    assert.equal(await v.restoreRoadsidePosition(safe,yaw,supported),null);
   }
   assert.equal(await v.restoreRoadsidePosition(p,0,()=>false),null);
  }
 }finally{await v.close();restore();}
});

test('all 21 grove placements keep rotated wood and foliage clear of parcels, parking and street envelopes',async()=>{
 const restore=installCanvasDouble(),parent=new T.Group(),vista=createVista({parent});
 try{
  vista.tick();await vista.whenIdle();
  const {terrainRegions}=await import('../game/src/world/terrain-regions.mjs');
  const exclusions=[...roads.map(physicalRoadBounds),...sites.map(s=>s.bounds.map(x=>x*scale)),
   ...terrainRegions.filter(t=>t.type==='parking').map(t=>t.bounds)];
  const trees=vista.placements().filter(t=>t.identity?.startsWith('vista:grove:'));
  const placed=new Map(trees.map(t=>[t,new Set()]));
  assert.equal(placed.size,21);
  const m=new T.Matrix4(),p=new T.Vector3(),box=new T.Box3();
  for(const mesh of parent.getObjectByName('Native woodland skyline').children){
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);
    const tree=trees.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<1e-4);
    if(!tree)continue;
    assert.ok(Math.abs(p.y-heightAt(tree.x,tree.z))<1e-5);
    placed.get(tree).add(mesh);
    const xyz=mesh.geometry.attributes.position;
    box.makeEmpty();
    for(let j=0;j<xyz.count;j++)box.expandByPoint(p.fromBufferAttribute(xyz,j).applyMatrix4(m));
    assert.ok(!box.isEmpty());
    for(const [x0,z0,x1,z1] of exclusions){
     assert.ok(box.max.x<=x0||box.min.x>=x1||box.max.z<=z0||box.min.z>=z1,tree.identity+' '+mesh.name);
    }
   }
  }
  for(const [t,parts] of placed)assert.equal(parts.size,2,t.identity);
 }finally{await vista.close();restore();}
 assert.equal(parent.children.length,0);
});
