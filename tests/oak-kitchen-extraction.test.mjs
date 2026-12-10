import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as host from '../game/src/vendor/three.mjs';
import {verifyOakExtraction} from '../tools/extraction/extract-oak-kitchen.mjs';
import {bindOakKitchenSource} from '../game/src/assets/interiors/oak-kitchen/source.generated.mjs';
import {createOakKitchenLibrary} from '../game/src/assets/interiors/oak-kitchen/index.mjs';
const p=JSON.parse(fs.readFileSync(new URL('../game/src/assets/interiors/oak-kitchen/provenance.json',import.meta.url),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex'),clean=x=>JSON.parse(JSON.stringify(x));
const checked=verifyOakExtraction(),html=checked.bytes.toString('utf8');
const aliasExpr=Object.entries(p.aliases).map(([a,b])=>b+':'+a).join(',');
const a=html.indexOf('const Ma="187"'),b=html.indexOf('typeof __THREE_DEVTOOLS__',260000);
assert.ok(a>=0&&b>a);
const donor=vm.compileFunction(html.slice(a,b)+'\n'+checked.core.toString('utf8')+'\n;return {THREE:{REVISION:Ma,ColorManagement:ot,'+aliasExpr+'},source:{catalog:Mn,spec:jM,createContext:tS,createAsset:sp}};', ['window','document','fetch','XMLHttpRequest','navigator','self','requestAnimationFrame','__THREE_DEVTOOLS__'])();
const extracted=bindOakKitchenSource(donor.THREE),native=bindOakKitchenSource(host);
const near=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<=2e-5));};
const snapshot=x=>{const m=clean(x.toManifest());delete m.stats;return m;};
function geometry(asset){const rows=[];asset.root.traverse(n=>{if(!n.isMesh)return;const g=n.geometry;rows.push({name:n.name,attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,[v.itemSize,v.count,sha(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength))]])),index:g.index&&sha(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength)),material:n.material.name,position:n.position.toArray(),rotation:n.rotation.toArray().slice(0,3)});});return clean(rows);}
function textures(ctx){return clean(Object.fromEntries(Object.entries(ctx.textureSet).map(([k,t])=>[k,{hash:sha(t.image.data),width:t.image.width,height:t.image.height,colorSpace:t.colorSpace,repeat:t.repeat.toArray()}])));}
test('Oak exact donor archive and all contiguous extraction segments',()=>{assert.equal(sha(checked.bytes),p.sourceSha256);assert.equal(sha(checked.module),p.generatedModuleSha256);assert.equal(p.segments.length,7);});
test('45 Oak models at three LODs reproduce native donor geometry and host metric semantics',()=>{
 assert.equal(host.REVISION,String(p.hostThreeRevisionExpected));assert.equal(donor.source.catalog.length,45);assert.deepEqual(clean(extracted.catalog),clean(donor.source.catalog));assert.deepEqual(clean(native.catalog),clean(donor.source.catalog));
 for(const lod of [0,1,2]){
  const opts={lod,seed:137,wear:'worn'},a=donor.source.createContext(opts),b=extracted.createContext(opts),c=native.createContext(opts);
  try{
   assert.deepEqual(textures(a),textures(b));assert.deepEqual(textures(a),textures(c));
   for(const k of Object.keys(a.materials))for(const ctx of [b,c]){const x=a.materials[k],y=ctx.materials[k];near(x.color.toArray(),y.color.toArray());assert.equal(x.roughness,y.roughness);assert.equal(x.metalness,y.metalness);}
   for(const d of donor.source.catalog){const opt={...d.options,instanceId:d.id};let x,y,z;
    try{x=donor.source.createAsset(d.type,opt,a);y=extracted.createAsset(d.type,opt,b);z=native.createAsset(d.type,opt,c);
     const m=snapshot(x),n=snapshot(z);assert.deepEqual(snapshot(y),m);assert.deepEqual(geometry(y),geometry(x));assert.equal(z.stats.triangles,x.stats.triangles);assert.equal(z.stats.meshes,x.stats.meshes);
     for(const key of ['dimensions','origin','placementBounds','sockets','surfaces','colliders','reservations','interactions','articulations'])assert.deepEqual(n[key],m[key],d.id+': '+key);
     for(const key of ['min','max'])near(n.visualBounds[key],m.visualBounds[key]);
     x.setOpen(.75,undefined,true);y.setOpen(.75,undefined,true);assert.deepEqual(snapshot(x),snapshot(y));
     for(const part of z.articulations){z.setOpen(.65,part.id,true);const state=clean(z.serializeState());z.setOpen(0,part.id,true);z.applyState(state);assert.deepEqual(clean(z.serializeState()),state);}
    }finally{x?.dispose();y?.dispose();z?.dispose();}
   }
  }finally{a.dispose();b.dispose();c.dispose();}
 }
});
test('Oak source real apertures, refrigerator storage and lease lifetime',()=>{
 const lib=createOakKitchenLibrary(host);
 try{
  for(const id of ['top-sink','top-cooktop']){const h=lib.create(id,{instanceId:id,lod:0});try{h.root.updateMatrixWorld(true);const o=h.root.userData.opening;assert.ok(o.realGeometryOpening);const ray=new host.Raycaster(new host.Vector3(o.centerX,1,o.centerZ),new host.Vector3(0,-1,0));assert.equal(ray.intersectObject(h.root,true).length,0);ray.ray.origin.set(.01,1,o.centerZ);assert.ok(ray.intersectObject(h.root,true).length>0);assert.equal(h.asset.colliders.length,4);}finally{h.release();}}
  const f=lib.create('fridge',{instanceId:'fridge'});try{assert.equal(f.asset.sockets.filter(s=>s.kind==='storage'&&s.id.startsWith('shelf-')).length,5);assert.ok(f.asset.articulations.some(a=>a.kind==='hinge'));}finally{f.release();}
  const x=lib.create('base-0.6',{instanceId:'A01/kitchen/left'}),y=lib.create('base-0.6',{instanceId:'A02/kitchen/left'});try{assert.equal(x.asset.context,y.asset.context);assert.throws(()=>lib.create('base-0.6',{instanceId:'A01/kitchen/left'}));assert.throws(()=>lib.dispose());x.release();assert.deepEqual(lib.stats(),{instances:1,contexts:1});assert.ok(y.root.children.length>0);}finally{x.release();y.release();}
  assert.deepEqual(lib.stats(),{instances:0,contexts:0});
 }finally{lib.dispose();}
});
