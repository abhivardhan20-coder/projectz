import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import * as C from '../game/src/assets/characters/clothing/clothing-r01/index.mjs';
import {makeInfectedModel} from '../game/src/world/infected-view.mjs';
import {createWaveLibrary} from '../game/src/assets/native/hillview-wave-library.mjs';
const modes=['rest','idle','walk','run','crouch','reach','carry'];
const cleanup=rig=>{rig.skeleton.dispose();rig.group.clear();};
const matrices=(mesh,i,v)=>{
 const indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight,result=new T.Vector3(),tmp=new T.Vector3();
 for(let j=0;j<4;j++){const index=indices.array[i*4+j],w=weights.array[i*4+j];if(w)result.addScaledVector(tmp.copy(v).applyMatrix4(mesh.bindMatrix).applyMatrix4(mesh.skeleton.boneInverses[index]).applyMatrix4(mesh.skeleton.bones[index].matrixWorld),w);}
 return result.applyMatrix4(mesh.bindMatrixInverse);
};
function checkSkin(root,rig,{rest=false,reference=false,stride=1}={}){
 root.updateMatrixWorld(true);
 const actual=new T.Vector3(),input=new T.Vector3();let vertices=0,maxError=0;
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  assert.equal(o.skeleton,rig.skeleton);const p=o.geometry.attributes.position;assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));assert.ok(o.geometry.index.array.every(i=>i>=0&&i<p.count));
  for(let i=0;i<p.count;i+=stride){
   input.fromBufferAttribute(p,i);o.applyBoneTransform(i,actual.copy(input));
   assert.ok(actual.toArray().every(Number.isFinite),o.name);assert.ok(actual.length()<4,o.name+' excessive deformation');
   if(rest||reference){const expected=rest?input:matrices(o,i,input);const e=expected.distanceTo(actual);assert.ok(e<1e-4,o.name+' skin transform error '+e);maxError=Math.max(e,maxError);}
   vertices++;
  }
 });
 assert.ok(vertices>0);return {vertices,maxError};
}
test('all 96 donor configurations at every LOD preserve valid normalized attributes and canonical native skinning',()=>{
 const pool=C.createMaterialPool(T),rig=C.createRig(T);const counts=[0,0,0];let maxError=0,maxWeightError=0;
 try{
  assert.equal(C.models.length,96);assert.equal(C.FAMILIES.length,16);assert.equal(new Set(C.models.map(x=>x.id)).size,96);
  const contract=C.legacyRigContract();assert.equal(contract.id,'PZ-legacy19');assert.equal(contract.bones.length,19);
  for(const d of C.models)for(const lod of [0,1,2]){
   const data=C.generateGarment(d.id,{lod}),stat=C.validateSkinnedData(data);maxWeightError=Math.max(maxWeightError,stat.maxWeightError);counts[lod]+=stat.triangles;
   const h=C.createSkinnedAsset(T,data,rig,pool);
   try{
    C.previewPose(rig,'rest');rig.group.updateMatrixWorld(true);maxError=Math.max(maxError,checkSkin(h.group,rig,{rest:true}).maxError);
    // Every garment at its gameplay-distance LOD, six original preview poses,
    // independent weighted-matrix reference and finite displacement checks.
    if(lod===2)for(const pose of modes.slice(1)){C.previewPose(rig,pose,.31);rig.group.updateMatrixWorld(true);maxError=Math.max(maxError,checkSkin(h.group,rig,{reference:true}).maxError);}
   }finally{h.dispose();h.dispose();}
  }
  assert.ok(counts[0]>counts[1]&&counts[1]>counts[2]);assert.equal(pool.stats().materials,0);assert.equal(rig.group.children.length,1);
  console.log('Clothing all-variant skin audit',JSON.stringify({models:C.models.length,lods:counts,maxWeightError,maxError,previewPoses:modes}));
 }finally{cleanup(rig);pool.dispose();}
 assert.deepEqual(pool.stats(),{materials:0,textures:0});
});
test('rig compatibility rejects identical names with a wrong bind matrix, hierarchy, count or scale before mesh allocation',()=>{
 const rig=C.createRig(T),pool=C.createMaterialPool(T),data=C.generateGarment('TF-01',{lod:2});
 try{
  assert.equal(C.assertLegacyRig(T,rig),rig);const external=C.createRig(T,{group:rig.group,bones:rig.bones,skeleton:rig.skeleton});assert.equal(external.owned,false);assert.equal(external.skeleton,rig.skeleton);
  const inverse=rig.skeleton.boneInverses[5].clone();rig.skeleton.boneInverses[5].elements[12]+=.02;assert.throws(()=>C.createRig(T,rig),/inverse bind pose/);assert.throws(()=>C.createSkinnedAsset(T,data,rig,pool),/inverse bind pose/);rig.skeleton.boneInverses[5].copy(inverse);
  const b=rig.bones[6],parent=b.parent;rig.bones[2].add(b);assert.throws(()=>C.assertLegacyRig(T,rig),/hierarchy/);parent.add(b);
  rig.bones[4].scale.setScalar(1.02);assert.throws(()=>C.assertLegacyRig(T,rig),/scaled bone/);rig.bones[4].scale.setScalar(1);
  assert.throws(()=>C.assertLegacyRig(T,{...rig,bones:rig.bones.slice(0,18)}),/complete/);
  const moved=new T.Group();moved.position.x=1;assert.throws(()=>C.createRig(T,{group:moved}),/identity rest/);assert.equal(moved.children.length,0);
  assert.equal(pool.stats().materials,0);
  rig.group.position.set(17,2,31);rig.group.rotation.y=1.2;C.previewPose(rig,'reach',.4);rig.group.updateMatrixWorld(true);
  const h=C.createSkinnedAsset(T,data,rig,pool);try{checkSkin(h.group,rig,{reference:true});}finally{h.dispose();}
 }finally{cleanup(rig);pool.dispose();}
});
test('malformed weights fail closed and partial material acquisition rolls back geometry and leases',()=>{
 const rig=C.createRig(T),pool=C.createMaterialPool(T);const data=C.generateGarment('DJ-01',{lod:0}),part=Object.values(data.parts)[0];
 try{
  const index=part.skinIndex[0];part.skinIndex[0]=19;assert.throws(()=>C.createSkinnedAsset(T,data,rig,pool),/bone influence/);part.skinIndex[0]=index;
  const w=part.skinWeight[0];part.skinWeight[0]=NaN;assert.throws(()=>C.createSkinnedAsset(T,data,rig,pool),/bone influence/);part.skinWeight[0]=w;
  const tri=part.index[0];part.index[0]=part.position.length/3;assert.throws(()=>C.createSkinnedAsset(T,data,rig,pool),/triangle index/);part.index[0]=tri;
  let calls=0;const failing={acquire(...args){if(++calls===2)throw Error('injected material failure');return pool.acquire(...args);}};
  assert.ok(Object.keys(data.parts).length>1);assert.throws(()=>C.createSkinnedAsset(T,data,rig,failing),/injected material failure/);assert.equal(pool.stats().materials,0);assert.equal(rig.group.children.length,1);
  const a=pool.acquire('cotton','main'),b=pool.acquire('cotton','main');assert.equal(a.material,b.material);a.release();a.release();assert.equal(pool.stats().materials,1);b.release();assert.equal(pool.stats().materials,0);
 }finally{cleanup(rig);pool.dispose();}
 assert.throws(()=>pool.acquire('cotton','main'),/closed/);
});
test('inspection outfits preserve all nine slot layers, condition state and transactional shared-rig LOD transitions',()=>{
 const items=[{id:'LS-01',itemId:'shirt',condition:{dirt:.4,wetness:.25,wear:.3}},'HD-02',{id:'RJ-02',hood:'up'},'JN-04','GL-02','BT-01','CP-02','SC-03','BL-03'];
 const pool=C.createMaterialPool(T),outfit=C.createInspectionOutfit(T,items,{lod:2,pool});
 try{
  assert.equal(new Set(outfit.outfit.garments.map(g=>g.variant.slot)).size,9);
  assert.ok(outfit.outfit.warnings.includes('Hood lowered for compatible layering.'));assert.equal(outfit.outfit.garments.find(g=>g.id==='RJ-02').config.hood,'down');
  const s=outfit.snapshot();assert.deepEqual(JSON.parse(C.serializeOutfit(C.restoreOutfit(s))),JSON.parse(s));assert.deepEqual(C.restoreOutfit(s).garments.find(g=>g.id==='LS-01').condition,{dirt:.4,wetness:.25,wear:.3});
  assert.throws(()=>C.buildOutfit(['TF-01','LS-01']),/Duplicate equipment slot/);assert.throws(()=>C.buildOutfit(['UNKNOWN']),/Unknown outfit item/);
  assert.throws(()=>C.restoreOutfit({version:1,rig:'Adventurer',items:[]}),/Invalid outfit state/);
  const initial=outfit.stats(),rig=outfit.rig;outfit.setPose('crouch',.4);const hip=rig.bones[0].position.clone();
  assert.equal(outfit.setLOD(0),true);assert.equal(outfit.rig,rig);assert.ok(rig.bones[0].position.equals(hip));assert.ok(outfit.stats().triangles>initial.triangles);checkSkin(outfit.group,rig,{reference:true,stride:5});
  assert.throws(()=>outfit.setLOD(4),/Invalid LOD/);assert.equal(outfit.lod,0);assert.equal(outfit.setLOD(2),true);assert.equal(outfit.stats().triangles,initial.triangles);assert.deepEqual(JSON.parse(outfit.snapshot()),JSON.parse(s));
  const restored=C.createInspectionOutfit(T,[],{saved:s,pool});try{assert.deepEqual(JSON.parse(restored.snapshot()),JSON.parse(s));assert.notEqual(restored.rig.skeleton,rig.skeleton);}finally{restored.dispose();}
 }finally{outfit.dispose();outfit.dispose();pool.dispose();}
 assert.deepEqual(pool.stats(),{materials:0,textures:0});
});
test('all six existing infected outfits retain the exact compatible rig throughout actual gameplay animation modes',()=>{
 const pool=C.createMaterialPool(T),actors=[];
 try{for(let i=0;i<6;i++){
  const model=makeInfectedModel(i,pool);actors.push(model);assert.equal(C.assertLegacyRig(T,model.rig),model.rig);
  for(const mode of ['idle','walk','chase','strike','stagger','dead']){
   model.pose({mode,position:[61+i,.3,72],yaw:.78,phase:.39,elapsed:.45});
   model.root.updateMatrixWorld(true);checkSkin(model.root,model.rig,{reference:true,stride:3});
  }
 }
 assert.equal(new Set(actors.map(m=>m.rig.skeleton)).size,6);
 }finally{for(const m of actors)m.dispose();pool.dispose();}
 assert.deepEqual(pool.stats(),{materials:0,textures:0});
});
test('wave inspection leases preserve options and retire independent rig instances repeatedly',async()=>{
 const wave=createWaveLibrary();
 try{for(let i=0;i<3;i++){
  const a=await wave.create('clothing-r01','BL-01',{lod:2,beltY:.92}),b=await wave.create('clothing-r01','BL-01',{lod:2,beltY:.97});
  assert.notEqual(a.handle.rig.skeleton,b.handle.rig.skeleton);
  const aa=new T.Box3().setFromObject(a.group),bb=new T.Box3().setFromObject(b.group);assert.ok(bb.min.y-aa.min.y>.04);
  a.dispose();a.dispose();b.dispose();
 }}finally{await wave.close();}
});
