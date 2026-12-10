/* Preserve the original catalogued source; generalize only junction ports. */
export function deriveConnectedRoadCore(source){
 const start=source.indexOf('// ROAD KIT CORE --'),end=source.indexOf('const {clamp,mix,noise,hash,rng,PI,TAU}=RK;');
 if(start<0||end<=start)throw Error('Road source markers missing');
 let s=source.slice(start,end).trim();
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error('Road core changed: '+a);s=s.replace(a,b);};
 replace("const p=k=>port(C[k][0]*5,C[k][1]*5,...C[k]);switch(id)","const p=k=>port(C[k][0]*5,C[k][1]*5,...C[k]);if(['R02','R03','R06'].includes(id)&&Array.isArray(o.openPorts)){if(!o.openPorts.length||new Set(o.openPorts).size!==o.openPorts.length||o.openPorts.some(k=>!Object.hasOwn(C,k)))throw Error('Invalid junction ports');return o.openPorts.map(p)}switch(id)");
 replace("new Set(id==='R03'?['N','E','S','W']:id==='R02'?['N','E','W']:['N'])","new Set(o.openPorts??(id==='R03'?['N','E','S','W']:id==='R02'?['N','E','W']:['N']))");
 return "/* Generated from modular_road_system_aaa.html by derive-road-junction-core.mjs. Do not edit. */\n"+s+'\nexport {RK};\n';
}
