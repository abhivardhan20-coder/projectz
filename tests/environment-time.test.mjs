import assert from 'node:assert/strict';
import test from 'node:test';
import {newGame,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {worldTimeAt,daylightAngle,weatherAt} from '../game/src/systems/environment/weather.mjs';
import {daylightAt} from '../game/src/host/world-lighting.mjs';
test('saved time maps to a continuous repeating day, with exact midnight rollover',()=>{
 const s=newGame([154,4,125]);
 s.world.time=86400*2+12*3600;
 const restored=validateSave(s);
 assert.deepEqual(worldTimeAt(restored.world.time),{seconds:216000,dayIndex:2,hour:12});
 assert.equal(worldTimeAt(86400).dayIndex,1);assert.equal(worldTimeAt(86400).hour,0);
 assert.equal(worldTimeAt(86399).dayIndex,0);assert.ok(worldTimeAt(86399).hour>23.99);
 assert.equal(daylightAngle(24),daylightAngle(0));
 assert.ok(Math.abs(daylightAngle(worldTimeAt(0).hour)-daylightAngle(worldTimeAt(86400).hour))<1e-9);
 assert.equal(daylightAt(0).day,0);assert.equal(daylightAt(12).day,1);
 assert.ok(daylightAt(17.99).day>daylightAt(18.01).day);
 assert.deepEqual(weatherAt(restored.world.time),weatherAt(s.world.time));
 assert.equal(worldTimeAt(-1).seconds,0);
});
