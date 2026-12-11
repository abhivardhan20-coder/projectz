import assert from 'node:assert/strict';
import {access,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {activateControl,captureNativeEye} from '../tools/qa/startup-evidence.cjs';

test('Startup QA activates only visible, enabled inputs through keyboard controls',async()=>{
 const calls=[],control={
  page:()=>({locator:selector=>{assert.equal(selector,':not([inert], [inert] *)');return 'interactive';}}),
  and(target){assert.equal(target,'interactive');return this;},
  focus:async()=>calls.push('focus'),
  evaluate:async()=>true,
  waitFor:async ({state})=>calls.push(state),
  isEnabled:async()=>true,
  press:async key=>calls.push(key)
 };
 await activateControl(control,'Space');
 assert.deepEqual(calls,['visible','focus','Space']);
 await assert.rejects(activateControl({...control,isEnabled:async()=>false}),{name:'AssertionError'});
 assert.deepEqual(calls,['visible','focus','Space','visible']);
});

test('Startup evidence rejects unreadable and non-native captures before saving',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'pz-startup-test-'));
 try{
  const file=join(folder,'native.jpg'),jpeg=Buffer.from('test fixture bytes'),image='data:image/jpeg;base64,'+jpeg.toString('base64');
  const page=(frame,shape)=>({evaluate:async (_callback,input)=>input===undefined?frame:shape});
  await assert.rejects(captureNativeEye(page(null),file),/Expected native camera capture/);
  await assert.rejects(captureNativeEye(page(image,{width:960,height:540,cells:[0,100]}),file),{name:'AssertionError'});
  await assert.rejects(captureNativeEye(page(image,{width:1920,height:1080,cells:[4,4]}),file),/blank/);
  await assert.rejects(access(file),{code:'ENOENT'});
  await captureNativeEye(page(image,{width:1920,height:1080,cells:[4,40]}),file);
  assert.deepEqual(await readFile(file),jpeg);
 }finally{await rm(folder,{force:true,recursive:true});}
});
