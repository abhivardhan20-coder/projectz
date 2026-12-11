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

test('weather presets share coherent wind and the auto front varies continuously across saved time',()=>{
 for(const t of [0,28800,86399,86401,86400*3])for(const mode of ['auto','clear','wind','rain','storm']){
  const w=weatherAt(t,mode);
  assert.equal(w.profile,mode);
  assert.ok(w.rain>=0&&w.rain<=1&&w.wetness>=0&&w.wetness<=1);
  assert.ok(Math.abs(Math.hypot(...w.wind)-w.windSpeed)<1e-10);
  assert.equal(w.visualOvercast,w.rain);
 }
 assert.equal(weatherAt(28800,'clear').rain,0);assert.equal(weatherAt(28800,'rain').rain,.5);assert.equal(weatherAt(28800,'storm').rain,.9);
 assert.deepEqual(weatherAt(28800,'__proto__'),weatherAt(28800));
 for(let t=0;t<86400;t+=11)assert.ok(Math.abs(weatherAt(t).rain-weatherAt(t+1).rain)<.002);
});
