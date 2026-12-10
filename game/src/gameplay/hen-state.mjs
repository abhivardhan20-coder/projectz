/* R08 host-owned flock. Local coordinates follow the existing G01 run, never
 * the donor viewer's grid. No animation-driven horizontal gameplay movement. */
export const HEN_SPAWNS=Object.freeze([[-5.5,-2.8],[-1.9,1.2],[2.8,-3.1],[5.7,2.4],[-4.1,3.8]].map(Object.freeze));
export const HEN_IDS=Object.freeze(HEN_SPAWNS.map((_,i)=>'G01:hen-'+i));
export const HEN_ACTIONS=Object.freeze({
 lay:Object.freeze({clip:'Chicken_LayEgg',duration:5.8,event:'egg',releaseTime:3.48,fallDuration:.25,bodyOffset:[-.139,-.013,0],groundOffset:.020}),
 defecate:Object.freeze({clip:'Chicken_Defecate',duration:2.15,event:'droppings',releaseTime:1.02,fallDuration:.20,bodyOffset:[-.139,-.020,0],groundOffset:.006})
});
export const HEN_MODES=Object.freeze({idle:['Chicken_IdlePecking',3.6],rest:['Chicken_IdlePecking',3.6],walk:['Chicken_Walk',.56],run:['Chicken_Run',.37],sprint:['Chicken_RunFlap',.74],alert:['Chicken_Alert',2.8],wing:['Chicken_WingShake',1.8],jump:['Chicken_Jump',1.12],lay:['Chicken_LayEgg',5.8],defecate:['Chicken_Defecate',2.15]});
export const HEN_GROUND=.0355;
export const HEN_RADIUS=.17;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),own=(o,k)=>Object.hasOwn(o??{},k);
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function inHenRun(x,z,r=HEN_RADIUS){return finite(x,-8+r,8-r)&&finite(z,-6+r,6-r);}
export function henJumpHeight(phase){return phase>.30&&phase<.64?.1417545*Math.sin(Math.PI*(phase-.30)/.34):0;}
const nextRandom=a=>{a.seed=(Math.imul(a.seed,1664525)+1013904223)>>>0;return a.seed/4294967296;};
const oneShot=m=>['jump','lay','defecate','wing'].includes(m);
function mode(a,m,duration){if(a.mode!==m){a.mode=m;a.phase=0;}a.remaining=duration;}
export function ensureHens(s){
 const world=s.world;world.henEvents??={};for(let i=0;i<HEN_IDS.length;i++){const id=HEN_IDS[i];if(own(world.actors,id))continue;const [x,z]=HEN_SPAWNS[i];world.actors[id]={version:1,x,z,heading:wrap(i*2.399963),seed:(880+i*10271)>>>0,mode:'idle',phase:i*.53,remaining:1.5+i*.57,health:100,sequence:0,nextEggAt:world.time+48*(18+i*29),nextDropAt:world.time+48*(43+i*31),nextJumpAt:world.time};}return HEN_IDS.map(id=>world.actors[id]);
}
export function validateHenState(s){
 const w=s.world,events=w.henEvents??{};if(!events||typeof events!=='object'||Array.isArray(events)||Object.keys(events).length>HEN_IDS.length*2)throw Error('Invalid hen event ledger');
 for(const [id,a] of Object.entries(w.actors)){
  if(!id.startsWith('G01:hen-'))continue;
  if(!HEN_IDS.includes(id)||!a||a.version!==1||!inHenRun(a.x,a.z)||!finite(a.heading,-Math.PI,Math.PI)||!Number.isInteger(a.seed)||!finite(a.seed,0,4294967295)||!own(HEN_MODES,a.mode)||!finite(a.phase,0,HEN_MODES[a.mode][1]+1e-6)||!finite(a.remaining,0,100)||!finite(a.health,0,100)||!Number.isSafeInteger(a.sequence)||a.sequence<0||!['nextEggAt','nextDropAt','nextJumpAt'].every(k=>finite(a[k],0,1e15)))throw Error('Invalid hen state '+id);
 }
 for(const [key,e] of Object.entries(events)){
  if(!e||!HEN_IDS.includes(e.owner)||!['egg','droppings'].includes(e.kind)||key!==e.owner+':'+e.kind||!Number.isSafeInteger(e.sequence)||e.sequence<1||e.sequence>w.actors[e.owner]?.sequence||e.id!==key+':'+e.sequence||!finite(e.age,0,1)||![e.start,e.end].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&inHenRun(p[0],p[2],0)&&finite(p[1],0,2)))throw Error('Invalid hen event '+key);
  if(e.kind==='egg'){const c=w.containers[e.id];if(!c||Object.keys(c).some(k=>k!=='egg')||!Number.isInteger(c.egg??0)||(c.egg??0)>1||(c.egg??0)<0)throw Error('Invalid hen egg stock');}
 }
 for(const [id,c] of Object.entries(w.containers))if(/^G01:hen-\d+:egg:/.test(id)&&!Object.values(events).some(e=>e.kind==='egg'&&e.id===id))throw Error('Orphan hen egg '+id);
}
export function isHenEgg(id){return typeof id==='string'&&/^G01:hen-\d+:egg:\d+$/.test(id);}
function eggAvailable(w,id){const e=w.henEvents[id+':egg'];return !!e&&(w.containers[e.id]?.egg??0)>0;}
function emit(s,id,a,m,sample){
 const key=id+':'+m.event,old=s.world.henEvents[key];if(m.event==='egg'&&eggAvailable(s.world,id))return;
 const p=sample(id,a,m);if(!p||!inHenRun(p.start[0],p.start[2],0)||!inHenRun(p.end[0],p.end[2],0))return;
 if(old?.kind==='egg')delete s.world.containers[old.id];
 const sequence=++a.sequence,uid=key+':'+sequence;
 s.world.henEvents[key]={id:uid,owner:id,kind:m.event,sequence,start:p.start,end:p.end,age:0};
 if(m.event==='egg')s.world.containers[uid]={egg:1};
}
export function stepHens(s,dt,{player=[100,100,100],canStand=()=>true,sample=()=>null}={}){
 if(!Number.isFinite(dt)||dt<=0||dt>.25)return;
 const flock=ensureHens(s),now=s.world.time;
 for(const e of Object.values(s.world.henEvents))e.age=Math.min(1,e.age+dt);
 for(let i=0;i<flock.length;i++){
  const a=flock[i],id=HEN_IDS[i];if(a.health<=0)continue;
  const dist=Math.hypot(a.x-player[0],a.z-player[2]),threat=Math.abs(player[1]-HEN_GROUND)<2&&dist<1.65;
  const space=(x,z,lift=0)=>inHenRun(x,z)&&canStand(x,z,lift)&&flock.every((b,j)=>i===j||b.health<=0||Math.hypot(b.x-x,b.z-z)>.37);
  if(!oneShot(a.mode)){
   a.remaining=Math.max(0,a.remaining-dt);
   if(threat){
    if(now>=a.nextJumpAt&&dist<.85&&a.mode==='sprint'&&space(a.x,a.z,.15)){mode(a,'jump',1.12);a.nextJumpAt=now+48*12;}
    else if(a.mode!=='sprint')mode(a,'sprint',1.5);
   }else if(a.remaining<=0){
    if(now>=a.nextEggAt&&!eggAvailable(s.world,id)&&inHenRun(a.x,a.z,.43)){mode(a,'lay',5.8);a.nextEggAt=now+86400;}
    else if(now>=a.nextDropAt&&inHenRun(a.x,a.z,.43)){mode(a,'defecate',2.15);a.nextDropAt=now+7200;}
    else if(dist<3&&Math.abs(player[1]-HEN_GROUND)<2)mode(a,'alert',.7+nextRandom(a));
    else{const q=nextRandom(a);mode(a,q<.47?'walk':q<.7?'idle':q<.86?'rest':q<.94?'wing':'run',1.5+nextRandom(a)*3.5);if(a.mode==='walk'||a.mode==='run')a.heading=wrap(a.heading+(nextRandom(a)-.5)*Math.PI*1.3);}
   }
  }
  const duration=HEN_MODES[a.mode][1],prev=a.phase,next=Math.min(duration,prev+dt),m=HEN_ACTIONS[a.mode];
  if(m&&prev<m.releaseTime&&next>=m.releaseTime)emit(s,id,a,m,sample);
  const speed={walk:.29,run:.65,sprint:.92,jump:.52}[a.mode]??0;
  if(speed){
   const direction=threat?Math.atan2(player[2]-a.z,a.x-player[0]):a.heading;
   a.heading=wrap(a.heading+clamp(wrap(direction-a.heading),-3.8*dt,3.8*dt));
   const dx=Math.cos(a.heading)*speed*dt,dz=-Math.sin(a.heading)*speed*dt,lift=a.mode==='jump'?henJumpHeight(next):0;
   if(space(a.x+dx,a.z+dz,lift)){a.x+=dx;a.z+=dz;}
   else if(!oneShot(a.mode)){a.heading=wrap(a.heading+(nextRandom(a)<.5?1:-1)*(1.1+nextRandom(a)));mode(a,'alert',.35);}
  }
  if(oneShot(a.mode)){a.phase=next;if(next>=duration-1e-7){mode(a,'idle',1+nextRandom(a)*2);}}
  else a.phase=(a.phase+dt)%HEN_MODES[a.mode][1];
 }
}
