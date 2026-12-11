import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {clipPortableRange} from '../game/src/host/portable-lighting-view.mjs';
import {clipPortableRange as reference} from './fixtures/portable-range-reference.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';

const query=(world,p,f,range,angle)=>assert.equal(clipPortableRange(world,p,f,range,angle),reference(world,p,f,range,angle));

test('scalar portable occlusion exactly matches previous cone and radial clipping, including rotated boxes and parallel rays',()=>{
 const quaternion=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.41).toArray();
 const raw=[{center:[1,1,4],size:[.6,2.4,4],yaw:.68},{center:[-2,.5,2],halfSize:[1,.5,.25],quaternion},{x:0,y:1,z:7,w:4,h:2,d:.12,ry:-.2},{center:[0,0,1],size:[1,1,1],blocksMovement:false},{center:[3,3,3],size:[0,1,1]}];
 const site={bounds:new T.Box3(new T.Vector3(-15,-15,-15),new T.Vector3(15,15,15)),worldToLocal:p=>p,collision:()=>raw};
 const world={stream:{activeBuildings:()=>[site]}};
 for(const p of [[0,1,0],[1,1,4],[-.5,2.4,-.4],[4,.4,7],[40,0,40]])for(const f of [null,[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[1,0,0],[.25,.04,.7]])for(const range of [0,.3,2,8,20])for(const angle of [20,75,150,360]){
  query(world,new T.Vector3(...p),f&&new T.Vector3(...f),range,angle);
 }
 // Dynamic bodies must still be evaluated immediately; no stale cache.
 const p=new T.Vector3(0,1,0),f=new T.Vector3(0,0,1);raw.push({center:[0,1,1],size:[.5,2,.1]});query(world,p,f,20,20);
 raw.at(-1).center[2]=5;query(world,p,f,20,20);
});

test('exact clipping parity on authored residential, supermarket, workshop and utility collision geometry',async()=>{
 const reset=installCanvasDouble(),sites=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),furnisher=createHomeFurnisher(null,{useConverted:false,useWave:false});
 try{
  for(const id of ['A01','D01','E01','F01']){
   const site=sites.instantiate(id);
   try{
    if(site.group.userData.houseModel)await furnisher.furnish(site);
    const world={stream:{activeBuildings:()=>[site]}};
    for(const local of [[0,1.3,0],[-6.9,1.3,-6.25],[4,1.3,3.6]]){
     const p=new T.Vector3(...site.localToWorld(local));
     query(world,p,null,8,360);
     for(let i=0;i<16;i++)for(const angle of [20,35,90]){
      const direction=new T.Vector3(Math.sin(i*Math.PI/8),.08,Math.cos(i*Math.PI/8));
      query(world,p,direction,14,angle);
     }
    }
   }finally{site.dispose();}
  }
 }finally{await furnisher.dispose();sites.dispose();reset();}
});
