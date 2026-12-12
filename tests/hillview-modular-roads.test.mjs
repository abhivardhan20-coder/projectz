import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../game/src/vendor/three.mjs';
import {RK,RoadAssetFactory} from '../game/src/assets/infrastructure/roads.mjs';
import {RK as JunctionKit} from '../game/src/assets/infrastructure/road-junction-core.mjs';
import {deriveConnectedRoadCore} from '../tools/extraction/derive-road-junction-core.mjs';
import {roadModulePlan,roadTuft,validateRoadPlan,createModularRoadSystem,buildRoads,roadPorts,transformRoadPoint,addHeightTriangles,drapeRoadPaint,GameplayRoadMaterials,ROAD_TEXTURE_POLICY} from '../game/src/world/modular-roads.mjs';
import {roads,roadNodes,scale,roadSection} from '../game/src/world/layout.mjs';
import {heightAt,surfaceAt,terrainAllowsVegetation} from '../game/src/world/civil-mesh.mjs';
import {movePlayer} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
import {roadPaintUV,rasterPaintCoverage,createRoadPaintAtlas,roadSurfaceUV} from '../game/src/world/road-paint-atlas.mjs';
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
 try{const s=r.stats();assert.ok(s.triangles<180000&&s.triangles>50000);assert.ok(s.draws<350&&s.sectors<=25);assert.ok(s.features['storm-drain']>0&&s.features.pothole>0);assert.ok(s.paintCoverage>.97&&s.paintCoverage<1.03,'Paint must cover its authored pavement footprint: '+s.paintCoverage);
  const q=r.plan.find(q=>q.road==='WR-MR'&&q.asset==='R01'),c=transformRoadPoint(q,[0,0,0]),w=transformRoadPoint(q,[4.4,.15,0],'concrete');assert.ok(r.heightAt(c[0],c[2])>heightAt(c[0],c[2]));assert.ok(Math.abs(r.heightAt(w[0],w[2])-w[1])<.03);
  const world={modularRoads:r,stream:{activeBuildings:()=>[],canEnterCell:()=>true}},start=[c[0],r.heightAt(c[0],c[2]),c[2]],end=movePlayer(world,start,w[0]-c[0],w[2]-c[2]);assert.ok(Math.hypot(end[0]-w[0],end[2]-w[2])<.01);assert.ok(Math.abs(end[1]-r.heightAt(w[0],w[2]))<.01);
  assert.equal(r.heightAt(65,75),null);console.log('Hillview native roads',JSON.stringify(s));
 }finally{r.dispose();r.dispose();for(const m of materials.values())m.dispose();}assert.equal(parent.children.length,0);
});

test('25-grid-unit road render batches preserve features and road surface heights',()=>{
 const keys=['asphalt2','asphaltSide','gutter','curb','concrete','joint','concreteSide','yellow2','white2','drainDark','iron','rust','repair','grateTexture','tactile','tactileDome'];
 const material=new T.MeshBasicMaterial(),materials=new Map(keys.map(k=>[k,material]));
 const before=createModularRoadSystem({materials,sectorSize:60}),after=createModularRoadSystem({materials});
 try{
  const a=before.stats(),b=after.stats();
  for(const field of ['modules','triangles','plants','features','connected'])assert.deepEqual(b[field],a[field]);
  assert.ok(b.draws<a.draws&&b.sectors<a.sectors);
  const camera=new T.PerspectiveCamera(66,16/9,.15,230);
  camera.position.set(15,heightAt(15,142)+1.62,142);camera.rotation.y=.10598435798959989;camera.updateMatrixWorld();
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const submissions=r=>{
   let draws=0,triangles=0;r.root.updateMatrixWorld();r.update({camera,quality:'low'});
   r.root.traverseVisible(m=>{if(m.isMesh&&frustum.intersectsObject(m)){draws++;triangles+=m.geometry.index.count/3;}});
   return {draws,triangles};
  };
  const oldView=submissions(before),newView=submissions(after);
  assert.ok(oldView.draws>0&&newView.draws>0&&newView.draws<oldView.draws);
  assert.ok(newView.triangles<=oldView.triangles);
  console.log('Woodland checkpoint road work:',oldView,newView);

  for(const road of after.plan)for(const x of [-4,-2,0,2,4])for(const z of [-4,-2,0,2,4]){
   const [X,,Z]=transformRoadPoint(road,[x,0,z]);
   assert.equal(after.heightAt(X,Z),before.heightAt(X,Z));
  }
 }finally{before.dispose();after.dispose();material.dispose();}
});

test('lane paint conforms to every actual pavement plane across a grade break',()=>{
 // Two adjacent planes meet at x=1. A single long decal cannot interpolate
 // its height through the break without being buried or floating.
 const p=new Float32Array([0,0,0,0,0,1,1,0,0,1,0,1,2,1,0,2,1,1]),index=new Map();
 addHeightTriangles(index,p,[0,1,2,2,1,3,2,3,4,4,3,5]);
 const original={p:[.2,.004,.2,.2,.004,.8,1.8,.804,.2,1.8,.804,.8],c:Array(12).fill(1),i:[0,1,2,2,1,3]};
 const b=drapeRoadPaint(original,index);
 const measured=drapeRoadPaint(original,index,{coverageOnly:true});
 assert.equal(measured.sourceArea,b.sourceArea);
 assert.equal(measured.coveredArea,b.coveredArea);
 assert.equal(measured.i.length+measured.p.length+measured.c.length+measured.uv.length,0);
 assert.ok(Math.abs(b.sourceArea-.96)<1e-8);
 assert.ok(Math.abs(b.coveredArea-b.sourceArea)<1e-8);
 assert.ok(b.i.length>original.i.length);
 for(let i=0;i<b.i.length;i+=3){
  let x=0,y=0;for(let k=0;k<3;k++){const v=b.i[i+k]*3;x+=b.p[v]/3;y+=b.p[v+1]/3;assert.ok(Math.abs(b.p[v+1]-Math.max(0,b.p[v]-1)-.008)<1e-7);}
  assert.ok(Math.abs(y-Math.max(0,x-1)-.008)<1e-7);
 }
 assert.equal(drapeRoadPaint(original,new Map()).i.length,0);
});

test('real road materials use dense metric UVs, complete mip chains and independent opaque paint',()=>{
 const reset=installCanvasDouble();let lib;
 try{
  lib=new GameplayRoadMaterials({capabilities:{getMaxAnisotropy:()=>16}});
  const asphalt=lib.materials.get('asphalt2'),gutter=lib.materials.get('gutter'),repair=lib.materials.get('repair');
  assert.equal(ROAD_TEXTURE_POLICY.asphaltSize/ROAD_TEXTURE_POLICY.asphaltMetres,160);
  for(const [mat,size,span] of [[asphalt,512,3.2],[gutter,256,2],[repair,128,1.25]])for(const key of ['map','normalMap','roughnessMap','aoMap']){
   const t=mat[key];assert.equal(t.image.width,size);assert.equal(t.image.height,size);assert.equal(t.repeat.x,1/span);assert.equal(t.repeat.y,1/span);
   assert.equal(t.anisotropy,16);assert.equal(t.wrapS,T.RepeatWrapping);assert.equal(t.wrapT,T.RepeatWrapping);
   assert.equal(t.minFilter,T.LinearMipmapLinearFilter);assert.equal(t.magFilter,T.LinearFilter);assert.equal(t.generateMipmaps,true);assert.equal(t.userData.hillviewRoadSampling,true);
  }
  for(const k of ['yellow2','white2']){
   const m=lib.materials.get(k),t=m.map;assert.notEqual(t,asphalt.map);assert.equal(m.alphaTest,0);assert.equal(m.transparent,false);assert.equal(t.image.width,256);assert.equal(t.generateMipmaps,true);assert.equal(t.anisotropy,16);
   const data=t.image.data;for(let i=3;i<data.length;i+=4)assert.equal(data[i],255,'paint mip source must have opaque pixels');
   assert.ok(new Set(data.filter((_,i)=>i%4===0)).size>5,'retain material color variation');
  }
 }finally{lib?.dispose();reset();}
});

test('coverage raster retains the full width and partial edge samples of a subpixel line',()=>{
 const q={id:'test',x:30,z:20,rotation:Math.PI/2,length:10};
 assert.deepEqual(roadPaintUV(q,30,20),[.5,.5]);
 assert.deepEqual(roadPaintUV(q,35,20),[.5,1]);
 const tris=[[.46,0,.47,0,.47,1],[.46,0,.47,1,.46,1]];
 const bits=rasterPaintCoverage(tris,64);assert.ok(bits.some(n=>n>0&&n<65535));
 const count=n=>{let v=0;for(let i=0;i<16;i++)v+=(n>>i)&1;return v;};
 const coverage=bits.reduce((a,b)=>a+count(b),0)/(64*64*16);assert.ok(Math.abs(coverage-.01)<.004);
 for(let y=0;y<64;y++)assert.ok(bits.subarray(y*64,y*64+64).some(v=>v>0),'continuous coverage at row '+y);
 const records=[{id:'a',yellow:tris,white:[]},{id:'b',yellow:tris,white:[]}],atlas=createRoadPaintAtlas(records,16);
 try{const t=atlas.texture,stats=atlas.stats();assert.equal(stats.patterns,1);assert.equal(stats.modules,2);assert.deepEqual(atlas.uv('a',.5,.5),atlas.uv('b',.5,.5));assert.equal(t.generateMipmaps,true);assert.equal(t.minFilter,T.LinearMipmapLinearFilter);assert.equal(t.colorSpace,T.NoColorSpace);assert.equal(t.anisotropy,16);assert.ok(stats.partialTexels>0);for(let i=0;i<t.image.data.length;i+=4)if(t.image.data[i+3]===0)assert.deepEqual([...t.image.data.subarray(i,i+3)],[0,0,0]);}finally{atlas.dispose();}
 assert.deepEqual(roadSurfaceUV(1,2,3,0,1,0),[1,3]);assert.deepEqual(roadSurfaceUV(1,2,3,1,0,0),[3,2]);assert.deepEqual(roadSurfaceUV(1,2,3,0,0,-1),[1,2]);
});
test('actual runtime road sectors render authored paint through one mipmapped atlas, not thin overlay meshes',()=>{
 const reset=installCanvasDouble();let roads;
 try{
  roads=createModularRoadSystem({renderer:{capabilities:{getMaxAnisotropy:()=>16}}});
  const s=roads.stats();assert.equal(s.paintAtlas.mode,'mipmapped-coverage');assert.equal(s.paintAtlas.modules,s.modules);assert.ok(s.paintAtlas.patterns<s.modules&&s.paintAtlas.partialTexels>0);assert.ok(s.paintAtlas.bytes<=16*1024*1024);assert.ok(s.paintCoverage>.97&&s.paintCoverage<1.03);assert.ok(s.triangles<180000&&s.draws<350);
  let asphalt=0;
  roads.root.traverse(o=>{if(!o.isMesh)return;assert.ok(!['Modular road yellow2','Modular road white2'].includes(o.name));if(!['Modular road asphalt2','Modular road gutter'].includes(o.name))return;asphalt++;const a=o.geometry.getAttribute('roadPaintUV');assert.equal(a.count,o.geometry.attributes.position.count);assert.equal(a.itemSize,3);
   assert.ok(a.array.every((v,i)=>i%3===2?Number.isInteger(v)&&v>=0&&v<s.paintAtlas.patterns:Number.isFinite(v)&&v>=0&&v<=1));
   const idx=o.geometry.index.array;
   for(let i=0;i<idx.length;i+=3){
    assert.equal(a.getZ(idx[i]),a.getZ(idx[i+1]));
    assert.equal(a.getZ(idx[i]),a.getZ(idx[i+2]));
   }
   const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};o.material.onBeforeCompile(shader);assert.equal(shader.uniforms.pzRoadPaint.value.name,'Hillview road paint coverage atlas');assert.match(shader.fragmentShader,/uniform highp sampler2DArray pzRoadPaint;/);assert.match(shader.fragmentShader,/texture\(pzRoadPaint,vRoadPaintUV\)/);});
  assert.ok(asphalt>0);console.log('Coverage filtered Hillview roads',JSON.stringify(s));
 }finally{roads?.dispose();reset();}
});

test('independent road mip chains keep a blank pattern clear next to solid paint',()=>{
 const full=[[0,0,1,0,1,1],[0,0,1,1,0,1]],blank={yellow:[],white:[]};
 const atlas=createRoadPaintAtlas([{id:'paint',...blank,yellow:full},{id:'clear',...blank},{id:'other',...blank}]);
 try{
  const {data,width,height,depth}=atlas.texture.image;
  assert.ok(atlas.texture.isDataArrayTexture&&atlas.texture.generateMipmaps);
  assert.equal(depth,2);
  assert.deepEqual(atlas.uv('clear',1,1),atlas.uv('other',1,1));
  for(const [name,expected] of [['paint',255],['clear',0]]){
   const layer=atlas.uv(name,0,0)[2],start=layer*width*height*4;
   let sum=0;
   for(let i=start+3;i<start+width*height*4;i+=4)sum+=data[i];
   assert.equal(sum/(width*height),expected);
  }
 }finally{atlas.dispose();}
});

test('Road sectors leave the forward view beyond the east kerb and reappear when turning back',()=>{
 const restore=installCanvasDouble();
 const s=createModularRoadSystem({renderer:{capabilities:{getMaxAnisotropy:()=>16}}});
 try{
  const c=new T.PerspectiveCamera(43,16/9,.1,260);
  c.position.set(269.38,1.873,150.56);
  for(const sign of [-1,1,-1]){
   c.rotation.set(-.1,sign*Math.PI/2,0,'YXZ');c.updateMatrixWorld();s.prepareCamera(c);
   assert.equal(s.root.children.some(g=>g.visible),sign>0);
   assert.equal(s.stats().connected,156);
  }
 }finally{s.dispose();restore();}
});


test('Roadside grass grows outside exact pavement, including turning junctions',()=>{
 const restore=installCanvasDouble(),r=createModularRoadSystem(),directions=new Set(),midApproaches=new Set(),rows=[];
 const [midX,midZ]=roadNodes.MID.map(v=>v*scale);
 let seedCount=0,pavedOld=0;
 try{
  for(const q of r.plan){
   const model=(q.junction?JunctionKit:RK).build(q.asset,{seed:q.seed,lod:q.lod,wearLevel:2,markingStyle:'double-yellow',potholes:true,
    stormDrains:q.stormDrains,vegetationDensity:.7,rotation:q.rotation,worldX:q.x,worldZ:q.z,openPorts:q.openPorts});
   for(const v of model.vegetation){
    seedCount++;
    const [px,,pz]=transformRoadPoint(q,v.p,'concrete');
    if(r.heightAt(px,pz)!==null)pavedOld++;
    const tuft=roadTuft(q,v,r.heightAt);
    assert.deepEqual(roadTuft(q,v,r.heightAt),tuft);
    if(!tuft)continue;
    rows.push(tuft);
    const [x,y,z]=tuft.p;
    assert.ok(Math.hypot(x-px,z-pz)<=.65201);
    assert.equal(y,heightAt(x,z)-.009);
    for(const dx of [-.125,0,.125])for(const dz of [-.125,0,.125]){
     assert.equal(r.heightAt(x+dx,z+dz),null);
     assert.ok(['grass','woodland'].includes(surfaceAt(x+dx,z+dz)));
     assert.ok(terrainAllowsVegetation(x+dx,z+dz));
    }
    assert.ok(tuft.h>0&&tuft.h<=.225&&tuft.w>0&&tuft.w<=.04);
    if(!q.junction){
     directions.add(Math.abs(Math.sin(q.rotation))>.5?(z>pz?'south':'north'):(x>px?'east':'west'));
     if(q.road.split('-').includes('MID')&&Math.hypot(q.x-midX,q.z-midZ)<13)midApproaches.add(q.road);
    }
   }
  }
  for(const side of ['north','east','south','west'])assert.ok(directions.has(side),side);
  assert.deepEqual([...midApproaches].sort(),roads.filter(q=>q.a==='MID'||q.b==='MID').map(q=>q.id).sort());
  assert.ok(pavedOld>seedCount*.95);
  assert.equal(rows.length,r.stats().plants);
  assert.ok(rows.length<=seedCount&&rows.length>=seedCount*.9);
  assert.ok(new Set(rows.map(x=>x.color.join(','))).size>50);
  assert.equal(roadTuft(r.plan[0],{p:[4.9,.15,4.9],h:.1,w:.03,angle:0,color:[.55,.65,.39]},()=>.14),null);
  const b=new T.Box3(),m=new T.Matrix4(),p=new T.Vector3(),center=new T.Vector3();
  let mounted=0;
  r.root.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;mounted+=mesh.count;
   assert.equal(mesh.geometry.index.count/3,9);assert.equal(mesh.castShadow,false);
   const positions=mesh.geometry.attributes.position;
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);center.setFromMatrixPosition(m);b.makeEmpty();
    for(let j=0;j<positions.count;j++){
     p.fromBufferAttribute(positions,j).applyMatrix4(m);
     assert.ok(Math.hypot(p.x-center.x,p.z-center.z)<=.125);
     assert.equal(r.heightAt(p.x,p.z),null);
     b.expandByPoint(p);
    }
    assert.ok(Math.abs(b.min.y-center.y)<1e-5&&b.max.y-b.min.y<=.22501);
   }
  });
  assert.equal(mounted,rows.length);
  assert.equal(r.stats().draws,184);
  assert.ok(r.stats().triangles<=136346);
  console.log('Grounded foliage',rows.length,'/',seedCount,'legacy paved roots:',pavedOld,'road draws:',r.stats().draws);
 }finally{r.dispose();restore();}
});


test('Roadside instances use separate host geometry without changing the selected donor',()=>{
 const source=fs.readFileSync(new URL('../game/src/assets/infrastructure/roads.mjs',import.meta.url));
 assert.equal(createHash('sha256').update(source).digest('hex'),'88235c9f7af395896ec5d2ebaa5268cd287c005448034aba3f46e534066c69e3');
 const donorMaterial=new T.MeshBasicMaterial(),donor=new RoadAssetFactory({materials:new Map([['vegetation',donorMaterial]])});
 const seed={p:[1,2,3],angle:.5,w:.02,h:.15,color:[.2,.3,.4]},donorMesh=donor.makeVegetation([seed]);
 let donorDisposals=0;
 const onDonorDispose=()=>donorDisposals++;
 donorMesh.geometry.addEventListener('dispose',onDonorDispose);
 const restore=installCanvasDouble(),parent=new T.Group(),jobs=buildRoads({parent});
 try{
  let step;
  do{step=jobs.next();}while(!step.done&&!parent.getObjectByName('batched vegetation'));
  assert.equal(step.done,false);
  const batches=[];
  parent.traverse(mesh=>{if(mesh.isInstancedMesh)batches.push(mesh);});
  assert.ok(batches.length>0);
  const geometry=batches[0].geometry,roadTexture=parent.getObjectByName('Modular road asphalt2').material.map;
  let geometryDisposals=0,meshDisposals=0,textureDisposals=0;
  geometry.addEventListener('dispose',()=>geometryDisposals++);
  roadTexture.addEventListener('dispose',()=>textureDisposals++);
  for(const mesh of batches){
   assert.equal(mesh.geometry,geometry);
   assert.notEqual(mesh.geometry,donorMesh.geometry);
   assert.equal(mesh.geometry.index.count,27);
   assert.equal(mesh.geometry.attributes.position.count,15);
   assert.ok(mesh.boundingBox&&!mesh.boundingBox.isEmpty()&&mesh.boundingSphere.radius>0);
   assert.ok(mesh.instanceColor&&mesh.frustumCulled&&!mesh.castShadow);
   mesh.addEventListener('dispose',()=>meshDisposals++);
  }
  // Resume this same build and verify all later batches borrow the same geometry.
  let next;do{next=jobs.next();}while(!next.done);
  const roads=next.value;
  const finalBatches=[];
  roads.root.traverse(mesh=>{if(mesh.isInstancedMesh)finalBatches.push(mesh);});
  assert.ok(finalBatches.length>batches.length);
  for(const mesh of finalBatches)assert.equal(mesh.geometry,geometry);
  roads.dispose();roads.dispose();
  assert.equal(geometryDisposals,1);
  assert.equal(meshDisposals,batches.length);
  assert.equal(textureDisposals,1);
  assert.equal(donorDisposals,0);
  assert.equal(parent.children.length,0);
 }finally{jobs.return();donorMesh.geometry.removeEventListener('dispose',onDonorDispose);donorMesh.dispose();donorMaterial.dispose();restore();}
});

test('Canceling a partially assembled road retires its foliage buffers and shared geometry once',()=>{
 const restore=installCanvasDouble(),parent=new T.Group(),jobs=buildRoads({parent});
 try{
  let mesh;
  for(const progress of jobs){
   if(progress.measurement?.label!=='Road sectors')continue;
   mesh=parent.getObjectByName('batched vegetation');if(!mesh)continue;
   let meshes=0,geometries=0;
   mesh.addEventListener('dispose',()=>meshes++);
   mesh.geometry.addEventListener('dispose',()=>geometries++);
   jobs.return();jobs.return();
   assert.equal(meshes,1);
   assert.equal(geometries,1);
   assert.equal(parent.children.length,0);
   break;
  }
  assert.ok(mesh,'the cancellation must occur after a foliage batch exists');
 }finally{jobs.return();restore();}
});
