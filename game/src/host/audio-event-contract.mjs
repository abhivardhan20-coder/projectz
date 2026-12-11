// Optional presentation-only projection; this never emits gameplay threat noise.
const dry=Object.freeze({asphalt:'asphalt',sidewalk:'pavement',verge:'grass',grass:'grass',woodland:'soil',shore:'shore',wood:'wood',tile:'tile',concrete:'concrete'});
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export function projectFootstepSurface({before,after,surface,wet=false}={}){
 if(!finite(before)||!finite(after)||Math.hypot(after[0]-before[0],after[2]-before[2])<=1e-5)return null;
 const group=wet?'water':Object.hasOwn(dry,surface)?dry[surface]:null;
 return group?{family:'footstep',surface:group,position:after.slice()}:null;
}

// Bounded render-independent testable parameters, not final mix tuning.
export function positionalGain(listener,source,near,far){
 if(!finite(listener)||!finite(source)||!Number.isFinite(near)||!Number.isFinite(far)||near<0||far<=near)return 0;
 const distance=Math.hypot(...source.map((v,i)=>v-listener[i]));
 return Math.max(0,Math.min(1,(far-distance)/(far-near)));
}
