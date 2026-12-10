import {lerp,mix3,sample,surface,quad,shellBetween,roundedBox,poly,mergePlaced} from './sedan-geometry.mjs';

export const SEDAN_DIMENSIONS=Object.freeze({length:4.55,width:1.79,height:1.43,wheelbase:2.68,tireDiameter:.635});
export const SEDAN_ACTUATORS=Object.freeze(['doorFL','doorFR','doorRL','doorRR','hood','trunk']);
const angles={doorFL:70,doorFR:-70,doorRL:70,doorRR:-70,hood:-62,trunk:55};
const cos=Math.cos,sin=Math.sin,PI=Math.PI,radians=(n)=>n*PI/180;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const LOD=new Set([0,1,2]),CONDITION=new Set(['clean','worn','abandoned']),INDICATOR=new Set(['off','left','right','hazard']);
const localSockets=Object.freeze(Object.fromEntries(Object.entries({
 driver:[-.34,.59,.21],passenger:[.34,.59,.21],rearLeft:[-.34,.60,-.69],rearRight:[.34,.60,-.69],cargo:[0,.49,-1.83],camera:[-.34,1.18,.14],
 wheelFL:[-.75,.3175,1.34],wheelFR:[.75,.3175,1.34],wheelRL:[-.75,.3175,-1.34],wheelRR:[.75,.3175,-1.34]
}).map(([id,v])=>[id,Object.freeze(v)])));
const metadata=Object.freeze({id:'PZ-VEH-SEDAN-001',revision:'R01',family:'F28',dimensions:SEDAN_DIMENSIONS,forward:'+Z',up:'+Y',drivable:false});
const station=[
 [-2.29,.71,.62],[-2.25,.80,.71],[-2.16,.862,.80],[-1.92,.883,.857],[-1.57,.894,.896],[-1.32,.893,.901],[-.91,.882,.894],[-.35,.875,.879],
 [.23,.872,.863],[.82,.883,.849],[1.22,.894,.827],[1.45,.890,.806],[1.85,.870,.773],[2.08,.833,.719],[2.23,.782,.657],[2.26,.735,.595]
];
const half=z=>sample(station,z),belt=z=>sample(station,z,2);
const floorLow=z=>.255+Math.max(0,Math.abs(z)-1.5)*.07;
const arch=(z,axle)=>{const dx=z-axle,r=.366;return Math.abs(dx)<r?.3175+Math.sqrt(r*r-dx*dx):0;};
const sideLow=z=>Math.max(floorLow(z),arch(z,1.34),arch(z,-1.34));
const skin=(s,z,y)=>s*(half(z)-.028*Math.pow(clamp((belt(z)-y)/.66,0,1),1.7));
const hoodEnds={front:[.88,2.197],rear:[-1.429,-2.217]};
const lidWidth=(z,f)=>f?.675-.055*clamp((z-1.82)/.377,0,1):.665-.031*clamp((-z-1.97)/.247,0,1);
const lidY=(z,f)=>{const [a,b]=f?hoodEnds.front:hoodEnds.rear;return belt(z)+.020+(f?.052:.012)*sin(PI*clamp((z-a)/(b-a),0,1));};
const fasciaWidth=.781;
const fasciaRoof=(x,f)=>(f?.687:.799)-.042*(x/fasciaWidth)**2;
const fasciaZ=(x,y,f,off=0)=>(f?1:-1)*((f?2.26:2.29)-.107*(x/fasciaWidth)**4-.026*((y-.454)/.24)**2+off);


// Blockers here are neutral closed-state broad-phase proxies; articulated leaves are provided separately.
const freezeCollider=({id,center,size})=>Object.freeze({id,center:Object.freeze(center),size:Object.freeze(size)});
const colliders=Object.freeze([
 {id:'chassis',center:[0,.37,-.015],size:[1.52,.27,3.78]},
 {id:'engine-bay',center:[0,.66,1.56],size:[1.38,.44,1.24]},
 {id:'rear-cargo',center:[0,.64,-1.84],size:[1.4,.44,.75]},
 {id:'roof',center:[0,1.39,-.28],size:[1.29,.08,1.12]},
].map(freezeCollider));

/** Original native showroom/world-dressing asset; wheel motion is visual, not a vehicle simulation. */
export function createSedan(T,config={}){
 if(!T?.BufferGeometry||!T?.Group||!T?.MeshStandardMaterial)throw new TypeError('Pass the host Three.js namespace');
 const cfg={lod:0,condition:'clean',color:0x67869d,...config};
 if(!LOD.has(cfg.lod)||!CONDITION.has(cfg.condition))throw new RangeError('Unknown sedan LOD or condition');
 const root=new T.Group(); root.name=metadata.id;
 const geometries=new Set(),materials=new Set(),levels=[],pivots={},wheels=[],wipers=[],lampGroups={heads:[],brakes:[],left:[],right:[]};
 const mark=(o,name,detail)=>{
  o.name=name;if(detail!==undefined){o.userData.maxLOD=detail;levels.push(o);}return o;
 };
 const group=(p,n,x=0,y=0,z=0,detail)=>{
  const g=mark(new T.Group(),n,detail);g.position.set(x,y,z);p.add(g);return g;
 };
 const mesh=(p,n,geo,mat,detail)=>{
  geometries.add(geo);const m=mark(new T.Mesh(geo,mat),n,detail);p.add(m);return m;
 };
 function mat(name,color,roughness,metalness=0,opts={}){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...opts});m.name=name;materials.add(m);return m;
 }
 const paint=mat('Slate blue paint',cfg.color,.36,.33);
 const dark=mat('Charcoal plastic',0x23292c,.87,.10),rubber=mat('Rubber',0x1d2020,.94);
 const metal=mat('Cast aluminum',0x9a9c9d,.44,.70),iron=mat('Bare iron',0x555956,.65,.65);
 const chassis=mat('Coated underbody',0x3e4243,.83,.29),fabric=mat('Heather cloth',0x656665,.98),seatSides=mat('Dark fabric seams',0x484b4b,.92);
 const glass=mat('Tinted safety glass',0xafd0d0,.18,.04,{transparent:true,opacity:.25,depthWrite:false});
 const head=mat('Headlight reflector and glass',0xced8d8,.31,.54,{emissive:0xffe1aa,emissiveIntensity:.035});
 const tail=mat('Red tail lamp',0x8a171e,.4,.26,{emissive:0xff1e12,emissiveIntensity:.05});
 const amberLeft=mat('Left amber indicator',0xaa541b,.42,.22,{emissive:0xff8e17,emissiveIntensity:.03});
 const amberRight=mat('Right amber indicator',0xaa541b,.42,.22,{emissive:0xff8e17,emissiveIntensity:.03});
 const reverse=mat('Clear backup lamp',0xbcbab1,.33,.46);
 const signalLenses=[amberLeft,amberRight],colorBase=paint.color.clone();
 const grime=mat('Road dirt and oxidized steel',0x716355,.96,.05,{transparent:true,opacity:.25,depthWrite:false});grime.visible=false;

 const cache=new Map();
 function box(p,n,m,x,y,z,w,h,d,bevel=0,detail){
  const k='b:'+([w,h,d,bevel].join(','));let g=cache.get(k);
  if(!g){g=bevel?roundedBox(T,w,h,d,bevel):new T.BoxGeometry(w,h,d);cache.set(k,g);}
  const o=mesh(p,n,g,m,detail);o.position.set(x,y,z);return o;
 }
 function tube(p,n,m,a,b,r=.008,nseg=7,detail){
  const v=new T.Vector3(...a),q=new T.Vector3(...b),delta=q.clone().sub(v),len=delta.length();
  if(len<1e-6)return null;
  const k='c:'+r+':'+nseg;let g=cache.get(k);if(!g){g=new T.CylinderGeometry(r,r,1,nseg);cache.set(k,g);}
  const o=mesh(p,n,g,m,detail);o.position.copy(v.addScaledVector(delta,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());o.scale.y=len;return o;
 }
 function wire(p,n,m,pts,r,detail){for(let i=1;i<pts.length;i++)tube(p,n+' '+i,m,pts[i-1],pts[i],r,7,detail);}
 const body=group(root,'Unibody fixed shell'),cabin=group(root,'Passenger and cargo interiors');
 // Shaped floor, two firewall bulkheads and side sills provide real apertures; no opaque whole-body box.
 box(body,'Stamped chassis floor',chassis,0,.275,-.02,1.45,.11,3.9,.031);
 box(body,'Passenger floor carpet',seatSides,0,.35,-.20,1.31,.036,1.98,.018);
 box(body,'Front firewall',chassis,0,.58,.88,1.47,.47,.065,.025);
 box(body,'Rear bulkhead',chassis,0,.61,-1.27,1.47,.53,.060,.02);
 box(body,'Cargo floor',seatSides,0,.400,-1.78,1.34,.034,.87,.012);
 box(body,'Cargo inner left trim',seatSides,-.651,.58,-1.76,.065,.33,.85,.015);
 box(body,'Cargo inner right trim',seatSides,.651,.58,-1.76,.065,.33,.85,.015);
 function quarter(s,z0,z1,name){
  const g=surface(T,44,8,(u,v)=>{const z=lerp(z0,z1,u),y=lerp(sideLow(z),belt(z)-.006,v);return [skin(s,z,y),y,z];},s>0);
  mesh(body,name,g,paint);
 }
 function rail(s,z0,z1,inner,name){
  const edge=u=>{const z=lerp(z0,z1,u);return [s*half(z),belt(z)-.006,z];};
  const inside=u=>{const z=lerp(z0,z1,u);return [s*inner(z),lidY(z,z>0)-.007,z];};
  mesh(body,name,shellBetween(T,edge,inside,20,4,.010),paint);
 }
 function end(front){
  const dir=front?1:-1,zJoin=dir*(front?2.054:2.082),low=.298;
  const skinFront=(u,v)=>{
   const x=(u*2-1)*fasciaWidth;
   const y=lerp(low+.015*(x/fasciaWidth)**2,fasciaRoof(x,front),v);
   return [x,y,fasciaZ(x,y,front)];
  };
  mesh(body,front?'Continuous crowned front fascia':'Continuous crowned rear fascia',surface(T,28,13,skinFront,!front),paint);
  mesh(body,front?'Front valance return':'Rear valance return',surface(T,28,4,(u,v)=>{
    const q=skinFront(u,0);return mix3(q,[q[0]*.94,low-.070,dir*(Math.abs(q[2])-.145)],v);
  }),chassis);
  for(const side of [-1,1]){
   function corner(u,v){
    const y=lerp(sideLow(zJoin),belt(zJoin)-.006,v),q=[skin(side,zJoin,y),y,zJoin];
    const e=skinFront(side<0?0:1,v),a=[side*Math.max(fasciaWidth+.028,half(zJoin)),lerp(y,e[1],.45),lerp(zJoin,e[2],.63)];
    return mix3(mix3(q,a,u),mix3(a,e,u),u);
   }
   mesh(body,front?'Rounded front bumper corner':'Rounded rear bumper corner',surface(T,12,12,corner,side===dir),paint);
   // Wrap the narrow deck shoulder around the corner, without closing the bonnet or cargo aperture.
   mesh(body,front?'Upper front shoulder seam':'Upper rear shoulder seam',surface(T,13,4,(u,v)=>{
    const p=corner(u,1),z=p[2],edge=side*(lidWidth(z,front)+.009);
    const y=lerp(p[1],lidY(z,front)-.006,v);return [lerp(p[0],edge,v),y,z];
   },side===dir),paint);
  }
  const tip=front?hoodEnds.front[1]:hoodEnds.rear[1];
  // Short sill at the fixed nose/tail, clear of the moving panel by a narrow real gap.
  mesh(body,front?'Bonnet front header':'Boot aperture lower header',surface(T,18,4,(u,v)=>{
   const q=(u*2-1),x=q*lidWidth(tip,front),y=fasciaRoof(x,front);
   return [x,lerp(lidY(tip,front)-.002+.022*(1-q*q),y,v),lerp(tip+dir*.007,fasciaZ(x,y,front),v)];
  },!front),paint);
 }
 end(true);end(false);
 for(const s of [-1,1]){
  const label=s<0?'Left':'Right';
  quarter(s,-2.082,-1.315,label+' rear quarter');
  quarter(s,.906,2.054,label+' front fender');
  rail(s,.888,2.053,z=>lidWidth(z,true)+.008,label+' front fender rail');
  rail(s,-2.081,-1.418,z=>lidWidth(z,false)+.008,label+' rear deck rail');
  box(body,label+' boxed sill',paint,s*.828,.295,-.133,.10,.12,1.85,.038);
  // The arch return exposes a dark inner liner instead of a painted flat wheel recess.
  for(const axle of [-1.34,1.34]){
   const q=surface(T,32,2,(u,v)=>{
    const a=u*PI,z=axle+.368*cos(a),y=.3175+.368*sin(a);
    return [skin(s,z,y)-s*.102*v,y-.012*v,z];
   },s<0);
   mesh(body,label+(axle>0?' front':' rear')+' arch liner',q,rubber);
   box(body,label+' inner wheel-tub splash wall '+axle,rubber,s*.602,.493,axle,.023,.522,.741,.011,1);
  }
  const b0=[s*.874,.866,-.348],b1=[s*.634,1.396,-.347];
  tube(body,label+' B pillar between openings',dark,b0,b1,.025,7);
  mesh(body,label+' B pillar boxed reinforcement',quad(T,[s*.828,.317,-.377],[s*.829,.318,-.309],[s*.832,.883,-.309],[s*.831,.884,-.377],4,7),seatSides);

  const a0=[s*.806,.859,.870],a1=[s*.622,1.392,.277],c0=[s*.815,.881,-1.408],c1=[s*.61,1.39,-.826];
  tube(body,label+' A pillar',paint,a0,a1,.022,7);
  const c2=[s*.754,1.019,-1.233];
  mesh(body,label+' C sail panel',quad(T,c1,c2,c0,[s*.802,.898,-1.335],12,4),paint);
  tube(body,label+' roof side seam',paint,a1,c1,.018,7);
 }
 const roofZ=[[-.86,1.38,.608],[-.71,1.413,.639],[-.36,1.430,.653],[.04,1.423,.650],[.25,1.398,.628],[.31,1.381,.608]];
 mesh(body,'Crowned short-plateau roof',surface(T,24,16,(u,v)=>{
  const z=lerp(-.86,.31,v),s=(u*2-1);return [s*sample(roofZ,z,2),sample(roofZ,z)-.027*s*s,z];
 },true),paint);
 function glazing(front){
  const z0=front?.882:-1.431,z1=front?.292:-.838,y0=front?.86:.905,y1=front?1.387:1.386,
        w0=front?.797:.778,w1=front?.599:.592;
  const ep=(u,v)=>{const k=(u*2-1);return [lerp(w0,w1,v)*k,lerp(y0,y1,v)+.014*(1-k*k),lerp(z0,z1,v)+Math.sign(z0)*.033*(1-k*k)];};
  mesh(body,front?'Raked front safety glass':'Raked rear safety glass',surface(T,26,16,ep,!front),glass);
  for(let l=0;l<4;l++)wire(body,front?'Front glazing seal':'Rear glazing seal',dark,
   Array.from({length:7},(_,n)=>l<2?ep(l,n/6):ep(n/6,l-2)),.0085,1);
  if(!front)for(let l=1;l<7;l++)wire(body,'Rear defogger '+l,iron,
   Array.from({length:5},(_,i)=>{const p=ep(i/4,l/9);p[2]-=.0015;return p;}),.0006,0);
 }
 glazing(true);glazing(false);
 function pivot(id,x,y,z){
  const g=group(root,id,x,y,z),h=group(g,id+' local authored surfaces',-x,-y,-z);
  pivots[id]=g;g.userData.actuator=id;return h;
 }
 function door(id,s,front){
  const h=pivot(id,s*(front?.863:.867),front?.705:.716,front?.891:-.340),
        zA=front?.897:-.350,zB=front?-.338:-1.315,yr=front?1.374:1.379;
  function outer(u,v,delta=0){const z=lerp(zA,zB,u),y=lerp(sideLow(z)+.012,belt(z)-.015,v);
   return [skin(s,z,y)+s*(.014*sin(u*PI)*sin(v*PI)-delta),y,z];}
  mesh(h,id+' shaped steel outer skin',surface(T,22,8,(u,v)=>outer(u,v),s<0),paint);
  mesh(h,id+' interior molded trim',surface(T,16,6,(u,v)=>outer(u,v,.042),s>0),seatSides);
  for(let l=0;l<4;l++)mesh(h,id+' folded edge '+l,surface(T,20,2,(u,v)=>l<2?outer(u,l,v*.042):outer(l-2,u,v*.042)),dark,1);
  const ztA=front?.278:-.368,ztB=front?-.316:-.803;
  const qA=[s*(front?.821:.851),belt(zA)+.005,zA-.022],
        qB=[s*(front?.85:.801),belt(zB)+.011,zB+.013],
        qC=[s*(front?.619:.623),yr,ztB],
        qD=[s*(front?.618:.625),yr,ztA];
  const rim=[qA,qB,qC,qD];
  for(let k=0;k<4;k++)tube(h,id+' weather seal '+k,dark,rim[k],rim[(k+1)%4],.016,7);
  const center=rim[0].map((_,i)=>rim.reduce((n,v)=>n+v[i],0)/4);
  const inner=rim.map(v=>lerpPoint(v,center,.055));
  mesh(h,id+' clear side glass',quad(T,...inner,9,5,(u,v)=>[s*.004*sin(u*PI)*sin(v*PI),0,0]),glass);
  const zHandle=lerp(zA,zB,.81),yh=belt(zHandle)-.080,xh=skin(s,zHandle,yh);
  box(h,id+' handle well',dark,xh+s*.003,yh,zHandle,.014,.043,.126,.012,1);
  box(h,id+' molded pull',paint,xh+s*.012,yh+.001,zHandle,.024,.020,.105,.008,1);
  wire(h,id+' rub strip',dark,Array.from({length:8},(_,i)=>{const z=lerp(zA-.07,zB+.04,i/7),y=belt(z)-.35;return [skin(s,z,y)+s*.007,y,z];}),.011,1);
  box(h,id+' armrest',dark,s*(half(zHandle)-.073),.64,zHandle,.071,.034,.235,.012,1);
  if(front){
   const ss=s<0?'Driver':'Passenger';
   tube(h,ss+' mirror mount',dark,[s*.799,.917,.633],[s*.959,.959,.632],.023,8);
   box(h,ss+' mirror painted shell',paint,s*.995,.968,.621,.165,.092,.132,.042);
   box(h,ss+' mirror reflective lens',metal,s*.999,.970,.551,.137,.067,.010,.006,1);
  }
 }
 function lerpPoint(a,b,t){return mix3(a,b,t);}
 door('doorFL',-1,true);door('doorFR',1,true);door('doorRL',-1,false);door('doorRR',1,false);
 function lid(isHood){
  const id=isHood?'hood':'trunk',[a,b]=isHood?hoodEnds.front:hoodEnds.rear;
  const h=pivot(id,0,belt(a)+.026,a);
  const width=z=>lidWidth(z,isHood),y=z=>lidY(z,isHood);
  for(const off of [0,-.019]){
   mesh(h,id+(off?' structural return panel':' painted crown'),surface(T,26,18,(u,v)=>{
    const z=lerp(a,b,u),s=v*2-1,x=s*width(z);
    return [x,y(z)+off+.022*(1-s*s),z];
   },isHood===!!off),off?chassis:paint);
  }
  for(const s of [-1,1]){
   const pts=Array.from({length:10},(_,i)=>{const z=lerp(a,b,i/9);return [s*width(z),y(z)-.003,z];});
   wire(h,id+' folded lip',paint,pts,.009,1);
  }
  // Fixed holder on the rear valance preserves the trunk loading aperture.
 }
 lid(true);lid(false);
 box(body,'Fixed rear number plate holder',dark,0,.608,fasciaZ(0,.608,false,.002),.320,.122,.021,.012,1);
 box(body,'Unbranded number plate insert',iron,0,.608,fasciaZ(0,.608,false,.009),.268,.090,.009,.005,1);
 function lens(s,front,name,xc,y,w,h,m){
  function patch(extra){
   return surface(T,12,6,(u,v)=>{
    const n=u*2-1,b=v*2-1,x=s*(xc+n*(w+extra)/2+(front?b:.22*b)*.018);
    const y2=y+b*(h+extra)/2*(1-.25*n**6)-.018*n;
    return [x,y2,fasciaZ(x,y2,front,extra? .003:.008+.006*(1-n*n)*(1-b*b))];
   },s*(front?1:-1)<0);
  }
  mesh(body,name+' black gasket',patch(.010),dark);
  return mesh(body,name,patch(0),m);
 }
 function vent(name,y,w,h,n,x=0){
  const fit=(a,b,off)=>{
   const xx=x+a*w/2,yy=y+b*h/2*(1-.39*a**8);
   return [xx,yy,fasciaZ(xx,yy,true,off)];
  };
  mesh(body,name+' curved recess',surface(T,14,5,(u,v)=>fit(2*u-1,2*v-1,.003)),dark);
  for(let i=0;i<n;i++)mesh(body,name+' fin '+i,surface(T,10,1,(u,v)=>fit((2*u-1)*.92,((i+.5)/n*1.5-.75)+(v-.5)*.041,.006)),chassis,0);
 }
 vent('Upper central mesh grille',.630,.566,.117,5);
 vent('Lower intake',.408,.766,.155,4);
 vent('Left fog opening',.410,.227,.111,2,-.591);
 vent('Right fog opening',.410,.227,.111,2,.591);
 for(const s of [-1,1]){
  const label=s<0?'Left':'Right',sig=s<0?amberLeft:amberRight;
  const h=lens(s,true,label+' swept headlight',.531,.604,.342,.115,head);lampGroups.heads.push(h);
  const m=lens(s,true,label+' front indicator',.716,.590,.078,.106,sig);
  const t=lens(s,false,label+' rear red tail/brake array',.595,.672,.349,.128,tail);
  const i=lens(s,false,label+' amber turn strip',.651,.599,.162,.032,sig);
  lens(s,false,label+' backup lens',.536,.598,.108,.032,reverse);
  lampGroups.brakes.push(t);lampGroups[s<0?'left':'right'].push(m,i);
  // Engine/cargo side flanges and painted internal fender bridges.
  box(cabin,label+' engine side structure',chassis,s*.634,.544,1.56,.069,.25,1.19,.028);
  box(cabin,label+' rear cargo edge',dark,s*.622,.706,-1.81,.065,.065,.66,.021);
 }
 box(cabin,'Radiator and fan housing',chassis,0,.592,1.987,1.13,.285,.077,.013);
 box(cabin,'Radiator core',iron,0,.598,2.028,.99,.211,.015,.002,1);
 box(cabin,'Transverse engine block',iron,0,.603,1.413,.55,.27,.47,.035,1);
 box(cabin,'Cam cover',dark,0,.765,1.413,.607,.070,.395,.026,1);
 box(cabin,'Battery cradle',dark,.397,.644,1.111,.191,.216,.251,.013,1);
 box(cabin,'Battery warning inset',reverse,.391,.752,1.11,.071,.002,.104,0,0);
 box(cabin,'Air filter case',dark,-.396,.626,1.62,.229,.174,.334,.023,1);
 for(let i=0;i<5;i++)box(cabin,'Engine cover rib '+i,chassis,-.141+i*.07,.802,1.418,.018,.010,.277,.003,0);
 wire(cabin,'Intake hose',rubber,[[-.395,.70,1.81],[-.36,.70,1.94],[-.19,.71,1.93],[-.09,.72,1.63]],.033,0);
 wire(cabin,'Coolant return',rubber,[[.303,.74,1.52],[.456,.685,1.84],[.369,.68,1.978]],.021,0);
 box(cabin,'Rear cargo inner back plate',seatSides,0,.586,-2.143,1.32,.368,.070,.029,1);

 const under=group(root,'Underbody details');
 for(const s of [-1,1])box(under,'Longitudinal rail '+s,chassis,s*.46,.236,-.17,.106,.088,3.49,.018,1);
 box(under,'Transmission sump',iron,0,.202,1.01,.525,.169,.421,.053,1);
 box(under,'Rear crossmember',chassis,0,.217,-1.34,1.17,.12,.24,.026,1);
 box(under,'Mid muffler',metal,.08,.168,-.882,.285,.17,.455,.058,1);
 wire(under,'Exhaust pipe',iron,[[.105,.213,.966],[.15,.167,.60],[.07,.168,-.98],[.185,.201,-1.39],[.284,.239,-1.76],[.342,.236,-2.229]],.035,1);
 tube(under,'Exhaust outlet',metal,[.342,.236,-2.14],[.342,.236,-2.216],.043,12,1);
 for(const s of [-1,1]){
  for(const z of [-1.34,1.34]){
   tube(under,'Suspension strut',metal,[s*.679,.281,z],[s*.611,.642,z+.015],.026,8,1);
   tube(under,'Lower suspension arm',iron,[s*.673,.238,z],[s*.320,.243,z-.102],.031,8,1);
   const helix=Array.from({length:34},(_,i)=>{const a=i*PI/3;return [s*(.652+.040*cos(a)),.363+i*.0055,z+.010+.040*sin(a)];});
   const curve=new T.CatmullRomCurve3(helix.map(p=>new T.Vector3(...p)));
   mesh(under,'Coil spring',new T.TubeGeometry(curve,55,.009,5,false),iron,0);
  }
 }
 function seat(name,x,z){
  const g=group(cabin,name,x,.48,z,1);
  box(g,'Seat slider',chassis,0,-.065,0,.40,.034,.47,.008,0);
  box(g,'Bolstered cushion',seatSides,0,.035,0,.485,.127,.529,.060);
  box(g,'Cushion center cloth',fabric,0,.085,.018,.393,.045,.438,.022);
  const b=group(g,'Tilted seatback',0,.08,-.196);b.rotation.x=-.14;
  box(b,'Outer backrest',seatSides,0,.263,0,.458,.549,.147,.066);
  box(b,'Center fabric backrest',fabric,0,.284,.071,.359,.429,.045,.020);
  for(const s of [-1,1])box(b,'Side bolster '+s,seatSides,s*.188,.228,.061,.072,.386,.073,.037,0);
  tube(b,'Head restraint shaft',metal,[-.065,.50,0],[-.065,.633,0],.007,8,0);
  tube(b,'Head restraint shaft',metal,[.065,.50,0],[.065,.633,0],.007,8,0);
  box(b,'Head-rest foam',fabric,0,.607,.015,.232,.159,.103,.041);
  if(x<0)b.name='Driver seat back';else b.name='Passenger seat back';
 }
 seat('Front left bucket',-.343,.128);seat('Front right bucket',.343,.128);
 const rear=group(cabin,'Rear three-seat bench',0,.483,-.901,1);
 box(rear,'Single bench foundation',seatSides,0,.035,0,1.32,.123,.469,.059);
 for(const x of [-.414,0,.414]){
  box(rear,'Individually patterned bench foam',fabric,x,.078,.017,.380,.049,.407,.024);
  const b=group(rear,'Rear reclined back partition',x,.087,-.194);b.rotation.x=-.18;
  box(b,'Rear backrest fabric',fabric,0,.205,0,.390,.421,.103,.052);
  box(b,'Rear head restraint',seatSides,0,.448,0,.207,.146,.103,.045);
 }
 function beltPath(name,p,q,n){
  const d=p.map((x,i)=>q[i]-x);const w=[n*.012,0,.012];
  const pts=[p.map((x,i)=>x-w[i]),p.map((x,i)=>x+w[i]),p.map((x,i)=>x+d[i]+w[i]),p.map((x,i)=>x+d[i]-w[i])];
  mesh(cabin,name,quad(T,...pts),dark,0);
 }
 for(const s of [-1,1]){
  beltPath('Front seatbelt webbing '+s,[s*.658,1.162,-.339],[s*.61,.458,-.282],s);
  beltPath('Rear seatbelt webbing '+s,[s*.64,1.068,-1.13],[s*.57,.510,-.88],s);
  box(cabin,'Front buckle '+s,tail,s*.111,.537,-.003,.035,.057,.044,.011,0);
  box(cabin,'Rear buckle '+s,tail,s*.199,.545,-.748,.034,.053,.040,.011,0);
 }
 box(cabin,'Curved dashboard roll',dark,0,.726,.672,1.338,.223,.368,.087,1);
 box(cabin,'Passenger glove-box panel',seatSides,.361,.650,.478,.433,.135,.038,.017,1);
 box(cabin,'Center console tunnel',dark,0,.448,.200,.194,.172,.702,.046,1);
 const steering=group(cabin,'Steering wheel shaft and rim',-.343,.707,.385,1);steering.rotation.x=-.27;
 const tg=new T.TorusGeometry(.148,.015,8,42);
 mesh(steering,'Steering wheel stitched rim',tg,dark);
 mesh(steering,'Steering wheel center',roundedBox(T,.105,.094,.046,.024),dark);
 for(const ang of [-.62,PI*.98,PI+.62]){
  const x=.107*cos(ang),y=.107*sin(ang);
  tube(steering,'Steering web',dark,[0,0,0],[x,y,0],.014,7);
 }
 box(cabin,'Instrument cluster hood',seatSides,-.343,.832,.571,.266,.111,.104,.033,1);
 for(const x of [-.399,-.294]){
  const gauge=mesh(cabin,'Instrument dial',new T.CircleGeometry(.037,21),iron,0);
  gauge.position.set(x,.842,.512);
  const needle=tube(cabin,'Gauge pointer',reverse,[x,.844,.510],[x+.024,.865,.510],.0018,5,0);needle.renderOrder=2;
 }
 for(const x of [-.421,-.346,-.279])box(cabin,'Pedal tread',rubber,x,.418,.759,.033,.043,.015,.006,0);
 for(const x of [-.196,-.065,.065,.196])box(cabin,'Dash vent',seatSides,x,.757,.482,.079,.038,.014,.006,0);
 tube(cabin,'Gear linkage lever',iron,[0,.547,.304],[0,.653,.275],.012,9,1);
 box(cabin,'Gear selector ball',dark,0,.653,.275,.070,.053,.060,.024,1);
 box(cabin,'Handbrake grip',dark,.060,.527,.125,.031,.036,.150,.015,1);
 box(cabin,'Rear interior shelf',seatSides,0,.896,-1.181,1.23,.038,.265,.014,1);

 // Shared rubber, wheel alloy, disc and open spoke geometry across all four wheels.
 function tireGeometry(n,sections){
  return surface(T,n,sections,(u,v)=>{
   const a=2*PI*u,t=v*2-1,x=.097*t,k=Math.abs(t),side=k>.58;
   const shoulder=side?.052*((k-.58)/.42)**2:0;
   const ribs=.0019*Math.pow(Math.max(0,cos(t*PI*9)),9)*(1-k);
   const block=.0035*Math.pow(Math.max(0,cos(a*55+2.5*t)),9)*(1-clamp((k-.72)*3.56,0,1));
   const r=.3175-shoulder-ribs-block;return [x,r*cos(a),r*sin(a)];
  });
 }
 function axial(profile,segments){const g=new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),segments);g.rotateZ(-PI/2);return g;}
 const tires=[tireGeometry(86,21),tireGeometry(54,13),axial([[.211,-.097],[.255,-.097],[.306,-.078],[.3175,-.054],[.3175,.054],[.306,.078],[.255,.097],[.211,.097]],20)];
 const beads=axial([[.208,-.094],[.258,-.097],[.264,-.096],[.21,-.081],[.207,-.081],[.208,-.094]],32);
 const barrelGeo=axial([[.178,-.091],[.202,-.093],[.209,-.082],[.204,.063],[.196,.084],[.175,.082],[.178,-.091]],34);
 const discGeo=axial([[0,-.029],[.142,-.029],[.149,-.022],[.149,-.009],[.142,-.006],[0,-.006]],36);
 const centerGeo=axial([[0,-.097],[.048,-.097],[.060,-.081],[.057,-.045],[0,-.045]],22);
 const spokeGeo=poly(T,[[.047,-.027],[.097,-.031],[.171,-.051],[.186,-.026],[.170,-.004],[.101,.023],[.048,.020]],.012);
 function wheel(id,front){
  const pos=localSockets['wheel'+id],s=Math.sign(pos[0]),outer=group(root,'wheel'+id+' axle',...pos);
  const spin=group(outer,'Wheel rotation'),ax=group(spin,'Local wheel assembly');ax.rotation.y=s>0?PI:0;
  const fallback=mesh(ax,'Low-detail tyre profile',tires[2],rubber);
  const mid=mesh(ax,'Mid-detail tread profile',tires[1],rubber,1);
  const high=mesh(ax,'Fine radial tread',tires[0],rubber,0);
  mesh(ax,'Visible tyre side wall',beads,rubber,1);
  const beadOther=mesh(ax,'Inboard tyre wall',beads,rubber,1);beadOther.rotation.y=PI;
  mesh(ax,'Open alloy rim barrel',barrelGeo,metal);
  mesh(ax,'Cast-alloy central cap',centerGeo,metal);
  for(let i=0;i<5;i++){
   const k=group(ax,'Cast alloy spoke pivot '+i,-.078,0,0);k.rotation.x=i*2*PI/5;k.rotation.y=-PI/2;
   mesh(k,'Curved five-spoke casting',spokeGeo,metal);
   const a=i*2*PI/5;
   box(ax,'Steel wheel nut',iron,-.101,.033*cos(a),.033*sin(a),.015,.013,.013,.004,0);
  }
  const b=group(outer,'Non-rotating braking assembly');b.rotation.y=s>0?PI:0;
  mesh(b,'Ventilated iron brake disc',discGeo,iron);
  box(b,'Fixed brake caliper',chassis,-.023,.119,-.080,.048,.104,.061,.011,1);
  wheels.push({outer,spin,front,fallback,mid,high});
 }
 wheel('FL',true);wheel('FR',true);wheel('RL',false);wheel('RR',false);
 for(const x of [-.299,.235]){
  const p=group(body,'Cowl wiper mount',x,.873,.908,1);
  p.rotation.x=-.72;
  const g=group(p,'Wiper swing');
  tube(g,'Wiper articulated arm',dark,[0,.005,0],[.160,.014,-.247],.0065,6);
  tube(g,'Spring-back blade',rubber,[.077,.016,-.097],[.236,.017,-.399],.008,6);
  wipers.push(g);
 }
 // Physical grit zone placed low on the doors; condition changes are not new geometry or inventory.
 const wearPatches=[];
 for(const s of [-1,1]){
  const g=surface(T,22,4,(u,v)=>{
   const z=lerp(-2.139,2.115,u),bound=sideLow(z),top=bound+.065*(.52+.48*sin(u*PI));
   const y=lerp(bound+.005,top,v),dx=.008;
   return [skin(s,z,y)+s*dx,y,z];
  },s<0);
  wearPatches.push(mesh(body,'Road-spray grime hem '+s,g,grime,1));
 }
 // Each independently moving island owns static batches. Reduce draw calls
 // without adding a renderer, merging pivot islands or copying motion state.
 const alternates=[],preserve=new Set([steering,...wipers,...wheels.flatMap(w=>[w.fallback,w.mid,w.high])]);
 function batchBranch(owner){
  const bins=new Map();root.updateWorldMatrix(true,true);
  const inv=owner.matrixWorld.clone().invert();
  function gather(node,ceiling){
   for(const child of node.children){
    if(preserve.has(child))continue;
    const max=Math.min(ceiling,child.userData.maxLOD??2);
    if(child.isMesh){
     const key=child.material.id+':'+max;
     if(!bins.has(key))bins.set(key,{material:child.material,max,list:[]});
     bins.get(key).list.push({mesh:child,matrix:new T.Matrix4().multiplyMatrices(inv,child.matrixWorld)});
    }else gather(child,max);
   }
  }
  gather(owner,2);
  for(const {material,max,list} of bins.values()){
   if(list.length===1)continue;
   const g=mergePlaced(T,list),m=mesh(owner,owner.name+' · '+material.name,g,material,max);
   m.userData.sourceParts=list.map(x=>x.mesh.name);
   if(max===2&&list.some(x=>x.mesh.geometry.userData.grid)){
    const low=mergePlaced(T,list,true);geometries.add(low);alternates.push({mesh:m,g,low});
   }
   for(const e of list)e.mesh.removeFromParent();
  }
 }
 for(const p of [body,cabin,under,steering,...Object.values(pivots),...wipers,...wheels.map(v=>v.spin)])batchBranch(p);
 // Geometry dropped during batching is safe to release; retain wheel resources
 // shared by all four live instances of the same component.
 const used=new Set(alternates.flatMap(a=>[a.g,a.low]));
 root.traverse(o=>{if(o.isMesh)used.add(o.geometry);});
 for(const g of geometries)if(!used.has(g)){g.dispose();geometries.delete(g);}
 cache.clear();
 levels.length=0;root.traverse(o=>{if(o.userData.maxLOD!==undefined)levels.push(o);});

 let lod=cfg.lod,condition=cfg.condition,steer=0,speed=0,roll=0,wipe=false,wipePhase=0,indicatorTime=0,disposed=false;
 let lights={headlights:false,brake:false,indicator:'off'};
 const targets=Object.fromEntries(SEDAN_ACTUATORS.map(id=>[id,0])),pose={...targets};
 function live(){if(disposed)throw new Error('Sedan instance has been disposed');}
 function applyVisualState(){
  head.emissiveIntensity=lights.headlights?1.55:.035;
  tail.emissiveIntensity=lights.brake?1.92:.05;
  const phase=indicatorTime%1.08<.54,choice=lights.indicator;
  signalLenses[0].emissiveIntensity=phase&&(choice==='left'||choice==='hazard')?1.8:.03;
  signalLenses[1].emissiveIntensity=phase&&(choice==='right'||choice==='hazard')?1.8:.03;
 }
 function setActuator(id,v){
  live();if(!Object.hasOwn(targets,id)||!Number.isFinite(v)||v<0||v>1)throw new RangeError('Invalid sedan actuator');
  targets[id]=v;return v;
 }
 function setSteering(v){
  live();if(!Number.isFinite(v)||v< -1||v>1)throw new RangeError('Steering must be normalized');
  steer=v;steering.rotation.z=-steer*.75;for(const w of wheels)if(w.front)w.outer.rotation.y=radians(30)*steer;
 }
 function setWheelSpeed(v){live();if(!Number.isFinite(v)||Math.abs(v)>150)throw new RangeError('Invalid visual wheel speed');speed=v;}
 function setLights(v={}){
  live();const n={...lights,...v};
  if(typeof n.headlights!=='boolean'||typeof n.brake!=='boolean'||!INDICATOR.has(n.indicator))throw new RangeError('Invalid light state');
  if(n.indicator!==lights.indicator)indicatorTime=0;
  lights={headlights:n.headlights,brake:n.brake,indicator:n.indicator};applyVisualState();
 }
 function setWipers(v){live();if(typeof v!=='boolean')throw new TypeError('Wiper state must be boolean');wipe=v;if(!wipe){wipePhase=0;for(const p of wipers)p.rotation.y=0;}}
 function setLOD(v){
  live();if(!LOD.has(v))throw new RangeError('Invalid sedan LOD');lod=v;
  for(const o of levels)o.visible=v<=o.userData.maxLOD;
  for(const a of alternates)a.mesh.geometry=v===2?a.low:a.g;
  for(const w of wheels){w.high.visible=v===0;w.mid.visible=v===1;w.fallback.visible=v===2;}
 }
 function setCondition(v){
  live();if(!CONDITION.has(v))throw new RangeError('Invalid sedan condition');
  condition=v;paint.color.copy(colorBase);
  if(v!=='clean')paint.color.lerp(new T.Color(v==='abandoned'?0x8c8878:0x85837b),v==='abandoned'?.23:.1);
  paint.roughness=v==='clean'?.36:v==='worn'?.55:.78;
  grime.visible=v!=='clean';grime.opacity=v==='abandoned'?.43:.22;
  glass.opacity=v==='abandoned'?.39:.25;
 }
 function applyPose(){
  for(const id of SEDAN_ACTUATORS){
   const a=radians(angles[id])*pose[id];
   if(id==='hood'||id==='trunk')pivots[id].rotation.x=a;
   else pivots[id].rotation.y=a;
  }
 }
 function update(dt){
  live();if(!Number.isFinite(dt)||dt<0)throw new RangeError('Invalid frame time');dt=Math.min(dt,.1);
  for(const id of SEDAN_ACTUATORS){
   const d=targets[id]-pose[id],step=dt*(id.startsWith('door')?1.8:1.37);
   pose[id]+=Math.sign(d)*Math.min(Math.abs(d),step);
  }
  applyPose();roll=(roll+speed*dt/.3175)%(2*PI);
  for(const w of wheels)w.spin.rotation.x=roll;
  indicatorTime=(indicatorTime+dt)%1.08;applyVisualState();
  if(wipe){
   wipePhase=(wipePhase+dt*4.3)%(2*PI);
   const a=(1-cos(wipePhase))*.68;
   for(let j=0;j<wipers.length;j++)wipers[j].rotation.y=-a*(j?.92:1);
  }
 }
 function serialize(){
  return {version:1,lod,condition,steering:steer,speed,wipers:wipe,lights:{...lights},actuators:{...targets}};
 }
 function restore(record){
  live();
  if(record?.version!==1||!LOD.has(record.lod)||!CONDITION.has(record.condition)||
      !Number.isFinite(record.steering)||Math.abs(record.steering)>1||!Number.isFinite(record.speed)||Math.abs(record.speed)>150||
      typeof record.wipers!=='boolean'||typeof record.lights?.headlights!=='boolean'||typeof record.lights?.brake!=='boolean'||
      !INDICATOR.has(record.lights.indicator)||
      !SEDAN_ACTUATORS.every(id=>Number.isFinite(record.actuators?.[id])&&record.actuators[id]>=0&&record.actuators[id]<=1))throw new RangeError('Invalid sedan save');
  setLOD(record.lod);setCondition(record.condition);setSteering(record.steering);setWheelSpeed(record.speed);setLights(record.lights);setWipers(record.wipers);
  for(const id of SEDAN_ACTUATORS)pose[id]=targets[id]=record.actuators[id];applyPose();
 }
 function getArticulatedBounds(){
  live();root.updateWorldMatrix(true,true);
  return SEDAN_ACTUATORS.map(id=>{const b=new T.Box3().setFromObject(pivots[id]);
   return {id,min:b.min.toArray(),max:b.max.toArray(),space:'world'};
  });
 }
 function dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();root.clear();
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  geometries.clear();materials.clear();cache.clear();
 }
 setCondition(condition);setLOD(lod);applyVisualState();
 root.userData.assetId=metadata.id;
 return {group:root,root,metadata,sockets:localSockets,colliders,actuators:SEDAN_ACTUATORS,
  setActuator,setSteering,setWheelSpeed,setLights,setWipers,setLOD,setCondition,update,serialize,restore,getArticulatedBounds,dispose};
}
