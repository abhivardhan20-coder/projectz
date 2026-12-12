const finite=(x,fallback)=>Number.isFinite(x)?x:fallback;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
// Diagnostic overrides retain the existing calibrated wind/rain values.
export const WEATHER_PROFILES=Object.freeze({
 auto:Object.freeze({wind:null,rain:null}),clear:Object.freeze({wind:1,rain:0}),
 wind:Object.freeze({wind:7,rain:0}),rain:Object.freeze({wind:null,rain:.5}),
 storm:Object.freeze({wind:8,rain:.9}),
});
/** Deterministic in world time; no RAF, timers, Date or random per actor. */
export function weatherAt(worldSeconds,mode='auto'){
 if(!Object.hasOwn(WEATHER_PROFILES,mode))mode='auto';
 const profile=WEATHER_PROFILES[mode];
 const h=finite(worldSeconds,0)/3600;
 const pressure=t=>Math.sin(t*.81+.31)*.67+Math.sin(t*.39-1.12)*.33;
 const front=pressure(h);
 const gust=.75+.25*Math.sin(h*7.3)+.15*Math.cos(h*13.1+.6);
 const angle=.6+.65*Math.sin(h*.31),speed=profile.wind??(2.6+Math.max(0,front)*2);
 const rain=profile.rain??clamp((front-.58)*1.6,0,.66);
 // Reconstruct retained moisture from the same front on load, including
 // any rain between saves. The hydraulic solver still sees actual rain only.
 let wetness=clamp(rain*1.65,0,1);
 if(mode==='auto')for(let i=1;i<=28;i++){
  const t=i*.5;
  wetness=Math.max(wetness,clamp((pressure(h-t)-.58)*2.64,0,1)*Math.exp(-t/9)*(1-Math.pow(t/14,4)));
 }
 // A dry front may still obscure the solar disc before or after rain.
 const stratus=clamp((front-.27)/.31,0,1);
 const cloud=mode==='auto'?clamp(.34+.38*front+.39*stratus*stratus*(3-2*stratus)+rain*.7,.08,1):Math.min(1,rain*1.8);
 return {profile:mode,visualOvercast:rain,cloudCover:cloud,wind:[Math.cos(angle)*speed*gust,Math.sin(angle)*speed*gust],windSpeed:speed*gust,rain,wetness};
}

// Pure views of the saved host clock; nothing here advances or owns it.
export function worldTimeAt(worldSeconds){
 const seconds=Math.max(0,finite(worldSeconds,0));
 return {seconds,dayIndex:Math.floor(seconds/86400),hour:(seconds%86400)/3600};
}
export const daylightAngle=hour=>(((finite(hour,0)%24)+24)%24-6)*Math.PI/12;
