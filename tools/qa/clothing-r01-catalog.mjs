import * as T from '../../game/src/vendor/three.mjs';
import * as C from '../../game/src/assets/characters/clothing/clothing-r01/index.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const rows=[],totals=[],pool=C.createMaterialPool(T),rig=C.createRig(T);
try{
 for(const model of C.models){
  const row={id:model.id,family:model.family,slot:model.slot,qualifiedId:'wave2.clothing-r01.'+model.id.toLowerCase(),lods:[]};
  for(const lod of [0,1,2]){
   const data=C.generateGarment(model.id,{lod}),stat=C.validateSkinnedData(data),h=C.createSkinnedAsset(T,data,rig,pool);
   try{let submissions=0;h.group.traverseVisible(o=>{if(o.isSkinnedMesh)submissions++;});row.lods.push({lod,...stat,meshSubmissions:submissions});}finally{h.dispose();}
  }
  rows.push(row);
 }
 assert.equal(rows.length,96);assert.equal(pool.stats().materials,0);
 for(const lod of [0,1,2])totals.push({lod,...Object.fromEntries(['triangles','vertices','meshSubmissions'].map(k=>[k,rows.reduce((n,r)=>n+r.lods[lod][k],0)]))});
}finally{rig.skeleton.dispose();rig.group.clear();pool.dispose();}
const report={schema:1,threeRevision:T.REVISION,rig:C.legacyRigContract(),playerRig:{status:'blocked',reason:'Current main-derived host is first-person camera-only; no Adventurer skeleton or animation clips'},totals,rows};
const out='qa-artifacts/clothing-r01';await mkdir(out,{recursive:true});await writeFile(out+'/catalog-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({threeRevision:T.REVISION,assets:rows.length,totals},null,2));
