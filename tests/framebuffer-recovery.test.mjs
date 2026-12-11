import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderBudget,framebufferPixelLimits,preferLowMemoryGraphics} from '../game/src/host/render-budget.mjs';
import {selectGameRenderer,contextProfiles} from '../game/src/host/renderer-startup.mjs';
import {createCompatibilityRenderer} from '../game/src/host/compatibility-renderer.mjs';
const pixels=(w,h,r)=>Math.floor(w*r)*Math.floor(h*r);
test('auto, low and high bound large HiDPI drawing buffers before allocation',()=>{
 for(const mode of ['auto','low','high'])for(const [w,h] of [[3840,2160],[7680,4320],[5120,1440],[960,540]]){
  const b=createRenderBudget(3,mode);b.setViewport(w,h);const ratio=b.setQuality(mode);
  assert.ok(pixels(w,h,ratio)<=framebufferPixelLimits[mode],mode+' '+w+'x'+h);assert.ok(Math.floor(w*ratio)<=4096&&Math.floor(h*ratio)<=4096);
  assert.equal(b.stats().quality,mode);
 }
 const b=createRenderBudget(1,'low');b.setViewport(960,540);assert.equal(b.setQuality('low'),.65);
 assert.equal(b.setViewport(3840,2160),1/3);assert.equal(b.setViewport(960,540),.65);
});
test('respect GPU dimension cap, and preserve explicit quality behavior on small displays',()=>{
 const b=createRenderBudget(1.5);b.setViewport(1920,1080,1024);assert.ok(b.stats().ratio<=1024/1920);
 b.setViewport(960,540);assert.equal(b.setQuality('high'),1.5);assert.equal(b.setQuality('low'),.65);
 assert.throws(()=>b.setViewport(0,1080),/Invalid framebuffer budget/);
});
test('severe repeated stalls trigger immediate auto resolution and detail backoff',()=>{
 const b=createRenderBudget(1.5);b.setViewport(960,540);b.sample(0);b.sample(180);assert.equal(b.stats().detail,'medium');
 assert.equal(b.sample(360),1.08);assert.equal(b.stats().detail,'low');
 for(let t=540;t<=3600;t+=180)b.sample(t);assert.equal(b.stats().ratio,1);
 const low=b.stats().ratio;for(let i=1;i<=360;i++)b.sample(3600+i*16);assert.ok(b.stats().ratio>low);assert.equal(b.stats().detail,'medium');
});
function rendererFixture(lowMemory,deny=false){
 const calls=[],canvases=[];const gl={isContextLost:()=>false};
 let selected,error;try{selected=selectGameRenderer({}, {lowMemory,createCanvas(){const canvas={width:7680,height:4320,getContext(type,attrs){calls.push({type,attrs,width:this.width,height:this.height});return deny?null:gl;}};canvases.push(canvas);return canvas;},makeWebGL:opts=>({opts}),makeCompatibility:()=>assert.fail('Unexpected automatic 2D')});}catch(e){error=e;}return {selected,calls,canvases,error};
}
test('large viewport and retry graphics initialize a fresh minimal non-multisampled context',()=>{
 const {selected,calls}=rendererFixture(true);assert.equal(selected.mode,'webgl2');assert.equal(calls.length,1);assert.equal(calls[0].attrs.antialias,false);assert.equal(calls[0].width,1);assert.equal(calls[0].height,1);
 const regular=rendererFixture(false);assert.equal(regular.calls[0].attrs.antialias,true);
});
test('denied recovery fails closed without multisample retries or inherited framebuffer',()=>{
 const {selected,calls,canvases,error}=rendererFixture(true,true);assert.equal(selected,undefined);assert.match(error.message,/3D graphics unavailable/);assert.equal(calls.length,contextProfiles.filter(p=>!p.antialias).length);assert.equal(canvases.length,calls.length);assert.ok(calls.every(c=>!c.attrs.antialias&&c.width===1&&c.height===1));assert.ok(canvases.every(c=>c.width===1&&c.height===1));
});
test('compatibility renderer applies a large-viewport ratio without a hidden .5 floor',()=>{
 const canvas={getContext:()=>({})},renderer=createCompatibilityRenderer(canvas),b=createRenderBudget(3,'low'),ratio=b.setViewport(7680,4320);renderer.setDrawingBufferSize(7680,4320,ratio);assert.ok(canvas.width*canvas.height<=framebufferPixelLimits.low);assert.equal(canvas.width,1280);assert.equal(canvas.height,720);
});

test('Auto retains native CSS resolution at reported desktop size during sustained stalls',()=>{
 const b=createRenderBudget(1);b.setViewport(1917,856);b.sample(0);
 for(let i=1;i<=100;i++){assert.equal(b.sample(i*180),null);assert.equal(b.stats().ratio,1);}
 assert.equal(b.stats().detail,'low');assert.equal(pixels(1917,856,b.stats().ratio),1917*856);
});
test('Auto never reduces the framebuffer below the capped native-CSS floor and restores it after resizing',()=>{
 const b=createRenderBudget(2);b.setViewport(3840,2160);assert.equal(b.stats().ratio,.5);b.sample(0);
 for(let i=1;i<=30;i++){assert.equal(b.sample(i*180),null);assert.equal(b.stats().ratio,.5);}
 assert.equal(b.setViewport(1917,856),1);assert.equal(b.stats().ratio,1);
 assert.equal(b.setViewport(1920,1080,1024),1024/1920);
 assert.equal(b.setViewport(960,540),1);
 assert.equal(b.setQuality('low'),.65);
});
test('normal desktop Auto requests antialiasing; large viewports and explicit retry retain low-memory profiles',()=>{
 for(const [w,h] of [[800,560],[1917,856],[1920,1080]]){
  assert.equal(preferLowMemoryGraphics('auto',w,h),false);
  assert.equal(rendererFixture(preferLowMemoryGraphics('auto',w,h)).calls[0].attrs.antialias,true);
 }
 assert.equal(preferLowMemoryGraphics('auto',3840,2160),true);
 assert.equal(preferLowMemoryGraphics('low',3840,2160),true);
 assert.equal(preferLowMemoryGraphics('low',960,540),false);
 assert.equal(rendererFixture(true).calls[0].attrs.antialias,false);
});
