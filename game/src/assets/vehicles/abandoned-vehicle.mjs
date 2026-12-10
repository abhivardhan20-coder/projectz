import {createSUV} from './suv.mjs';
import {lerp,mix3,roundedBox,surface} from './sedan-geometry.mjs';

const choices=Object.freeze({
 weather:['clean','aged','overgrown'],glazing:['intact','cracked','broken'],
 tireFL:['normal','flat','missing'],tireRL:['normal','flat','missing'],
 fender:['intact','dented'],bumper:['attached','detached'],driverDoor:['closed','ajar']
});
const intact={weather:'clean',glazing:'intact',tireFL:'normal',tireRL:'normal',fender:'intact',bumper:'attached',driverDoor:'closed'};
export const VEHICLE_CONDITION_PRESETS=Object.freeze({
 intact:Object.freeze(intact),
 aged:Object.freeze({...intact,weather:'aged'}),
 damaged:Object.freeze({weather:'overgrown',glazing:'broken',tireFL:'flat',tireRL:'missing',fender:'dented',bumper:'detached',driverDoor:'ajar'})
});
const {PI,sin,cos}=Math,TAU=2*PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(i,j,t)=>[lerp(i[0],j[0],t),lerp(i[1],j[1],t)];
function random(n){n=Math.imul((n>>>0)^0x34752fa9,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;}
function validated(record){
 if(!record||Object.keys(record).length!==Object.keys(choices).length||!Object.entries(choices).every(([k,vals])=>vals.includes(record[k])))throw new RangeError('Invalid vehicle condition record');
 return Object.fromEntries(Object.keys(choices).map(k=>[k,record[k]]));
}
function geometry(T,points,idx){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(idx);
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}

function paintWeather(paint){
 const u={value:0},before=paint.onBeforeCompile,key=paint.customProgramCacheKey;
 paint.onBeforeCompile=(shader,renderer)=>{
  before.call(paint,shader,renderer);shader.uniforms.f31Wear=u;
  shader.vertexShader='varying vec3 f31Local;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n f31Local=position;');
  shader.fragmentShader=`varying vec3 f31Local;uniform float f31Wear;
   float wHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float wNoise(vec3 p){
    vec3 b=floor(p), t=fract(p);t=t*t*(3.0-2.0*t);
    return mix(mix(mix(wHash(b),wHash(b+vec3(1,0,0)),t.x),
                   mix(wHash(b+vec3(0,1,0)),wHash(b+vec3(1,1,0)),t.x),t.y),
               mix(mix(wHash(b+vec3(0,0,1)),wHash(b+vec3(1,0,1)),t.x),
                   mix(wHash(b+vec3(0,1,1)),wHash(b+vec3(1,1,1)),t.x),t.y),t.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=f31Local;float coarse=wNoise(p*vec3(9.0,14.0,7.0)), grain=wNoise(176.0*p);
   float dust=smoothstep(0.19,0.69,wNoise(p*vec3(5.0,27.0,7.0))*.81+grain*.19);
   float low=(1.0-smoothstep(.48,1.08,p.y));float streak=wNoise(p*vec3(44.0,4.7,26.0));
   float pile=f31Wear*low*smoothstep(.25,.66,coarse+streak*.15);
   vec3 rust=mix(vec3(.075,.029,.013),vec3(.32,.129,.045),grain);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.279,.189),dust*.32*f31Wear);
   diffuseColor.rgb=mix(diffuseColor.rgb,rust,clamp(pile*.78+f31Wear*.32*smoothstep(.78,.94,coarse+grain*.12),0.0,.82));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.053),max(0.0,f31Wear-.58)*low*smoothstep(.38,.70,coarse));
  `);
 };
 paint.customProgramCacheKey=()=>key.call(paint)+'|pz-f31-native-wear-01';
 paint.needsUpdate=true;
 return {u,restore(){paint.onBeforeCompile=before;paint.customProgramCacheKey=key;paint.needsUpdate=true;}};
}

/** Adapter-based visual tooling. The caller owns the donor; the kit owns its overlays. */
export function createVehicleConditionKit(T,donor){
 const parts=donor?.conditionParts;
 if(!T?.BufferGeometry||!parts?.windshield?.isMesh||!parts?.fender?.isMesh||parts.bumper?.length<3||
  !parts.wheels?.FL?.spin||!parts.wheels?.RL?.spin||!parts.paint||!donor.actuators?.includes('doorFL'))throw new TypeError('An independently addressable vehicle condition adapter is required');
 const groups=[],gs=new Set(),ms=new Set();
 const materials=w=>{const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.81,...w});ms.add(m);return m;};
 const add=(p,n,g,m,own=true)=>{const o=new T.Mesh(g,m);o.name=n;p.add(o);if(own)gs.add(g);return o;};
 const group=(p,n)=>{const o=new T.Group();o.name=n;p.add(o);groups.push(o);return o;};
 const initial=donor.serialize(),root=donor.group,fx=group(root,'F31 exterior visual condition'),paint=parts.paint;
 const wear=paintWeather(paint);
 const agedMetal=materials({name:'Bare steel exposed in crease',color:0x625a51,metalness:.45});
 const block=materials({name:'Chipped salvage block',color:0x66655c,roughness:.99,flatShading:true});
 const frameMetal=materials({name:'Weathered bumper reinforcement',color:0x363b37,metalness:.29,roughness:.86});
 const oldRubber=materials({name:'Flattened worn road rubber',color:0x292822,roughness:.98});
 const fracture=new T.LineBasicMaterial({name:'Branching glass fracture lines',color:0xdce2db,transparent:true,opacity:.66,depthWrite:false});ms.add(fracture);
 const remnants=parts.windshield.material.clone();remnants.name='Laminated glass remnants';ms.add(remnants);
 const glassFX=group(parts.windshield.parent,'Separate windshield damage inserts');
 // Decode the explicit adapter corners. Do not infer a plane from a world bounding box.
 const grid=parts.windshield.geometry.userData.grid,w=grid.cols,h=grid.rows,position=parts.windshield.geometry.attributes.position;
 const corners=[0,w,(w+1)*(h+1)-1,(w+1)*h].map(i=>[position.getX(i),position.getY(i),position.getZ(i)]);
 const point=(u,v,d=0)=>mix3(mix3(corners[0],corners[1],u),mix3(corners[3],corners[2],u),v).map((x,i)=>
  x+(i===1?.003*sin(PI*u):i===2?.015*sin(PI*u)*sin(PI*v)+d:0));
 const centre=[.262,.546],holes=[],outer=[],pts=[],idx=[];
 const angle=(x,y)=>((Math.atan2(y-centre[1],x-centre[0])+TAU)%TAU);
 const angles=[...Array.from({length:32},(_,i)=>i*TAU/32),...[ [0,0],[1,0],[1,1],[0,1] ].map(p=>angle(...p))].sort((a,b)=>a-b);
 for(const [i,a] of angles.entries()){
  const [x,y]=[cos(a),sin(a)],border=Math.min(Math.abs(x)<1e-10?Infinity:x>0?(1-centre[0])/x:centre[0]/-x,Math.abs(y)<1e-10?Infinity:y>0?(1-centre[1])/y:centre[1]/-y);
  const f=.80+random(i+11)*.26;
  holes.push([centre[0]+.176*x*f,centre[1]+.281*y*f]);outer.push([clamp(centre[0]+border*x),clamp(centre[1]+border*y)]);
 }
 for(let i=0;i<holes.length;i++){
  pts.push(point(...holes[i],.0008),point(...outer[i],.0008));
  const a=2*i,b=(a+2)%(2*holes.length);idx.push(a,a+1,b+1,a,b+1,b);
 }
 const broken=add(glassFX,'Windshield with open aperture',geometry(T,pts,idx),remnants);
 function cracks(isBroken){
  const segs=[],line=(a,b)=>segs.push(...point(...a,.007),...point(...b,.007));
  for(let i=0;i<holes.length;i++){
   const j=(i+1)%holes.length;
   if(isBroken)line(holes[i],holes[j]);
   if(i%2===1&&random(i+321)<.62)continue;
   const wander=(a,k)=>[clamp(a[0]+(random(k)-.5)*.035),clamp(a[1]+(random(k+14)-.5)*.050)];
   const start=isBroken?holes[i]:mix(centre,holes[i],.09+random(i+30)*.21);
   const a=wander(mix(holes[i],outer[i],.18+random(i+53)*.26),i+277),b=wander(mix(holes[i],outer[i],.50+random(i+71)*.31),i+177);
   const end=mix(holes[i],outer[i],.67+random(i+18)*.31);
   line(start,a);line(a,b);line(b,end);
   if(i%3===0)line(a,mix(holes[j],outer[j],.52+random(i+47)*.28));
   if(i%4===0)line(mix(centre,holes[i],isBroken?1:.60),mix(centre,holes[j],isBroken?1.10:.63));
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(segs,3));gs.add(g);
  const l=new T.LineSegments(g,fracture);l.name=isBroken?'Fractured laminate border and spider lines':'Branching cracks on intact pane';glassFX.add(l);l.renderOrder=4;return l;
 }
 const crackedLines=cracks(false),brokenLines=cracks(true);
 const wing=parts.fender,distorted=wing.geometry.clone(),ap=distorted.attributes.position;
 for(let j=0;j<ap.count;j++){
  const y=ap.getY(j),z=ap.getZ(j),u=(z-.969)/1.113;
  const ripple=sin(PI*clamp(u))**1.7*Math.exp(-(((y-.909)/.072)**2))*
   (.097+.044*sin((z-1.21)*11)+.031*sin((z-1.63)*23));
  const welt=.026*Math.exp(-(((y-(.831+.12*(z-1.47)))/.035)**2))*sin(PI*clamp(u));
  ap.setXYZ(j,ap.getX(j)+ripple-welt,y-.027*Math.exp(-(((z-1.5)/.32)**2))*sin(PI*clamp(u)),z);
 }
 ap.needsUpdate=true;distorted.computeVertexNormals();distorted.computeBoundingSphere();
 const bent=add(wing.parent,'Separate folded front left fender geometry',distorted,paint);
 const gx=wing.geometry.userData.grid.cols,gy=wing.geometry.userData.grid.rows;
 const pverts=(i,j)=>{const id=j*(gx+1)+i;return [ap.getX(id)-.003,ap.getY(id),ap.getZ(id)];};
 const scratches=[],tris=[];
 for(const [i,row] of [[5,4],[8,4],[13,5],[17,4],[20,3]])for(let j=0;j<2;j++){
  const a=pverts(i+j,row),b=pverts(i+j+1,row),q=pverts(i+j+1,row+1),c=scratches.length;
  scratches.push(a,b,mix3(q,b,.86));tris.push(c,c+1,c+2);
 }
 const scuff=add(wing.parent,'Exposed metal flecks on crease',geometry(T,scratches,tris),agedMetal);
 const debris=group(fx,'Detached lower fascia and fog-lamp molding');
 debris.position.set(-.21,.232,2.87);debris.rotation.set(-.31,-.27,.055);
 for(const o of parts.bumper){
  if(!o.isMesh)continue;
  const c=add(debris,'Released '+o.name,o.geometry,o.material,false);
  c.position.copy(o.position).sub(new T.Vector3(0,.49,2.27));c.rotation.copy(o.rotation);c.scale.copy(o.scale);c.userData.maxLOD=o.userData.maxLOD;
 }
 add(debris,'Torn plastic lower bumper return',surface(T,24,6,(u,v)=>{
  const q=u*2-1,y=lerp(-.083,.035+.062*Math.abs(q)**4,v);
  return [q*.794,y,.071-.165*Math.abs(q)**4-.044*v];
 }),frameMetal);
 const beam=add(fx,'Revealed front bumper reinforcement',roundedBox(T,1.17,.094,.074,.017),frameMetal);
 beam.position.set(0,.458,2.261);
 const wheelFx={};
 for(const id of ['FL','RL']){
  const donorWheel=parts.wheels[id],w=group(donorWheel.pivot,'F31 '+id+' static tire and exposed hardware'),radius=donorWheel.radius;
  // Flattened casing stops rolling. The inside aperture is retained for the stock wheel face.
  const flatTire=add(w,'Collapsed tire carcass '+id,surface(T,44,9,(u,v)=>{
   const a=u*TAU,profile=[[.240,-.110],[.280,-.119],[.323,-.120],[.365,-.068],[.365,.068],[.323,.119],[.280,.119],[.240,.108]];
   const pos=v*(profile.length-1),lo=Math.min(profile.length-2,Math.floor(pos)),t=pos-lo,r=lerp(profile[lo][0],profile[lo+1][0],t),yy=r*cos(a);
   const y=Math.max(-radius+.063,yy),z=r*sin(a)*(1+.12*clamp((-yy-.20)/.125));
   return [lerp(profile[lo][1],profile[lo+1][1],t)*(1+.31*clamp((-yy-.19)/.16)),y,z];
  }),oldRubber);
  const outerFace=donorWheel.face;
  // Reuse only the stock rim and hub; the stock tire meshes never render in a flat state.
  const rim=group(w,'Original alloy rim held within flat casing');
  rim.rotation.copy(outerFace.rotation);
  for(const child of outerFace.children){
   if(!child.isMesh||child.material.name!=='Brushed wheel alloy')continue;
   const o=add(rim,'Stock alloy insert for '+id,child.geometry,child.material,false);
   o.position.copy(child.position);o.rotation.copy(child.rotation);o.scale.copy(child.scale);o.userData.maxLOD=child.userData.maxLOD;
  }
  w.position.y=0;
  const hardware=group(donorWheel.pivot,'Exposed weathered hub face '+id);
  const disc=add(hardware,'Oxidized exposed hub mounting disc '+id,new T.CylinderGeometry(.082,.081,.023,22),agedMetal);
  disc.rotation.z=PI/2;disc.position.x=-.043;
  const boltGeo=new T.CylinderGeometry(.010,.011,.037,6);
  for(let i=0;i<5;i++){
   const b=add(hardware,'Bare lug '+id+' '+i,boltGeo,agedMetal),a=i*TAU/5;
   b.rotation.z=PI/2;b.position.set(-.069,.052*cos(a),.052*sin(a));
  }
  const support=add(fx,'Loose chock beneath '+id,roundedBox(T,.317,.226,.335,.023),block);
  support.position.set(donorWheel.pivot.position.x+.143,.112,donorWheel.pivot.position.z-.033);support.rotation.y=-.09;
  wheelFx[id]={w,flatTire,rim,hardware,support,stock:donorWheel};
 }
 const overgrowth=group(fx,'Low roadside plant growth around parked vehicle');
 const green=materials({name:'Olive roadside grass and creeping leaves',color:0x526033,roughness:1,vertexColors:true});
 const plantPts=[],plantIdx=[],rgb=[];
 const cpT=new T.Color();
 const tri=(p,c)=>{
  const i=plantPts.length;plantPts.push(...p);plantIdx.push(i,i+1,i+2);
  cpT.set(c);for(const shade of [.59,.79,1.18])rgb.push(cpT.r*shade,cpT.g*shade,cpT.b*shade);
 };
 for(let i=0;i<202;i++){
  const clump=Math.floor(i/9),r=clump<16?-1:1;
  const z=-2.4+4.8*random(clump+250)+(random(i+315)-.5)*.31,
   x=r*(.994+.51*random(clump+470)+(random(i+597)-.5)*.18),
   v=.048+.19*random(i+102),a=(random(i+336)-.5)*.26,w=.005+.006*random(i+295);
  const L=[x-w,0,z],R=[x+w,0,z+.005],M=[x+a*.42,v*.77,z+.026],tip=[x+a,v,z+(random(i+93)-.5)*.22];
  tri([L,R,M],i%3?0xa4a26b:0x829560);tri([mix3(M,L,.27),M,tip],i%3?0x9c9f66:0x829560);
 }
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const z=-1.25+i*.58,rootX=side*(.95+random(i+762)*.16);
  for(let j=0;j<6;j++){
   const y=j*.069,x=lerp(rootX,side*.929,j/5),a=z+.045*sin(j*1.3+i),sideB=j%2?1:-1,
   mid=[x+side*.024,y+.044,a+sideB*.052],tip=[x+side*.020,y+.052,a+sideB*.112];
   tri([[x,y,a],[mid[0]+side*.016,mid[1]+.009,mid[2]],tip],i%3?0x87934f:0xa4ab69);
   tri([[x,y,a],[mid[0]-side*.014,mid[1]-.011,mid[2]+.009],tip],i%3?0x748249:0x8b9660);
   tri([[x,y,a-.005],[x,y,a+.005],[lerp(rootX,side*.929,(j+1)/5),y+.072,z+.045*sin((j+1)*1.3+i)]],0x687246);
  }
 }
 const plants=geometry(T,plantPts,plantIdx);plants.setAttribute('color',new T.Float32BufferAttribute(rgb,3));add(overgrowth,'Grass blades and creeping rocker leaves',plants,green);
 let state={...intact},lod=initial.lod,disposed=false;
 const guard=()=>{if(disposed)throw Error('Vehicle condition kit disposed');};
 const lodVisible=o=>lod<=(o.userData.maxLOD??2);
 function apply(){
  wear.u.value=state.weather==='overgrown'?1:state.weather==='aged'?.67:0;
  remnants.opacity=state.weather==='overgrown'?.47:.34;
  parts.windshield.visible=state.glazing!=='broken'&&lodVisible(parts.windshield);
  crackedLines.visible=state.glazing==='cracked'&&lod<2;
  broken.visible=state.glazing==='broken';brokenLines.visible=state.glazing==='broken'&&lod<2;
  wing.visible=state.fender==='intact'&&lodVisible(wing);bent.visible=!wing.visible;scuff.visible=bent.visible&&lod<2;
  for(const o of parts.bumper)o.visible=state.bumper==='attached'&&lodVisible(o);
  debris.visible=beam.visible=state.bumper==='detached';debris.children.forEach(o=>o.visible=lodVisible(o));
  for(const [id,q] of Object.entries(wheelFx)){
   const how=state['tire'+id];q.stock.spin.visible=how==='normal';q.w.visible=how==='flat';
   q.stock.pivot.position.y=how==='flat'?q.stock.radius-.063:q.stock.radius;
   q.w.position.y=0;q.hardware.visible=q.support.visible=how==='missing';
   for(const o of q.rim.children)o.visible=lodVisible(o);
  }
  overgrowth.visible=state.weather==='overgrown'&&lod<2;
 }
 function setCondition(s){
  guard();const next=validated(s);
  donor.setCondition(next.weather==='clean'?'clean':next.weather==='aged'?'worn':'abandoned');
  donor.setActuator('doorFL',next.driverDoor==='ajar'?.58:0);state=next;apply();
 }
 function setLOD(v){guard();donor.setLOD(v);lod=v;apply();}
 function serialize(){guard();return {assetId:donor.metadata.id,family:'F31',version:1,lod,condition:{...state}};}
 function restore(record){
  guard();if(record?.assetId!==donor.metadata.id||record.family!=='F31'||record.version!==1||![0,1,2].includes(record.lod))throw new RangeError('Invalid condition save');
  const next=validated(record.condition);setLOD(record.lod);setCondition(next);
 }
 function inspect(){guard();return {nativeGlass:parts.windshield.visible,glassRemnant:broken.visible,cracks:crackedLines.visible||brokenLines.visible,
  foldedWing:bent.visible,bumperDebris:debris.visible,plants:overgrowth.visible,wheels:Object.fromEntries(Object.entries(wheelFx).map(([id,w])=>[id,{normal:w.stock.spin.visible,flat:w.w.visible,hub:w.hardware.visible,y:w.stock.pivot.position.y}])),
  driverYaw:root.getObjectByName('doorFL')?.rotation.y??null};}
 function dispose(){
  if(disposed)return;
  wear.restore();
  for(const q of Object.values(wheelFx))q.stock.pivot.position.y=q.stock.radius;
  bent.removeFromParent();scuff.removeFromParent();for(const g of groups)g.removeFromParent();
  donor.restore(initial);disposed=true;
  for(const g of gs)g.dispose();for(const m of ms)m.dispose();
 }
 apply();
 return {group:root,setCondition,setLOD,serialize,restore,inspect,update:dt=>{guard();donor.update(dt);},dispose};
}

export function createAbandonedSUV(T,options={}){
 const donor=createSUV(T,{lod:options.lod??0,conditionParts:true});
 let kit;try{kit=createVehicleConditionKit(T,donor);kit.setCondition(options.condition??VEHICLE_CONDITION_PRESETS.intact);}
 catch(e){kit?.dispose();donor.dispose();throw e;}
 return {...kit,metadata:donor.metadata,sockets:donor.sockets,dispose(){kit.dispose();donor.dispose();}};
}
