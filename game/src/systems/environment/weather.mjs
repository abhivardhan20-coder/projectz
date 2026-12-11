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
 const h=finite(worldSeconds,0)/3600,front=Math.sin(h*.81+.31)*.67+Math.sin(h*.39-1.12)*.33;
 const gust=.75+.25*Math.sin(h*7.3)+.15*Math.cos(h*13.1+.6);
 const angle=.6+.65*Math.sin(h*.31),speed=profile.wind??(2.6+Math.max(0,front)*2);
 const rain=profile.rain??clamp((front-.58)*1.6,0,.66);
 return {profile:mode,visualOvercast:rain,wind:[Math.cos(angle)*speed*gust,Math.sin(angle)*speed*gust],windSpeed:speed*gust,rain,wetness:clamp(rain*1.2,0,1)};
}

// Pure views of the saved host clock; nothing here advances or owns it.
export function worldTimeAt(worldSeconds){
 const seconds=Math.max(0,finite(worldSeconds,0));
 return {seconds,dayIndex:Math.floor(seconds/86400),hour:(seconds%86400)/3600};
}
export const daylightAngle=hour=>(((finite(hour,0)%24)+24)%24-6)*Math.PI/12;
