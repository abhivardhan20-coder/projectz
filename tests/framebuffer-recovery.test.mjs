import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderBudget,framebufferPixelLimits,preferLowMemoryGraphics,framebufferPlan,allocateFullHD,assertFullHD,playableFrameAvailable,MIN_WIDTH,MIN_HEIGHT,MIN_PIXELS} from '../game/src/host/render-budget.mjs';
import {selectGameRenderer,contextProfiles} from '../game/src/host/renderer-startup.mjs';
test('all presets enforce exact Full HD bounded allocation on small, desktop, HiDPI, ultrawide and portrait displays',()=>{
 for(const q of ['auto','low','high'])for(const [w,h] of [[3840,2160],[7680,4320],[5120,1440],[960,540],[1917,856],[360,640],[1,1]]){
  const b=createRenderBudget(3,q);b.setViewport(w,h);assert.equal(b.setQuality(q),1);const p=framebufferPlan(w,h,q);assert.equal(p.width,MIN_WIDTH);assert.equal(p.height,MIN_HEIGHT);assert.equal(p.width*p.height,MIN_PIXELS);assert.ok(p.width*p.height<=framebufferPixelLimits[q]);assert.ok(p.cssWidth<=w+1e-9&&p.cssHeight<=h+1e-9);assert.ok(Math.abs(p.cssWidth/p.cssHeight-16/9)<1e-10);assert.equal(b.stats().quality,q);
 }
});
test('GPU limits below either Full HD dimension fail instead of clamping below the floor',()=>{for(const limits of [[1919,4096],[4096,1079],[1024,1024]])assert.throws(()=>framebufferPlan(1920,1080,'auto',...limits),/1080p/);assert.throws(()=>framebufferPlan(0,1080),/Invalid/);assert.equal(framebufferPlan(960,540,'high',1920,1080).width,1920);});
test('sustained stalls reduce scene detail and sustained headroom restores it without resizing',()=>{const b=createRenderBudget(3);b.setViewport(960,540);b.sample(0);b.sample(180);b.sample(360);assert.equal(b.stats().detail,'medium');for(let i=3;i<=40;i++)assert.equal(b.sample(i*180),null);assert.equal(b.stats().detail,'low');assert.equal(b.stats().width,1920);assert.ok(b.stats().p99FrameMs>=180);for(let i=1;i<=500;i++)assert.equal(b.sample(7200+i*16),null);assert.equal(b.stats().detail,'medium');assert.equal(b.stats().height,1080);});
function rendererFixture(lowMemory,deny=false){const calls=[],canvases=[],gl={isContextLost:()=>false};let selected,error;try{selected=selectGameRenderer({}, {lowMemory,createCanvas(){const canvas={width:7680,height:4320,getContext(type,attrs){calls.push({type,attrs,width:this.width,height:this.height});return deny?null:gl;}};canvases.push(canvas);return canvas;},makeWebGL:opts=>({opts})});}catch(e){error=e;}return {selected,calls,canvases,error};}
test('retry graphics initializes fresh 1x1 non-multisampled context, regular profile remains available',()=>{const {selected,calls}=rendererFixture(true);assert.equal(selected.mode,'webgl2');assert.equal(calls.length,1);assert.equal(calls[0].attrs.antialias,false);assert.equal(calls[0].width,1);assert.equal(calls[0].height,1);assert.equal(rendererFixture(false).calls[0].attrs.antialias,true);});
test('denied recovery fails closed without inherited framebuffer or fallback',()=>{const {selected,calls,canvases,error}=rendererFixture(true,true);assert.equal(selected,undefined);assert.match(error.message,/3D graphics unavailable/);assert.equal(calls.length,contextProfiles.filter(p=>!p.antialias).length);assert.equal(canvases.length,calls.length);assert.ok(calls.every(c=>c.type==='webgl2'&&!c.attrs.antialias&&c.width===1&&c.height===1));});
function allocationFixture({limits=[4096,4096,4096,4096],short=false,lost=false,complete=true,depth=24}={}){const canvas={width:1,height:1};let calls=0;const gl={MAX_VIEWPORT_DIMS:1,MAX_TEXTURE_SIZE:2,MAX_RENDERBUFFER_SIZE:3,DEPTH_BITS:4,FRAMEBUFFER:5,FRAMEBUFFER_COMPLETE:6,getParameter(k){return k===1?limits.slice(0,2):k===2?limits[2]:k===3?limits[3]:depth;},checkFramebufferStatus(){return complete?6:0;},isContextLost:()=>lost,drawingBufferWidth:1,drawingBufferHeight:1};const renderer={domElement:canvas,getContext:()=>gl,getRenderTarget:()=>null,setDrawingBufferSize(w,h,r){calls++;canvas.width=w;canvas.height=h;gl.drawingBufferWidth=short?1280:w;gl.drawingBufferHeight=short?720:h;assert.equal(r,1);}};return {renderer,gl,get calls(){return calls;}};}
test('actual allocation is checked and repeated resize does not reallocate a valid fixed-size buffer',()=>{const f=allocationFixture();for(const [w,h] of [[960,540],[7680,4320],[5120,1440],[360,640]]){allocateFullHD(f.renderer,w,h,'auto');assert.deepEqual(assertFullHD(f.renderer),{width:1920,height:1080,pixels:2073600,compliant:true});}assert.equal(f.calls,1);});
test('reject driver undersizing, loss, missing depth and incomplete framebuffer',()=>{for(const x of [{short:true},{lost:true},{complete:false},{depth:0}]){const f=allocationFixture(x);assert.throws(()=>allocateFullHD(f.renderer,960,540,'low'),/1080p|WebGL2|depth framebuffer/);}});
test('texture, renderbuffer and each viewport cap are validated before allocation',()=>{for(const limits of [[1919,4096,4096,4096],[4096,1079,4096,4096],[4096,4096,1024,4096],[4096,4096,4096,1024]]){const f=allocationFixture({limits});assert.throws(()=>allocateFullHD(f.renderer,960,540,'auto'),/1080p/);assert.equal(f.calls,0);}});
test('auto and low prefer single-sample Full HD; explicit high and recovery profiles remain bounded',()=>{assert.equal(preferLowMemoryGraphics('auto'),true);assert.equal(preferLowMemoryGraphics('low'),true);assert.equal(preferLowMemoryGraphics('high'),false);assert.equal(rendererFixture(true).calls[0].attrs.antialias,false);});
test('offscreen target cannot satisfy main scene contract',()=>{const f=allocationFixture();allocateFullHD(f.renderer,1920,1080,'low');f.renderer.getRenderTarget=()=>({width:1280,height:720});assert.throws(()=>assertFullHD(f.renderer),/1080p/);});

test('driver loss before the event enters normal recovery, but invalid live buffers still fail',()=>{
 const f=allocationFixture();allocateFullHD(f.renderer,1920,1080,'low');assert.equal(playableFrameAvailable(f.renderer),true);
 f.gl.isContextLost=()=>true;assert.equal(playableFrameAvailable(f.renderer),false);
 f.gl.isContextLost=()=>false;f.gl.drawingBufferWidth=1280;assert.throws(()=>playableFrameAvailable(f.renderer),/1080p/);
 f.gl.drawingBufferWidth=1920;f.renderer.getRenderTarget=()=>({width:1280,height:720});assert.throws(()=>playableFrameAvailable(f.renderer),/1080p/);
 let checks=0;f.gl.isContextLost=()=>++checks>1;assert.equal(playableFrameAvailable(f.renderer),false);
});

test('a distorted live framebuffer cannot bypass the native frame guard',()=>{
 const f=allocationFixture();allocateFullHD(f.renderer,1920,1080,'auto');
 f.gl.drawingBufferWidth=2560;assert.throws(()=>playableFrameAvailable(f.renderer),/1080p/);
 f.gl.drawingBufferHeight=1440;assert.equal(playableFrameAvailable(f.renderer),true);
});

test('recovered Auto starts with conservative detail while Full HD and explicit preferences remain unchanged',()=>{
 for(const quality of ['auto','low','high']){
  const b=createRenderBudget(3,quality);b.setViewport(360,640);b.recover();
  assert.equal(b.stats().quality,quality);assert.equal(b.stats().detail,quality==='auto'?'low':quality);
  assert.equal(b.stats().width,1920);assert.equal(b.stats().height,1080);assert.equal(b.stats().sampledFrames,0);
 }
});

test('sustained GPU backpressure affects Auto detail only, never framebuffer dimensions',()=>{
 for(const q of ['auto','low','high']){const b=createRenderBudget(1,q);b.gpuPressure(120);assert.equal(b.stats().detail,q==='auto'?'low':q);assert.equal(b.stats().width,1920);assert.equal(b.stats().height,1080);}
});
