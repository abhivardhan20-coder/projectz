/* Hysteretic resolution and detail budgets. Never change physics or saves.
 * Ratio alone does not bound GPU allocation on large/HiDPI windows. These
 * initial framebuffer ceilings count pixels, not estimated VRAM or FPS. */
export const framebufferPixelLimits=Object.freeze({low:1280*720,auto:1920*1080,high:2560*1440});
export function framebufferRatioLimit(width,height,quality='auto',maxDimension=4096){
 if(!Object.hasOwn(framebufferPixelLimits,quality)||![width,height,maxDimension].every(n=>Number.isFinite(n)&&n>=1))throw Error('Invalid framebuffer budget');
 return Math.min(Math.sqrt(framebufferPixelLimits[quality]/(width*height)),maxDimension/width,maxDimension/height);
}
// Keep normal desktop Auto sessions on the antialiased profile. Large
// viewports retain the existing allocation guard and single-sample path.
export function preferLowMemoryGraphics(quality,width,height){
 const area=width*height;
 return quality==='auto'&&area>framebufferPixelLimits.auto||quality==='low'&&area>framebufferPixelLimits.high;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createRenderBudget(deviceRatio=1,quality='auto'){
 const dpr=clamp(Number(deviceRatio)||1,.75,3);
 let width=1,height=1,maxDimension=4096,top=Math.min(dpr,1.5),min=Math.min(top,1);
 let mode=quality,ratio=top,detail='medium',lastChange=-Infinity,lastDetail=-Infinity,lastSample=null,average=0,slow=0,fast=0,detailSlow=0,detailFast=0,p95=0,samples=[],count=0;
 const fixed=q=>Math.min(q==='high'?Math.min(dpr,2):q==='low'?Math.min(dpr,.65):Math.min(dpr,1.5),framebufferRatioLimit(width,height,q,maxDimension));
 // Protect one drawing-buffer pixel per CSS pixel where the hardware and
 // pixel ceilings allow. Adapt scene detail first rather than reducing Auto
 // to explicit Low quality. Supersampling can still be reduced.
 function bounds(){top=fixed('auto');min=Math.min(1,top);}
 function setViewport(w,h,limit=4096){
  // Do not allocate an intermediate oversized buffer when a window grows.
  framebufferRatioLimit(w,h,mode,limit);width=w;height=h;maxDimension=Math.min(4096,limit);bounds();
  ratio=mode==='auto'?clamp(ratio,min,top):fixed(mode);return ratio;
 }
 function reset(){lastSample=null;average=0;slow=0;fast=0;detailSlow=0;detailFast=0;lastChange=-Infinity;lastDetail=-Infinity;samples=[];count=0;p95=0;}
 function setQuality(q){if(!['auto','low','high'].includes(q))throw Error('Unknown graphics quality');mode=q;ratio=fixed(q);detail=q==='auto'?'medium':q;reset();return ratio;}
 setQuality(mode);
 function sample(now){
  if(!Number.isFinite(now))return null;
  const delta=lastSample===null?0:now-lastSample;lastSample=now;if(delta<=0)return null;
  average=average===0?delta:average*.85+delta*.15;samples.push(delta);if(samples.length>90)samples.shift();
  if(++count%12===0||count===1){const ordered=samples.slice().sort((a,b)=>a-b);p95=ordered[Math.max(0,Math.ceil(ordered.length*.95)-1)];}
  if(mode!=='auto')return null;
  if(average>40){detailSlow++;detailFast=0;}else if(average<23){detailFast++;detailSlow=0;}else{detailSlow=0;detailFast=0;}
  if(detail==='medium'&&(detailSlow>=6||delta>=120&&detailSlow>=2)&&now-lastDetail>=1000){detail='low';lastDetail=now;detailSlow=0;}
  if(detail==='low'&&detailFast>=120&&now-lastDetail>=4500){detail='medium';lastDetail=now;detailFast=0;}
  if(average>27){slow++;fast=0;}else if(average<18.5){fast++;slow=0;}else{slow=0;fast=0;}
  if(now-lastChange<700&&!(delta>=120&&slow>=2&&now-lastChange>=250))return null;
  let next=ratio;
  if(slow>=4||delta>=120&&slow>=2){next=Math.max(min,Math.round(ratio*(average>100?.72:.86)*100)/100);}
  else if(fast>=100&&now-lastChange>4000){next=Math.min(top,Math.round((ratio+.08)*100)/100);}
  if(Math.abs(next-ratio)<.01)return null;
  ratio=next;lastChange=now;slow=0;fast=0;return ratio;
 }
 return {sample,setQuality,setViewport,reset,stats:()=>({quality:mode,detail,ratio,averageFrameMs:average,p95FrameMs:p95,sampledFrames:count})};
}
