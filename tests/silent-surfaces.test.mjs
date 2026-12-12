import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {weatherAt} from '../game/src/systems/environment/weather.mjs';
import {createSurfaceWeather} from '../game/src/world/surface-weather.mjs';
import {distantSites} from '../game/src/world/distant-sites.mjs';
import {sites} from '../game/src/world/layout.mjs';
test('Saved fronts leave a finite drying tail without creating rainfall',()=>{
 const after=weatherAt(16.25*3600),dry=weatherAt(21*3600);
 assert.equal(after.rain,0);assert.ok(after.wetness>.2&&after.wetness<.6);
 assert.ok(dry.wetness<after.wetness);assert.equal(weatherAt(9*3600,'clear').wetness,0);
});
test('Wetness follows the weather after compilation and preserves donor hooks',()=>{
 const p=createSurfaceWeather(),m=new T.MeshStandardMaterial(),s={...T.ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile=shader=>shader.uniforms.coverage={value:42};
 p.coat(m,'asphalt2');m.onBeforeCompile(s);
 assert.equal(s.uniforms.coverage.value,42);
 p.update({wetness:.8});assert.equal(s.uniforms.pzWet.value,.8);
 p.update({rain:0});assert.equal(s.uniforms.pzWet.value,0);
 assert.match(s.fragmentShader,/roughnessFactor=mix/);assert.match(s.vertexShader,/pzP=/);
 p.dispose();m.dispose();
});
test('Distant exteriors retire for loaded sites and remain inside canonical parcels',()=>{
 const root=new T.Group(),layer=distantSites(root);
 assert.equal(root.children.length,sites.length);
 for(const s of sites){
  const mesh=root.getObjectByName('Distant exterior '+s.id),b=new T.Box3().setFromObject(mesh,true);
  const [x,z,a,c]=s.bounds.map(v=>v*3);
  assert.ok(b.min.x>=x&&b.max.x<=a&&b.min.z>=z&&b.max.z<=c,s.id);
  layer.sync([s]);assert.ok(!mesh.visible);assert.equal(root.children.filter(m=>!m.visible).length,1);
  layer.sync([]);assert.ok(mesh.visible);
 }
 layer.dispose();assert.equal(root.children.length,0);
});

test('Distant canopy stays off-map with one shared opaque material and a deterministic bounded crest',async()=>{
 const {treeLine}=await import('../game/src/world/tree-line.mjs');
 const root=new T.Group(),edge=treeLine(root),repeatRoot=new T.Group(),repeat=treeLine(repeatRoot);
 assert.equal(root.children.length,21);
 const {material}=root.children[0],{map}=material;
 assert.equal(material.transparent,false);
 assert.ok(map.isDataTexture&&map.generateMipmaps&&map.minFilter===T.LinearMipmapLinearFilter);
 assert.deepEqual([map.image.width,map.image.height,map.image.data.byteLength],[64,64,16384]);
 assert.deepEqual(map.image.data,repeatRoot.children[0].material.map.image.data);
 assert.ok(new Set(map.image.data).size>10);
 let mapsDisposed=0;map.addEventListener('dispose',()=>mapsDisposed++);
 for(const [i,{geometry:g,material:m,castShadow}] of root.children.entries()){
  assert.equal(m,material);assert.equal(castShadow,false);
  assert.ok(g.index.count/3<=1440);
  const p=g.attributes.position,uv=g.attributes.uv;
  assert.equal(uv.count,p.count);
  assert.ok(uv.array.every(Number.isFinite));
  assert.deepEqual(p.array,repeatRoot.children[i].geometry.attributes.position.array);
  assert.deepEqual(g.index.array,repeatRoot.children[i].geometry.index.array);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);assert.ok(Number.isFinite(p.getY(i)));
   assert.ok(x<=0||z<=0||z>=300);
  }
 }
 edge.dispose();edge.dispose();repeat.dispose();
 assert.equal(mapsDisposed,1);
 assert.equal(root.children.length,0);
 assert.equal(repeatRoot.children.length,0);
});

test('Estuary shading consumes local hydraulic foam and responds to current rain',async()=>{
 const {createWaterSurface}=await import('../game/src/systems/water/water-surface.mjs');
 const root=new T.Group(),s=createWaterSurface(root);
 const patch={id:'bank',west:()=>0,east:1,z0:0,z1:1,nx:1,nz:1,ground:()=>-1,level:0};
 s.present([patch],x=>({wet:true,depth:1,surface:0,foam:x*.5}),true);
 const m=root.getObjectByName('bank'),shader={...T.ShaderLib.standard,uniforms:{}};
 const before={vertices:m.geometry.attributes.position.array.slice(),bed:m.geometry.attributes.bedHeight.array.slice(),indices:m.geometry.index.array.slice()};
 m.material.onBeforeCompile(shader);
 assert.deepEqual(m.geometry.attributes.position.array,before.vertices);
 assert.deepEqual(m.geometry.attributes.bedHeight.array,before.bed);
 assert.deepEqual(m.geometry.index.array,before.indices);
 assert.match(shader.fragmentShader,/resolved=reach\*\(1\.-/);
 assert.equal(root.children.length,1);
 assert.deepEqual([...m.geometry.attributes.localFoam.array],[0,.5,0,.5]);
 for(const rain of [.65,0]){s.climate(10,[2,0],rain,1);assert.equal(shader.uniforms.rainRate.value,rain);}
 s.present([patch],()=>({wet:false,depth:0,foam:1}),true);
 assert.ok(m.geometry.attributes.localFoam.array.every(x=>x===0));s.dispose();
 assert.equal(root.children.length,0);
});

test('The registered overcast front blocks sunlight before dry-down without false rainfall',()=>{
 const wet=weatherAt(10.25*3600),later=weatherAt(16.25*3600);
 assert.equal(wet.rain,0);assert.equal(later.rain,0);
 assert.ok(wet.cloudCover>.9&&later.cloudCover<.5);
 assert.ok(wet.wetness>later.wetness&&later.wetness>0);
 assert.equal(weatherAt(12*3600,'clear').cloudCover,0);
});

test('Asphalt uses one shared weather field with a bounded kerb-biased film distinct from soil',()=>{
 const p=createSurfaceWeather(),materials=[];
 try{
  const inspect=kind=>{const material=new T.MeshStandardMaterial(),shader={...T.ShaderLib.standard,uniforms:{}};materials.push(material);p.coat(material,kind);material.onBeforeCompile(shader);return {shader,key:material.customProgramCacheKey()};};
  const asphalt=inspect('asphalt2'),gutter=inspect('gutter'),ground=inspect('terrain');
  assert.notEqual(asphalt.key,ground.key);
  assert.equal(asphalt.shader.uniforms.pzRelief,gutter.shader.uniforms.pzRelief);
  assert.equal(gutter.shader.uniforms.pzRelief,ground.shader.uniforms.pzRelief);
  assert.match(asphalt.shader.fragmentShader,/drainage=\.065\*smoothstep[^(]*\(2\.04,3\.14,curb\)-\.035\*tire/);
  assert.match(gutter.shader.fragmentShader,/float drainage=\.065;/);
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const evalFilm=(pool,bias,wet)=>smooth(.70,.86,pool+bias+wet*.245)*smooth(.08,.60,wet);
  assert.match(asphalt.shader.fragmentShader,/smoothstep\(\.70,\.86,pool\+drainage\+pzWet\*\.245\)\*smoothstep\(\.08,\.60,pzWet\)/);
  for(const wet of [0,.024])assert.equal(evalFilm(.84,.065,wet),0);
  assert.ok(evalFilm(.70,.065,.33)>evalFilm(.70,-.035,.33));
  assert.ok(evalFilm(.70,.065,1)>evalFilm(.70,.065,.33));
  assert.doesNotMatch(ground.shader.fragmentShader,/float damp=/);
 }finally{p.dispose();materials.forEach(m=>m.dispose());}
});

test('The far bank stays outside the solver, unloads and retires with native water',async()=>{
 const {createWaterSystem}=await import('../game/src/systems/water/water-system.mjs');
 const root=new T.Group(),water=createWaterSystem({parent:root,quality:'low'});
 const tick=x=>water.tick(1/30,{position:[x,0,152]});
 tick(275);
 const bank=root.getObjectByName('Beyond the east bank'),p=bank.geometry.attributes.position;
 for(let i=0;i<p.count;i++)assert.ok(p.getX(i)>=300);
 assert.ok(bank.geometry.index.count/3<17000);
 assert.equal(bank.geometry.attributes.uv.count,p.count);
 assert.ok(bank.material.map.generateMipmaps&&bank.material.alphaTest>0);
 let maps=0;bank.material.map.addEventListener('dispose',()=>maps++);
 let disposed=0;bank.geometry.addEventListener('dispose',()=>disposed++);
 tick(120);assert.equal(bank.visible,false);
 tick(276);assert.equal(root.getObjectByName(bank.name),bank);
 assert.ok(bank.visible);water.dispose();water.dispose();
 assert.equal(disposed,1);assert.equal(maps,1);assert.equal(bank.parent,null);
});

test('High views retain the complete estuary at the same geographic observer',async()=>{
 const {createWaterSystem}=await import('../game/src/systems/water/water-system.mjs');
 const root=new T.Group(),w=createWaterSystem({parent:root,quality:'high'});
 const actor={position:[148.8,3.68,170],camera:new T.PerspectiveCamera()};
 try{
  const patches=root.getObjectByName('Hillview water surfaces');
  w.tick(.1,actor);assert.equal(patches.children.length,0);
  actor.camera.position.y=380;w.tick(.1,actor);assert.equal(patches.children.length,10);
  assert.equal(w.sample(148.8,170).wet,false);
  actor.camera.position.y=5;w.tick(.1,actor);assert.equal(patches.children.length,0);
 }finally{w.dispose();}
});

test('Clinic plaster and glazed windscreen finish the existing shell without adding light or geometry',async()=>{
 const {createClinic}=await import('../game/src/world/district-extensions.mjs');
 const site=await createClinic();
 try{
  const {group}=site,wall=group.getObjectByName('side wall'),glass=group.getObjectByName('Lobby windscreen');
  const clean=()=>({children:group.children.length,collision:structuredClone(site.collision()),surface:structuredClone(site.navigation())});
  const before=clean(),program=()=>({...T.ShaderLib.standard,uniforms:{}}),opaque=program(),transmissive=program();
  wall.material.onBeforeCompile(opaque);glass.material.onBeforeCompile(transmissive);
  assert.equal(opaque.uniforms.clinicOrigin.value,group.position);
  assert.match(opaque.fragmentShader,/pzSplash/);
  assert.match(transmissive.fragmentShader,/NUM_HEMI_LIGHTS > 0/);
  assert.equal(glass.material.depthWrite,false);
  assert.equal(glass.material.opacity,.31);
  assert.equal(glass.material.emissive.getHex(),0);
  assert.deepEqual(clean(),before);
 }finally{site.dispose();}
});
