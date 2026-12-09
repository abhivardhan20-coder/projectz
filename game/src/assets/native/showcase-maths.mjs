const Maths=(()=>{
// Metric, deterministic conifer structure. No renderer or host dependency.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function rng(seed){let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
const add=(a,b)=>a.map((v,i)=>v+b[i]);const sub=(a,b)=>a.map((v,i)=>v-b[i]);const mul=(a,s)=>a.map(v=>v*s);const len=a=>Math.hypot(...a);const unit=a=>mul(a,1/Math.max(len(a),1e-9));const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function at(path,t){const u=clamp(t)*(path.length-1),i=Math.min(path.length-2,Math.floor(u));return lerp(path[i],path[i+1],u-i)}

return {TAU,clamp,mix,hash,rng,add,sub,mul,len,unit,lerp,cross,at};
})();
export {Maths};
