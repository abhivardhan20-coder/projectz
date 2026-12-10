import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../game/src/vendor/three.mjs';
import {createBlueprintWoodlandTree,createWoodlandStructure} from '../game/src/assets/environment/vegetation/woodland-r03/index.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

const digest=tex=>createHash('sha256').update(tex.image.data).digest('hex');
const build=(id,barkSpecies)=>createBlueprintWoodlandTree(T,{lod:3,structure:{...createWoodlandStructure(id),barkSpecies}});
const bark=tree=>tree.group.getObjectByName('VIS_Trunk_Branches').material.map;
const cut=tree=>tree.group.getObjectByName('VIS_Cut_Surface').material.map;

test('woodland bark and cut RGBA match the original generator at native resolution',()=>{
 const reset=installCanvasDouble();
 const hashes={
  oak:'1c3f4e5dd5b453ad5c1631c7485900484cfbaef781da6ca4786faaf4c0a61c9e',
  maple:'6579d2e1985db8d00b943818dac2ea85a3d4db40ee5653e7d4e282c92c3c3c41',
  birch:'0dabd9b64be8796e3e2e3088575e1fd18f308f00f5fec3812f9cb80d1a126b35',
  young:'58596ff316b7f006a00929dbac4117cdcf1dc3eac23fb55301f6d27a4dbe109a',
  dead:'daa6e65d1198960897644d6ee0dbc30c0baa0d7468bff7b2488bccb7955aff80',
  stump:'21f709ea89a2af167689656a5116d4569b24b10d4eedce55b6b74bcfc2e6d4d6',
 };
 try{
  for(const [family,hash] of Object.entries(hashes)){
   const tree=build('T6-01',family);
   try{
    const b=bark(tree),c=cut(tree);
    assert.deepEqual([b.image.width,b.image.height,c.image.width,c.image.height],[512,1024,512,512]);
    assert.equal(digest(b),hash,family);
    assert.equal(digest(c),'6948f02009a9d5e172ebb362c7525fee3d0ef38214143b276d1e43978014be48');
    assert.equal(tree.group.getObjectByName('VIS_Trunk_Branches').material.bumpMap,b);
    assert.equal(b.wrapS,T.RepeatWrapping);assert.equal(c.wrapS,T.ClampToEdgeWrapping);
    assert.ok(b.generateMipmaps&&c.generateMipmaps);
   }finally{tree.dispose();}
  }
 }finally{reset();}
});

test('different bark species share cut texture until the final live tree releases it',()=>{
 const first=build('T6-01','stump'),second=build('T6-02','maple');
 try{
  assert.notEqual(bark(first),bark(second));
  const texture=cut(first);assert.equal(texture,cut(second));
  let disposed=0;texture.addEventListener('dispose',()=>disposed++);
  first.dispose();assert.equal(disposed,0);
  second.dispose();second.dispose();assert.equal(disposed,1);
  const next=build('T6-02','maple');
  try{assert.notEqual(cut(next),texture);assert.equal(digest(cut(next)),digest(texture));}
  finally{next.dispose();}
 }finally{first.dispose();second.dispose();}
});
