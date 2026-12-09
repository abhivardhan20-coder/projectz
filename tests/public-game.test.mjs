import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeWorld} from '../game/src/world/native-world.mjs';
import {createNativeLibrary} from '../game/src/assets/native/native-library.mjs';
import {createHomeFurnisher} from '../game/src/world/home-furnishings.mjs';
import {canOccupy, movePlayer, nearestDoor} from '../game/src/player/navigation.mjs';
import {newGame, registerContainer, transfer, validateSave} from '../game/src/gameplay/survival-state.mjs';

test('the published assets can furnish A01, keep the entrance traversable and provide persistent loot', async () => {
 const library=createNativeLibrary({version:1,units:'metres',assets:[]},{load:()=>assert.fail('Unexpected payload fetch')});
 const furnisher=createHomeFurnisher(library), errors=[];
 const world=createNativeWorld({siteOptions:{textureSize:64,utilityQuality:'mobile'},streamOptions:{radius:1,maxNewTerrain:9},decorateSite:a=>furnisher.furnish(a),onError:(...args)=>errors.push(args)});
 try{
  for(let i=0;i<8;i++)await world.update(64.5,75);
  assert.deepEqual(errors,[]);
  const a=world.stream.activeBuildings().find(s=>s.id==='A01');
  assert.ok(a);
  assert.ok(a.furnishings.some(x=>x.asset==='FUR19'),'use the existing sofa factory');
  const p=a.localToWorld([0,.3,-3.9]);
  assert.ok(canOccupy(world,p));
  const front=nearestDoor(world,p);assert.equal(front.id,'FRONT_ENTRY');
  assert.equal(front.toggle(),true);
  for(let i=0;i<10;i++)world.tick(.2);
  const [dx,,dz]=a.entry.direction;
  const exit=movePlayer(world,p,dx*2.5,dz*2.5);
  assert.ok(Math.hypot(exit[0]-p[0],exit[2]-p[2])>2.2,'furniture must not block the entrance');
  const loot=a.furnishings.find(f=>f.loot.beans);
  assert.ok(loot);const s=newGame(exit);registerContainer(s,loot.id,loot.loot);
  assert.equal(transfer(s,loot.id,'beans',1),true);
  s.world.sites=await world.stream.saveSnapshot();
  const loaded=validateSave(structuredClone(s));
  assert.equal(loaded.world.sites.A01.components.find(x=>x.id==='FRONT_ENTRY').state.target,1);
  registerContainer(loaded,loot.id,loot.loot);
  assert.equal(loaded.world.containers[loot.id].beans??0,loot.loot.beans-1);
 }finally{await world.close();furnisher.dispose();assert.equal(await library.close(),0);}
});
