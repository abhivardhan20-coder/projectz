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

test('Distant canopy stays outside level bounds within the previous section cost',async()=>{
 const {treeLine}=await import('../game/src/world/tree-line.mjs');
 const root=new T.Group(),edge=treeLine(root);
 assert.equal(root.children.length,21);
 for(const {geometry:g} of root.children){
  assert.ok(g.index.count/3<=1440);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);assert.ok(Number.isFinite(p.getY(i)));
   assert.ok(x<=0||z<=0||z>=300);
  }
 }
 edge.dispose();assert.equal(root.children.length,0);
});
