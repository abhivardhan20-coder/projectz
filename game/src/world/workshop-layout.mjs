/* Frozen-site tool sockets. All dimensions in native metres. The host has
 * already calibrated the 100x100 blueprint to its shared metric transform.
 * No tool row creates a building, changes a road or scales donor geometry. */
import * as T from '../vendor/three.mjs';
import {W,createInstance} from '../assets/equipment/workshop.mjs';
import {TOOL_ITEMS,mechanicalDefaults} from '../gameplay/workshop-state.mjs';
import {WORKSHOP_RESOURCE_ROWS} from '../gameplay/resource-stock.mjs';
import {collisionShape,canOccupy,groundAt} from '../player/navigation.mjs';
const P=Math.PI, seed=key=>[...key].reduce((s,c)=>Math.imul(s^c.charCodeAt(0),16777619)>>>0,2166136261);
const support=(id,x,y,z,width,depth,approach,height=.65)=>({id,position:[x,y,z],width,depth,height,approach});
const overlap=(a,b)=>a.min.every((v,i)=>v<b.max[i]-.001&&a.max[i]>b.min[i]+.001);
const bounds=(center,size)=>({min:center.map((v,i)=>v-size[i]/2),max:center.map((v,i)=>v+size[i]/2)});
export function toolEnvelope(asset,state={},lod=1,yaw=0){
 const h=createInstance(asset,{lod,state});const b=h.getBounds();h.dispose();const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));return {size:[b.size[0]*c+b.size[2]*s,b.size[1],b.size[0]*s+b.size[2]*c],bounds:b};
}
function obstacle(c){const b=collisionShape(c);if(!b||c.walkable||c.blocksMovement===false)return null;const [x,y,z]=b.center,[a,h,d]=b.half,co=Math.abs(Math.cos(b.yaw)),si=Math.abs(Math.sin(b.yaw));return {id:c.id,kind:c.kind,source:c,...bounds([x,y,z],[2*(a*co+d*si),h*2,2*(a*si+d*co)])};}
const fixtureState=(key,asset)=>key?mechanicalDefaults(key):W.defaults(asset);
export function workshopPlan(site){
 const id=site.id,rows=[],reserved=[],colliders=site.collision().map(obstacle).filter(Boolean);
 const add=(key,asset,s,x=0,z=0,{yaw=0,item=null,mechanical=null,state=null,condition='used',ledger=null,indoor=true,charger=false}={})=>{
  if(!s)return;const aid='TOOL_'+asset,position=[s.position[0]+x,s.position[1],s.position[2]+z],controls=state??fixtureState(mechanical??(item&&TOOL_ITEMS[item]?item:null),aid);
  rows.push({id:id+':tool:'+key,asset:aid,position,yaw,approach:s.approach,support:s,item,ledger:ledger??TOOL_ITEMS[item]?.home??null,mechanical:mechanical??(TOOL_ITEMS[item]?item:null),condition,controls,seed:seed(id+':'+key),indoor,charger});
 };
 const bench=(key,x,y,z,w,d,a)=>support(key,x,y,z,w,d,a,.65);
 if(id==='E01'){
  const a=site.group.userData.utility?.craftingAnchors?.find(v=>v.id==='REPAIR_BENCH');if(!a)return {rows:[],rejected:[]};
  const [x,y,z]=a.localPosition,b=bench('shell:workbench_44',x,y,z,2.65,.70,a.approach);
  // The original host bench placeholder is removed by the E01 host builder.
  // Native vise stays on the same support. Keep its contact envelope reserved.
  reserved.push(bounds([x+.52,y+.09,z],[.24,.18,.18]));
  add('toolbox','Toolbox',b,-.88,.055,{mechanical:'E01:toolbox'});
  add('hammer','ClawHammer',b,-.38,-.18,{item:'tool_hammer'});
  add('wrench','AdjustableWrench',b,.015,-.20,{item:'tool_wrench'});
  add('ratchet','RatchetWrench',b,.02,.17,{item:'tool_ratchet'});
  add('sockets','SocketSet',b,-.38,.18);
  add('drill','CordlessDrill',b,.94,-.135,{item:'tool_drill',yaw:P/2});
  add('charger','DrillCharger',b,.93,.18,{state:{...W.defaults('TOOL_DrillCharger'),battery:0,charging:0},charger:true,yaw:P/2});
  add('tape-roll','RepairTapeRoll',b,.54,.24,{item:'duct_tape',ledger:'E01:BENCH_STORAGE'});
  // Keep the existing portable-light source mount's socket free.
  reserved.push(bounds([x+.24,y+.12,z+.1],[.17,.24,.23]));
  const racks=[{x:5.8,h:2,z:10.62},{x:1.9,h:2,z:10.62},{x:-2.1,h:2,z:10.62},{x:-6,h:2,z:10.62},{x:-10.8,h:2.2,z:10.6}];
  function rack(n,tier){const r=racks[n-1],w=n===5?2.35:2.1,d=n===5?.65:.56,actual=colliders.find(c=>c.id?.startsWith('shell:shelf_')&&Math.abs((c.min[0]+c.max[0])/2-r.x)<.02);return actual&&support(actual.id,r.x,.15+.1425+tier*(r.h-.22)/3,r.z,w-.1,d-.06,[r.x,.15,r.z-d/2-.50],tier===3?.65:(r.h-.22)/3-.045);}
  for(const r of WORKSHOP_RESOURCE_ROWS)reserved.push(bounds([r.socket.localPosition[0],r.socket.localPosition[1]+r.socket.height/2,r.socket.localPosition[2]],[r.socket.width,r.socket.height,r.socket.depth]));
  // Joinery tools on an unused rack tier, not in vehicle paths.
  const s=rack(1,2);add('saw','HandSaw',s,-.65,-.09);add('clamp','FClamp',s,.0,-.09);add('level','SpiritLevel',s,.65,-.09);
  add('screwdriver-rack','ScrewdriverRack',s,-.58,.18);add('phillips','PhillipsScrewdriver',s,-.12,.18);add('pliers','CombinationPliers',s,.28,.18);
  const join=rack(3,2);add('measuring-tape','MeasuringTape',join,.40,-.10);add('knife','UtilityKnife',join,.72,.13);
  const paint=rack(5,2);add('paint-roller','PaintRoller',paint,-.82,0,{state:{...W.defaults('TOOL_PaintRoller'),paint:1}});add('paint-tray','PaintTray',paint,-.37,0,{state:{...W.defaults('TOOL_PaintTray'),paint:12}});add('sealant','SealantCartridge',paint,.0,.10);add('scraper','PuttyScraper',paint,.28,-.10);add('sandpaper','SandpaperSheet',paint,.65,0);add('roller-refill','RollerRefill',paint,.94,.12,{yaw:P/2});
  // The resource pack owns nails/screws and its fastener organizers.
  // RepairSupplies is a redundant group of these same components: not mounted.
 }
 if(id==='A01'||id==='A06'){
  const f=site.furnishings?.find(r=>r.id.endsWith(':F0_GARAGE:workbench'));
  if(f){const [x,y,z]=f.localPosition,b=bench(f.id,x,y+.905,z,1.65,.62,[x,y,z+.8]);
   reserved.push(bounds([x+.52,y+.99,z],[.22,.17,.16]));
   add('house-toolbox','Toolbox',b,-.40,.015,{state:{...W.defaults('TOOL_Toolbox'),stock:0}});
   if(id==='A01'){add('house-screwdriver','FlatheadScrewdriver',b,.015,-.18,{item:'tool_screwdriver'});add('house-measure','MeasuringTape',b,.02,.16);}
   else {add('house-pliers','CombinationPliers',b,.015,-.18,{item:'tool_pliers'});add('house-wrench','AdjustableWrench',b,.02,.16);}
  }
 }
 if(id==='B01'||id==='B02'){
  const room=site.group.model?.rooms?.find(r=>r.floor===0&&r.type==='service'),a=room?.furnitureAnchors?.find(p=>p[0]<0);
  if(a){const c=colliders.find(v=>v.kind==='furniture'&&Math.abs((v.min[0]+v.max[0])/2-a[0])<.03&&Math.abs((v.min[2]+v.max[2])/2-a[2])<.03);
   if(c){const x=(c.min[0]+c.max[0])/2,z=(c.min[2]+c.max[2])/2,y=c.max[1],b=support(c.id,x,y,z,c.max[0]-c.min[0],c.max[2]-c.min[2],[x,.3,z+(id==='B01'?.88:-.88)],.35);
    // B01 lower side is already used by R01 cloth and a fastener box.
    if(id==='B01'){reserved.push(bounds([x-.14,y+.05,z-.08],[.16,.10,.10]),bounds([x+.15,y+.035,z+.10],[.24,.07,.24]));add('maintenance-driver','FlatheadScrewdriver',b,-.07,-.245);}
    else {add('maintenance-driver','FlatheadScrewdriver',b,-.10,-.08);add('maintenance-measure','MeasuringTape',b,.12,.12);}
   }
  }
 }
 if(id==='F01'){
  for(const [idx,x] of [[1,-5],[2,-1.5]]){
   const s=support('cabinet-0'+idx+':Cabinet floor_5',x,.273,6.5,.78,.56,[x,.06,5.65],1.0);
   if(idx===1){add('service-wrench','AdjustableWrench',s,-.19,.05);add('service-meter-tape','MeasuringTape',s,.18,.07);}
   else add('service-drill','CordlessDrill',s,0,.02,{state:{...W.defaults('TOOL_CordlessDrill'),bit:0,trigger:0,charge:18}});
  }
 }
 if(id==='G01'){
  // Existing garden-shears ledger and ID are preserved, but put the tool on
  // the actual shed shelf rather than leave it floating in the garden.
  const c=site.collision().find(c=>/shed:shelf_/.test(c.id)),f=site.furnishings?.find(f=>f.id==='G01:coop');
  if(c&&f){const [x,cy,z]=c.center,[w,h,d]=c.size,y=cy-h/2+.1425+(h-.22)/3,s=support(c.id,x,y,z,w-.1,d-.04,f.approach,(h-.22)/3-.045);
   add('garden-shears','GardenShears',{...s,approach:[x-.46,f.approach[1],f.approach[2]]},-.36,-.03,{item:'tool_shears'});add('shed-hammer','ClawHammer',s,.37,-.04);add('shed-driver','PhillipsScrewdriver',s,.38,.10);
  }
 }
 if(id==='D01'){
  // Stockroom maintenance kit on the native pallet's exposed lower edge:
  // the original cartons occupy its centre. Use a clear, narrow support.
  const c=site.collision().find(c=>c.id==='D01:PALLET_01:pallet:pallet');if(c){const shape=collisionShape(c),[x,y,z]=shape.center,[w,h,d]=shape.half.map(n=>2*n),s=support(c.id,x,y+h/2,z,w-.04,d-.04,[x-.95,.158,z],.34);
   reserved.push(bounds([x-.29,.478,z],[.54,.34,.43]),bounds([x+.29,.478,z],[.54,.34,.43]));add('receiving-knife','UtilityKnife',s,-.23,-.36);add('receiving-driver','PhillipsScrewdriver',s,.20,-.36);
  }
 }
 // C01 has medical storage, but no authored dedicated maintenance cupboard.
 // Do not place workshop equipment among sterile medical supplies.
 const accepted=[],rejected=[];
 const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
 for(const r of rows){
  const s=r.support,e=toolEnvelope(r.asset,r.controls,1,r.yaw),far=toolEnvelope(r.asset,r.controls,2,r.yaw),size=e.size.map((v,i)=>Math.max(v,far.size[i])),b=bounds([r.position[0],r.position[1]+size[1]/2,r.position[2]],size);
  const fail=reason=>rejected.push({id:r.id,reason});
  if(Math.abs(r.position[0]-s.position[0])+size[0]/2>s.width/2-.004||Math.abs(r.position[2]-s.position[2])+size[2]/2>s.depth/2-.004||size[1]>s.height){fail('support envelope');continue;}
  // A support's collider may represent its entire shelf/cabinet. Only skip
  // that actual authored support, not unrelated walls or moving door leaves.
  if(colliders.some(c=>!(s.id!==undefined&&c.id===s.id)&&overlap(b,c))){fail('collision');continue;}
  if(reserved.some(c=>overlap(b,c))){fail('occupied support');continue;}
  const a=site.localToWorld(r.approach);
  if(!canOccupy(world,a)||Math.abs(groundAt(world,a[0],a[2],a[1]) - a[1])>.10){fail('approach');continue;}
  accepted.push({...r,bounds:b});reserved.push(b);
 }
 return {rows:accepted,rejected};
}
