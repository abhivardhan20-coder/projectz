/* Dynamic resolution is a presentation-only budget; simulation and UI remain full precision.
 * Auto reduces the framebuffer on sustained slow frames and recovers gradually.
 * Explicit high quality never silently changes resolution. */
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createRenderBudget(deviceRatio=1,quality='auto'){
 const dpr=clamp(Number(deviceRatio)||1,.75,3);
 const top=Math.min(dpr,1.5),min=Math.min(top,.65);
 let mode=quality,ratio=top,lastChange=-Infinity,lastSample=null,average=0,slow=0,fast=0;
 const fixed=q=>q==='high'?Math.min(dpr,2):q==='low'?Math.min(dpr,.65):top;
 function setQuality(q){if(!['auto','low','high'].includes(q))throw Error('Unknown graphics quality');mode=q;ratio=fixed(q);reset();return ratio;}
 function reset(){lastSample=null;average=0;slow=0;fast=0;lastChange=-Infinity;}
 setQuality(mode);
 function sample(now){
  if(!Number.isFinite(now))return null;
  const delta=lastSample===null?0:now-lastSample;lastSample=now;
  if(mode!=='auto'||delta<=0)return null;
  average=average===0?delta:average*.8+delta*.2;
  if(average>40){slow++;fast=0;}else if(average<20){fast++;slow=0;}else{slow=0;fast=0;}
  if(now-lastChange<700)return null;
  let next=ratio;
  if(slow>=4||delta>350&&slow>=2){next=Math.max(min,ratio*(average>100?.7:.84));}
  else if(fast>=100&&now-lastChange>4000){next=Math.min(top,ratio+.08);}
  if(Math.abs(next-ratio)<.01)return null;
  ratio=next;lastChange=now;slow=0;fast=0;return ratio;
 }
 return {sample,setQuality,reset,stats:()=>({quality:mode,ratio,averageFrameMs:average})};
}
