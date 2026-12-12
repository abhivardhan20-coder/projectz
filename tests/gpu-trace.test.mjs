import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {installGpuTrace} from '../tools/qa/gpu-trace.cjs';

test('QA GPU trace is bounded, accounts for texture deletion, and strips shader source',()=>{
 const gl=new Proxy({TEXTURE0:1,LINK_STATUS:2,COMPILE_STATUS:3,createProgram:()=>({}),
  getProgramParameter:()=>false,getShaderParameter:()=>false,getShaderInfoLog:()=>'<bad>'.repeat(100)},
 {get:(target,k)=>target[k]??(()=>undefined)});
 class Canvas extends EventTarget {id='view';getContext(){return gl;}}
 const window={};
 vm.runInNewContext('('+installGpuTrace.toString()+')()',{HTMLCanvasElement:Canvas,window,performance});
 const canvas=new Canvas(),tex={},shader={};
 assert.equal(canvas.getContext('webgl2'),gl);
 canvas.getContext('webgl2');
 gl.bindTexture(2,tex);gl.texStorage3D(2,2,0,4,4,2);
 assert.equal(window.__hillviewTrace().latest.estimatedRGBA8Bytes,160);
 gl.deleteTexture(tex);
 gl.shaderSource(shader,'#define SHADER_NAME Road\nPRIVATE_SOURCE');
 const p=gl.createProgram();gl.attachShader(p,shader);
 for(let i=0;i<150;i++)gl.linkProgram(p);
 gl.getShaderParameter(shader,3);gl.getProgramParameter(p,2);
 canvas.dispatchEvent(new Event('webglcontextlost'));
 const data=window.__hillviewTrace();
 assert.equal(data.events.length,96);assert.equal(data.latest.estimatedRGBA8Bytes,0);
 assert.equal(data.errors,2);assert.equal(data.losses,1);
 assert.doesNotMatch(JSON.stringify(data),/PRIVATE_SOURCE|<bad>/);
 assert.ok(data.events.some(row=>row.shader?.startsWith('Road-')));
});
