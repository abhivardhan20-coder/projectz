import test from 'node:test';
import assert from 'node:assert/strict';
import {requireHardware,verifyFrame,wrapPathEngine} from '../native/threert/src/native-frame.mjs';
import {createHillviewProbe} from '../native/threert/src/hillview-scene.mjs';
import {sites,scale,grade} from '../game/src/world/layout.mjs';
import * as T from '../game/src/vendor/three.mjs';

const hardware={hwrt:true,adapter:'test adapter',backend:'test'};
const status={quality:{renderScale:1,dynamic:false},frameGeneration:{active:'off'}};
const frame={frame:1,triangles:8,scale:1,gpuMs:1};

test('native frame contract rejects unsupported or reduced-resolution frames',()=>{
 assert.throws(()=>requireHardware({hwrt:false,adapter:'test'}));
 assert.throws(()=>requireHardware({hwrt:true,adapter:'SwiftShader'}));
 assert.throws(()=>verifyFrame(1280,720,frame,status));
 assert.throws(()=>verifyFrame(1920,1080,{...frame,scale:.55},status));
 assert.throws(()=>verifyFrame(1920,1080,{...frame,triangles:0},status));
 assert.throws(()=>verifyFrame(1920,1080,frame,{...status,quality:{renderScale:1,dynamic:true}}));
 assert.throws(()=>verifyFrame(1920,1080,frame,{...status,frameGeneration:{active:'2x'}}));
 assert.throws(()=>verifyFrame(1920,1080,{...frame,frame:2},status));
 assert.equal(verifyFrame(1920,1080,frame,status).scale,1);
});
test('bridge uses reported native frames and refuses invalid size before submission',()=>{
 let calls=0;const records=[];
 const e={setRendering(){},renderingStatus(){return JSON.stringify(status);},renderFrame(){return JSON.stringify({...frame,frame:++calls});}};
 const w=wrapPathEngine(e,hardware,r=>records.push(r));
 assert.throws(()=>w.renderFrame(1920,720,0));
 assert.equal(calls,0);
 w.renderFrame(1920,1080,0);w.renderFrame(1920,1080,0);
 assert.equal(records.length,2);assert.equal(records[1].frame,2);
 assert.throws(()=>wrapPathEngine({},hardware,()=>{}));
});
test('native compatibility scene uses canonical A01 and real r170 procedural geometry',()=>{
 const p=createHillviewProbe();
 try{
  assert.equal(T.REVISION,'170');
  assert.equal(p.site,sites.find(s=>s.id==='A01'));
  assert.equal(p.house.name,'A01');
  assert.equal(p.house.rotation.y,Math.PI);
  assert.ok(p.meshCount>0&&p.dataTextures>0);
  const bounds=new T.Box3().setFromObject(p.house,true);
  const [x0,z0,x1,z1]=p.site.bounds.map(n=>n*scale);
  assert.ok(bounds.min.x>=x0-.01&&bounds.max.x<=x1+.01&&bounds.min.z>=z0-.01&&bounds.max.z<=z1+.01);
  assert.ok(Math.abs(bounds.min.y-grade(...p.site.center))<.01);
  assert.equal(p.camera.aspect,16/9);
 }finally{p.dispose();p.dispose();}
});
