import test from 'node:test';
import assert from 'node:assert/strict';
import {indexMarketSolids} from '../game/src/world/market-collision-index.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {canOccupy} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

test('market broad phase includes the extra diagonal player radius across a bucket boundary',()=>{
 const diagonal={x:2.53,z:1,w:2,d:2,ry:Math.PI/4},far={x:24,z:24,w:1,d:1};
 const near=indexMarketSolids([diagonal,far]);
 assert.deepEqual([...near(4.25,1,.23)],[diagonal]);
 assert.deepEqual([...near(4.25,1,0)],[]);
 assert.deepEqual([...near(4.25,1,1e12)],[diagonal,far]);
});

test('authored D01 collision buckets match exhaustive probes through doors and equipment motion',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;
 try{
  a=lib.instantiate('D01');
  const g=a.group,fallback={...a,group:{collisionCandidates:undefined}},wrap=site=>({stream:{activeBuildings:()=>[site],canEnterCell:()=>true}});
  const narrow=wrap(a),full=wrap(fallback);
  function compare(){
   let count=0,clear=0,considered=0;
   for(let z=-13.5;z<=13.5;z+=.8)for(let x=-18;x<=18;x+=.8){
    const local=[x,.158,z],p=a.localToWorld(local),radius=(count%3===0?.39:.23);
    const expected=canOccupy(full,p,{radius});
    assert.equal(canOccupy(narrow,p,{radius}),expected,JSON.stringify(local));
    considered+=g.collisionCandidates(local,radius).length;clear+=Number(expected);count++;
   }
   assert.ok(clear>100&&clear<count-50);
   return {count,mean:considered/count};
  }
  const closed=compare(),solidCount=g.getCollision().length;
  assert.ok(closed.mean<solidCount*.55);
  const open=g.retail.controls.find(c=>c.owner==='REF_01'&&c.key==='LEFT_DOOR');
  assert.ok(g.setDoorState('MAIN_ENTRY','open'));assert.ok(open.write(true));
  g.animate(.15);
  const middle=g.getCollision().find(c=>c.id===open.id);
  assert.ok(middle);
  const local=[middle.x,.158,middle.z];
  assert.deepEqual(g.collisionCandidates(local,.23).find(c=>c.id===open.id),middle);
  const moving=compare();
  g.animate(2);
  const end=g.getCollision().find(c=>c.id===open.id);
  assert.ok(end);assert.notDeepEqual(end,middle);
  assert.deepEqual(g.collisionCandidates(local,.23).find(c=>c.id===open.id),end);
  const opened=compare();
  console.log('D01 effective collision scan',JSON.stringify({all:solidCount,closed,moving,opened}));
 }finally{a?.dispose();lib.dispose();reset();}
});
