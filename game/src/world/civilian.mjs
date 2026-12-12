import * as T from '../vendor/three.mjs';
// Apply the same anatomical finish to both live rigs without modifying
// the clothing donor. Thumb rings share the wrist binding of the fingers.
export function finishBody(skin,variant=0){
 const part=skin.parts.skin;
 const rgb=variant?[.355,.304,.238]:[.48,.255,.152];
 for(let i=0;i<part.position.length;i+=3){
  const x=part.position[i],y=part.position[i+1],z=part.position[i+2];
  const face=y>1.53&&z>0;
  const patch=Math.sin(61*x+11*y)*Math.sin(57*y+7*z);
  const socket=face?Math.exp(-(((Math.abs(x)-.032)/.021)**2+((y-1.644)/.016)**2)):0;
  const chin=face&&y<1.594?.083:0;
  const weathering=variant?(1+.16*patch+.067*Math.sin(27*y+variant)):(.99+.036*patch);
  const value=(1-.23*socket-chin)*weathering;
  for(let k=0;k<3;k++)part.color[i+k]=rgb[k]*value;
  if(face){
   const brow=Math.exp(-(((Math.abs(x)-.033)/.025)**2+((y-1.661)/.009)**2));
   const cheek=Math.exp(-(((Math.abs(x)-.041)/.024)**2+((y-1.623)/.018)**2));
   part.position[i+2]+=(.003*brow+.004*cheek-.002*socket)*Math.min(1,z/.057);
  }
 }
 for(const sign of [-1,1]){
  let prev;
  for(const [x,y,z,r] of [[.251,.932,.018,.011],[.241,.918,.029,.012],[.233,.899,.04,.009],[.235,.885,.045,.008],[.235,.88,.045,.001]]){
   const start=part.position.length/3;
   for(let j=0;j<8;j++){
    const angle=j*Math.PI/4;
    part.position.push(sign*x+r*Math.sin(angle),y,z+r*Math.cos(angle));
    part.uv.push(0,0);part.color.push(...rgb);part.skinIndex.push(sign<0?7:10,0,0,0);part.skinWeight.push(1,0,0,0);
    if(prev!==undefined){const k=(j+1)%8;part.index.push(prev+j,start+j,prev+k,prev+k,start+j,start+k);}
   }
   prev=start;
  }
 }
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
  const a=j*Math.PI*2/n,t=(.96-.39*Math.cos(a))*r/6*1.67+.01;
  const k=vertex(.087*Math.sin(a)*Math.sin(t),.075+.104*Math.cos(t),-.011+.10*Math.cos(a)*Math.sin(t),dye,.84+.14*Math.cos(a*7));
  if(r){const p=j?k-1:k+n-1;join(p-n,k-n,k,p);}
 }
 // Overlapping tapered ribbons sweep away from the crown. Their curl,
 // length and direction vary, while the roots stay attached to the scalp.
 const count=variant?55:119;
 for(let i=0;i<count;i++){
  const phi=i*2.39996+variant,depth=(i*17%count)/count,side=Math.cos(phi);
  const start=.08+depth*(.95-.49*side),length=(variant?.63:.82)+.12*Math.sin(13*i);
  const shade=.64+.63*(.5+.5*Math.cos(i*37));
  for(let j=0;j<=5;j++){
   const u=j/5,t=start+length*u,a=phi+.22*Math.sin(u*4+i)+.25*u;
   const r=Math.sin(t)*(.093+.014*Math.sin(u*Math.PI)+.008*Math.cos(i*4));
   const y=.075+.107*Math.cos(t)-.016*u*u+.011*Math.sin(5*u+i);
   const width=.016*(1-u*u)+.0003;
   for(const side of [-1,0,1]){
    const edge=width*side,depth=r-.005*side*side;
    const k=vertex(Math.sin(a)*depth+edge*Math.cos(a),y,-.012+1.14*Math.cos(a)*depth-edge*Math.sin(a),dye,shade*(side===0?1.16:.77));
    if(j&&side!==-1)join(k-4,k-3,k,k-1);
   }
  }
 }
 function arc(x,y,z,w,h,tint,slant=0){
  for(let j=-4;j<=4;j++){
   const u=j/4,v=h*(1-u*u);
   for(const s of [-1,1]){
    const k=vertex(x+w*u,y+s*v+slant*u,z-.003*u*u-.006*Math.sign(x)*u,tint);
    if(j>-4&&s>0)join(k-3,k-2,k,k-1);
   }
  }
 }
 for(const s of [-1,1]){
  const tilt=s*(variant?.0025:.0012);
  arc(s*.033,.055,.0805,.019,.006,variant?0x634a42:0x95644d,tilt);
  arc(s*.032,.059,.082,.015,.0051,0x402b24,tilt);
  arc(s*.032,.059,.0826,.013,.0038,variant?0xab9c7f:0xc3ab93,tilt);
  arc(s*.032,.059,.083,.0048,.004,0x413125);
  arc(s*.032,.059,.0836,.0025,.0033,0x16110e);
  arc(s*.032+.001,.060,.084,.0011,.0011,0xd2c5a4);
  arc(s*.034,.074,.083,.023,.0036,dye,s*(variant?.005:.002));
  arc(s*.008,.028,.100,.004,.0017,0x5b342b);
 }
 arc(0,.007,.091,.023,variant?.005:.0028,0x683b31);
 arc(0,.004,.0914,.017,.0021,variant?0x50352a:0x9f604b);
 arc(0,.008,.0918,.02,.0009,0x321b17);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82});
 const mesh=new T.Mesh(g,m);mesh.name='Civilian profile';mesh.castShadow=true;mesh.receiveShadow=true;rig.bones[4].add(mesh);
 return {triangles:ix.length/3,dispose(){mesh.removeFromParent();g.dispose();m.dispose();}};
}
