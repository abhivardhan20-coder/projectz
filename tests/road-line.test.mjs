import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectLine,measureLine} from '../tools/qa/road-line.cjs';

test('road capture gate rejects erased, shifted, broken, low contrast and stair-stepped centre lines',()=>{
 const line=projectLine([64.5,7,81],100.5,x=>x*.025+4);
 const check=(offset=()=>0,value=50)=>{
  const image=new Uint8ClampedArray(1920*1080*4);
  line.forEach((y,i)=>image[4*(1920*(Math.round(y)+offset(i))+320+i)]=value);
  return measureLine(image,line);
 };
 assert.ok(check().passed);
 assert.equal(check(()=>0,0).passed,false);
 assert.equal(check(()=>0,10).passed,false);
 assert.equal(check(()=>9).passed,false);
 assert.equal(check(i=>i>=100&&i<110?12:0).passed,false);
 assert.equal(check(i=>i%2?2:-2).passed,false);
});
