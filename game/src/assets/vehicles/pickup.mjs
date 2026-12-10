import {lerp,mix3,sample,surface,quad,roundedBox,mergePlaced,poly} from './sedan-geometry.mjs';

/* PZ-VEH-PICKUP-001 · original native shell reconstructed from the checked F29 visual sheet.
 * The geometry-authoritative pivots follow its render rather than inconsistent diagram text.
 * Metres, +Z nose, no driving, physics, light-casting lamps or renderer creation here. */
export const PICKUP_DIMENSIONS=Object.freeze({length:5.08,width:1.89,height:1.79,wheelbase:3.16,tireDiameter:.76,trackWidth:1.60,tireWidth:.24,bedLength:1.53});
export const PICKUP_ACTUATORS=Object.freeze(['doorFL','doorFR','doorRL','doorRR','hood','tailgate']);
const angles={doorFL:70,doorFR:-70,doorRL:69,doorRR:-69,hood:-65,tailgate:-90};
const {PI,sin,cos}=Math,rad=n=>n*PI/180,mult=(v,n)=>v.map(x=>x*n);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const LODS=new Set([0,1,2]),CONDITIONS=new Set(['clean','worn','abandoned']),INDICATORS=new Set(['off','left','right','hazard']);
const freezeMap=obj=>Object.freeze(Object.fromEntries(Object.entries(obj).map(([key,v])=>[key,Object.freeze(v)])));
const metadata=Object.freeze({id:'PZ-VEH-PICKUP-001',revision:'R01',family:'F29',dimensions:PICKUP_DIMENSIONS,forward:'+Z',up:'+Y',drivable:false});
const bedFloor=.755,bedFront=-.89,bedBack=-2.42,tailgateHingeZ=-2.328,railY=1.207;
const sockets=freezeMap({driver:[-.345,.99,.25],passenger:[.345,.99,.25],rearLeft:[-.40,.99,-.43],rearCenter:[0,.99,-.43],rearRight:[.4,.99,-.43],
 camera:[-.35,1.51,.25],cargo:[0,bedFloor,-1.765],cargoFront:[0,bedFloor,-1.013],cargoRear:[0,bedFloor,-2.265],
 tieDownFL:[-.76,.794,-1.00],tieDownFR:[.76,.794,-1.00],tieDownRL:[-.76,.794,-2.29],tieDownRR:[.76,.794,-2.29],
 wheelFL:[-.8,.38,1.58],wheelFR:[.8,.38,1.58],wheelRL:[-.8,.38,-1.58],wheelRR:[.8,.38,-1.58]});
const colliders=Object.freeze([
 ['chassis',[0,.435,0],[1.47,.29,4.81]],['cab-floor',[0,.607,.09],[1.47,.20,1.99]],
 ['roof',[0,1.719,-.02],[1.43,.126,1.28]],['engine-bay',[0,.867,1.67],[1.40,.51,1.30]],
 ['bed-floor',[0,.727,-1.655],[1.55,.056,1.53]],['bed-left-rail',[-.867,.973,-1.655],[.15,.44,1.53]],
 ['bed-right-rail',[.867,.973,-1.655],[.15,.44,1.53]],['bed-front-bulkhead',[0,.973,-.875],[1.57,.44,.052]],
 ['left-wheel-tub',[-.759,.844,-1.58],[.22,.179,.825]],['right-wheel-tub',[.759,.844,-1.58],[.22,.179,.825]],
].map(([id,center,size])=>Object.freeze({id,center:Object.freeze(center),size:Object.freeze(size)})));

const outerProfile=[[-2.47,.84,1.19],[-2.40,.90,1.20],[-2.23,.925,1.207],[-1.93,.941,1.213],[-1.58,.944,1.216],
 [-1.12,.925,1.220],[-.86,.915,1.219],[-.43,.925,1.226],[.12,.928,1.231],[.62,.923,1.234],[1.02,.923,1.237],
 [1.29,.938,1.234],[1.58,.945,1.221],[1.82,.937,1.200],[2.20,.919,1.142],[2.43,.891,1.090],[2.61,.848,1.058]];
const half=z=>sample(outerProfile,z),belt=z=>sample(outerProfile,z,2);
const wheelLip=(z,at)=>{
 const d=Math.abs(z-at),r=.427;if(d>r)return .426;
 return .426+Math.sqrt(r*r-d*d);
};
const skinLow=z=>Math.max(.454,wheelLip(z,-1.58),wheelLip(z,1.58));
const rocker=z=>skinLow(z)+.006;
const xShell=(s,z,y)=>s*(half(z)-.040*clamp((belt(z)-y)/.67)**1.8);
function seeded(n){n=Math.imul(n^(n>>>15),2246822519)>>>0;return ((n^(n>>>12))>>>0)/4294967296;}

export function createPickup(T,config={}){
 if(!T?.BufferGeometry||!T?.Group||!T?.MeshStandardMaterial)throw new TypeError('Pass the host Three.js namespace');
 const cfg={lod:0,condition:'clean',color:0x925443,...config};
 if(!LODS.has(cfg.lod)||!CONDITIONS.has(cfg.condition))throw new RangeError('Unknown pickup LOD or condition');
 const root=new T.Group();root.name=metadata.id;root.userData.assetId=metadata.id;
 const geom=new Set(),mats=new Set(),maps=new Set(),cache=new Map(),pivots={},wipers=[],wheels=[],straps=[],preserve=new Set();
 function group(p,n,x=0,y=0,z=0,maxLOD=2){
  const g=new T.Group();g.name=n;g.position.set(x,y,z);g.userData.maxLOD=maxLOD;p.add(g);return g;
 }
 function mesh(p,n,geometry,material,maxLOD=2){
  geom.add(geometry);const m=new T.Mesh(geometry,material);m.name=n;m.userData.maxLOD=maxLOD;p.add(m);return m;
 }
 function material(n,color,roughness,metalness=0,opts={}){
  const m=new T.MeshStandardMaterial({name:n,color,roughness,metalness,side:T.DoubleSide,...opts});mats.add(m);return m;
 }
 function box(p,n,m,x,y,z,w,h,d,bevel=0,lod=2){
  const k=[w,h,d,bevel].join(':'),g=cache.get(k)??(bevel?roundedBox(T,w,h,d,bevel):new T.BoxGeometry(w,h,d));
  cache.set(k,g);const out=mesh(p,n,g,m,lod);out.position.set(x,y,z);return out;
 }
 function tube(p,n,m,a,b,r=.012,segments=8,lod=2){
  const key=r+'/'+segments,g=cache.get(key)??new T.CylinderGeometry(r,r,1,segments);
  cache.set(key,g);const out=mesh(p,n,g,m,lod);aim(out,a,b);return out;
 }
 function aim(o,a,b){
  const q=new T.Vector3(...a),d=new T.Vector3(...b).sub(q),n=d.length();
  o.position.copy(q.addScaledVector(d,.5));o.scale.y=n;o.visible=n>1e-6;
  if(n>1e-6)o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.multiplyScalar(1/n));
 }
 function wire(p,n,m,list,r=.01,lod=1){for(let i=1;i<list.length;i++)tube(p,n+' '+i,m,list[i-1],list[i],r,8,lod);}
 function patch(p,n,m,c,r,evalPos,flip=false,lod=2){return mesh(p,n,surface(T,c,r,evalPos,flip),m,lod);}
 const paint=material('Oxide-red work pickup paint',cfg.color,.45,.28),base=paint.color.clone();
 const bumper=material('Textured charcoal fascia polymer',0x444a4a,.85,.04);
 const dark=material('Black molded trim and seals',0x222729,.91),rubber=material('Off-road tire rubber',0x202121,.97);
 const cloth=material('Warm gray woven truck upholstery',0x8c8680,.94),seatTrim=material('Reinforced gray seat edges',0x585653,.92);
 const under=material('Coated steel substructure',0x444440,.87,.22),iron=material('Gray cast iron',0x605d54,.68,.54);
 const silver=material('Brushed wheel and buckle alloy',0x99938b,.45,.74);
 const glass=material('Cab safety glass',0xaecbca,.133,.03,{transparent:true,opacity:.25,depthWrite:false});
 const whiteLamp=material('Twin headlamp reflectors',0xb0b5ad,.27,.47,{emissive:0xffe2be,emissiveIntensity:.055});
 const lensShell=material('Clear headlamp outer polycarbonate',0xc6d3cc,.18,0,{transparent:true,opacity:.23,depthWrite:false});
 const redLamp=material('Red vertical brake lens',0x8a2022,.36,.26,{emissive:0xff1c0d,emissiveIntensity:.08});
 const amberL=material('Left amber lens',0xb9732d,.31,.15,{emissive:0xff8b19,emissiveIntensity:.06});
 const amberR=material('Right amber lens',0xb9732d,.31,.15,{emissive:0xff8b19,emissiveIntensity:.06});
 const reverse=material('Rear clear reverse lens',0xb8bbaf,.31,.32);
 const a=64,bytes=new Uint8Array(a*a*4);
 for(let i=0;i<a*a;i++){const n=Math.floor(14+seeded(i+1205)*24);bytes.set([n,n+1,n+1,255],i*4);}
 const linerMap=new T.DataTexture(bytes,a,a,T.RGBAFormat,T.UnsignedByteType);
 linerMap.name='Original seeded cargo liner micrograin';linerMap.colorSpace=T.SRGBColorSpace;linerMap.wrapS=linerMap.wrapT=T.RepeatWrapping;
 linerMap.repeat.set(5,6);linerMap.generateMipmaps=true;linerMap.magFilter=T.LinearFilter;linerMap.minFilter=T.LinearMipmapLinearFilter;linerMap.needsUpdate=true;maps.add(linerMap);
 const liner=material('Ribbed textured black bed liner',0xc1c1c1,.93,0,{map:linerMap});
 const ridge=material('Bed rib anti-slip polymer',0x292d2d,.91,.02);
 const dirt=material('Road grit on lower work panels',0x735d47,.98,0,{transparent:true,opacity:.18,depthWrite:false});

 const body=group(root,'Fixed crew-cab body and separate cargo box'),inside=group(root,'Seating and engine compartment'),bed=group(root,'Open lined cargo bed'),frame=group(root,'Ladder frame and suspension');
 box(frame,'Central shield and floor flange',under,0,.433,.04,1.40,.113,4.55,.04);
 for(const s of [-1,1]){
  box(frame,'Longitudinal chassis rail '+s,under,s*.459,.378,.012,.105,.19,4.66,.029,1);
  for(const z of [-1.58,1.58]){
   tube(frame,'Damped strut '+s+' '+z,silver,[s*.682,.383,z],[s*.632,.726,z+.042],.031,10,1);
   tube(frame,'Axle link '+s+' '+z,under,[s*.655,.371,z],[s*.356,.331,z-.08],.061,9,1);
   const pts=Array.from({length:25},(_,i)=>{const f=i/24,b=f*PI*8;return [s*(.613+.062*cos(b)),.414+.274*f,z+.061*sin(b)];});
   const spline=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   mesh(frame,'Coil spring '+s+' '+z,new T.TubeGeometry(spline,28,.013,6,false),iron,0);
  }
 }
 tube(frame,'Rear solid drive axle',iron,[-.715,.377,-1.58],[.715,.377,-1.58],.064,10,1);
 box(frame,'Differential',iron,0,.373,-1.58,.35,.26,.30,.083,1);
 wire(frame,'Underfloor tailpipe',iron,[[.18,.47,.98],[.21,.35,.13],[.29,.27,-.81],[.43,.36,-1.63],[.58,.32,-2.33]],.048,1);
 box(frame,'Cylindrical muffler housing',silver,.29,.299,-1.06,.39,.154,.49,.075,1);
 box(body,'Integral cab base',dark,0,.631,.071,1.565,.119,1.987,.045);
 box(body,'Cab engine firewall',under,0,.875,.992,1.545,.56,.076,.029);
 box(body,'Lower rear cab bulkhead',under,0,.941,-.804,1.55,.573,.078,.036);
 for(const s of [-1,1]){
  const lbl=s<0?'Left':'Right';
  box(body,lbl+' boxed rocker step',paint,s*.875,.505,.058,.115,.137,1.946,.042);
  box(body,lbl+' anti-slip running step',bumper,s*.895,.450,.047,.089,.056,1.879,.022,1);
  for(const [z0,z1,tag] of [[-2.401,-.862,' cargo-side flank'],[.996,2.485,' front fender']]){
   patch(body,lbl+tag,paint,34,10,(u,v)=>{
    const z=lerp(z0,z1,u),y=lerp(rocker(z),belt(z),v);
    return [s*Math.min(.945,Math.abs(xShell(s,z,y))+.008*sin(v*PI)*sin(u*PI)),y,z];
   },s>0);
  }
  for(const z of [-1.58,1.58]){
   patch(body,lbl+' pressed arch inner return '+z,bumper,26,4,(u,v)=>{
    const a=u*PI,x=z+.426*cos(a),y=.425+.429*sin(a);return [xShell(s,x,y)-s*(.006+.11*v),y-.020*v,x];
   },s<0);
  }
  const aLow=[s*.865,1.238,.967],aHigh=[s*.699,1.742,.464],bLow=[s*.894,1.230,.045],bHigh=[s*.708,1.752,.021];
  const cLow=[s*.886,1.215,-.801],cHigh=[s*.696,1.738,-.741];
  tube(body,lbl+' reinforced A-pillar',paint,aLow,aHigh,.031,8);
  tube(body,lbl+' central B-pillar',dark,bLow,bHigh,.032,8);
  tube(body,lbl+' cab rear C-pillar',paint,cLow,cHigh,.037,8);
  box(body,lbl+' lower B-pillar',dark,s*.850,.891,.033,.078,.690,.062,.019);
  tube(body,lbl+' roof edge',paint,aHigh,cHigh,.027,8);
 }
 const roofstations=[[-.773,.689,1.735],[-.692,.724,1.766],[-.548,.75,1.782],[-.075,.754,1.79],[.224,.75,1.786],[.432,.709,1.756],[.506,.669,1.736]];
 patch(body,'Soft crowned full crew roof',paint,24,14,(u,v)=>{
  const z=lerp(-.773,.506,v),x=u*2-1;
  return [x*sample(roofstations,z),sample(roofstations,z,2)-.032*x*x,z];
 },true);
 function windowShape(front,u,v){
  const x=u*2-1,wx=front?lerp(.858,.677,v):lerp(.793,.691,v),z=front?lerp(.973,.471,v)-.017*x*x:lerp(-.818,-.749,v)+.010*x*x;
  return [x*wx,lerp(front?1.245:1.235,front?1.736:1.726,v)+.008*(1-x*x),z];
 }
 for(const f of [true,false]){
  const name=f?'Raked windshield':'Near-vertical rear window';
  patch(body,name,glass,26,14,(u,v)=>windowShape(f,u,v),!f);
  for(let j=0;j<4;j++)wire(body,name+' bonded edge',dark,Array.from({length:8},(_,i)=>j<2?windowShape(f,j,i/7):windowShape(f,i/7,j-2)),.015,1);
 }
 box(body,'Center high brake lamp',redLamp,0,1.714,-.784,.248,.050,.031,.012,1);
 function pivot(n,x,y,z){
  const p=group(root,n,x,y,z);pivots[n]=p;p.userData.actuator=n;return group(p,n+' imported to pivot frame',-x,-y,-z);
 }
 function door(n,s,front){
  const za=front?.975:.012,zb=front?.059:-.806,x=s*(front?.903:.908),
    leaf=pivot(n,x,.952,za),zz=k=>lerp(za-.004,zb+.004,k);
  const evalDoor=(u,v,k)=>{const z=zz(u),y=lerp(.582,belt(z)-.012,v);
   return [xShell(s,z,y)+s*(.008*sin(u*PI)*sin(v*PI)-k),y,z];};
  patch(leaf,n+' sculpted pressed steel',paint,22,13,(u,v)=>evalDoor(u,v,0),s<0);
  patch(leaf,n+' hollow inner panel',seatTrim,15,7,(u,v)=>evalDoor(u,v,.048),s>0);
  for(let j=0;j<4;j++)patch(leaf,n+' sealed lower leaf edge',dark,19,2,(u,v)=>j<2?evalDoor(u,j,.048*v):evalDoor(j-2,u,.048*v),false,1);
  const p=[evalDoor(0,1,.009),evalDoor(1,1,.009),[s*.702,1.722,front?.034:-.734],[s*.704,1.726,front?.460:.005]];
  p[0][1]+=.015;p[1][1]+=.015;
  for(let i=0;i<4;i++)tube(leaf,n+' painted window frame '+i,i===1||i===3?bumper:paint,p[i],p[(i+1)%4],.018);
  const average=p[0].map((_,i)=>(p[0][i]+p[1][i]+p[2][i]+p[3][i])/4);
  const rim=p.map(a=>mix3(a,average,.052));mesh(leaf,n+' retractable side glass',quad(T,...rim,12,7),glass);
  const zH=zz(.80),yH=belt(zH)-.093,xf=xShell(s,zH,yH);
  box(leaf,n+' matte exterior catch',dark,s*Math.min(.932,Math.abs(xf)+.010),yH,zH,.024,.044,.153,.013);
  box(leaf,n+' pull shadow',under,s*Math.min(.931,Math.abs(xf)+.015),yH-.007,zH,.027,.012,.101,.006,1);
  box(leaf,n+' interior armrest',bumper,s*.846,1.006,zH,.086,.051,.274,.018,1);
  box(leaf,n+' interior latch plate',iron,s*.823,1.089,zH+.022,.019,.042,.089,.013,1);
  box(leaf,n+' rub strip',bumper,s*.913,.691,(za+zb)/2,.024,.049,Math.abs(za-zb)*.83,.012,1);
  if(front){
   const m=group(leaf,(s<0?'Left':'Right')+' mirror fixture');m.userData.mirror=true;preserve.add(m);
   tube(m,'Short mirror stalk',dark,[s*.852,1.324,.706],[s*.985,1.349,.698],.027,9);
   box(m,'Dark mirror housing',bumper,s*1.064,1.365,.696,.204,.115,.142,.044);
   box(m,'Reflective mirror face',silver,s*1.068,1.366,.618,.157,.086,.009,.012,1);
  }
 }
 door('doorFL',-1,true);door('doorFR',1,true);door('doorRL',-1,false);door('doorRR',1,false);

 const hoodY=(x,z)=>belt(z)+.035+.019*(1-x*x)+.018*sin((z-.969)/1.515*PI);
 const hoodEdge=z=>.791-.055*clamp((z-1.9)/.584);
 const hood=pivot('hood',0,1.271,.972);
 for(const off of [0,-.028]){
  patch(hood,off?'Stamped reinforcement underside':'Oxide red curved bonnet',off?under:paint,25,20,(u,v)=>{
   const z=lerp(.972,2.493,v),x=u*2-1;return [x*hoodEdge(z),hoodY(x,z)+off,z];
  },off===0);
 }
 for(const s of [-1,1]){
  patch(body,'Hood panel-gap fender rail '+s,paint,24,4,(u,v)=>{
   const z=lerp(.976,2.507,u),x=lerp(hoodEdge(z)+.010,half(z)-.006,v);
   return [s*x,lerp(hoodY(1,z)-.006,belt(z)-.003,v),z];
  },s<0);
  box(inside,'Engine bay cheek '+s,under,s*.691,1.003,1.65,.080,.260,1.175,.025);
  box(hood,'Under-bonnet lateral stamping '+s,bumper,s*.38,1.170,1.70,.082,.023,1.09,.022,1);
 }
 box(inside,'Integrated radiator surround',bumper,0,.928,2.291,1.447,.408,.126,.024);
 box(inside,'Longitudinal inline engine cover',dark,0,1.067,1.62,.443,.205,.673,.06,1);
 box(inside,'Crankcase',iron,0,.946,1.586,.406,.106,.70,.033,1);
 box(inside,'Battery case',dark,.487,1.04,1.458,.240,.190,.278,.015,1);
 box(inside,'Airbox lid',bumper,-.472,1.012,1.893,.264,.149,.392,.028,1);
 wire(inside,'Air intake hose',rubber,[[-.466,1.067,1.72],[-.392,1.089,1.53],[-.247,1.09,1.46],[-.137,1.098,1.51]],.056,0);
 for(let i=0;i<6;i++)box(inside,'Engine cover cast rib '+i,iron,0,1.176,1.405+i*.078,.304,.013,.012,.004,0);

 // Separate bed floor, narrow sides and wheel tubs. No cover or giant cargo-box collider.
 box(bed,'Cargo bed floor liner',liner,0,bedFloor-.013,(bedFront+bedBack)/2,1.58,.026,bedFront-bedBack,.009);
 box(bed,'Bed front panel liner',liner,0,(bedFloor+railY)/2,bedFront+.018,1.596,railY-bedFloor,.034,.012);
 for(const s of [-1,1]){
  box(bed,'High cargo-side inner liner '+s,liner,s*.809,(bedFloor+railY)/2,-1.655,.073,railY-bedFloor,1.53,.015);
  patch(bed,'Painted upper rail '+s,paint,23,4,(u,v)=>{
   const z=lerp(bedBack,bedFront,u);return [s*lerp(.800,half(z)-.004,v),belt(z)-.005-.012*v,z];
  },s<0);
  box(bed,'Black stake rail cap '+s,bumper,s*.866,railY+.006,-1.65,.122,.024,1.53,.013,1);
  patch(bed,'Inner rounded wheel well '+s,liner,15,14,(u,v)=>{
   const a=u*PI,z=-1.58+.424*cos(a),h=.206*sin(a);
   return [s*lerp(.618+.014*sin(a),.79,v),bedFloor+h*sin(Math.max(.05,v)*PI/2),z];
  },s<0);
 }
 for(let i=-9;i<=9;i++){
  const x=i*.080,edge=Math.abs(x)>.57;
  if(edge){for(const [z,l] of [[-1.028,.225],[-2.252,.274]])box(bed,'Bed outer anti-slip rib',ridge,x,bedFloor+.007,z,.020,.015,l,.004,1);}
  else box(bed,'Full length bed floor rib',ridge,x,bedFloor+.007,-1.656,.021,.015,1.42,.006,1);
 }
 for(const [id,pos] of Object.entries(sockets))if(id.startsWith('tieDown')){
  const r=mesh(bed,id+' captive steel ring',new T.TorusGeometry(.029,.0065,6,17),silver,1);
  r.position.set(...pos);r.rotation.y=PI/2;r.rotation.x=.26;
  box(bed,id+' through-bolted bracket',iron,pos[0],pos[1]-.025,pos[2],.037,.025,.073,.006,1);
 }
 const tailgate=pivot('tailgate',0,bedFloor,tailgateHingeZ);
 box(tailgate,'Pressed tailgate face',paint,0,.976,-2.399,1.632,.441,.071,.034);
 box(tailgate,'Tailgate moulded inner liner',liner,0,.972,-2.355,1.56,.414,.040,.018);
 for(let i=-8;i<=8;i++)box(tailgate,'Tailgate inner floor rib',ridge,i*.086,.974,-2.330,.023,.34,.017,.006,1);
 box(tailgate,'Matte tailgate top edge',bumper,0,1.202,-2.389,1.62,.047,.063,.016);
 box(tailgate,'Central recessed release handle',dark,0,1.134,-2.435,.179,.057,.030,.013,1);
 for(const s of [-1,1])straps.push({side:s,link:tube(root,'Flexible tailgate support strap '+s,iron,[s*.758,1.156,-2.281],[s*.758,1.143,-2.355],.0075,7,1)});

 function fasciaZ(x,y,front){
  return front?2.61-.068*(x/.868)**4-.028*((y-.628)/.55)**2:-2.47+.077*(x/.871)**4+.021*((y-.565)/.43)**2;
 }
 for(const front of [true,false]){
  const label=front?'Front':'Rear',hi=front?.930:.798,lo=front?.487:.505,w=.865;
  patch(body,label+' wrapping charcoal working bumper',bumper,26,10,(u,v)=>{
   const q=u*2-1,x=q*w,y=lerp(lo+.049*q**8,hi-.028*q*q,v);
   return [x,y,fasciaZ(x,y,front)];
  },!front);
  for(const s of [-1,1]){
   patch(body,label+' rounded corner return '+s,bumper,12,7,(u,v)=>{
    const y=lerp(lo+.043,hi-.021,v),from=[s*w,y,fasciaZ(w,y,front)],z=front?2.321:-2.269;
    return mix3(mix3(from,[s*.906,y,lerp(from[2],z,.37)],u),mix3([s*.906,y,lerp(from[2],z,.37)],[xShell(s,z,y),y,z],u),u);
   },s*(front?1:-1)<0);
  }
 }
 const noseZ=2.546;
 patch(body,'Painted nose crown',paint,23,7,(u,v)=>{
  const p=u*2-1,x=p*.875,y=lerp(.930,1.103-.021*p*p,v);return [x,y,lerp(fasciaZ(x,y,true)-.018,noseZ-.066*p**6,v)];
 });
 box(body,'Seven-slot charcoal upper grille surround',bumper,0,1.013,2.554,1.071,.245,.075,.025);
 box(body,'Upper grille radiator recess',dark,0,1.013,2.591,.945,.178,.027,.013);
 for(let i=-3;i<=3;i++)box(body,'Grille vertical slot bar '+i,iron,i*.134,1.011,2.600,.022,.177,.020,.007,1);
 // Project insert and ribs onto the curved fascia. The independent offsets
 // prevent parallel panel intersections or dark slivers across the bumper.
 const lowerMask=(u,v,off)=>{
  const x=(u*2-1)*.484,y=.680+(v*2-1)*.069*(1-.31*(u*2-1)**8);
  return [x,y,fasciaZ(x,y,true)+off];
 };
 patch(body,'Crowned lower intake shadow',dark,20,7,(u,v)=>lowerMask(u,v,.0025));
 for(let i=0;i<3;i++)patch(body,'Recessed lower intake horizontal rail '+i,under,14,2,(u,v)=>lowerMask(.034+u*.932,.19+i*.28+.042*v,.0047),false,1);

 for(const s of [-1,1]){
  const sig=s<0?amberL:amberR;
  box(body,'Matte headlight sealing ring '+s,dark,s*.692,1.023,2.536,.337,.208,.067,.033);
  box(body,'Front upright headlight housing '+s,whiteLamp,s*.692,1.023,2.541,.311,.189,.070,.028);
  box(body,'Clear lens cover '+s,lensShell,s*.692,1.023,2.580,.302,.178,.018,.009,1);
  for(const offset of [-.065,.073]){
   const o=mesh(body,'Round headlight optic '+s,new T.CircleGeometry(.050,22),silver,0);
   o.position.set(s*.692+offset,1.032,2.583);
   const g=mesh(body,'Headlight semigloss inner face '+s,new T.CircleGeometry(.034,19),whiteLamp,0);
   g.position.set(s*.692+offset,1.032,2.585);
  }
  box(body,'Front amber edge '+s,sig,s*.843,1.023,2.532,.037,.143,.046,.011);
  patch(body,'Fog pocket inset trim '+s,dark,10,6,(u,v)=>{
   const c=u*2-1,x=s*(.664+c*.097),y=.683+(v*2-1)*.052*(1-.43*c**8);
   return [x,y,fasciaZ(x,y,true)+.0026];
  },s<0,1);
  box(body,'Fixed red tail lamp surround '+s,bumper,s*.860,.989,-2.401,.160,.357,.075,.020);
  box(body,'Vertical red brake diffuser '+s,redLamp,s*.859,1.049,-2.441,.125,.223,.038,.011);
  box(body,'Vertical clear backup lens '+s,reverse,s*.854,.907,-2.437,.111,.064,.033,.010);
  box(body,'Rear amber turn element '+s,sig,s*.852,.862,-2.438,.093,.026,.031,.007);
 }
 box(body,'Fixed license recess on rear bumper',dark,0,.674,-2.446,.359,.160,.040,.019,1);
 box(body,'Unbranded license plate',silver,0,.674,-2.469,.272,.091,.002,.001,1);
 box(body,'Tow receiver tube',iron,0,.484,-2.383,.173,.138,.118,.012,1);
 box(body,'Tow receiver opening',dark,0,.483,-2.447,.102,.083,.023,.005,1);

 box(inside,'Utility cab floor carpet',seatTrim,0,.709,.077,1.440,.048,1.720,.027,1);
 function seat(n,x,z){
  const f=group(inside,n,x,.759,z,1);box(f,'Visible seat-rail support',under,0,.036,0,.435,.061,.448,.015,0);
  box(f,'Separate side bolsters',seatTrim,0,.128,0,.488,.152,.539,.070);
  box(f,'Seat center textile',cloth,0,.193,.015,.361,.054,.422,.027);
  const back=group(f,'Raked independent seat back',0,.176,-.219);back.rotation.x=-.16;
  box(back,'Formed front seat backs',seatTrim,0,.236,0,.442,.476,.133,.058);
  box(back,'Inset front fabric',cloth,0,.248,.074,.331,.407,.039,.019);
  for(const j of [-1,1])tube(back,'Head restraint post '+j,silver,[j*.064,.446,0],[j*.064,.582,0],.008,8,0);
  box(back,'Gray head restraint',cloth,0,.573,.009,.249,.155,.100,.049);
 }
 seat('Driver bucket',-.366,.262);seat('Passenger bucket',.366,.262);
 const bench=group(inside,'Three segmented rear seating places',0,.756,-.54,1);
 box(bench,'One steel rear seat slide mount',under,0,.048,0,1.409,.094,.443,.035,1);
 box(bench,'Press-formed rear cushion base',seatTrim,0,.131,0,1.389,.121,.414,.059);
 for(const [i,x] of [-.446,0,.446].entries()){
  box(bench,'Rear seating textile '+i,cloth,x,.193,.027,.400,.043,.333,.020);
  const r=group(bench,'Rear back section '+i,x,.191,-.175);r.rotation.x=-.095;
  box(r,'Raked rear back panel',seatTrim,0,.238,0,.429,.485,.113,.065);
  box(r,'Rear center inset cloth',cloth,0,.26,.064,.328,.409,.036,.015);
  box(r,'Rear headrest',cloth,0,.530,.009,.192,.127,.098,.028);
 }
 for(const s of [-1,1]){
  tube(inside,'Front routed shoulder restraint '+s,dark,[s*.690,1.554,.019],[s*.568,.873,-.061],.008,5,0);
  tube(inside,'Front lap webbing '+s,dark,[s*.568,.873,-.061],[s*.130,.938,.179],.007,5,0);
  tube(inside,'Rear routed shoulder restraint '+s,dark,[s*.684,1.506,-.723],[s*.512,.910,-.751],.008,5,0);
  box(inside,'Red buckle release detail '+s,redLamp,s*.154,.934,-.436,.031,.051,.031,.006,0);
 }
 box(inside,'Broad instrument panel plastic form',bumper,0,1.131,.760,1.456,.244,.327,.085,1);
 box(inside,'Glovebox panel',seatTrim,.411,1.044,.584,.455,.119,.040,.024,1);
 box(inside,'Raised console tunnel',dark,0,.914,.158,.224,.299,.651,.043,1);
 box(inside,'Instrumentation binnacle',dark,-.376,1.245,.679,.297,.128,.14,.032,1);
 box(inside,'Black center vent surround',under,0,1.195,.586,.32,.092,.033,.012,0);
 for(let i=-4;i<=4;i++)box(inside,'Vent fin '+i,silver,i*.026,1.196,.567,.006,.075,.009,.001,0);
 for(const x of [-.437,-.321]){const m=mesh(inside,'Inset instrument dial',new T.CircleGeometry(.044,20),silver,0);m.rotation.y=PI;m.position.set(x,1.248,.597);}
 tube(inside,'Gear lever linkage',iron,[0,1.079,.299],[0,1.188,.276],.016,9,1);
 box(inside,'Gear lever knob',dark,0,1.191,.276,.086,.077,.075,.031,1);
 for(const x of [-.451,-.365,-.287])box(inside,'Floor pedal rubber pad',rubber,x,.802,.804,.067,.079,.021,.011,0);
 const steerer=group(inside,'Steering wheel shaft and rim',-.368,1.154,.495,1);steerer.rotation.x=.31;preserve.add(steerer);
 mesh(steerer,'Molded steering rim',new T.TorusGeometry(.157,.018,8,36),dark);
 box(steerer,'Padded steering hub',bumper,0,0,0,.121,.107,.065,.029);
 for(const n of [.66,2.48,4.78])tube(steerer,'Three spoke steering web',bumper,[0,0,0],[.142*cos(n),.142*sin(n),.011],.017,8);
 for(const x of [-.312,.240]){
  const shroud=group(body,'Cowl-mounted wiper spindle '+x,x,1.256,.964,1);shroud.rotation.x=-.77;preserve.add(shroud);
  const sw=group(shroud,'Wiper swing');
  tube(sw,'Articulated windshield wiper arm',dark,[0,.012,0],[.18,.021,-.261],.007,8);
  tube(sw,'Full rubber wiper blade',rubber,[.057,.026,-.135],[.233,.030,-.440],.009,8);wipers.push(sw);
 }

 const axial=(p,n)=>{const g=new T.LatheGeometry(p.map(([r,x])=>new T.Vector2(r,x)),n);g.rotateZ(-PI/2);return g;};
 const tire=(n,rows)=>surface(T,n,rows,(u,v)=>{
  const a=u*PI*2,k=v*2-1,shoulder=.049*clamp((Math.abs(k)-.68)/.32)**1.65;
  const tread=.004*(Math.max(0,cos(a*44+3.4*k))**6)*(1-.75*k*k)*(.42+.58*Math.max(0,cos(k*PI*5)));
  const r=.38-shoulder-tread;return [.12*k,r*cos(a),r*sin(a)];
 });
 const tires=[tire(84,21),tire(50,12),axial([[.212,-.120],[.282,-.120],[.355,-.109],[.38,-.083],[.38,.083],[.355,.109],[.282,.120],[.212,.120]],32)];
 const tyreSide=axial([[.213,-.111],[.253,-.117],[.284,-.12],[.331,-.12],[.347,-.112],[.327,-.107],[.213,-.111]],34);
 const rim=axial([[.170,-.075],[.204,-.083],[.214,-.097],[.220,-.105],[.207,-.111],[.184,-.103],[.17,-.075]],36);
 const disc=axial([[0,-.032],[.152,-.032],[.162,-.024],[.162,-.010],[.155,-.006],[0,-.006]],32);
 const hub=axial([[0,-.121],[.060,-.121],[.072,-.101],[.071,-.077],[0,-.077]],22);
 const spoke=poly(T,[[.045,-.027],[.112,-.036],[.170,-.031],[.184,-.017],[.167,.019],[.095,.020],[.045,.013]],.014);
 for(const id of ['FL','FR','RL','RR']){
  const p=sockets['wheel'+id],side=Math.sign(p[0]),ax=group(root,'wheel'+id+' axle',...p),spin=group(ax,'Wheel rotation'),wheel=group(spin,'Brake-facing wheel casting');wheel.rotation.y=side>0?PI:0;
  const profiles=tires.map((g,i)=>mesh(wheel,['Tread blocks and individual shoulders','Full tire medium profile','Far work tire'][i],g,rubber));
  profiles.forEach(o=>preserve.add(o));
  mesh(wheel,'Outer radial sidewall',tyreSide,rubber,1);
  mesh(wheel,'Inner radial sidewall',tyreSide,rubber,1).rotation.y=PI;
  mesh(wheel,'Open dark steel rim',rim,iron);mesh(wheel,'Chromed wheel hub',hub,silver);
  for(let i=0;i<6;i++){
   const a=i*2*PI/6,g=group(wheel,'Six-spoke cast lug '+i,-.099);
   g.rotation.x=a;g.rotation.y=-PI/2;mesh(g,'Sculpted work-wheel spoke',spoke,silver);
   box(wheel,'Hexagonal lug seat '+i,iron,-.122,cos(a)*.043,sin(a)*.043,.015,.016,.013,.005,0);
  }
  const br=group(ax,'Stationary disc and caliper');br.rotation.y=side>0?PI:0;
  mesh(br,'Ventilated brake disk',disc,iron);
  box(br,'Fixed lower brake caliper',under,-.029,.127,-.084,.050,.086,.069,.015,1);
  wheels.push({ax,spin,br,profiles,front:id.startsWith('F')});
 }
 for(const s of [-1,1])patch(body,'Low road spray patina '+s,dirt,23,4,(u,v)=>{
  const z=lerp(-2.38,2.44,u),y=skinLow(z)+.020+(.081+.028*sin(u*PI*7))*v;
  return [xShell(s,z,y)+s*.011,y,z];
 },s>0,1);

 // Batch rigid parts by material and LOD; independent leaves and wheel motion stay intact.
 const alternatives=[];
 function batch(owner){
  root.updateWorldMatrix(true,true);const inverse=owner.matrixWorld.clone().invert(),bins=new Map();
  function scan(node,ceil){
   for(const child of node.children){
    if(preserve.has(child))continue;
    const lod=Math.min(ceil,child.userData.maxLOD??2);
    if(child.isMesh){
     const id=child.material.id+':'+lod;
     if(!bins.has(id))bins.set(id,{lod,mat:child.material,parts:[]});
     bins.get(id).parts.push({mesh:child,matrix:new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld)});
    }else scan(child,lod);
   }
  }
  scan(owner,owner.userData.maxLOD??2);
  for(const {lod,mat,parts} of bins.values()){
   if(parts.length===1&&!parts[0].mesh.geometry.userData.grid)continue;
   const full=mergePlaced(T,parts),m=mesh(owner,owner.name+' · '+mat.name,full,mat,lod);
   m.userData.sourceParts=parts.map(x=>x.mesh.name);
   if(lod===2&&parts.some(({mesh:o})=>o.geometry.userData.grid)){
    const far=mergePlaced(T,parts,true);geom.add(far);alternatives.push({m,full,far});
   }
   for(const q of parts)q.mesh.removeFromParent();
  }
 }
 [body,inside,bed,frame,...Object.values(pivots),steerer,...wipers,...wheels.flatMap(w=>[w.spin,w.br])].forEach(batch);
 const activeGeom=new Set(alternatives.flatMap(a=>[a.full,a.far]));
 root.traverse(o=>{if(o.isMesh)activeGeom.add(o.geometry);});
 for(const g of geom)if(!activeGeom.has(g)){g.dispose();geom.delete(g);}
 cache.clear();
 const lodNodes=[];root.traverse(o=>{if(o.userData.maxLOD!==undefined)lodNodes.push(o);});
 let lod=cfg.lod,condition=cfg.condition,steering=0,speed=0,wiping=false,roll=0,wipePhase=0,phase=0,disposed=false;
 let lights={headlights:false,brake:false,indicator:'off'};
 const targets=Object.fromEntries(PICKUP_ACTUATORS.map(k=>[k,0])),pose={...targets};
 function live(){if(disposed)throw Error('Pickup instance has been disposed');}
 function visual(){
  whiteLamp.emissiveIntensity=lights.headlights?1.52:.055;redLamp.emissiveIntensity=lights.brake?1.76:.08;
  const active=phase<.54;
  amberL.emissiveIntensity=active&&['left','hazard'].includes(lights.indicator)?1.84:.06;
  amberR.emissiveIntensity=active&&['right','hazard'].includes(lights.indicator)?1.84:.06;
 }
 function setSteering(v){
  live();if(!Number.isFinite(v)||Math.abs(v)>1)throw new RangeError('Invalid pickup steering');
  steering=v;for(const w of wheels)if(w.front)w.ax.rotation.y=rad(35)*v;steerer.rotation.z=-v*.77;
 }
 function setActuator(id,v){
  live();if(!Object.hasOwn(targets,id)||!Number.isFinite(v)||v<0||v>1)throw new RangeError('Invalid pickup actuator');
  targets[id]=v;return v;
 }
 function setWheelSpeed(v){live();if(!Number.isFinite(v)||Math.abs(v)>150)throw new RangeError('Invalid visual wheel speed');speed=v;}
 function setWipers(v){live();if(typeof v!=='boolean')throw new TypeError('Wiper state must be boolean');wiping=v;if(!v){wipePhase=0;for(const w of wipers)w.rotation.y=0;}}
 function setLights(state={}){
  live();const n={...lights,...state};
  if(typeof n.headlights!=='boolean'||typeof n.brake!=='boolean'||!INDICATORS.has(n.indicator))throw new RangeError('Invalid light state');
  if(n.indicator!==lights.indicator)phase=0;lights={headlights:n.headlights,brake:n.brake,indicator:n.indicator};visual();
 }
 function setCondition(v){
  live();if(!CONDITIONS.has(v))throw new RangeError('Invalid pickup condition');condition=v;paint.color.copy(base);
  if(v!=='clean')paint.color.lerp(new T.Color(v==='worn'?0xa19a8a:0x817161),v==='worn'?.10:.35);
  paint.roughness=v==='clean'?.45:v==='worn'?.58:.77;glass.opacity=v==='abandoned'?.39:.25;
  dirt.visible=v!=='clean';dirt.opacity=v==='abandoned'?.37:.19;
 }
 function strapPose(){
  for(const {side:s,link} of straps){
   const a=rad(angles.tailgate)*pose.tailgate,dy=.389,dz=-2.355-tailgateHingeZ;
   const end=[s*.758,bedFloor+dy*cos(a)-dz*sin(a),tailgateHingeZ+dy*sin(a)+dz*cos(a)];
   aim(link,[s*.758,1.156,-2.281],end);link.visible=lod<2&&pose.tailgate>.04;
  }
 }
 function applyPose(){
  for(const id of PICKUP_ACTUATORS){
   const p=pivots[id],a=rad(angles[id])*pose[id];p.rotation[id.startsWith('door')?'y':'x']=a;
  }
  strapPose();
 }
 function setLOD(v){
  live();if(!LODS.has(v))throw new RangeError('Invalid pickup LOD');lod=v;
  for(const o of lodNodes)o.visible=v<=o.userData.maxLOD;
  for(const a of alternatives)a.m.geometry=v===2?a.far:a.full;
  for(const w of wheels)w.profiles.forEach((o,i)=>o.visible=i===v);strapPose();
 }
 function update(dt){
  live();if(!Number.isFinite(dt)||dt<0)throw new RangeError('Invalid frame time');dt=Math.min(.1,dt);
  for(const k of PICKUP_ACTUATORS){const d=targets[k]-pose[k];pose[k]+=Math.sign(d)*Math.min(Math.abs(d),dt*(k.startsWith('door')?1.8:1.42));}
  applyPose();roll=(roll+speed*dt/.38)%(PI*2);for(const w of wheels)w.spin.rotation.x=roll;
  phase=(phase+dt)%1.08;visual();
  if(wiping){wipePhase=(wipePhase+dt*4.2)%(PI*2);const q=(1-cos(wipePhase))*.65;wipers.forEach((w,i)=>w.rotation.y=-q*(i?.92:1));}
 }
 function serialize(){return {version:1,assetId:metadata.id,lod,condition,steering,speed,wipers:wiping,lights:{...lights},actuators:{...targets}};}
 function restore(r){
  live();
  if(r?.version!==1||r.assetId!==metadata.id||!LODS.has(r.lod)||!CONDITIONS.has(r.condition)||
    !Number.isFinite(r.steering)||Math.abs(r.steering)>1||!Number.isFinite(r.speed)||Math.abs(r.speed)>150||
    typeof r.wipers!=='boolean'||typeof r.lights?.headlights!=='boolean'||typeof r.lights?.brake!=='boolean'||!INDICATORS.has(r.lights?.indicator)||
    !PICKUP_ACTUATORS.every(id=>Number.isFinite(r.actuators?.[id])&&r.actuators[id]>=0&&r.actuators[id]<=1))throw new RangeError('Invalid pickup save');
  setLOD(r.lod);setCondition(r.condition);setSteering(r.steering);setWheelSpeed(r.speed);setLights(r.lights);setWipers(r.wipers);
  for(const id of PICKUP_ACTUATORS)pose[id]=targets[id]=r.actuators[id];applyPose();
 }
 function getArticulatedBounds(){
  live();root.updateWorldMatrix(true,true);
  return PICKUP_ACTUATORS.map(id=>{const b=new T.Box3().setFromObject(pivots[id],true);return {id,min:b.min.toArray(),max:b.max.toArray(),space:'world'};});
 }
 function dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();root.clear();
  geom.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());geom.clear();mats.clear();maps.clear();
 }
 setCondition(cfg.condition);setLOD(cfg.lod);applyPose();visual();
 return {group:root,root,metadata,sockets,colliders,actuators:PICKUP_ACTUATORS,setActuator,setSteering,setWheelSpeed,setLights,setWipers,setLOD,setCondition,update,serialize,restore,getArticulatedBounds,dispose};
}
