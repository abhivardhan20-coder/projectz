import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createCameraPresentation,createSamplingPolicy,mixAngle} from '../game/src/host/smooth-presentation.mjs';
test('render camera interpolates at arbitrary refresh rates with no input-state mutation',()=>{
 const c=createCameraPresentation(),p=[0,2,0];c.reset(p);
 c.beforeStep(p);const next=[.1,2,0],a=c.sample(next,1.62,0,1/144),b=c.sample(next,1.62,.5,1/144),d=c.sample(next,1.62,1,1/144);
 assert.ok(Math.abs(a[0])<1e-8&&Math.abs(b[0]-.05)<1e-8&&Math.abs(d[0]-.1)<1e-8);assert.deepEqual(next,[.1,2,0]);
 c.beforeStep(next);const rise=c.sample([.2,2.15,0],1.62,1,1/60);assert.ok(rise[1]>3.62&&rise[1]<3.77);c.reset([40,8,40]);const reset=c.sample([40,8,40],1.62,1,0);assert.ok(reset.every((n,i)=>Math.abs(n-[40,9.62,40][i])<1e-9));assert.ok(Math.abs(Math.abs(mixAngle(Math.PI-.1,-Math.PI+.1,.5))-Math.PI)<1e-8);
});
test('multisample alpha coverage and anisotropy apply once without changing interaction textures',()=>{
 const tex=new T.Texture();tex.generateMipmaps=true;tex.minFilter=T.NearestMipmapLinearFilter;tex.magFilter=T.NearestFilter;
 const interaction=new T.DataTexture(new Uint8Array(4),1,1);const mat=new T.MeshStandardMaterial({map:tex,alphaTest:.38,bumpMap:interaction}),g=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),mat);g.add(mesh);
 const policy=createSamplingPolicy({getContext:()=>({SAMPLES:0x80a9,getContextAttributes:()=>({antialias:true}),getParameter:()=>4}),capabilities:{getMaxAnisotropy:()=>16}});
 try{policy.tune(g);assert.equal(mat.alphaToCoverage,true);assert.equal(tex.anisotropy,8);assert.equal(tex.minFilter,T.LinearMipmapLinearFilter);assert.equal(interaction.minFilter,T.NearestFilter);const version=mat.version,tv=tex.version;policy.tune(g);assert.equal(mat.version,version);assert.equal(tex.version,tv);assert.deepEqual(policy.stats(),{antialias:true,samples:4,alphaCoverage:true,anisotropy:8,filtered:1,cutouts:1});}finally{mesh.geometry.dispose();mat.dispose();tex.dispose();interaction.dispose();}
});
test('non-multisampled fallback does not enable alpha coverage',()=>{const mat=new T.MeshStandardMaterial({alphaTest:.4}),mesh=new T.Mesh(new T.BoxGeometry(),mat);const p=createSamplingPolicy({getContext:()=>({getContextAttributes:()=>({antialias:false}),getParameter:()=>0}),capabilities:{getMaxAnisotropy:()=>2}});try{p.tune(mesh);assert.equal(mat.alphaToCoverage,false);assert.equal(p.stats().alphaCoverage,false);}finally{mesh.geometry.dispose();mat.dispose();}});

test('camera retains private previous-position values and returns independent samples',()=>{
 const camera=createCameraPresentation(),p=[1,2,3];camera.reset(p);camera.beforeStep(p);p[0]=2;
 const a=camera.sample(p,1.62,.5,.016,true);assert.deepEqual(a,[1.5,3.62,3]);
 a[0]=99;assert.deepEqual(camera.sample(p,1.62,.5,.016,true),[1.5,3.62,3]);
});

test('fresh single-sample renderer resets old alpha coverage and clamps prior-context anisotropy',()=>{
 const tex=new T.Texture();tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map:tex,alphaTest:.4,alphaToCoverage:true}),mesh=new T.Mesh(new T.BoxGeometry(),mat);
 const p=createSamplingPolicy({getContext:()=>({getContextAttributes:()=>({antialias:false}),getParameter:()=>0}),capabilities:{getMaxAnisotropy:()=>2}},{rebind:true});
 try{p.tune(mesh);assert.equal(mat.alphaToCoverage,false);assert.equal(tex.anisotropy,2);assert.equal(p.stats().alphaCoverage,false);}finally{mesh.geometry.dispose();mat.dispose();tex.dispose();}
});

test('road sampling remains 16x when supported and clamps after renderer replacement',()=>{
 const road=new T.Texture(),other=new T.Texture();
 for(const t of [road,other]){t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;}
 road.userData.hillviewRoadSampling=true;
 const root=new T.Group(),geometry=new T.BoxGeometry(),a=new T.MeshStandardMaterial({map:road}),b=new T.MeshStandardMaterial({map:other});
 root.add(new T.Mesh(geometry,a),new T.Mesh(geometry,b));
 const policy=(max,rebind=false)=>createSamplingPolicy({getContext:()=>({getContextAttributes:()=>({antialias:false}),getParameter:()=>0}),capabilities:{getMaxAnisotropy:()=>max}},{rebind});
 try{policy(16).tune(root);assert.equal(road.anisotropy,16);assert.equal(other.anisotropy,8);policy(4,true).tune(root);assert.equal(road.anisotropy,4);assert.equal(other.anisotropy,4);policy(16,true).tune(root);assert.equal(road.anisotropy,16);assert.equal(other.anisotropy,8);}finally{geometry.dispose();a.dispose();b.dispose();road.dispose();other.dispose();}
});

test('renderer replacement retunes shared road and terrain uniforms without replacing or double disposing them',async()=>{
 const {createRoadPaintAtlas,installRoadPaintLayer}=await import('../game/src/world/road-paint-atlas.mjs');
 const {createFoundryGround}=await import('../game/src/world/foundry-render.mjs');
 const renderer=max=>({capabilities:{getMaxAnisotropy:()=>max}});
 const ground=createFoundryGround({size:32,renderer:renderer(16)});
 const atlas=createRoadPaintAtlas([{id:'blank',yellow:[],white:[]}],16);
 const root=new T.Group(),geometry=new T.BoxGeometry(),materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()];
 let disposed=0;
 atlas.texture.addEventListener('dispose',()=>disposed++);
 try{
  root.add(new T.Mesh(geometry,ground.material));
  for(const m of materials){installRoadPaintLayer(m,atlas);root.add(new T.Mesh(geometry,m));}
  for(const max of [2,16,1]){
   const policy=createSamplingPolicy(renderer(max),{rebind:true});
   policy.tune(root);policy.tune(root);
   assert.equal(atlas.texture.anisotropy,max);
   assert.equal(ground.stats().anisotropy,Math.min(8,max));
   assert.equal(policy.stats().filtered,4);
   assert.equal(disposed,0);
  }
 }finally{for(const m of materials)m.dispose();geometry.dispose();atlas.dispose();ground.dispose();}
 assert.equal(disposed,1);
});
