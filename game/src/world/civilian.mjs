import * as T from '../vendor/three.mjs';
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
  arc(s*.032,.056,.081,.016,.004,0x6e4c3d);
  arc(s*.032,.059,.082,.013,.0036,0xa48c77);
  arc(s*.032,.059,.083,.005,.004,0x251e1b);
  arc(s*.034,.073,.081,.022,.004,dye,s*.002);
 }
 arc(0,.006,.091,.022,variant?.0045:.0024,0x62382f);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82});
 const mesh=new T.Mesh(g,m);mesh.name='Civilian profile';mesh.castShadow=true;mesh.receiveShadow=true;rig.bones[4].add(mesh);
 return {triangles:ix.length/3,dispose(){mesh.removeFromParent();g.dispose();m.dispose();}};
}
