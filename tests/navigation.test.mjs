import {clearSight} from '../game/src/gameplay/infected-state.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {createNativeWorld} from '../game/src/world/native-world.mjs';import {groundAt,canOccupy,movePlayer,nearestDoor} from '../game/src/player/navigation.mjs';
test('actual A01 collision, floor support, door opening and walking through the authored entrance',async()=>{const world=createNativeWorld({siteOptions:{textureSize:64,utilityQuality:'mobile'},streamOptions:{radius:1,maxNewTerrain:9,maxNewSites:1}});try{for(let i=0;i<8;i++)await world.update(64,74);const a=world.stream.activeBuildings().find(s=>s.id==='A01');assert.ok(a);const start=a.localToWorld([0,.3,-3.9]);assert.ok(canOccupy(world,start));const y=groundAt(world,start[0],start[2],start[1]);assert.ok(Math.abs(y-start[1])<.001);const door=nearestDoor(world,start);assert.equal(door.id,'FRONT_ENTRY');assert.equal(door.open,false);const out=a.entry.direction,opposite=[start[0]+out[0]*2.2,start[1],start[2]+out[2]*2.2];assert.equal(clearSight(world,start,opposite),false);let p=movePlayer(world,start,out[0]*2,out[2]*2);assert.ok(Math.hypot(p[0]-start[0],p[2]-start[2])<1.4);assert.equal(door.toggle(),true);for(let i=0;i<10;i++)world.tick(.2);assert.equal(clearSight(world,start,opposite),true);p=movePlayer(world,start,out[0]*2.5,out[2]*2.5);assert.ok(Math.hypot(p[0]-start[0],p[2]-start[2])>2.2);assert.equal(canOccupy(world,[-1,8,2]),false);}finally{await world.close();}});

test('invalid collider dimensions and oversized movement requests fail safely and boundedly',()=>{
 let checks=0;const world={stream:{activeBuildings:()=>[],canEnterCell:()=>{checks++;return true;}}};
 const p=[64,groundAt(world,64,74,10),74];
 assert.equal(canOccupy(world,p,{radius:NaN}),false);
 assert.equal(canOccupy(world,p,{height:-1}),false);
 const result=movePlayer(world,p,6,0);
 assert.ok(Math.abs(result[0]-p[0]-6)<1e-8,'a legal multi-metre sweep is not truncated');
 assert.ok(checks<=50);
 const before=checks;assert.deepEqual(movePlayer(world,p,10000,0),p);assert.equal(checks,before);
 assert.deepEqual(movePlayer(world,p,Infinity,0),p);
});
