import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
import {createVegetationMotion} from '../game/src/systems/vegetation/interactive-vegetation.mjs';
import {HostedPlantLibrary} from '../game/src/assets/environment/vegetation/shrubs-r02/hosted-realism.mjs';
import {Structure,Geometry} from '../game/src/assets/environment/vegetation/shrubs-r02/index.mjs';
const finite=g=>{assert.ok(g.attributes.position.array.every(Number.isFinite));assert.ok(g.index.array.every(i=>i<g.attributes.position.count));};
test('live Pine V1 mesh with shared prototypes and independent distance detail',async()=>{
 const lib=createWaveLibrary();let a,b,m;
 try{a=await lib.create('conifer-r02','C1-02',{lod:2,presentation:'pine-v1'});b=await lib.create('conifer-r02','C1-02',{lod:2,presentation:'pine-v1'});assert.equal(a.group.userData.pinePresentation,'interactive-pine-v1');const root=a.group,low=a.handle.stats.triangles;assert.deepEqual(a.blocks,b.blocks);assert.equal(a.group.children[0].geometry,b.group.children[0].geometry);m=createVegetationMotion(a,'conifer-r02');a.handle.setView(2);assert.equal(a.handle.lod,0);assert.equal(a.group,root);assert.ok(a.handle.stats.triangles>low);for(const mesh of a.group.children){finite(mesh.geometry);for(const material of [mesh.material,mesh.customDepthMaterial]){const s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};material.onBeforeCompile(s);assert.match(s.vertexShader,/pineMove/);}}a.handle.setView(30);assert.equal(a.handle.lod,2);assert.equal(b.handle.lod,2);}
 finally{m?.dispose();a?.dispose();b?.dispose();await lib.close();}
});
test('woody leaves are reconstructed without changing persisted graph',()=>{const lib=new HostedPlantLibrary(T);try{for(const id of ['SW-01-01','SW-02-01','SW-03-01','SW-04-01','SW-08-01']){const e=lib.acquire(id,0);try{assert.equal(e.hostedRealism,true);assert.deepEqual(e.graph,Structure.createStructure(id));assert.notEqual(e.data.detail.triangles,Geometry.createPlantMesh(e.graph,0).detail.triangles);for(const g of Object.values(e.geometries))finite(g);}finally{lib.release(e);}}}finally{lib.dispose();}});

test('Low preset retains close pine needles and switches to the authored distance canopy',async()=>{
 const {pineViewDistance}=await import('../game/src/world/hillview-terrain-dressing.mjs');
 const {choosePineDetail}=await import('../game/src/assets/environment/vegetation/conifer-r02/pine-v1-hosted.mjs');
 for(const d of [1,5,8,9,10])assert.equal(pineViewDistance(d,'low'),d);
 for(const quality of ['auto','high'])assert.equal(pineViewDistance(15,quality),15);
 for(const prior of [0,1,2])assert.equal(choosePineDetail(pineViewDistance(15,'low'),prior),2);
});
