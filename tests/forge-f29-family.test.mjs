import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../game/src/vendor/three.mjs';
import {createSUV} from '../game/src/assets/vehicles/suv.mjs';
import {createPickup} from '../game/src/assets/vehicles/pickup.mjs';

test('F29 creates independent platforms with measured scale and type-safe portable state',()=>{
 const suv=createSUV(T),pickup=createPickup(T);
 try{
  assert.notEqual(suv.metadata.id,pickup.metadata.id);
  assert.equal(suv.sockets.wheelFL[2]-suv.sockets.wheelRL[2],2.82);
  assert.equal(pickup.sockets.wheelFL[2]-pickup.sockets.wheelRL[2],3.16);
  const bounds=m=>new T.Box3().setFromObject(m.group,true).getSize(new T.Vector3());
  assert.ok(bounds(pickup).z-bounds(suv).z>.30);
  suv.setActuator('hatch',1);pickup.setActuator('tailgate',.6);
  pickup.setSteering(.45);
  const a=suv.serialize(),b=pickup.serialize();
  assert.equal(a.actuators.hatch,1);assert.equal(b.actuators.tailgate,.6);
  assert.equal(a.steering,0);assert.equal(b.steering,.45);
  assert.throws(()=>suv.restore(b));assert.throws(()=>pickup.restore(a));
  assert.deepEqual(suv.serialize(),a);assert.deepEqual(pickup.serialize(),b);
 }finally{suv.dispose();pickup.dispose();}
});
