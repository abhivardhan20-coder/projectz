import {lerp,mix3,sample,surface,quad,roundedBox,poly,mergePlaced} from './sedan-geometry.mjs';

export const SUV_DIMENSIONS=Object.freeze({length:4.68,width:1.87,height:1.73,wheelbase:2.82,tireDiameter:.73});
export const SUV_ACTUATORS=Object.freeze(['doorFL','doorFR','doorRL','doorRR','hood','hatch','benchFold','spareCover']);
const angles={doorFL:72,doorFR:-72,doorRL:70,doorRR:-70,hood:-61,hatch:87,benchFold:89,spareCover:72};
const PI=Math.PI,{cos,sin}=Math,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=n=>n*PI/180;
const conditions=new Set(['clean','worn','abandoned']),signals=new Set(['off','left','right','hazard']);
const sockets=Object.freeze(Object.fromEntries(Object.entries({
 driver:[-.361,.711,.234],passenger:[.361,.711,.234],rearLeft:[-.356,.719,-.748],rearCenter:[0,.719,-.759],rearRight:[.356,.719,-.748],
 cargo:[0,.625,-1.77],spare:[0,.494,-1.748],camera:[-.36,1.400,.10], roofRack:[0,1.724,-.68],
 wheelFL:[-.797,.365,1.41],wheelFR:[.797,.365,1.41],wheelRL:[-.797,.365,-1.41],wheelRR:[.797,.365,-1.41],
}).map(([k,v])=>[k,Object.freeze(v)])));
const metadata=Object.freeze({id:'PZ-VEH-SUV-001',family:'F29',revision:'R01',dimensions:SUV_DIMENSIONS,up:'+Y',forward:'+Z',drivable:false});
const colliders=Object.freeze([
 ['unibody',[0,.461,-.01],[1.65,.36,3.98]],['front-engine',[0,.747,1.59],[1.55,.38,1.13]],
 ['rear-bumper',[0,.48,-2.105],[1.64,.27,.36]],['roof',[0,1.619,-.78],[1.34,.096,2.49]],
].map(([id,center,size])=>Object.freeze({id,center:Object.freeze(center),size:Object.freeze(size)})));
const stations=[
 [-2.34,.724,.785],[-2.29,.828,.91],[-2.12,.891,1.004],[-1.83,.920,1.038],[-1.41,.934,1.046],[-1.16,.925,1.044],
 [-.32,.908,1.036],[.42,.908,1.032],[.92,.918,1.022],[1.41,.932,1.005],[1.76,.916,.982],
 [2.03,.888,.941],[2.20,.825,.901],[2.34,.750,.827]
];
const belt=z=>sample(stations,z,2),half=z=>sample(stations,z);
const skirt=z=>.381+Math.max(0,Math.abs(z)-1.8)*.047;
function arch(z,axle){
 const d=(z-axle)/.421;return Math.abs(d)<1?.353+.435*Math.sqrt(1-d*d):0;
}
const opening=z=>Math.max(skirt(z),arch(z,1.41),arch(z,-1.41));
const sideX=(s,z,y)=>s*(half(z)-.029*clamp((belt(z)-y)/.64,0,1)**2);
const hoodY=z=>belt(z)+.015+.026*sin(PI*clamp((z-.935)/1.3,0,1));
const hoodW=z=>.701-.094*clamp((z-1.89)/.357,0,1);
const frontZ=(x,y,offset=0)=>2.34-.177*(Math.abs(x)/.802)**4-.032*((y-.681)/.345)**2+offset;
const validLOD=n=>Number.isInteger(n)&&n>=0&&n<=2;

/** Native civilian five-door SUV; acts and bounds are visual/authoring data, not driving. */
export function createSUV(T,{lod=0,condition='clean',color=0x77796a,conditionParts=false}={}){
 if(!T?.MeshStandardMaterial||!T?.Group)throw new TypeError('Use the host Three.js namespace');
 if(!validLOD(lod)||!conditions.has(condition)||typeof conditionParts!=='boolean')throw new RangeError('Invalid SUV options');
 const root=new T.Group();root.name=metadata.id;root.userData.assetId=metadata.id;
 const geos=new Set(),materials=new Set(),levels=[],alternates=[],cache=new Map(),pivots={},wheels=[],wipers=[],rigids=[];
 const slots={windshield:null,fender:null,bumper:[],wheels:{}},isolated=new Set();
 const retain=(name,node)=>{
  if(conditionParts){
   if(name==='bumper')slots.bumper.push(node);else slots[name]=node;
   isolated.add(node);
  }
  return node;
 };
 const makeGroup=(p,n,x=0,y=0,z=0,maxLOD=2)=>{
  const g=new T.Group();g.name=n;g.position.set(x,y,z);g.userData.maxLOD=maxLOD;p.add(g);return g;
 };
 const mesh=(p,n,g,m,maxLOD=2)=>{
  const obj=new T.Mesh(g,m);obj.name=n;obj.userData.maxLOD=maxLOD;p.add(obj);geos.add(g);return obj;
 };
 function material(name,color,roughness,metalness=0,opts={}){
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...opts});materials.add(m);return m;
 }
 const paint=material('Slate olive-gray enamel',color,.37,.27),originalPaint=paint.color.clone();
 const trim=material('Pebbled charcoal lower cladding',0x292b2b,.91),rubber=material('Tire rubber and weather seals',0x171a19,.94);
 const alloy=material('Brushed wheel alloy',0xbabaad,.4,.67),metal=material('Underbody and brakes',0x555750,.64,.65);
 const floor=material('Charcoal carpet and cargo liner',0x353a37,.95),fabric=material('Medium gray cloth bolsters',0x626563,.95);
 const glass=material('Smoke-tinted laminated glazing',0x84a7a6,.20,.04,{transparent:true,opacity:.38,depthWrite:false,forceSinglePass:true});
 const head=material('Clear reflector and coated projector',0xd2d9d7,.25,.39,{emissive:0xffe1ad,emissiveIntensity:.055});
 const tail=material('Upright red stop lens',0x961a21,.35,.27,{emissive:0xff2011,emissiveIntensity:.04});
 const amber=[0,1].map(i=>material(i?'Right amber indicator':'Left amber indicator',0xb25514,.41,.18,{emissive:0xff9a1c,emissiveIntensity:.03}));
 const grime=material('Wrack and road dust',0x6c5943,.97,0,{transparent:true,opacity:.25,depthWrite:false,forceSinglePass:true});grime.visible=false;
 function box(p,n,m,x,y,z,w,h,d,r=0,maxLOD=2){
  const key=[w,h,d,r].join(',');let g=cache.get(key);
  if(!g){g=r?roundedBox(T,w,h,d,r):new T.BoxGeometry(w,h,d);cache.set(key,g);}
  const q=mesh(p,n,g,m,maxLOD);q.position.set(x,y,z);return q;
 }
 function tube(p,n,m,a,b,r,segments=9,maxLOD=2){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start),l=delta.length();
  if(l<1e-6)return null;
  const key='tube:'+r+':'+segments;let g=cache.get(key);
  if(!g){g=new T.CylinderGeometry(r,r,1,segments);cache.set(key,g);}
  const q=mesh(p,n,g,m,maxLOD);q.position.copy(start.addScaledVector(delta,.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());q.scale.y=l;return q;
 }
 function wire(p,n,m,pts,r,maxLOD=2){for(let i=1;i<pts.length;i++)tube(p,n+' '+i,m,pts[i-1],pts[i],r,7,maxLOD);}
 function shell(p,n,m,cols,rows,fn,maxLOD=2){return mesh(p,n,surface(T,cols,rows,fn),m,maxLOD);}
 function panel(p,n,m,pts,maxLOD=2,curve){return mesh(p,n,quad(T,...pts,6,4,curve),m,maxLOD);}
 function glazing(p,n,pts){
  const pane=panel(p,n+' glazed surface',glass,pts,2,(u,v)=>[0,.003*sin(u*PI),.015*sin(u*PI)*sin(v*PI)]);
  wire(p,n+' bonded seal',rubber,[...pts,pts[0]],.011);return pane;
 }
 function part(id,x,y,z){
  const p=makeGroup(root,id,x,y,z);pivots[id]=p;
  const q=makeGroup(p,id+' authored local body',-x,-y,-z);rigids.push(q);return q;
 }
 const body=makeGroup(root,'SUV body, glazing posts and chassis'),interior=makeGroup(root,'Passenger cabin and open cargo bay');
 const under=makeGroup(root,'Independent suspension and underbody');
 rigids.push(body,interior,under);
 box(body,'Pressed steel full-length floor pan',metal,0,.391,-.08,1.54,.13,3.94,.037);
 box(body,'Raised passenger cabin floor',floor,0,.524,-.19,1.54,.11,2.34,.018);
 box(body,'Welded front firewall',trim,0,.77,.932,1.55,.424,.054,.015);
 for(const s of [-1,1]){
  shell(body,'Raised rocker contour between wheel arches '+s,trim,22,5,(u,v)=>{
    const z=lerp(-.985,.985,u),r=sin(PI*u)**.42,y=lerp(.385+.026*(1-r),.501-.018*(1-r),v);
    return [s*(.877+.037*sin(PI*v)*r),y,z];
  });
  box(body,'Inner load-bearing rocker beneath dark contour '+s,metal,s*.823,.443,0,.103,.108,1.86,.022,1);
  for(const z of [-1.41,1.41]){
   box(body,'Dark inner tub wall and liner',rubber,s*.666,.566,z,.036,.572,.82,.016,1);
   shell(body,'Molded black wheel arch '+s+' '+z,trim,24,3,(u,v)=>{
    const a=u*PI,qz=z+(.420+.037*v)*cos(a),y=.351+(.437+.033*v)*sin(a);
    return [s*(Math.min(.93,Math.abs(sideX(s,qz,y))+.014)-.004*v),y,qz];
   });
  }
 }
 // Long cabin roof with a short rounded front roll-over and raised rails.
 const roof=[[-2.037,1.583,.630],[-1.870,1.642,.702],[-1.31,1.664,.727],[-.45,1.674,.737],[.10,1.660,.731],[.353,1.621,.667]];
 shell(body,'Long crowned SUV roof',paint,24,20,(u,v)=>{
  const z=lerp(-2.037,.353,v),s=u*2-1;return [s*sample(roof,z,2),sample(roof,z)-.028*s*s,z];
 });
 for(const s of [-1,1]){
  for(let i=0;i<2;i++){
   const z=i?-1.650:-.155;box(body,'Roof rail molded base '+s+' '+i,trim,s*.560,1.661,z,.103,.079,.172,.023,1);
  }
  const points=Array.from({length:9},(_,i)=>{const t=i/8;return [s*.558,1.671+.045*sin(PI*t)**.55,lerp(-1.808,.032,t)];});
  wire(body,'Load rails '+s,trim,points,.014);
  for(const z of [-1.34,-.73,-.18])tube(body,'Embossed roof rib '+z,paint,[s*.112,1.656,z],[s*.536,1.653,z],.012,6,0);
 }
 retain('windshield',glazing(body,'Raked windshield',[[-.853,1.024,.965],[.853,1.024,.965],[.665,1.626,.346],[-.665,1.626,.346]]));
 for(const s of [-1,1]){
  const v=(x,y,z)=>[x*s,y,z];
  tube(body,'Painted A-post '+s,paint,v(.851,1.018,.959),v(.672,1.615,.341),.025);
  tube(body,'Tall B-post '+s,rubber,v(.901,1.009,-.312),v(.711,1.620,-.304),.022);
  tube(body,'C-post between cabin and cargo glazing '+s,paint,v(.909,1.03,-1.326),v(.704,1.620,-1.324),.032);
  tube(body,'Bevel D-post '+s,paint,v(.866,.949,-2.287),v(.649,1.589,-2.015),.049);
  tube(body,'Side roof rolled edge '+s,paint,v(.668,1.616,.342),v(.705,1.630,-1.93),.023);
  panel(body,'Door shut line pillar backing '+s,trim,[v(.873,.471,-.344),v(.873,.471,-.267),v(.893,1.037,-.267),v(.893,1.037,-.344)]);
  // The fixed rear quarter receives a real glazing aperture; the original outer shoulder remains only around it.
  const qp=[v(.893,1.096,-1.400),v(.855,1.044,-2.112),v(.690,1.550,-1.967),v(.718,1.574,-1.399)];
  const out=[v(.917,1.04,-1.334),v(.829,.966,-2.286),v(.658,1.583,-2.017),v(.713,1.62,-1.329)];
  for(let i=0;i<4;i++)panel(body,'Rear quarter glazing flange '+i,paint,[out[i],out[(i+1)%4],qp[(i+1)%4],qp[i]]);
  glazing(body,'Fixed D-quarter window '+s,qp);
 }
 function fixedSide(s,z0,z1,name){
  return shell(body,name,paint,26,6,(u,v)=>{
   const z=lerp(z0,z1,u),y=lerp(opening(z),belt(z)-.004,v);
   return [sideX(s,z,y),y,z];
  });
 }
 for(const s of [-1,1]){
  fixedSide(s,-2.248,-1.473,'Rear-axle quarter wing '+s);
  const wing=fixedSide(s,.969,2.082,'Front-axle sculpted wing '+s);
  if(s<0)retain('fender',wing);
  shell(body,'Hood side shoulder '+s,paint,20,6,(u,v)=>{
   const z=lerp(.947,2.241,u),y=lerp(belt(z)-.004,hoodY(z)-.006,v);
   return [s*lerp(half(z),hoodW(z)+.006,v),y,z];
  });
 }
 function frontPanel(p,n,m,xCenter,ww,yCenter,hh,off,maxLOD=2){
  return shell(p,n,m,18,8,(u,v)=>{
   const a=u*2-1,x=xCenter+a*ww/2,y=yCenter+(v*2-1)*hh/2*(1-.30*a**6);
   return [x,y,frontZ(x,y,off)];
  },maxLOD);
 }
 shell(body,'Continuous painted curved bumper and lamp carrier',paint,26,15,(u,v)=>{
  const x=.804*(u*2-1),y=lerp(.459-.030*(1-(x/.804)**2),.871-.055*(x/.804)**2,v);
  return [x,y,frontZ(x,y)];
 });
 retain('bumper',shell(body,'Charcoal front skid valance',trim,22,5,(u,v)=>{
  const x=.789*(u*2-1),y=lerp(.396,.46,v);return [x,y,frontZ(x,y,.001)];
 }));
 for(const s of [-1,1]){
  const p=(u,v)=>{
   const x0=s*.804,y0=lerp(.447,.816,v),z0=frontZ(x0,y0),z1=2.082,y1=lerp(opening(z1),belt(z1)-.004,v);
   return mix3(mix3([x0,y0,z0],[s*.921,lerp(y0,y1,.55),2.15],u),mix3([s*.921,lerp(y0,y1,.55),2.15],[sideX(s,z1,y1),y1,z1],u),u);
  };
  shell(body,'Rounded front corner closure '+s,paint,10,8,p);
  frontPanel(body,'Clear swept headlight '+s,head,s*.529,.395,.779,.152,.008);
  frontPanel(body,'Amber outer marker '+s,amber[s>0?1:0],s*.729,.072,.766,.130,.011);
  retain('bumper',frontPanel(body,'Fog lamp molded surround '+s,trim,s*.657,.091,.519,.083,.004,1));
  retain('bumper',frontPanel(body,'Fog lamp insert '+s,head,s*.657,.058,.519,.049,.011,1));
  box(body,'Stationary rear corner cladding '+s,trim,s*.79,.468,-2.235,.201,.144,.201,.038);
  const rr=[
   [s*.712,.568,-2.302],[s*.829,.589,-2.259],[s*.830,1.051,-2.199],[s*.761,1.099,-2.237]
  ];
  panel(body,'Rear hatch aperture jamb '+s,paint,rr);
  panel(body,'Fixed contoured D-post tail closure '+s,paint,[[s*.692,1.045,-2.247],[s*.831,.971,-2.260],[s*.661,1.588,-2.013],[s*.672,1.607,-2.019]],2,
   (u,v)=>[0,0,-.013*sin(PI*u)*sin(PI*v)]);
  const py=(a,b)=>[s*lerp(.737,.815,a),lerp(.778,1.057,b),lerp(-2.310,-2.255,b)+.050*a];
  shell(body,'Tall red rear corner lamp '+s,tail,5,8,py);
  shell(body,'Rear corner signal strip '+s,amber[s>0?1:0],7,3,(u,v)=>{const q=py(u,v*.18);q[2]-=.006;return q;},1);
 }
 frontPanel(body,'Wide upper grille cutout',trim,0,.631,.770,.149,.004);
 for(let i=0;i<4;i++)frontPanel(body,'Brushed grille rib '+i,alloy,0,.572,.719+i*.034,.009,.009,1);
 retain('bumper',frontPanel(body,'Mesh lower air intake',trim,0,1.00,.527,.130,.007));
 box(body,'Tail bumper center and cargo threshold',trim,0,.476,-2.241,1.51,.142,.194,.047);
 const bonnet=part('hood',0,1.044,.937);
 for(const [m,dy] of [[paint,0],[metal,-.024]])shell(bonnet,'Full sculpted hood shell '+dy,m,24,15,(u,v)=>{
  const z=lerp(.939,2.249,v),x=(u*2-1)*hoodW(z);
  return [x,hoodY(z)+dy+.028*(1-(u*2-1)**2),z];
 });
 shell(body,'Curved bonnet nose header and divided seam',paint,24,4,(u,v)=>{
  const a=u*2-1,x=a*hoodW(2.249),y0=hoodY(2.249)+.028*(1-a*a)-.005;
  const y1=.871-.055*(x/.804)**2;return [x,lerp(y0,y1,v),lerp(2.255,frontZ(x,y1),v)];
 });
 // Functional doors with full-size actual gaps cut out of the static shell.
 function door(id,s,front){
  const za=front?.946:-.324,zb=front?-.302:-1.466;
  const h=part(id,s*(front?.884:.889),.748,za);
  const hand=(u,v,inner=0)=>{
   const z=lerp(za,zb,u),y=lerp(opening(z)+.010,belt(z)-.008,v);
   return [sideX(s,z,y)+s*(.011*sin(u*PI)*sin(v*PI)-inner),y,z];
  };
  shell(h,'Sculpted steel outer skin',paint,22,8,(u,v)=>hand(u,v));
  shell(h,'Textured interior molded trim',floor,16,6,(u,v)=>hand(u,v,.041));
  for(let i=0;i<4;i++)shell(h,'Folded door edge '+i,trim,9,3,(u,v)=>i<2?hand(u,i,.041*v):hand(i-2,u,.041*v),1);
  shell(h,'Black door edge protection strip',trim,22,3,(u,v)=>{const q=hand(u,.11+.19*v);q[0]+=s*.008;return q;},1);
  shell(h,'Door-level dirt strip',grime,18,3,(u,v)=>{const q=hand(u,.10+.16*v);q[0]+=s*.014;return q;},1);
  const v=(x,y,z)=>[s*x,y,z];
  const rim=front?[v(.856,1.038,.918),v(.882,1.049,-.291),v(.699,1.604,-.279),v(.672,1.607,.344)]:
   [v(.885,1.049,-.348),v(.879,1.066,-1.346),v(.715,1.605,-1.283),v(.706,1.614,-.335)];
  glazing(h,'Side-window and black seal',rim);
  const z=lerp(za,zb,.78),x=sideX(s,z,belt(z)-.094),y=belt(z)-.094;
  box(h,'External inset handle well',trim,x+s*.003,y,z,.016,.047,.159,.014,1);
  box(h,'Body-colored pull handle',paint,x+s*.013,y+.001,z,.020,.023,.133,.008,1);
  box(h,'Interior power-switch armrest',trim,s*(half(z)-.065),.802,z,.075,.056,.297,.024,1);
  if(front){
   tube(h,'Exterior mirror pedestal',trim,v(.839,1.107,.801),v(.977,1.144,.784),.024);
   box(h,'Olive painted mirror shell',paint,s*1.006,1.153,.770,.162,.106,.151,.041);
   box(h,'Reflective mirror lens',alloy,s*1.005,1.158,.692,.139,.083,.014,.006,1);
  }
 }
 door('doorFL',-1,true);door('doorFR',1,true);door('doorRL',-1,false);door('doorRR',1,false);
 const hatch=part('hatch',0,1.607,-1.997);
 const hx=(x,y,z)=>[x,y,z];
 const hl=hx(-.713,.568,-2.309),hr=hx(.713,.568,-2.309),ul=hx(-.667,1.608,-2.014),ur=hx(.667,1.608,-2.014);
 const tl=hx(-.687,1.041,-2.248),tr=hx(.687,1.041,-2.248);
 panel(hatch,'Sculpted solid lower liftgate',paint,[hl,hr,tr,tl],2,(u,v)=>[0,0,-.024*sin(u*PI)*sin(v*PI)]);
 panel(hatch,'Lower liftgate pull and interior trim',floor,[hx(-.69,.589,-2.268),hx(.69,.589,-2.268),hx(.666,1.033,-2.198),hx(-.666,1.033,-2.198)],1);
 const glassFrame=[hx(-.599,1.078,-2.238),hx(.599,1.078,-2.238),hx(.568,1.532,-2.064),hx(-.568,1.532,-2.064)];
 const outer=[tl,tr,ur,ul];
 for(let i=0;i<4;i++)panel(hatch,'Liftgate flange '+i,paint,[outer[i],outer[(i+1)%4],glassFrame[(i+1)%4],glassFrame[i]]);
 glazing(hatch,'Rear hatch raked glass',glassFrame);
 box(hatch,'High-mounted narrow stop lamp',tail,0,1.564,-2.080,.45,.028,.020,.011,1);
 box(hatch,'Rear number plate pocket',trim,0,.835,-2.289,.447,.132,.025,.013,1);
 box(hatch,'Neutral license plate insert',alloy,0,.832,-2.305,.324,.078,.006,.003,1);
 box(hatch,'Release and camera grip bar',trim,0,.933,-2.280,.379,.052,.031,.010,1);
 const rearWiper=makeGroup(hatch,'Rear wiper spindle',-.046,1.077,-2.265,1);rigids.push(rearWiper);
 tube(rearWiper,'Rear blade',rubber,[0,0,0],[.13,.105,.037],.006,6);
 for(let i=1;i<6;i++){
  const v=i/7,y=lerp(1.081,1.53,v),z=lerp(-2.236,-2.062,v)-.005;
  tube(hatch,'Embedded heated rear glass line '+i,metal,[-.565,y,z],[.565,y,z],.00055,5,0);
 }
 const hatchStruts=[];
 for(const s of [-1,1]){
  const g=makeGroup(body,'Pneumatic hatch strut hinge '+s,s*.681,1.189,-2.129,1);rigids.push(g);
  box(g,'Strut fixed upper barrel',trim,0,.095,0,.016,.20,.016,.007);
  box(g,'Linear piston rod',alloy,0,.290,0,.009,.20,.009,.003);
  hatchStruts.push({root:g,local:new T.Vector3(s*.663,-.356,-.125)});
 }
 box(interior,'Forward cargo floor sill',floor,0,.591,-1.320,1.45,.079,.244,.015);
 box(interior,'Steel bottom of spare compartment',metal,0,.412,-1.844,1.41,.042,.791,.016);
 for(const s of [-1,1]){
  box(interior,'Carpeted interior arch projection '+s,floor,s*.667,.741,-1.662,.175,.306,.962,.066);
  box(interior,'Rail around removable load-floor cover '+s,metal,s*.53,.562,-1.804,.135,.067,.836,.016,1);
 }
 const cover=part('spareCover',0,.609,-1.438);
 box(cover,'Removable spare-floor carpet board',floor,0,.611,-1.835,1.083,.038,.783,.018);
 box(cover,'Recessed finger grip',trim,0,.637,-2.067,.195,.014,.053,.009,1);
 const spare=mesh(interior,'Horizontal underfloor spare tire',new T.TorusGeometry(.288,.076,9,28),rubber,1);spare.rotation.x=PI/2;spare.position.set(0,.514,-1.826);
 box(interior,'Spare retaining nut and recess',metal,0,.487,-1.826,.164,.055,.164,.032,1);
 const bfold=part('benchFold',0,.703,-.997);
 for(const x of [-.443,0,.443]){
  box(interior,'Three-seat split lower rear foam',fabric,x,.672,-.760,.419,.131,.510,.059,1);
  const back=box(bfold,'Fold-flat rear seatback',fabric,x,.939,-1.010,.403,.476,.138,.061,1);back.rotation.x=-.12;
  box(bfold,'Carpeted seatback cargo face',floor,x,.939,-1.080,.349,.419,.032,.014,1);
  box(bfold,'Adjustable rear headrest',fabric,x,1.194,-1.022,.219,.118,.130,.043,1);
 }
 for(const x of [-.363,.363]){
  box(interior,'Front seat steel track',metal,x,.608,.188,.411,.037,.538,.011,1);
  box(interior,'Front bolstered cushion',floor,x,.662,.164,.507,.161,.524,.073,1);
  box(interior,'Front seat woven center pad',fabric,x,.738,.172,.399,.029,.414,.012,1);
  const back=box(interior,'Sculpted front bucket back',fabric,x,1.003,-.092,.475,.540,.149,.065,1);back.rotation.x=-.15;
  box(interior,'Front restraint pad',fabric,x,1.322,-.162,.239,.167,.114,.050,1);
 }
 box(interior,'Molded split dashboard',trim,0,.936,.792,1.50,.249,.336,.103,1);
 box(interior,'Instrument brow',floor,-.358,1.065,.703,.364,.095,.133,.047,1);
 for(const x of [-.435,-.315]){const d=mesh(interior,'Embossed gauge face',new T.CircleGeometry(.038,16),alloy,0);d.position.set(x,1.06,.631);}
 box(interior,'Console infotainment plate',metal,0,.942,.604,.277,.151,.037,.023,1);
 box(interior,'Tunnel and armrest',floor,0,.655,.193,.236,.206,.675,.062,1);
 tube(interior,'Gear shifter',alloy,[0,.736,.391],[0,.817,.367],.015,8,1);
 box(interior,'Gear knob',trim,0,.817,.367,.070,.059,.083,.029,1);
 const steering=makeGroup(interior,'Tilted steering wheel',-.355,.914,.506,1);steering.rotation.x=-.27;rigids.push(steering);
 mesh(steering,'Four-spoke steering rim',new T.TorusGeometry(.164,.019,8,38),trim);
 for(const t of [-.55,.55,2.59,3.68])tube(steering,'Steering wheel spokes',floor,[0,0,0],[.147*cos(t),.147*sin(t),0],.020,7);
 box(steering,'Rounded horn panel',trim,0,0,0,.135,.104,.046,.028);
 for(const x of [-.452,-.366,-.291])box(interior,'Driver foot pedal',rubber,x,.584,.813,.052,.064,.018,.007,0);
 for(const s of [-1,1]){
  tube(interior,'Cabin front shoulder belt',rubber,[s*.740,1.368,-.316],[s*.597,.631,-.195],.009,6,1);
  tube(interior,'Rear shoulder belt',rubber,[s*.732,1.337,-1.305],[s*.510,.689,-.662],.009,6,1);
  box(interior,'Visible buckle latch',tail,s*.123,.751,-.759,.033,.052,.043,.008,0);
 }
 box(interior,'Front radiator support and core',metal,0,.763,1.979,1.26,.341,.085,.023,1);
 box(interior,'Engine transverse manifold',metal,0,.792,1.444,.66,.280,.547,.058,1);
 box(interior,'Upper engine cover',trim,0,.954,1.442,.63,.059,.436,.021,1);
 box(interior,'Access battery housing',trim,.463,.789,1.311,.211,.234,.292,.025,1);
 box(interior,'Filter chamber',trim,-.465,.758,1.477,.228,.177,.279,.028,1);
 tube(interior,'Coolant circuit',rubber,[-.464,.829,1.64],[-.253,.859,1.93],.034,10,0);

 for(const s of [-1,1]){
  box(under,'Longitudinal channels',metal,s*.452,.350,-.086,.109,.143,3.77,.028,1);
  for(const z of [-1.41,1.41]){
   tube(under,'Coil-over body',metal,[s*.651,.341,z],[s*.597,.703,z+.036],.043,10,1);
   tube(under,'Lower independent wishbone',metal,[s*.669,.314,z],[s*.290,.369,z-.213],.040,8,1);
   tube(under,'Link to hub carrier',metal,[s*.673,.346,z],[s*.340,.362,z+.199],.035,8,1);
   const pts=Array.from({length:48},(_,i)=>{
    const a=i*PI/4;return new T.Vector3(s*(.632+.056*cos(a)),.378+i*.006,z+.055*sin(a));
   });
   mesh(under,'Progressive pitch suspension spring',new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.009,5,false),metal,0);
  }
 }
 box(under,'Axle transaxle housing',metal,0,.309,1.17,.511,.206,.42,.053,1);
 box(under,'Recessed fuel tank shield',trim,0,.336,-.978,.743,.150,.530,.043,1);
 box(under,'Rear horizontal muffler',metal,.357,.306,-1.988,.251,.169,.413,.056,1);
 wire(under,'Exhaust routing',metal,[[.139,.286,1.244],[.194,.268,.698],[.143,.265,-.338],[.309,.293,-1.537],[.354,.306,-2.208]],.032,1);

 function axial(profile,n){const g=new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),n);g.rotateZ(-PI/2);return g;}
 function tire(n,rows){
  return surface(T,n,rows,(u,v)=>{
   const a=2*PI*u,k=v*2-1,f=Math.abs(k);
   const r=.365-.062*clamp((f-.60)/.40,0,1)**2-.0032*Math.pow(Math.max(0,cos(a*51+2.4*k)),7)*(1-f)-.0019*Math.pow(Math.max(0,cos(k*7*PI)),8);
   return [.106*k,r*cos(a),r*sin(a)];
  });
 }
 const tires=[tire(80,14),tire(49,9),axial([[.245,-.105],[.285,-.105],[.355,-.076],[.365,-.042],[.365,.042],[.355,.076],[.285,.105],[.245,.105]],20)];
 const tireWall=axial([[.236,-.098],[.262,-.108],[.285,-.110],[.303,-.106],[.313,-.096]],30);
 const barrel=axial([[.207,-.095],[.244,-.100],[.248,-.086],[.244,.069],[.226,.090],[.199,.087],[.207,-.095]],27);
 const disc=axial([[0,-.028],[.150,-.028],[.153,-.012],[.150,.001],[0,.001]],24);
 const hub=axial([[0,-.104],[.071,-.104],[.075,-.071],[.067,-.061],[0,-.061]],18);
 const spoke=poly(T,[[.057,-.032],[.121,-.048],[.213,-.050],[.223,-.023],[.207,.011],[.127,.029],[.059,.027]],.015);
 for(const id of ['FL','FR','RL','RR']){
  const pos=sockets['wheel'+id],pivot=makeGroup(root,'wheel'+id+' axle',...pos);
  const spin=makeGroup(pivot,'Wheel rotation'),face=makeGroup(spin,'Wheel face');face.rotation.y=pos[0]>0?PI:0;
  const bw=makeGroup(pivot,'Fixed rotor assembly');bw.rotation.y=face.rotation.y;rigids.push(face,bw);
  const vv=tires.map((g,x)=>mesh(face,'SUV tire detail '+x,g,rubber));
  mesh(face,'Outer sidewall around open spokes',tireWall,rubber,1);
  const innerWall=mesh(face,'Inner vulcanized tyre sidewall',tireWall,rubber,1);innerWall.rotation.y=PI;
  mesh(face,'Alloy wheel barrel',barrel,alloy);
  mesh(face,'Centered hub cap',hub,alloy);
  for(let k=0;k<5;k++){
   const g=makeGroup(face,'Spoke '+k,-.084,0,0);g.rotation.x=k*2*PI/5;g.rotation.y=-PI/2;
   mesh(g,'Split shoulder alloy spoke',spoke,alloy);
  }
  mesh(bw,'Thirty centimetre rotors',disc,metal);
  box(bw,'Fixed caliper shell',metal,-.026,.117,-.1,.053,.115,.067,.017,1);
  wheels.push({pivot,spin,tiers:vv,front:id[0]==='F'});
  if(conditionParts)slots.wheels[id]=Object.freeze({pivot,spin,face,rotor:bw,radius:.365});
 }
 for(const x of [-.37,.25]){
  const mount=makeGroup(body,'Cowl wiper base',x,1.059,.963,1);mount.rotation.x=-.747;
  const p=makeGroup(mount,'Wiper sweep');rigids.push(p);wipers.push(p);
  tube(p,'Wiper linkage',trim,[0,0,0],[.142,.008,-.269],.006,6);
  tube(p,'Flexible glass contact edge',rubber,[.081,.009,-.103],[.232,.012,-.374],.008,6);
 }
 const protectedNodes=new Set([...rigids,...wheels.flatMap(w=>w.tiers),...isolated]);
 function buildBatches(owner){
  root.updateMatrixWorld(true);const inverse=owner.matrixWorld.clone().invert(),bins=new Map();
  function gather(node,limit){
   for(const c of node.children){
    if(protectedNodes.has(c))continue;
    const level=Math.min(limit,c.userData.maxLOD??2);
    if(!c.isMesh){gather(c,level);continue;}
    const key=c.material.id+':'+level;
    if(!bins.has(key))bins.set(key,{mat:c.material,level,parts:[]});
    bins.get(key).parts.push({mesh:c,matrix:new T.Matrix4().multiplyMatrices(inverse,c.matrixWorld)});
   }
  }
  gather(owner,owner.userData.maxLOD??2);
  for(const {mat,level,parts} of bins.values()){
   if(parts.length===1&&!parts[0].mesh.geometry.userData.grid)continue;
   const g=mergePlaced(T,parts),b=mesh(owner,owner.name+' · '+mat.name,g,mat,level);
   b.userData.sourceParts=parts.map(p=>p.mesh.name);
   if(level===2&&parts.some(p=>p.mesh.geometry.userData.grid)){
    const low=mergePlaced(T,parts,true);geos.add(low);alternates.push({b,g,low});
   }
   for(const p of parts)p.mesh.removeFromParent();
  }
 }
 for(const r of rigids)buildBatches(r);
 const used=new Set(alternates.flatMap(o=>[o.g,o.low]));
 root.traverse(o=>{if(o.isMesh)used.add(o.geometry);if(o.userData.maxLOD!=null)levels.push(o);});
 for(const g of geos)if(!used.has(g)){g.dispose();geos.delete(g);}
 cache.clear();

 let disposed=false,steer=0,speed=0,spinPhase=0,wipe=false,wipePhase=0,blink=0,lights={headlights:false,brake:false,indicator:'off'};
 const targets=Object.fromEntries(SUV_ACTUATORS.map(id=>[id,0])),pose={...targets};
 const yAxis=new T.Vector3(0,1,0),delta=new T.Vector3();
 function guard(){if(disposed)throw new Error('SUV already disposed');}
 function updatePose(){
  for(const id of SUV_ACTUATORS){
   const r=pivots[id].rotation;r[id.startsWith('door')?'y':'x']=rad(angles[id])*pose[id];
  }
  const pivot=pivots.hatch;
  for(const strut of hatchStruts){
   delta.copy(strut.local).applyEuler(pivot.rotation).add(pivot.position).sub(strut.root.position);
   const l=delta.length();strut.root.scale.y=l/.39;
   if(l>1e-6)strut.root.quaternion.setFromUnitVectors(yAxis,delta.normalize());
  }
 }
 function setActuator(id,v){
  guard();if(!Object.hasOwn(targets,id)||!Number.isFinite(v)||v<0||v>1)throw new RangeError('Invalid SUV actuator');
  targets[id]=v;return v;
 }
 function setSteering(v){
  guard();if(!Number.isFinite(v)||Math.abs(v)>1)throw new RangeError('Invalid SUV steering');
  steer=v;steering.rotation.z=-.76*v;for(const w of wheels)if(w.front)w.pivot.rotation.y=rad(30)*v;
 }
 function setWheelSpeed(v){guard();if(!Number.isFinite(v)||Math.abs(v)>150)throw new RangeError('Invalid SUV wheel speed');speed=v;}
 function setWipers(v){
  guard();if(typeof v!=='boolean')throw new TypeError('Wiper state must be a boolean');
  wipe=v;if(!v){wipePhase=0;for(const w of wipers)w.rotation.y=0;rearWiper.rotation.z=0;}
 }
 function applyLights(){
  head.emissiveIntensity=lights.headlights?1.58:.055;tail.emissiveIntensity=lights.brake?1.92:.04;
  for(let i=0;i<2;i++)amber[i].emissiveIntensity=blink<.52&&(lights.indicator==='hazard'||lights.indicator===(i?'right':'left'))?1.75:.03;
 }
 function setLights(v={}){
  guard();const n={...lights,...v};
  if(typeof n.headlights!=='boolean'||typeof n.brake!=='boolean'||!signals.has(n.indicator))throw new RangeError('Invalid SUV lights');
  if(n.indicator!==lights.indicator)blink=0;
  lights={headlights:n.headlights,brake:n.brake,indicator:n.indicator};applyLights();
 }
 function setCondition(c){
  guard();if(!conditions.has(c))throw new RangeError('Invalid SUV condition');
  condition=c;paint.color.copy(originalPaint);paint.roughness=c==='clean'?.37:c==='worn'?.54:.79;
  if(c!=='clean')paint.color.lerp(new T.Color(0x746958),c==='worn'?.12:.29);
  grime.visible=c!=='clean';grime.opacity=c==='worn'?.20:.39;glass.opacity=c==='abandoned'?.47:.38;
 }
 function setLOD(v){
  guard();if(!validLOD(v))throw new RangeError('Invalid SUV LOD');lod=v;
  for(const o of levels)o.visible=v<=o.userData.maxLOD;
  for(const a of alternates)a.b.geometry=v===2?a.low:a.g;
  for(const w of wheels)for(let n=0;n<3;n++)w.tiers[n].visible=n===v;
 }
 function update(dt){
  guard();if(!Number.isFinite(dt)||dt<0)throw new RangeError('Invalid SUV frame time');dt=Math.min(dt,.125);
  let changed=false;
  for(const id of SUV_ACTUATORS){
   const diff=targets[id]-pose[id];if(!diff)continue;
   pose[id]+=Math.sign(diff)*Math.min(Math.abs(diff),dt*(id.startsWith('door')?1.70:1.30));changed=true;
  }
  if(changed)updatePose();
  spinPhase=(spinPhase+speed*dt/.365)%(2*PI);for(const w of wheels)w.spin.rotation.x=spinPhase;
  blink=(blink+dt) % 1.04;applyLights();
  if(wipe){
   wipePhase=(wipePhase+4.3*dt)%(2*PI);const a=(1-cos(wipePhase))*.62;
   wipers[0].rotation.y=-a;wipers[1].rotation.y=-.89*a;rearWiper.rotation.z=.84*a;
  }
 }
 function serialize(){return {assetId:metadata.id,version:1,lod,condition,steering:steer,speed,wipers:wipe,lights:{...lights},actuators:{...targets}};}
 function restore(s){
  guard();
  if(s?.assetId!==metadata.id||s.version!==1||!validLOD(s.lod)||!conditions.has(s.condition)||!Number.isFinite(s.steering)||Math.abs(s.steering)>1||
   !Number.isFinite(s.speed)||Math.abs(s.speed)>150||typeof s.wipers!=='boolean'||typeof s.lights?.headlights!=='boolean'||typeof s.lights?.brake!=='boolean'||
   !signals.has(s.lights?.indicator)||!SUV_ACTUATORS.every(id=>Number.isFinite(s.actuators?.[id])&&s.actuators[id]>=0&&s.actuators[id]<=1))throw new RangeError('Invalid SUV save');
  setLOD(s.lod);setCondition(s.condition);setSteering(s.steering);setWheelSpeed(s.speed);setWipers(s.wipers);setLights(s.lights);
  for(const id of SUV_ACTUATORS)pose[id]=targets[id]=s.actuators[id];updatePose();
 }
 function getArticulatedBounds(){
  guard();root.updateWorldMatrix(true,true);
  return SUV_ACTUATORS.map(id=>{const b=new T.Box3().setFromObject(pivots[id]);return {id,min:b.min.toArray(),max:b.max.toArray(),space:'world'};});
 }
 function dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();root.clear();
  geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());geos.clear();materials.clear();
 }
 setCondition(condition);setLOD(lod);updatePose();applyLights();
 return {group:root,root,metadata,sockets,colliders,actuators:SUV_ACTUATORS,setActuator,setSteering,setWheelSpeed,setLights,setWipers,setLOD,setCondition,update,serialize,restore,getArticulatedBounds,dispose,
  ...(conditionParts?{conditionParts:Object.freeze({...slots,bumper:Object.freeze(slots.bumper),wheels:Object.freeze(slots.wheels),paint,grime})}:{})};
}
