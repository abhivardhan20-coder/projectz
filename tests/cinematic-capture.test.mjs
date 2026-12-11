import test from 'node:test';
import assert from 'node:assert/strict';
import capture from '../tools/qa/cinematic-capture.cjs';
const {shots,verifyCapture,WIDTH,HEIGHT}=capture;
const valid={renderMode:'webgl2',graphicsContextLost:false,quality:'high',width:WIDTH,height:HEIGHT,renderer:{calls:1,triangles:3},camera:[1,2,3],mean:20,deviation:5,errors:[],failed:[]};
test('cinematic authoring uses five distinct fixed names and real native QA viewpoints',()=>{assert.equal(shots.length,5);assert.equal(new Set(shots.map(s=>s[0])).size,5);assert.ok(shots.every(s=>s[2]>=0&&s[2]<24));assert.deepEqual([WIDTH,HEIGHT],[1920,1080]);});
test('capture verification rejects low resolution, fallback, blank, failed or lost frames',()=>{verifyCapture(valid);for(const patch of [{renderMode:'compatibility-2d'},{graphicsContextLost:true},{quality:'low'},{width:624},{height:351},{renderer:{calls:0,triangles:0}},{camera:[NaN,0,0]},{mean:0},{deviation:0},{errors:['failed']},{failed:['404']}])assert.throws(()=>verifyCapture({...valid,...patch}));});
