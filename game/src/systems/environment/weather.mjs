const finite=(x,fallback)=>Number.isFinite(x)?x:fallback;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const presets=new Set(['auto','clear','wind','rain','storm']);
/** Deterministic in world time; no RAF, timers, Date or random per actor. */
export function weatherAt(worldSeconds,mode='auto'){
 if(!presets.has(mode))mode='auto';
 const h=finite(worldSeconds,0)/3600,front=Math.sin(h*.81+.31)*.67+Math.sin(h*.39-1.12)*.33;
 const gust=.75+.25*Math.sin(h*7.3)+.15*Math.cos(h*13.1+.6);
 const angle=.6+.65*Math.sin(h*.31),speed=mode==='clear'?1:mode==='wind'?7:mode==='storm'?8:2.6+Math.max(0,front)*2;
 const rain=mode==='rain'?.5:mode==='storm'?.9:mode==='auto'?clamp((front-.58)*1.6,0,.66):0;
 return {wind:[Math.cos(angle)*speed*gust,Math.sin(angle)*speed*gust],windSpeed:speed*gust,rain,wetness:clamp(rain*1.2,0,1)};
}
