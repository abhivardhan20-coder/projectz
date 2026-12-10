import {lerp, mergePlaced, quad, roundedBox, surface} from './sedan-geometry.mjs';

const {PI,cos,sin}=Math;
const clamp=n=>Math.min(1,Math.max(0,n));
const radians=n=>n*PI/180;
const LODS=new Set([0,1,2]), CONDITIONS=new Set(['clean','worn','abandoned']);
const SIGNALS=new Set(['off','left','right','hazard']);
const freezeVecs=obj=>Object.freeze(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,Object.freeze(v)])));
const bounds=(id,center,size)=>Object.freeze({id,center:Object.freeze(center),size:Object.freeze(size)});
function allocator(T) {
 const gs=new Set(),ms=new Set(),detail=[],coarse=[],cache=new Map();
 function group(parent,name,x=0,y=0,z=0,max=2){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent?.add(g);detail.push([g,max]);return g;
 }
 function mesh(parent,name,geo,mat,max=2){
  gs.add(geo);const m=new T.Mesh(geo,mat);m.name=name;m.castShadow=true;m.receiveShadow=true;
  m.userData.detail=max;parent.add(m);detail.push([m,max]);return m;
 }
 function material(name,color,roughness,metalness=0,options={}){
  const mat=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...options});ms.add(mat);return mat;
 }
 function box(p,n,m,x,y,z,w,h,d,edge=0,lod=2){
  const k=[w,h,d,edge].join(':');let g=cache.get(k);
  if(!g){g=edge?roundedBox(T,w,h,d,edge):new T.BoxGeometry(w,h,d);cache.set(k,g);}
  const o=mesh(p,n,g,m,lod);o.position.set(x,y,z);return o;
 }
 function cyl(p,n,m,a,b,r,segments=8,lod=1,r1=r){
  const from=new T.Vector3(...a),delta=new T.Vector3(...b).sub(from),len=delta.length();
  if(len<1e-9)throw new RangeError('Degenerate cylinder: '+n);
  const k='c:'+r+':'+r1+':'+segments;let g=cache.get(k);
  if(!g){g=new T.CylinderGeometry(r1,r,1,segments);cache.set(k,g);}
  const o=mesh(p,n,g,m,lod);o.position.copy(from.addScaledVector(delta,.5));o.scale.y=len;
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.multiplyScalar(1/len));return o;
 }
 function plate(p,n,m,corners,lod=2){return mesh(p,n,quad(T,...corners,4,3),m,lod);}
 function spline(p,n,m,a,r=.011,lod=1){for(let i=1;i<a.length;i++)cyl(p,n+' '+i,m,a[i-1],a[i],r,7,lod);}
 function patch(p,n,m,w,h,fn,reverse=false,lod=2){return mesh(p,n,surface(T,w,h,fn,reverse),m,lod);}
 function batch(root,owners){
  root.updateWorldMatrix(true,true);
  const excluded=new Set(owners);
  for(const owner of owners){
   const inverse=owner.matrixWorld.clone().invert(),bins=new Map();
   function collect(node,max){
    for(const child of node.children){
     if(excluded.has(child))continue;
     const vis=Math.min(max,child.userData.detail??2);
     if(!child.isMesh){collect(child,vis);continue;}
     if(child.material.transparent)continue;
     const key=child.material.id+':'+vis;
     if(!bins.has(key))bins.set(key,{vis,mat:child.material,parts:[]});
     bins.get(key).parts.push({mesh:child,matrix:new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld)});
    }
   }
   collect(owner,2);
   for(const {vis,mat,parts} of bins.values()){
    const shrink=vis===2&&parts.some(p=>p.mesh.geometry.userData.grid?.cols>=16);
    if(parts.length===1&&!shrink)continue;
    const full=mergePlaced(T,parts),item=mesh(owner,owner.name+' · '+mat.name,full,mat,vis);
    item.userData.sourceParts=parts.map(p=>p.mesh.name);
    if(shrink){const far=mergePlaced(T,parts,true);gs.add(far);coarse.push({item,full,far});}
    for(const p of parts)p.mesh.removeFromParent();
   }
  }
  const active=new Set(coarse.flatMap(({full,far})=>[full,far]));
  root.traverse(o=>{if(o.isMesh)active.add(o.geometry);});
  for(const g of gs)if(!active.has(g)){gs.delete(g);g.dispose();}
  cache.clear();
  for(let i=detail.length-1;i>=0;i--)if(detail[i][0].isMesh&&!detail[i][0].parent)detail.splice(i,1);
 }
 function setLOD(v){for(const [o,max] of detail)o.visible=v<=max;for(const x of coarse)x.item.geometry=v===2?x.far:x.full;}
 function dispose(){gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());gs.clear();ms.clear();cache.clear();detail.length=0;coarse.length=0;}
 return {group,mesh,material,box,cyl,plate,spline,patch,batch,setLOD,dispose};
}

/** Native F30 R01 work vehicles. Real apertures and local pivot assemblies; no host or renderer side effects. */
const VAN={van:true,id:'PZ-VEH-DELIVERY-001',color:0xd9d4c5,length:5.30,width:1.98,height:2.65,wheelbase:3.28,
 tireDiameter:.682,tireWidth:.226,trackWidth:1.68,front:2.58,rear:-2.72,yFloor:.68,xWall:.963,
 deckFront:.385,deckRear:-2.64,cabBack:.38,glassTop:2.32,glassLow:1.33,glassFront:2.183,glassRear:1.431};
const UTILITY={van:false,id:'PZ-VEH-UTILITY-001',color:0x686e54,length:3.65,width:1.60,height:1.96,wheelbase:2.24,
 tireDiameter:.570,tireWidth:.172,trackWidth:1.37,front:1.79,rear:-1.86,yFloor:.716,xWall:.783,
 deckFront:.122,deckRear:-1.79,cabBack:.126,glassTop:1.844,glassLow:1.09,glassFront:1.502,glassRear:.964};
function spec(p){
 const {length,width,height,wheelbase,tireDiameter,trackWidth,tireWidth}=p,r=tireDiameter/2,a=wheelbase/2,x=trackWidth/2;
 const metadata=Object.freeze({family:'F30',revision:'R01',id:p.id,forward:'+Z',up:'+Y',drivable:false,
   dimensions:Object.freeze({length,width,height,wheelbase,tireDiameter,trackWidth,tireWidth})});
 const actuators=Object.freeze(['doorFL','doorFR',...(p.van?['slide','rearLeft','rearRight']:['dropside','tailgate','toolbox'])]);
 const mid=(p.deckFront+p.deckRear)/2,span=p.deckFront-p.deckRear;
 const sockets=freezeVecs({driver:[-p.xWall*.46,.875,p.glassRear],passenger:[p.xWall*.46,.875,p.glassRear],
  camera:[-p.xWall*.46,p.glassTop-.12,p.glassRear],cargo:[0,p.yFloor,mid],
  tieDownFL:[-p.xWall+.13,p.yFloor+.018,p.deckFront-.60],tieDownFR:[p.xWall-.13,p.yFloor+.018,p.deckFront-.60],
  tieDownRL:[-p.xWall+.13,p.yFloor+.018,p.deckRear+.24],tieDownRR:[p.xWall-.13,p.yFloor+.018,p.deckRear+.24],
  wheelFL:[-x,r,a],wheelFR:[x,r,a],wheelRL:[-x,r,-a],wheelRR:[x,r,-a]});
 const colliders=Object.freeze([
   bounds('underframe',[0,.42,(p.front+p.rear)/2],[p.width*.73,.19,length*.95]),
   bounds('cargo-floor',[0,p.yFloor-.033,mid],[p.width-.14,.066,span]),
   bounds('cab-floor',[0,.60,(p.glassFront+p.cabBack)/2],[p.width-.14,.125,p.glassFront-p.cabBack]),
   bounds('cab-roof',[0,p.van?2.365:1.90,(p.glassRear+p.cabBack)/2],[p.width-.23,.106,p.glassRear-p.cabBack]),
   ...(p.van?[bounds('left-solid-wall',[-p.xWall,1.54,mid],[.058,1.73,span]),
    bounds('cargo-roof',[0,2.593,mid],[p.width-.13,.10,span]),bounds('cab-divider',[0,1.52,p.cabBack],[p.width-.12,1.67,.051])]:
    [bounds('fixed-dropside',[-p.xWall,p.yFloor+.162,mid],[.071,.324,span])])
  ]);
 return {...p,metadata,actuators,sockets,colliders};
}
const van=spec(VAN),utility=spec(UTILITY);
export const DELIVERY_VAN_DIMENSIONS=van.metadata.dimensions, UTILITY_TRUCK_DIMENSIONS=utility.metadata.dimensions;
export const createDeliveryVan=(T,options={})=>createCommercial(T,van,options);
export const createUtilityTruck=(T,options={})=>createCommercial(T,utility,options);

function buildCommercialGeometry(ctx) {
 const {T,b,m,root,pivot,profile:p,sockets,grit,wipers}=ctx;
 const {group,mesh,box,cyl,plate,spline,patch}=b,{iron,chrome,black,polymer,paint,cloth,glass}=m;
 const {van,xWall:x,front:f,rear:r,glassFront:fz,glassRear:rz,glassLow:gy,glassTop:ty,cabBack:cb,yFloor:h,deckRear:dr,deckFront:df}=p;
 const roofMax=p.height-.007,cabHalf=van?.84:.692,floorX=x-.064;
 const shell=group(root,'Fixed pressed body panels'),frame=group(root,'Chassis, axle mounts and undertray'),cab=group(root,'Cabin and dashboard'),fixed=group(root,van?'Cargo shell and floor':'Tray and secure tools');
 const radius=p.tireDiameter/2,axle=p.wheelbase/2,under=.419;
 function arch(z,ax){const r=radius+.079,d=Math.abs(z-ax);return d<r?radius+Math.sqrt(r*r-d*d):.43;}
 function rocker(z){return Math.max(.415,arch(z,axle),van?arch(z,-axle):0);}
 box(frame,'Full-length coated undertray',iron,0,under,(f+r)/2,p.width*.72,.145,p.length-.16,.041);
 for(const s of [-1,1]){
  box(frame,'Rectangular longitudinal rail '+s,iron,s*x*.48,.348,(f+r)/2,.088,.183,p.length-.33,.014,1);
  for(const a of [-axle,axle]){
   cyl(frame,'Strut '+s+' '+a,chrome,[s*x*.64,.373,a],[s*x*.706,.687,a-.026],.033,10,1);
   if(!van)box(frame,'Rear mudflap '+s+' '+a,black,s*x*.867,.346,a-.343,.194,.292,.027,.007,1);
  }
 }
 cyl(frame,'Rear drive axle',iron,[-x*.88,radius,-axle],[x*.88,radius,-axle],.058,12,1);
 box(frame,'Rear axle housing',iron,0,radius,-axle,.28,.218,.273,.044,1);
 box(frame,'Exhaust muffler',chrome,x*.42,.34,(f+r)/2-.52,.177,.13,.62,.058,1);
 spline(frame,'Exhaust continuation',iron,[[x*.42,.34,.77],[x*.41,.34,-.82],[x*.65,.31,-1.44],[x*.64,.30,r+.13]],.025,1);

 // Four open cabin jambs. The body is not a solid behind the moving windows/doors.
 const roofZ0=van?dr-.019:cb-.015;
 const roofSurf=(d,z)=>{
  const slope=van?.287*clamp((z-.875)/.556)**1.43:.082*clamp((z-.75)/.22)**2;
  return [d*lerp(x-.023,cabHalf,clamp((z-(rz-.37))/.39)),roofMax-slope-(van?.063:.048)*d**6,z];
 };
 const zHinge=fz-.055,zDoorBack=cb+.066,doorBottom=van?.755:.674;
 const frontCrown=van?1.207:1.011;
 box(cab,'Front firewall under dashboard',iron,0,.83,fz-.065,x*1.82,.48,.065,.025);
 box(cab,'Textile cab floor',cloth,0,.616,(fz+cb)/2,2*floorX,.093,fz-cb,.022);
 box(cab,'Molded dashboard',polymer,0,gy-.032,fz-.169,2*floorX,.153,.375,.067);
 box(cab,'Instrument hood',black,-x*.46,gy+.037,fz-.181,.346,.080,.215,.031,1);
 box(cab,'Instrument face',chrome,-x*.46,gy+.033,fz-.280,.205,.039,.020,.008,1);
 box(cab,'Vent banks and console',black,x*.058,gy-.142,fz-.32,.314,.237,.065,.021,1);
 for(const s of [-1,1]){
  const xx=s*x*.46,z=rz-.112;
  box(cab,'Seat lower rail '+s,iron,xx,.718,z,.428,.154,.433,.023,1);
  box(cab,'Stitched seat cushion '+s,cloth,xx,.850,z,.437,.151,.472,.046);
  const back=box(cab,'Padded seat back '+s,cloth,xx,1.143,z-.222,.413,.541,.156,.046);
  back.rotation.x=.14;
  box(cab,'Headrest '+s,cloth,xx,1.439,z-.286,.238,.158,.109,.041,1);
  box(cab,'Seat belt buckle '+s,m.rear,xx-s*.22,.878,z-.123,.037,.062,.040,.006,1);
 }
 const wheel=mesh(cab,'Cab steering wheel',new T.TorusGeometry(.136,.015,7,27),black,1);
 wheel.position.set(-x*.46,gy-.072,fz-.391);wheel.rotation.x=-.35;
 cyl(cab,'Steering column',iron,[-x*.46,gy-.072,fz-.39],[-x*.46,gy-.17,fz-.15],.023,8,1);
 const ws=[[-x*.88,gy,fz],[x*.88,gy,fz],[cabHalf,ty,rz],[-cabHalf,ty,rz]];
 plate(shell,'Wide laminated windshield',glass,ws);
 for(let i=0;i<4;i++)cyl(shell,'Windshield bonded perimeter '+i,polymer,ws[i],ws[(i+1)%4],.030,9,2);
 for(const s of [-1,1]){
  const u=group(shell,'Wiper root '+s,s*x*.40,gy+.05,fz-.066,1);
  // Rotation about the glass normal preserves contact with the raked glass.
  const frame=group(u,'Wiper glass plane');frame.rotation.x=-Math.atan2(fz-rz,ty-gy); wipers.push(frame);
  cyl(frame,'Wiper arm',black,[0,0,0],[.177,.17,.001],.010,7,1);
  cyl(frame,'Wiper blade',black,[.013,.107,.004],[.323,.231,.004],.010,7,1);
 }
 for(const s of [-1,1]){
  const topA=[s*cabHalf,ty,rz],topB=[s*cabHalf,ty,cb+.05],bottomA=[s*x*.93,gy,zHinge],bottomB=[s*x*.972,gy,zDoorBack];
  cyl(shell,'Fixed A-pillar '+s,paint,bottomA,topA,.053,12,2);
  cyl(shell,'Fixed B-pillar '+s,paint,topB,[s*x*.97,doorBottom,cb+.006],.051,12,2);
  cyl(shell,'Fixed roof gutter '+s,paint,topA,topB,.036,9,2);
  box(shell,'Boxed cab entry sill '+s,paint,s*x*.954,doorBottom-.063,(zHinge+zDoorBack)/2,.089,.125,zHinge-zDoorBack,.028);
  const leaf=pivot(s<0?'doorFL':'doorFR',s*x*.96,gy,zHinge,(o,v)=>o.rotation.y=-s*radians(76)*v);
  const lower=[bottomA,bottomB,[s*x*.951,doorBottom,zDoorBack],[s*x*.928,doorBottom,zHinge-.025]];
  // Shallow crown, recessed lower inner trim and dark hem are separate pieces.
  patch(leaf,'Crowned cab steel skin '+s,paint,14,8,(u,v)=>{
   const z=lerp(zHinge-.017,zDoorBack,u),y=lerp(doorBottom+.005,gy-.014,v);
   return [s*(lerp(x*.931,x*.971,u)+.025*sin(u*PI)*sin(v*PI)),y,z];
  },s<0);
  plate(leaf,'Molded door interior '+s,cloth,lower.map(([x,y,z])=>[x-s*.048,y,z]));
  spline(leaf,'Cab lower folded seam '+s,polymer,[lower[0],lower[3],lower[2],lower[1]],.015,2);
  const pane=[bottomA,bottomB,topB,topA].map(([xx,y,z])=>[xx,y+(y<gy+.03?.010:-.035),z+(z>=(zHinge+zDoorBack)/2?-.028:.029)]);
  plate(leaf,'Cab side glass '+s,glass,pane);
  for(let i=0;i<4;i++)cyl(leaf,'Cab pressed window frame '+s+' '+i,i===0?polymer:paint,pane[i],pane[(i+1)%4],.018,8,2);
  box(leaf,'Recessed exterior handle '+s,black,s*(x-.014),gy-.116,zDoorBack+.195,.033,.060,.127,.019,1);
  box(leaf,'Interior arm rest '+s,polymer,s*(x-.077),gy-.236,zDoorBack+.24,.080,.062,.270,.019,1);
  const mirrorZ=zHinge-.24,mirrorH=gy+.179,mirrorX=s*(x+.131);
  cyl(leaf,'Mirror arm '+s,black,[s*x*.92,mirrorH-.06,mirrorZ],[mirrorX,mirrorH,mirrorZ],.024,9,2);
  box(leaf,'Rectangular cab mirror housing '+s,polymer,mirrorX,mirrorH,mirrorZ,.173,van?.251:.179,.114,.027);
  box(leaf,'Satin mirror inset '+s,chrome,mirrorX,mirrorH,mirrorZ-.059,.136,van?.202:.140,.013,.007,1);
  // Continuous rocker/fender bridge around the visible front tire instead of a floating door sill.
  patch(shell,'Stamped lower cab sill and front arch bridge '+s,paint,47,7,(u,v)=>{
   const z=lerp(cb+.012,fz-.017,u),bottom=rocker(z),top=Math.max(bottom+.008,doorBottom+.002);
   return [s*(x-.021+.009*sin(PI*v)),lerp(bottom,top,v),z];
  },s>0);
  patch(shell,'Crowned roof shoulder closes cab header '+s,paint,20,8,(u,v)=>{
   const z=lerp(cb+.012,rz+.016,u),q=roofSurf(s,z);
   return [lerp(s*cabHalf,q[0],v),lerp(ty-.009,q[1]+.004,v),z];
  },s>0);
  if(van)patch(shell,'Sealed van cargo roof shoulder '+s,paint,39,8,(u,v)=>{
   const z=lerp(dr-.018,cb+.024,u),edge=roofSurf(s,z);
   return [lerp(s*(x+.008),edge[0],v),lerp(2.441,edge[1]+.005,v),z];
  },s>0);
  const nose0=fz-.031,nose1=f-.055;
  patch(shell,'Pressed rounded front fender '+s,paint,29,9,(u,v)=>{
   const z=lerp(nose0,nose1,u),y=lerp(rocker(z)-.009,lerp(gy+.007,frontCrown,u),v);
   return [s*(x-.085*u*u-.034*(1-v)**3),y,z];
  },s>0);
  patch(shell,'Front rubber arch return '+s,polymer,28,3,(u,v)=>{
   const ang=PI*u,z=axle+(radius+.08)*cos(ang);
   return [s*(x-.044-v*.088),radius+(radius+.08)*sin(ang)-v*.033,z];
  },s<0);
 }
 patch(shell,'Painted sloping bonnet',paint,21,16,(u,v)=>{
  const d=u*2-1,y=lerp(gy+.015,frontCrown,v)+.040*(1-d*d)*sin(v*PI/2);
  return [d*lerp(x*.963,x*.879,v),y,lerp(fz-.041,f-.071,v)-.024*d**4];
 },true);
 const roofEnd=rz+.021;
 patch(shell,van?'High deck continuous rounded roof':'Short cab pressed steel roof',paint,28,28,
  (u,v)=>roofSurf(u*2-1,lerp(roofZ0,roofEnd,v)),true);
 patch(shell,'Glazing to roof painted forehead',paint,19,5,(u,v)=>{
  const d=u*2-1,q=roofSurf(d,roofEnd);return [lerp(d*cabHalf,q[0],v),lerp(ty-.005,q[1],v),lerp(rz+.010,q[2],v)];
 },true);
 box(shell,'Wiper cowl continuity and air vent',polymer,0,gy-.012,fz-.009,cabHalf*2.058,.055,.134,.022,1);
 for(let i=-2;i<=2;i++){
  const a=van?dr+.21:cb+.14,bz=van?.74:rz-.24;
  if(bz>a)patch(shell,'Shallow pressed roof stiffener '+i,paint,7,17,(u,v)=>{
   const z=lerp(a,bz,v),d=i*.222+(u*2-1)*.048*sin(PI*v)**.19,q=roofSurf(d,z);
   return [q[0],q[1]+.009*sin(u*PI)*sin(v*PI)**.24+.0024,z];
  },true,1);
 }
 const bumperH=van?.378:.304,bumperY=van?.598:.525;
 box(shell,'Black molded front bumper',polymer,0,bumperY,f-.096,p.width-.074,bumperH,.192,.059);
 box(shell,'Body-colored fascia crown',paint,0,lerp(bumperY+bumperH/2,frontCrown,.52),f-.095,p.width-.169,
    frontCrown-(bumperY+bumperH/2)+.033,.136,.034);
 box(shell,'Wide upper radiator recess',black,0,frontCrown-.115,f-.016,p.width*.53,.143,.042,.016);
 for(let i=0;i<3;i++)box(shell,'Horizontal radiator bar '+i,iron,0,frontCrown-.160+i*.045,f+.005,p.width*.50,.011,.013,.004,1);
 box(shell,'Low center intake',black,0,bumperY-.023,f+.003,p.width*.43,.095,.020,.014,1);
 box(shell,'Recessed unmarked front plate',chrome,0,bumperY+.093,f+.002,.241,.072,.013,.004,1);
 for(const [i,s] of [-1,1].entries()){
  box(shell,'Padded headlamp recess '+s,black,s*x*.707,frontCrown-.129,f-.049,p.width*.208,.184,.092,.023);
  box(shell,'Rectangular headlamp assembly '+s,m.lens,s*x*.709,frontCrown-.127,f-.005,p.width*.18,.143,.054,.013);
  box(shell,'Front turn element '+s,m.signals[i],s*x*.88,frontCrown-.138,f-.047,.039,.116,.086,.009);
  for(let k=0;k<3;k++)box(shell,'Headlamp optic line '+s+' '+k,chrome,s*x*.715,frontCrown-.169+k*.041,f+.022,p.width*.146,.004,.008,.002,0);
  box(shell,'Cab side repeater '+s,m.signals[i],s*(x-.033),gy-.265,fz+.120,.023,.047,.084,.007,1);
  box(grit,'Road dust on cab threshold '+s,m.grit,s*(x-.001),doorBottom-.066,(zHinge+cb)/2,.007,.063,zHinge-cb-.15,.003,1);
 }
 if(van)buildVanCargo(ctx,{fixed,shell,rocker});
 else buildUtilityBed(ctx,{fixed,shell});
 if(ctx.cargo)buildCargoLoad(ctx,{fixed});
 for(const [n,q] of Object.entries(sockets))if(n.startsWith('tieDown')){
  const ring=mesh(fixed,n+' swivel tie down',new T.TorusGeometry(.031,.0064,5,11),chrome,1);ring.position.set(...q);ring.rotation.x=PI/2-.21;
  box(fixed,n+' recessed mount',iron,q[0],q[1]-.015,q[2],.064,.014,.073,.006,1);
 }
 buildWheels(ctx,polymer);
}
function buildVanCargo(ctx,{fixed,shell,rocker}){
 const {b,m,pivot,profile:p,grit}=ctx,{box,cyl,patch}=b,{paint,black,iron,polymer,chrome}=m;
 const {xWall:x,deckRear:r,deckFront:f,yFloor:h}=p,wallHi=2.565,left=-1,right=1,doorA=-1.064,doorB=.245;
 const duty=b.material('Textured gray fiberboard cargo lining',0x716f61,.93);
 box(fixed,'Durable cargo floor and anti-slip loading edge',polymer,0,h-.035,(r+f)/2,1.803,.070,f-r,.019);
 box(fixed,'Pressed solid cab bulkhead',duty,0,1.539,f,1.772,1.718,.058,.024);
 for(const s of [left,right]){
  box(fixed,'Rear jamb and extruded seal '+s,paint,s*(x-.024),1.565,r+.021,.107,1.895,.094,.022);
  box(fixed,'Rear door rubber seat '+s,black,s*(x-.083),1.571,r+.020,.019,1.783,.019,.009,1);
  box(fixed,'Boxed upper cargo rail '+s,paint,s*(x-.025),2.421,(r+f)/2,.117,.158,f-r,.028);
  for(const [za,zb,tag] of (s<0?[[r,f,'Solid driver-side']]:[[r,doorA,'Rear-quarter'],[doorB,f,'Sliding door jamb']])) {
   patch(shell,tag+' gently pressed van panel '+s,paint,45,11,(u,v)=>{
    const z=lerp(za,zb,u),hi=wallHi-.048*v**6,y=lerp(rocker(z),hi,v);
    const taper=.017*clamp((r+.23-z)/.23)**2;
    return [s*(x+taper-v**10*.032-.015*(1-v)**4+.012*sin(u*PI)*sin(v*PI)),y,z];
   },s>0);
   box(fixed,tag+' inner cargo trim '+s,duty,s*(x-.082),1.435,(za+zb)/2,.023,1.75,zb-za-.014,.012,1);
   patch(shell,tag+' protective skirt '+s,polymer,40,3,(u,v)=>{
    const z=lerp(za,zb,u),y=rocker(z)+v*.149;
    return [s*(x+.011+.007*sin(v*PI)),y,z];
   },s>0);
  }
  patch(shell,'Rear arch liner '+s,polymer,27,3,(u,v)=>{
   const a=u*PI,z=-p.wheelbase/2+.417*cos(a);
   return [s*(x+.009-v*.096),.339+.416*sin(a)-.026*v,z];
  },s<0);
  box(fixed,'Realistic interior wheel tub '+s,duty,s*.78,.741,-p.wheelbase/2,.222,.250,.81,.066);
  box(grit,'Dust brushed above rear skirt '+s,m.grit,s*(x+.018),.545,r+.25,.007,.14,.36,.005,1);
 }
 box(fixed,'Sliding-door structural sill',paint,x-.034,.596,(doorA+doorB)/2,.142,.160,doorB-doorA+.022,.025);
 box(fixed,'Sliding-door header and guide rail',paint,x-.031,2.349,(doorA+doorB)/2,.136,.181,doorB-doorA+.024,.027);
 box(fixed,'Externally mounted aft sliding track',polymer,x+.040,1.372,doorA-.717,.043,.044,1.473,.018);
 box(fixed,'Cargo rear upper header',paint,0,2.490,r+.005,1.866,.247,.097,.040);
 box(fixed,'Rear load-height black step',polymer,0,.552,p.rear+.082,1.923,.234,.164,.036);
 for(let i=-8;i<=8;i++)box(fixed,'Loading edge grip '+i,black,i*.101,h-.011,r-.028,.057,.024,.098,.006,1);
 const slide=pivot('slide',x,1.30,doorB,(o,v)=>{
  const j=clamp(v/.20);o.position.x=x+.134*(j*j*(3-2*j));o.position.z=doorB-1.366*clamp((v-.20)/.80);
 });
 box(slide,'Press-formed sliding cargo panel',paint,x+.006,1.463,(doorA+doorB)/2,.077,1.687,doorB-doorA-.024,.014);
 for(const y of [1.490,2.200])box(slide,'Stamped panel crease '+y,paint,x+.046,y,(doorA+doorB)/2,.011,.023,doorB-doorA-.174,.005,1);
 box(slide,'Thick lower slide rub strip',polymer,x+.053,.812,(doorA+doorB)/2,.029,.102,doorB-doorA-.036,.015);
 box(slide,'Recessed sliding-door release',black,x+.054,1.330,doorB-.172,.029,.105,.059,.014);
 box(slide,'Interior sliding panel liner',duty,x-.047,1.408,(doorA+doorB)/2,.041,1.482,doorB-doorA-.119,.015,1);
 for(const [i,s] of [left,right].entries()){
  const xx=s*.906,zz=r-.044,id=s<0?'rearLeft':'rearRight';
  const g=pivot(id,xx,.75,zz,(o,v)=>o.rotation.y=-s*radians(109)*v);
  box(g,'Full-height stamped rear leaf '+s,paint,s*.456,1.533,zz,.883,1.760,.085,.032);
  for(const y of [1.475,2.269])box(g,'Rear leaf crease '+s+' '+y,paint,s*.456,y,zz-.046,.754,.021,.010,.005,1);
  box(g,'Inside replaceable rear lining '+s,duty,s*.456,1.282,zz+.050,.732,.978,.035,.016,1);
  box(g,'Rear access release '+s,black,s*.147,1.249,zz-.049,.071,.125,.029,.012);
  for(const y of [.816,2.220])cyl(g,'Visible rear hinge pin '+s+y,chrome,[xx,y-.040,zz-.022],[xx,y+.041,zz-.022],.029,9,1);
  box(fixed,'Rear vertical lamp black surround '+s,black,s*(x-.026),1.012,r-.035,.107,.415,.087,.016);
  box(fixed,'Rear red commercial lamp '+s,m.rear,s*(x-.027),1.077,r-.081,.088,.271,.022,.010);
  box(fixed,'Rear amber turn lamp '+s,m.signals[i],s*(x-.027),.881,r-.082,.087,.081,.022,.009);
 }
 box(fixed,'Center clearance lamp',m.rear,0,2.495,r-.060,.240,.046,.024,.008,1);
}
function buildUtilityBed(ctx,{fixed,shell}){
 const {b,m,pivot,profile:p}=ctx,{box,plate,cyl}=b,{paint,iron,chrome,polymer,black,glass}=m;
 const {xWall:x,yFloor:h,deckFront:f,deckRear:r,cabBack:cb}=p,mid=(r+f)/2,span=f-r;
 const railH=.322,railMid=h+railH/2,bx=x-.028,lining=b.material('Bed non-skid graphite polymer',0x404441,.96);
 box(fixed,'Flat pressed utility tray',iron,0,h-.056,mid,p.width-.025,.112,span,.020);
 box(fixed,'Non-slip tray lining',lining,0,h-.008,mid,p.width-.142,.017,span-.080,.007);
 for(let i=-8;i<=8;i++)box(fixed,'Reinforcing non-slip bead '+i,polymer,i*.076,h+.006,mid,.016,.012,span-.120,.003,1);
 box(shell,'Short cab rear lower closure',paint,0,1.077,cb,2*x-.059,.690,.064,.029);
 const lo=1.416,hi=1.886,w0=x-.039,w1=x-.080;
 plate(shell,'Rectangular rear cab glazing',glass,[[-w0,lo,cb],[w0,lo,cb],[w1,hi,cb],[-w1,hi,cb]]);
 for(const s of [-1,1])cyl(shell,'Cab rear window outer reinforcement '+s,paint,[s*w0,lo,cb],[s*w1,hi,cb],.045,9,2);
 box(shell,'Cab rear sealed head rail',paint,0,hi,cb,2*w1,.111,.061,.021);
 box(fixed,'Bed front crash bulkhead',iron,0,railMid,f-.014,p.width-.068,railH,.067,.015);
 const side=pivot('dropside',bx,h+.018,mid,(o,v)=>o.rotation.z=-PI*.5*v);
 const tail=pivot('tailgate',0,h+.018,r+.024,(o,v)=>o.rotation.x=-PI*.5*v);
 for(const [s,g] of [[-1,fixed],[1,side]]){
  box(g,'Thin pressed drop-side steel '+s,iron,s*bx,railMid,mid,.065,railH,span-.067,.016);
  box(g,'Side capping strip '+s,black,s*bx,h+railH-.013,mid,.081,.053,span-.055,.010,1);
  for(let j=0;j<4;j++){
   const z=r+.169+j*.45;
   box(g,'Galvanized side channel '+s+' '+j,polymer,s*(bx+.036),railMid,z,.022,railH-.030,.070,.006,1);
   if(j===0||j===3)box(g,'Side lashing shutter latch '+s+' '+j,chrome,s*(bx+.053),railMid+.074,z,.026,.089,.033,.008,1);
  }
  box(fixed,'Small rear lamp tray '+s,polymer,s*x*.744,h-.191,r+.020,.323,.161,.100,.019);
  box(fixed,'Low red rear lamp '+s,m.rear,s*x*.79,h-.186,r-.036,.148,.091,.038,.008);
  box(fixed,'Low rear indicator '+s,m.signals[s<0?0:1],s*x*.64,h-.185,r-.038,.070,.084,.037,.007);
 }
 box(tail,'Low pressed rear loading gate',iron,0,railMid,r+.015,p.width-.128,railH,.067,.017);
 box(tail,'Rear gate reinforced top edge',black,0,h+railH-.014,r+.012,p.width-.100,.052,.079,.014,1);
 for(const s of [-1,1])box(tail,'Rear gate galvanized latch '+s,chrome,s*x*.81,railMid+.062,r-.024,.080,.088,.031,.010,1);
 // A hollow chassis-mounted toolbox, with hinge on the cab side.
 const bx2=.619,bz=-.217,depth=.463,top=1.328,base=h+.118;
 box(fixed,'Toolbox base',iron,0,base-.019,bz,2*bx2,.043,depth,.014);
 for(const s of [-1,1]){
  box(fixed,'Toolbox side wall '+s,iron,s*(bx2-.016),(top+base)/2,bz,.036,top-base,depth,.009);
  box(fixed,'Toolbox edge flange '+s,polymer,0,(top+base)/2,bz+s*(depth/2-.016),2*bx2-.052,top-base,.036,.009);
 }
 const zH=bz+depth/2-.031,lid=pivot('toolbox',0,top,zH,(o,v)=>o.rotation.x=radians(75)*v);
 box(lid,'Lockable textured steel lid',polymer,0,top+.020,bz,2*bx2+.018,.046,depth+.032,.015);
 box(lid,'Lid weatherseal',black,0,top-.007,bz,2*bx2-.014,.015,depth-.012,.007,1);
 box(lid,'Front chest lock hasp',chrome,0,top-.033,bz-depth/2-.022,.074,.069,.015,.006,1);
}
function cargoKit(T,b,root){
 const {box,plate,cyl,mesh,material}=b;
 const sheet=material('Corrugated kraft board',0xaa7847,.94),edge=material('Fold shadows on cardboard',0x654725,.96);
 const tape=material('Tan fiber packing tape',0xc59253,.79),paper=material('Printed recycled shipping label',0xc5c2ad,.90);
 const metal=material('Powder coated modular shelving',0x535a54,.81,.21);
 const slot=material('Dark bolt slots in metal uprights',0x2c2e27,.88),silver=material('Stamped buckle aluminum',0xa4aca9,.44,.66);
 const web=material('Woven safety yellow webbing',0xc69520,.86),stripe=material('Yellow strap woven edges',0xe5b238,.90);
 function carton(parent,n,[x,y,z],[w,h,d]){
  box(parent,n,sheet,x,y+h/2,z,w,h,d,.008);
  box(parent,n+' overlapping tape across top',tape,x,y+h+.002,z,.064,.004,d+.003,.001,1);
  box(parent,n+' front folded seam',edge,x-w*.273,y+h-.024,z-d/2-.001,.002,.003,.013,0,1);
  box(parent,n+' recycled label',paper,x+w*.238,y+h*.65,z-d/2-.003,.125,.066,.003,.002,1);
  for(let i=0;i<4;i++)box(parent,n+' printed scan bars '+i,edge,x+w*.238-.033+i*.017,y+h*.65+.009,z-d/2-.005,.005,.026,.002,0,0);
 }
 function shelf(parent,n,[x,y,z],depth,length){
  const yt=[y+.203,y+.613,y+1.02],beam=.047;
  for(const s of [-1,1])for(const t of [-1,1]){
   const xx=x+s*(depth/2-beam/2),zz=z+t*(length/2-beam/2);
   box(parent,n+' upright '+s+' '+t,metal,xx,y+.61,zz,beam,1.22,beam,.004);
   for(let j=0;j<15;j++)box(parent,n+' punched slot',slot,xx+.025,y+.151+j*.066,zz,.003,.023,.011,.001,0);
  }
  for(const [i,yy] of yt.entries()){
   box(parent,n+' pressed shelf '+i,metal,x,yy,z,depth,.041,length,.009);
   box(parent,n+' front flange '+i,metal,x+depth/2-.006,yy+.026,z,.014,.052,length-.023,.006,1);
  }
  return yt.map(v=>v+.0205);
 }
 function strap(parent,n,pts){
  const span=.049;
  for(let i=1;i<pts.length;i++){
   const [a,d]=[pts[i-1],pts[i]],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],
    len=Math.hypot(vx,vy,vz),perp=(v,o)=>[v[0],v[1],v[2]+o];
   plate(parent,n+' continuous web '+i,web,[perp(a,-span/2),perp(d,-span/2),perp(d,span/2),perp(a,span/2)],1);
   for(const s of [-1,1])cyl(parent,n+' woven seam '+i+' '+s,stripe,perp(a,s*.022),perp(d,s*.022),.0019,5,0);
   if(i===1){
    const buckle=mesh(parent,n+' cam buckle',roundedBox(T,.066,.076,.087,.009),silver,1);
    buckle.position.set(lerp(a[0],d[0],.66),lerp(a[1],d[1],.66),lerp(a[2],d[2],.66));
    buckle.rotation.z=Math.atan2(-vx,vy);buckle.scale.y=Math.min(1,len/.076);
   }
  }
 }
 return {carton,shelf,strap};
}
/** Standalone cargo module, positioned by the same vehicle-frame sockets as the bundled cargo. */
export function createCommercialCargo(T,type='van',{lod=0}={}){
 if(!T?.BufferGeometry||!T?.Group)throw new TypeError('Pass the host Three.js namespace');
 const p=type==='van'?van:type==='utility'?utility:null;
 if(!p||!LODS.has(lod))throw new RangeError('Invalid cargo variant or LOD');
 const b=allocator(T),root=b.group(null,'F30 standalone cargo '+type);
 buildCargoLoad({T,b,root,profile:p});b.batch(root,[...root.children]);b.setLOD(lod);
 let disposed=false;
 return {group:root,sockets:p.sockets,setLOD(value){
  if(disposed||!LODS.has(value))throw new RangeError('Invalid cargo LOD');
  b.setLOD(value);
 },dispose(){
  if(disposed)return;disposed=true;root.removeFromParent();root.clear();b.dispose();
 }};
}
function buildCargoLoad({T,b,root,profile:p}){
 const cargo=b.group(root,'Removable shelving, parcels and tie-down assemblies'),{carton,shelf,strap}=cargoKit(T,b,cargo);
 const h=p.yFloor;
 if(p.van){
  const yt=shelf(cargo,'Reusable left wall two-bay rack',[p.xWall*-.72,h+.184,-1.252],.373,2.376);
  carton(cargo,'Shelf parcel 01',[-.69,yt[0],-1.965],[.301,.349,.513]);
  carton(cargo,'Shelf parcel 02',[-.69,yt[1],-2.126],[.311,.245,.326]);
  carton(cargo,'Shelf parcel 03',[-.68,yt[1],-1.47],[.313,.328,.471]);
  carton(cargo,'Shelf parcel 04',[-.68,yt[2],-.710],[.288,.255,.352]);
 }
 const z=p.sockets.tieDownRL[2],yt=h+(p.van?.480:.420),hw=p.van?.309:.356;
 carton(cargo,'Lashing freight carton',[.145,h,z],[2*hw,yt-h,.356]);
 const left=.145-hw,right=.145+hw;
 strap(cargo,'Taut yellow load restraint',[p.sockets.tieDownRL,[left-.003,yt+.014,z],[right+.003,yt+.014,z],p.sockets.tieDownRR]);
}
function buildWheels({T,b,m,root,profile:p,sockets,wheels}){
 const {group,mesh,box}=b,{black,iron,chrome}=m;
 const rr=p.tireDiameter/2,w=p.tireWidth;
 for(const [id,[x,y,z]] of Object.entries(sockets))if(id.startsWith('wheel')){
  const s=Math.sign(x),yaw=group(root,id+' wheel center',x,y,z),spin=group(yaw,id+' spindle'),
   profiles=Array.from({length:3},(_,i)=>group(spin,id+' active tire LOD '+i));
  for(const [i,segments] of [36,25,13].entries()){
   const l=Math.sign(x),curv=[[w*.51,rr*.56],[w*.49,rr*.86],[w*.36,rr*.965],[w*.20,rr],
    [-w*.20,rr],[-w*.36,rr*.965],[-w*.49,rr*.86],[-w*.51,rr*.56]];
   const tire=mesh(profiles[i],'Continuous '+id+' tire sidewall',
     new T.LatheGeometry(curv.map(([y,r])=>new T.Vector2(r,y)),segments),black);
   tire.rotation.z=PI/2;
   const rim=mesh(profiles[i],'Stamped '+id+' steel wheel',new T.CylinderGeometry(rr*.566,rr*.566,w*.85,segments),iron);
   rim.rotation.z=PI/2;
   const hub=mesh(profiles[i],'Raised '+id+' wheel hub',new T.CylinderGeometry(rr*.29,rr*.33,.040,segments),chrome);
   hub.rotation.z=-l*PI/2;hub.position.x=s*(w*.39+.021);
   if(i<2){
    const ring=mesh(profiles[i],'Wheel flange lip '+id,new T.TorusGeometry(rr*.527,.010,6,segments),chrome);
    ring.rotation.y=PI/2;ring.position.x=s*w*.432;
    for(let j=0;j<10;j++){
     const a=j*2*PI/10,d=rr*.437;
     const o=mesh(profiles[i],'Dark stamped wheel vent '+id,new T.CircleGeometry(rr*.070,8),black);
     o.rotation.y=s*PI/2;o.position.set(s*(w*.426),d*cos(a),d*sin(a));
    }
   }
   if(i===0)for(let j=0;j<36;j++)for(const z of [-1,1]){
    const a=2*PI*j/36,shape=box(profiles[i],'Cast tread block '+id,black,z*w*.234,(rr-.004)*cos(a),(rr-.004)*sin(a),w*.40,.008,.035);
    shape.rotation.x=a;shape.rotateY(z*.18);
   }
  }
  wheels.push({yaw,spin,front:z>0,profiles});
 }
}
function createCommercial(T,profile,options){
 if(!T?.BufferGeometry||!T?.Group||!T?.MeshStandardMaterial)throw new TypeError('Pass the host Three.js namespace');
 const {metadata,actuators,sockets,colliders}=profile, cfg={lod:0,condition:'clean',color:profile.color,cargo:true,...options};
 if(!LODS.has(cfg.lod)||!CONDITIONS.has(cfg.condition)||typeof cfg.cargo!=='boolean')throw new RangeError('Invalid commercial asset configuration');
 const b=allocator(T),root=b.group(null,metadata.id),pivots={},motions={},wheels=[],wipers=[];
 root.userData.assetId=metadata.id;
 function pivot(n,x,y,z,apply){
  const p=b.group(root,n,x,y,z);p.userData.actuator=n;pivots[n]=p;motions[n]=v=>apply(p,v);
  return b.group(p,n+' physical panel',-x,-y,-z);
 }
 const make=(n,c,r,m,extras)=>b.material(n,c,r,m,extras);
 const paint=make('Commercial baked enamel',cfg.color,.48,.21),original=paint.color.clone();
 const m={paint,polymer:make('Charcoal grained exterior trim',0x313737,.87),
  black:make('Black seals and treads',0x191d1d,.95),iron:make('Undercoated steel structure',0x464c4c,.72,.34),
  chrome:make('Satin pressed alloy',0xadafa6,.44,.65),cloth:make('Graphite woven upholstery',0x424640,.94),
  glass:make('Clear cyan tinted safety glazing',0xa8c8c9,.19,.07,{transparent:true,opacity:.31,depthWrite:false}),
  lens:make('Pale headlamp polycarbonate',0xaebebe,.31,.32,{emissive:0xffefbd,emissiveIntensity:.07}),
  rear:make('Red lens and brake diffuser',0x9b1e27,.29,.1,{emissive:0xff331c,emissiveIntensity:.09}),
  signals:[-1,1].map(()=>make('Amber indicator lens',0xc77b27,.39,.12,{emissive:0xff941c,emissiveIntensity:.07})),
  grit:make('Road dust overlay',0x8f7452,.94,0,{transparent:true,opacity:.13,depthWrite:false})};
 const grit=b.group(root,'Road dust and lower edge wear',0,0,0,1);
 const ctx={T,b,m,root,pivot,wheels,wipers,grit,sockets,cargo:cfg.cargo,profile};
 buildCommercialGeometry(ctx);
 b.batch(root,[
  ...root.children.filter(o=>o.name!=='Road dust and lower edge wear'),
  ...wipers,...wheels.flatMap(w=>w.profiles)
 ]);
 const target=Object.fromEntries(actuators.map(k=>[k,0])),pose={...target};
 let lights={headlights:false,brake:false,indicator:'off'},steering=0,speed=0,wiping=false,roll=0,blink=0,wipe=0,lod=0,condition='clean',disposed=false;
 function live(){if(disposed)throw Error('Commercial asset was disposed');}
 function setActuator(id,v){
  live();if(!Object.hasOwn(target,id)||!Number.isFinite(v)||v<0||v>1)throw new RangeError('Invalid commercial actuator');
  target[id]=v;return v;
 }
 function setWheelSpeed(v){live();if(!Number.isFinite(v)||Math.abs(v)>150)throw new RangeError('Invalid visual wheel speed');speed=v;}
 function setSteering(v){
  live();if(!Number.isFinite(v)||Math.abs(v)>1)throw new RangeError('Invalid steering');
  steering=v;for(const w of wheels)if(w.front)w.yaw.rotation.y=v*.54;
 }
 function setWipers(v){live();if(typeof v!=='boolean')throw new TypeError('Wiper state must be boolean');wiping=v;if(!v){wipe=0;for(const w of wipers)w.rotation.z=0;}}
 function lightVisual(){
  m.lens.emissiveIntensity=lights.headlights?1.55:.07;
  m.rear.emissiveIntensity=lights.brake?1.8:.09;
  for(const [i,name] of ['left','right'].entries())m.signals[i].emissiveIntensity=(lights.indicator===name||lights.indicator==='hazard')&&blink<.52?1.6:.07;
 }
 function setLights(change={}){
  live();const n={...lights,...change};
  if(typeof n.headlights!=='boolean'||typeof n.brake!=='boolean'||!SIGNALS.has(n.indicator))throw new RangeError('Invalid light state');
  if(n.indicator!==lights.indicator)blink=0; lights={headlights:n.headlights,brake:n.brake,indicator:n.indicator};lightVisual();
 }
 function showGrit(){grit.visible=lod<2&&condition!=='clean';}
 function setCondition(v){
  live();if(!CONDITIONS.has(v))throw new RangeError('Invalid commercial condition');
  condition=v;paint.color.copy(original);
  if(v!=='clean')paint.color.lerp(new T.Color(v==='worn'?0xb9ab8a:0x9c876c),v==='worn'?.13:.34);
  paint.roughness=v==='clean'?.48:v==='worn'?.61:.78;
  m.grit.opacity=v==='abandoned'?.31:.14;showGrit();
 }
 function setLOD(v){live();if(!LODS.has(v))throw new RangeError('Invalid commercial LOD');lod=v;b.setLOD(v);for(const w of wheels)w.profiles.forEach((p,i)=>p.visible=i===v);showGrit();}
 function applyPose(){for(const k of actuators)motions[k](pose[k]);}
 function update(dt){
  live();if(!Number.isFinite(dt)||dt<0)throw new RangeError('Invalid time step');
  dt=Math.min(.1,dt);for(const k of actuators){const d=target[k]-pose[k];pose[k]+=Math.sign(d)*Math.min(Math.abs(d),(k==='slide'?1.4:2)*dt);}applyPose();
  roll=(roll+speed*dt/(metadata.dimensions.tireDiameter/2))%(PI*2);for(const w of wheels)w.spin.rotation.x=roll;
  if(wiping){wipe=(wipe+4*dt)%(PI*2);for(const [i,w] of wipers.entries())w.rotation.z=(1-cos(wipe))*(i?.61:.63);}
  blink=(blink+dt)%1.04;lightVisual();
 }
 function serialize(){live();return {version:1,assetId:metadata.id,lod,condition,cargo:cfg.cargo,steering,speed,wipers:wiping,lights:{...lights},actuators:{...target}};}
 function restore(s){
  live();if(s?.version!==1||s.assetId!==metadata.id||!LODS.has(s.lod)||!CONDITIONS.has(s.condition)||s.cargo!==cfg.cargo||
   !Number.isFinite(s.steering)||Math.abs(s.steering)>1||!Number.isFinite(s.speed)||Math.abs(s.speed)>150||
   typeof s.wipers!=='boolean'||typeof s.lights?.headlights!=='boolean'||typeof s.lights.brake!=='boolean'||!SIGNALS.has(s.lights.indicator)||
   !actuators.every(k=>Number.isFinite(s.actuators?.[k])&&s.actuators[k]>=0&&s.actuators[k]<=1))throw new RangeError('Invalid commercial save');
  setLOD(s.lod);setCondition(s.condition);setSteering(s.steering);setWheelSpeed(s.speed);setLights(s.lights);setWipers(s.wipers);
  for(const k of actuators)pose[k]=target[k]=s.actuators[k];applyPose();
 }
 function getArticulatedBounds(){
  live();root.updateWorldMatrix(true,true);
  return actuators.map(id=>{const b=new T.Box3().setFromObject(pivots[id],true);return {id,min:b.min.toArray(),max:b.max.toArray(),space:'world'};});
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();root.clear();b.dispose();}
 setCondition(cfg.condition);setLOD(cfg.lod);applyPose();lightVisual();
 return {group:root,root,metadata,sockets,colliders,actuators,setActuator,setWheelSpeed,setSteering,setWipers,setLights,setCondition,setLOD,update,serialize,restore,getArticulatedBounds,dispose};
}
