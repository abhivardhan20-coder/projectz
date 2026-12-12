import * as T from '../vendor/three.mjs';
// Civilian fittings are generated on the resident clothing skeleton, in
// metres. Keep the original bone hierarchy, garment masks and bind matrices.
const gauss=(v,r)=>Math.exp(-((v/r)**2));
const tau=2*Math.PI;
function skinWriter(part,bone,rgb){
 const put=(x,y,z,v=1,red=0)=>{
  const i=part.position.length/3;
  part.position.push(x,y,z);part.uv.push(x,y);
  part.color.push(rgb[0]*v+red,rgb[1]*v,rgb[2]*v);
  part.skinIndex.push(bone,0,0,0);part.skinWeight.push(1,0,0,0);return i;
 };
 function loft(rows,n,shape){
  for(const [r,row] of rows.entries())for(let j=0;j<n;j++){
   const k=put(...shape(row,tau*j/n,r)),next=j===n-1?k+1-n:k+1;
   if(r)part.index.push(k-n,next-n,k,k,next-n,next);
  }
 }
 return {put,loft};
}
// Cross-sections follow the jaw hinge, zygoma, orbital rim and cranium.
// Width, front and rear depth vary independently. Share the SAME surface
// equation with the lids, lips and brows so profile views show no air gap.
const head=[
 [-48,15,56,16],[-40,33,68,23],[-32,44,77,33],[-24,51,82,42],
 [-12,59,85,58],[-3,63,85,69],[5,65,86,74],[13,67,86,79],
 [20,69,84,84],[27,71,84,89],[33,73,84,91],[40,76,84,94],
 [47,77,85,95],[54,77,86,97],[59,77,86,98],[65,78,86,99],
 [73,79,87,100],[80,80,87,101],[92,80,86,103],[108,78,82,102],
 [123,73,76,96],[138,62,64,87],[151,47,49,71],[161,27,25,51],[165,2,-6,15]
];
function profile(x,y,front,side,variant=0){
 const d=Math.abs(x),eye=gauss(d-32,17);
 const nose=gauss(x,9.5)*(14.3*gauss(y-42,25)+12*gauss(y-33,8));
 const ala=6.8*gauss(d-10,5)*gauss(y-30,5);
 const cheek=4.6*gauss(d-43,17)*gauss(y-40,13);
 const brow=eye*(5.1*gauss(y-74,7)-5.4*gauss(y-59,8));
 const muzzle=gauss(x,27)*(2.8*gauss(y-8,11)+3*gauss(y+21,9)-1.5*gauss(y+6,4));
 // Give the survivor a broad cheek plane tapering into the lower jaw,
 // with a shallower lower orbit and a soft hollow beside the mouth.
 const plane=!variant?(4.0*gauss(d-49,25)*gauss(y-37,23)
  -2.9*gauss(d-46,17)*gauss(y-4,19)
  +1.8*gauss(d-29,18)*gauss(y-49,10)):
  5.4*gauss(d-43,14)*gauss(y-41,14)
  -5.8*gauss(d-44,14)*gauss(y-13,19)*(1+.21*Math.sign(x)*Math.sin(variant))
  -2.3*eye*gauss(y-57,9);
 return front*side+(nose+ala+cheek+brow+muzzle+plane)*Math.min(1,side*2);
}
function surface(x,y,variant){
 const i=Math.max(1,head.findIndex(row=>row[0]>=y)),a=head[i-1],b=head[i],t=(y-a[0])/(b[0]-a[0]);
 return profile(x,y,a[2]+(b[2]-a[2])*t,Math.sqrt(Math.max(0,1-(x/(a[1]+(b[1]-a[1])*t))**2)),variant);
}
function sculptHead(part,rgb,variant){
 const {loft}=skinWriter(part,4,rgb);
 loft(head,variant?32:48,([y,w,f,b],a)=>{
  // Put more samples through the centre of the face.
  const theta=a-.38*Math.sin(a),side=Math.cos(theta),x=w*Math.sin(theta);
  const z=side>0?profile(x,y,f,side,variant):side*b;
  const eye=side>0?gauss(Math.abs(x)-32,18)*gauss(y-58,11):0;
  const beard=side>0?gauss(y+14,19)*Math.min(1,Math.abs(x*.044)+.41):0;
  const freckles=Math.sin(x*7.1+y)*Math.sin(y*3.71-x*.81);
  const orbit=gauss(y-51,4)*gauss(Math.abs(x)-31,16);
  const cheekWarm=variant||side<0?0:gauss(Math.abs(x)-47,21)*gauss(y-36,18);
  const stain=variant?Math.sin(x*.158+variant*2+y*.11)*Math.cos(y*.192-x*.063+variant):0;
  const uneven=variant&&side>0?gauss(x-(variant%2?36:-39),22)*gauss(y-33,29):0;
  const tint=1-(variant?.29:.24)*eye-(variant?.24:.09)*orbit-(variant?.25:.12)*beard+(variant?.070:.043)*freckles+.15*stain-.14*uneven;
  return [x*.001,1.585+y*.001,z*.001,tint,.015*gauss(y-42,22)+.019*cheekWarm+.027*uneven];
 });
 for(const s of [-1,1]){
  loft([[13,3,3],[17,7,7],[28,9,12],[42,10,14],[58,9,13],[67,6,8],[69,1,2]],12,([y,w,d],a)=>
   [s*(.075+y*.00013)+.001*w*Math.sin(a),1.585+y*.001,-.003+.001*d*Math.cos(a)-y*.00010,.93,.023]);
 }
}
function hand(part,rgb,s,survivor){
 const {loft}=skinWriter(part,s<0?7:10,rgb);
 const section=([y,x,z,w,d,t=1],a)=>[s*x*.001+w*.001*Math.sin(a),y*.001,z*.001+d*.001*Math.cos(a),t];
 const palm=(row,a)=>{
  const v=section(row,a);

  const [y]=row,depth=v[2]*1000,outer=Math.max(0,s*Math.sin(a));
  // Dorsal metacarpal planes separate at the knuckles and taper at
  // the wrist. Keep the inside padded and don't move the cuff join.
  const ridges=[45,26,7,-10].reduce((m,k)=>m+gauss(depth-k,4.4),0);
  v[0]+=s*.001*outer*(2.32*ridges*gauss(y-889,18)-2.15*gauss(y-907,25));
  v[3]*=1+.085*outer*ridges*gauss(y-885,17)-.05*gauss(y-870,9);
  return v;
 };
 // Palm faces the thigh. Carpal arch, thumb pad and metacarpals.
 loft([[866,269,21,6,18],[872,270,19,12,31],[884,271,17,16,36],
  [897,270,16,18,36],[917,269,13,20,32],[940,267,12,21,25],
  [952,267,11,25,25],[962,267,10,27,26]],16,palm);
 for(let j=0;j<4;j++){
  const base=881+(j===3?6:0),len=[69,74,67,54][j],spread=28-j*18,r=8.1-j*.43;
  const rings=[[1,.18],[.97,.69],[.89,.88],[.74,.84],[.67,.95],[.56,.89],[.43,1],[.36,1.05],[.24,.93],[0,1.17]];
  loft(rings,8,([t,v],a)=>{
   // Flex at the two interphalangeal joints. Tilt the distal
   // cross-section into the curl instead of shearing a vertical tube.
   const bend=(survivor?1:1.22)*(.8+.105*j);
   const curl=bend*(6*t+24*Math.max(0,t-.38)+19*Math.max(0,t-.68));
   const drift=(1.5-j)*1.68*t*t;
   const taper=1-.096*t;
   const row=[base-len*t+curl*.26,271-curl,17+spread*(1+.07*t)+drift,r*v*taper,r*v*1.04*taper];
   const nail=t>=.74&&s*Math.sin(a)>.62;
   const shade=nail?(survivor?1+.25*gauss(t-.868,.13):1.24):1-.14*gauss(t-.43,.07);
   const vtx=section([...row,shade*(1-.11*gauss(t-.68,.034))],a);
   vtx[1]-=.0037*s*Math.sin(a)*bend*T.MathUtils.smoothstep(t,.27,.81);
   return vtx;
  });
 }
 loft([[849,241,48,2,2],[853,242,49,7,6],[861,242,53,8,8],[871,244,55,9,9],[879,245,53,10,9],
  [896,247,45,12,12],[911,254,38,14,13],[924,260,29,12,10],[933,266,21,6,5]],10,section);
}
export function finishBody(skin,variant=0){
 const p=skin.parts.skin,rgb=variant?[.355,.304,.238]:[.48,.255,.152];
 // Replace only fitting-head and hand surfaces, keeping the wrist seam.
 const map=new Map(),result={position:[],color:[],uv:[],skinIndex:[],skinWeight:[],index:[]};
 for(let i=0;i<p.position.length/3;i++){
  const bone=p.skinIndex[i*4],x=p.position[i*3],y=p.position[i*3+1],z=p.position[i*3+2];
  if(bone===4||([7,10].includes(bone)&&y<.95))continue;
  map.set(i,result.position.length/3);
  const s=Math.sign(x),leg=y<.65,shin=gauss(y-.303,.084),knee=gauss(y-.48,.039);
  const nx=leg?x+(x-s*.105)*(.075*shin-.059*gauss(y-.22,.073))-.003*s*shin:x;
  const nz=leg?z+.007*knee*gauss(z-.054,.03)-.008*shin*gauss(z+.054,.04):z;
  result.position.push(nx,y,nz);
  const patch=Math.sin(61*x+11*y)*Math.sin(57*y+7*z);
  const tone=variant?1+.16*patch+.067*Math.sin(27*y+variant):.99+.046*patch;
  for(const c of rgb)result.color.push(c*tone);
  for(const [key,n] of [['uv',2],['skinWeight',4],['skinIndex',4]])result[key].push(...p[key].slice(n*i,n*(i+1)));
 }
 for(let j=0;j<p.index.length;j+=3){
  const tri=p.index.slice(j,j+3);if(tri.every(k=>map.has(k)))result.index.push(...tri.map(k=>map.get(k)));
 }
 sculptHead(result,rgb,variant);for(const side of [-1,1])hand(result,rgb,side,!variant);
 skin.parts.skin=result;skin.triangles=result.index.length/3;
}
// Joint 4 is the clothing rig's head, in metres. One indexed batch for
// the hairline, layered locks, brows, eyes and lips. +Z is the face.
export function civilianFeatures(rig,variant=0){
 const xyz=[],colors=[],ix=[],color=new T.Color();
 const dye=[0x362922,0x423a31,0x534030,0x332920,0x584d41,0x363336,0x504337][variant%7];
 function vertex(x,y,z,tint,f=1){
  color.setHex(tint).multiplyScalar(f);
  xyz.push(x,y,z);colors.push(color.r,color.g,color.b);return xyz.length/3-1;
 }
 function join(a,b,c,d){ix.push(a,b,d,b,c,d);}
 const n=24;
 for(let r=0;r<=6;r++)for(let j=0;j<n;j++){
  const a=j*Math.PI*2/n,t=(1.91-.68*Math.cos(a)+.085*Math.sin(5*a)+.044*Math.cos(9*a+variant))*r/6+.01;
  const k=vertex(.087*Math.sin(a)*Math.sin(t),.075+.104*Math.cos(t),-.006+.107*Math.cos(a)*Math.sin(t),dye,.84+.14*Math.cos(a*7));
  if(r){const p=j?k-1:k+n-1;join(p-n,k-n,k,p);}
 }
 // Overlapping tapered ribbons sweep away from the crown. Their curl,
 // length and direction vary, while the roots stay attached to the scalp.
 const count=variant?44:108;
 for(let i=0;i<count;i++){
  const phi=i*2.39996+variant,depth=(i*17%count)/count,side=Math.cos(phi);
  const start=.14+depth*(1.28-.59*side),length=(variant?.68:.82)+.12*Math.sin(13*i);
  const shade=.64+.63*(.5+.5*Math.cos(i*37));
  for(let j=0;j<=5;j++){
   const u=j/5,t=start+length*u,a=phi+.081*Math.sin(u*5+i)+.23*u+.035*Math.cos(u*9+phi);
   // Keep the infected locks seated on the scalp. The wider ribbon
   // offset left straight, visible sky holes between the temple layers.
   const r=Math.sin(t)*(variant?.089+.007*Math.sin(u*Math.PI)+.0025*Math.cos(i*4):.092+.009*Math.sin(u*Math.PI)+.004*Math.cos(i*4));
   const fringe=Math.max(0,Math.cos(a))**3;
   const y=.075+.107*Math.cos(t)-.005*u*u+(variant?.005:.008)*Math.sin(6*u+i)+(variant?.015:.023)*fringe*u;
   const width=((variant?.012:.0095)+.003*Math.cos(i*13))*(1-u*u)+.00042;
   // Use the last row as a fine, lighter tip.
   const edgeTone=.66+.16*u,middleTone=1.11+.17*u;
   for(const side of [-1,0,1]){
    const edge=width*side,depth=r-(variant?.0027:.0018)*side*side;
    const k=vertex(Math.sin(a)*depth+edge*Math.cos(a),y,-.012+1.14*Math.cos(a)*depth-edge*Math.sin(a),dye,shade*(side===0?middleTone:edgeTone));
    if(j&&side!==-1)join(k-4,k-3,k,k-1);
   }
  }
 }
 // Every facial strip follows the underlying skin surface. Dimensions in mm.
 function strip(x,y,w,tint,section){
  const n=12;
  for(let j=0;j<=n;j++){
   const u=j*2/n-1,px=x+w*u;
   for(const sign of [-1,1]){
    const [v,h]=section(u,sign),py=y+v;
    const k=vertex(px*.001,py*.001,(surface(px,py,variant)+h)*.001,tint);
    if(j&&sign===1)join(k-3,k-1,k,k-2);
   }
  }
 }
 for(const s of [-1,1]){
  const angle=u=>s*u*(variant?1.9:.94);
  // Rim, sclera, iris and a recessed upper eyelid.
  strip(s*32,59,16,variant?0x56382e:0x86543a,(u,v)=>[angle(u)-1+v*(1-u*u)*6,1.3]);
  strip(s*32,59,13,variant?0x96897c:0xc2b2a1,(u,v)=>[angle(u)+v*(1-u*u)*(v<0?2.8:3.9),2.0+1.1*(1-u*u)]);
  strip(s*32,59,5.2,variant?[0x514d3d,0x5e5b4d,0x4b5146][variant%3]:0x47362a,(u,v)=>[v*Math.sqrt(1-u*u)*4,4.1]);
  strip(s*32,59,2.3,0x120e0b,(u,v)=>[v*Math.sqrt(1-u*u)*2.9,4.8]);
  strip(s*32,59,14,0x57382b,(u,v)=>[angle(u)+(3.7+v*.83)*(1-u*u),4]);
  strip(s*32,59,15,variant?0x895c47:0xb97d5d,(u,v)=>[angle(u)+(-4.4+v*.94)*(1-u*u),2.9]);
  // Narrow supratarsal fold, waterline and tear duct seated on the orbit.
  strip(s*32,59,16,variant?0x693e33:0x93583e,(u,v)=>[angle(u)+(6.45+.64*v)*(1-u*u),1.9]);
  strip(s*32,59,13,variant?0x986755:0xcd9679,(u,v)=>[angle(u)+(-3.1+.36*v)*(1-u*u),3.55]);
  strip(s*19,59,1.9,variant?0x754337:0x9d604a,(u,v)=>[angle(u)-1+v*(1-u*u)*1.05,3.6]);
  strip(s*33,variant?68:70,21,dye,(u,v)=>[3.6*(1-u*u)+angle(u)+v*(2.4-1.6*s*u)*Math.sqrt(1-u*u),1.75]);
  strip(s*8,27,3.9,0x5c3628,(u,v)=>[v*(1-u*u)*1.42-s*u*.7,1.4]);
  // The helix folds around a warmer, shallow inner ear.
  for(let j=0;j<=16;j++){
   const a=j*Math.PI/8;
   for(const r of [.59,.88,1]){
    const k=vertex(s*(.09+.003*Math.sin(a)-.007*(r-.88)**2),.042+.020*r*Math.sin(a),-.008+.011*r*Math.cos(a),r<.6?0x754536:variant?0x916956:0xbe8464);
    if(j&&r>.6)join(k-4,k-3,k,k-1);
   }
  }
 }
 strip(0,-1,15,variant?0x694a3b:0x925f4d,(u,v)=>[-1.7*(1-u*u)+.94*v*(1-u*u),1.35]);
 const lip=u=>(1-u*u)*(1-.27*gauss(u,.22));
 const skew=variant?Math.sin(variant*2.1)*1.9:0;
 const gape=variant?2.0+(variant%3)*.60:0;
 strip(0,6,23,variant?0x634640:0x95523e,(u,v)=>[u*skew+lip(u)*(v>0?4.6:-.55),1.6+1.5*lip(u)]);
 strip(0,6,21,variant?0x75554a:0xb3725e,(u,v)=>[u*skew+(1-u*u)*((v>0?0:-5.5)-gape),1.7+1.6*lip(u)]);
 strip(0,6,22,variant?0x302521:0x4a2921,(u,v)=>[u*skew+(1-u*u)*(v*(variant?1.7:.75)-.4-(v<0?gape:0)),3.8]);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82});
 const mesh=new T.Mesh(g,m);mesh.name='Civilian profile';mesh.castShadow=true;mesh.receiveShadow=true;rig.bones[4].add(mesh);
 return {triangles:ix.length/3,dispose(){mesh.removeFromParent();g.dispose();m.dispose();}};
}
