/* Full HD is a scene allocation floor, not a CSS size. A fixed 16:9 scene
 * is contained in the presentation viewport; no stretch or hidden upscale.
 * Detail adaptation does not change the simulation or framebuffer. */
export const MIN_WIDTH=1920,MIN_HEIGHT=1080,MIN_PIXELS=MIN_WIDTH*MIN_HEIGHT;
export const framebufferPixelLimits=Object.freeze({low:MIN_PIXELS,auto:MIN_PIXELS,high:MIN_PIXELS});
export function framebufferPlan(width,height,quality='auto',maxWidth=4096,maxHeight=maxWidth){
 if(!Object.hasOwn(framebufferPixelLimits,quality)||![width,height,maxWidth,maxHeight].every(n=>Number.isFinite(n)&&n>=1))throw Error('Invalid framebuffer budget');
 if(maxWidth<MIN_WIDTH||maxHeight<MIN_HEIGHT)throw Error('Native 1080p WebGL2 framebuffer unsupported');
 const scale=Math.min(width/MIN_WIDTH,height/MIN_HEIGHT);
 return {width:MIN_WIDTH,height:MIN_HEIGHT,cssWidth:MIN_WIDTH*scale,cssHeight:MIN_HEIGHT*scale,ratio:1,letterboxed:Math.abs(width/height-MIN_WIDTH/MIN_HEIGHT)>.0001};
}
export function gpuFramebufferPlan(gl,width,height,quality){
 if(!gl||gl.isContextLost())throw Error('Native WebGL2 context unavailable');
 const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS),texture=gl.getParameter(gl.MAX_TEXTURE_SIZE),buffer=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
 if(!viewport||![viewport[0],viewport[1],texture,buffer].every(n=>Number.isFinite(n)&&n>0))throw Error('Unknown WebGL2 framebuffer capabilities');
 return framebufferPlan(width,height,quality,Math.min(4096,texture,buffer,viewport[0]),Math.min(4096,texture,buffer,viewport[1]));
}
export const isNativeFrameSize=(w,h)=>Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>=MIN_WIDTH&&h>=MIN_HEIGHT&&w*9===h*16;
export function assertFullHD(renderer){
 const gl=renderer?.getContext(),w=gl?.drawingBufferWidth,h=gl?.drawingBufferHeight;
 if(!gl||gl.isContextLost()||!isNativeFrameSize(w,h)||renderer.getRenderTarget()!==null)throw Error('Native 1080p frame unavailable; retry 3D graphics');
 return {width:w,height:h,pixels:w*h,compliant:true};
}
// The driver can report loss before the asynchronous context-lost event.
export function playableFrameAvailable(renderer){
 try{assertFullHD(renderer);return true;}
 catch(error){if(renderer?.getContext()?.isContextLost())return false;throw error;}
}
export function allocateFullHD(renderer,width,height,quality){
 const gl=renderer.getContext(),plan=gpuFramebufferPlan(gl,width,height,quality);
 if(renderer.domElement.width!==plan.width||renderer.domElement.height!==plan.height||gl.drawingBufferWidth!==plan.width||gl.drawingBufferHeight!==plan.height)renderer.setDrawingBufferSize(plan.width,plan.height,1);
 const actual=assertFullHD(renderer);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||gl.getParameter(gl.DEPTH_BITS)<=0)throw Error('Incomplete native WebGL2 depth framebuffer');
 if(actual.width!==plan.width||actual.height!==plan.height)throw Error('WebGL2 did not allocate the requested native framebuffer');
 return plan;
}
export function preferLowMemoryGraphics(quality){return quality!=='high';}
export function createRenderBudget(_deviceRatio=1,quality='auto'){
 let mode=quality,detail='medium',lastSample=null,average=0,slow=0,fast=0,lastChange=-Infinity,samples=[],cursor=0,count=0,p95=0,p99=0;
 let plan=framebufferPlan(MIN_WIDTH,MIN_HEIGHT,quality);
 function reset(){lastSample=null;average=0;slow=fast=count=0;lastChange=-Infinity;samples=[];cursor=0;p95=p99=0;}
 function recover(){reset();if(mode==='auto')detail='low';}
 // Submitted-frame cadence, rather than rAF callbacks alone, measures
 // presentation pressure. React to sustained GPU backpressure without resizing.
 function gpuPressure(now){if(mode==='auto'&&Number.isFinite(now)){fast=slow=0;if(detail!=='low'){detail='low';lastChange=now;}}}
 function setQuality(q){if(!Object.hasOwn(framebufferPixelLimits,q))throw Error('Unknown graphics quality');mode=q;detail=q==='auto'?'medium':q;reset();return 1;}
 function setViewport(w,h,maxWidth=4096,maxHeight=maxWidth){plan=framebufferPlan(w,h,mode,maxWidth,maxHeight);return 1;}
 function setPlan(next){
  if(next?.width!==MIN_WIDTH||next.height!==MIN_HEIGHT||next.ratio!==1)throw Error('Invalid native render plan');
  plan={...next};return 1;
 }
 setQuality(mode);
 function sample(now){
  if(!Number.isFinite(now))return null;
  const delta=lastSample===null?0:now-lastSample;lastSample=now;if(delta<=0)return null;
  average=average===0?delta:average*.85+delta*.15;if(samples.length<120)samples.push(delta);else{samples[cursor]=delta;cursor=(cursor+1)%120;}
  if(++count%12===0||count===1){const ordered=samples.slice().sort((a,b)=>a-b);p95=ordered[Math.ceil(ordered.length*.95)-1];p99=ordered[Math.ceil(ordered.length*.99)-1];}
  if(mode!=='auto')return null;
  if(average>40){slow++;fast=0;}else if(average<23&&p95<30){fast++;slow=0;}else{slow=fast=0;}
  if(detail==='medium'&&slow>=8&&now-lastChange>=1500){detail='low';lastChange=now;slow=0;}
  else if(detail==='low'&&fast>=120&&now-lastChange>=5000){detail='medium';lastChange=now;fast=0;}
  return null;
 }
 return {sample,setQuality,setViewport,setPlan,reset,recover,gpuPressure,stats:()=>({quality:mode,detail,ratio:1,width:plan.width,height:plan.height,letterboxed:plan.letterboxed,averageFrameMs:average,p95FrameMs:p95,p99FrameMs:p99,sampledFrames:count})};
}
