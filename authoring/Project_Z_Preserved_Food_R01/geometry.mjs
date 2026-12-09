// Ring sweep: profile [half-width, y, half-depth?], from bottom outer wall upward,
// then back down inner wall. Duplicate UV seam at -Z; +Z is u=.5 on cylinders.
export function ringSweep(T,profile,segments,{rounded=false,dent=null,corner=.18}={}){
 const count=rounded?4*(Math.max(2,Math.floor(segments/4))+1):segments;
 const pos=[],uv=[],idx=[];
 for(let j=0;j<profile.length;j++){
  const [rx,y,rz=rx]=profile[j];
  for(let i=0;i<=count;i++){
   let a=-Math.PI+2*Math.PI*i/count,x,z;
   if(rounded){const q=Math.max(2,Math.floor(segments/4));const k=i===count?0:i;const quadrant=Math.floor(k/(q+1)),step=k%(q+1);a=-Math.PI+quadrant*Math.PI/2+step/q*Math.PI/2;const center=-Math.PI+(quadrant+.5)*Math.PI/2;const cr=Math.min(rx,rz)*corner;x=Math.sign(Math.sin(center))*(rx-cr)+Math.sin(a)*cr;z=Math.sign(Math.cos(center))*(rz-cr)+Math.cos(a)*cr;}else{x=Math.sin(a)*rx;z=Math.cos(a)*rz;}
   if(dent){const k=dent(a,y);x*=k;z*=k;}
   pos.push(x,y,z);uv.push(i/count,j/(profile.length-1));
  }
 }
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<count;i++){const a=j*(count+1)+i,b=a+1,c=b+count+1,e=a+count+1;idx.push(a,b,c,a,c,e);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 // Weld shading across duplicated seam, retaining UV discontinuity.
 const n=g.attributes.normal;for(let j=0;j<profile.length;j++){const a=j*(count+1),b=a+count;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l);}
 g.computeBoundingBox();return g;
}
export function dentFunction(d,s){const type=s.damage.variantId;if(!['can','tin'].includes(d.family)||!['dent','edgeDent','cornerDent'].includes(type))return null;const h=d.dimensions[1],amount=Math.max(.35,s.damage.dentAmount)*.16,angle=type==='cornerDent'?Math.PI/4:((s.damage.seed%360)/180*Math.PI-Math.PI);return (a,y)=>{const da=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));const v=y/h;const height=type==='edgeDent'?.83:.46;const taper=type==='edgeDent'?Math.sin(Math.PI*Math.min(1,Math.max(0,v))):Math.sin(Math.PI*v)**2;return 1-amount*Math.exp(-da*da/.22-(v-height)**2/.032)*taper;};}
export function wallProfile(d,lod){const [w,h,z]=d.dimensions,r=w/2,b=z/2,t=d.wall;const rr=(s,y)=>[r*s,y,b*s];const inner=(s,y)=>[Math.max(0,r*s-t),y,Math.max(0,b*s-t)];
 if(d.family==='can'||d.family==='tin'){const rim=Math.min(.0012,h*.055),bodyR=.973;const p=[rr(0,0),rr(.91,0),rr(.985,0),rr(1,rim*.65),rr(1,rim*1.7),rr(bodyR,rim*2.3),rr(bodyR,h-rim*2.3),rr(1,h-rim*1.7),rr(1,h-rim*.4),rr(.99,h),inner(.97,h),inner(bodyR,h-rim*2.3),inner(bodyR,rim*2),inner(.94,rim*1.3),rr(0,rim*1.3)];return lod===2?p.filter((_,i)=>![2,4,7,9,13].includes(i)):p;}
 if(d.family==='bottle'){const capH=.016,top=h-capH,neck=.42;const o=[[0,0],[.83,0],[.96,.004],[1,.009],[1,h*.65],[.96,h*.70],[.79,h*.755],[.56,h*.81],[neck,h*.86],[neck,top-.002],[neck+.045,top],[neck,top]];const inP=o.slice(2,-1).reverse().map(([s,y])=>inner(s,Math.max(.006,y)));return [...o.map(([s,y])=>rr(s,y)),...inP,rr(0,.006)];}
 const capH=d.family==='clamp'?.010:.012,top=h-capH;const neck=d.family==='clamp'?.89:.82;const o=[[0,0],[.84,0],[.96,.003],[1,.007],[1,top*.77],[.98,top*.83],[neck,top*.91],[neck,top-.002],[neck+.04,top],[neck,top]];return [...o.map(([s,y])=>rr(s,y)),...o.slice(2,-1).reverse().map(([s,y])=>inner(s,Math.max(.006,y))),rr(0,.006)];}
export function diskProfile(rx,rz,bottom,top,lip=.96){return [[0,bottom,0],[rx*lip,bottom,rz*lip],[rx,bottom+(top-bottom)*.3,rz],[rx,top,rz],[rx*lip,top,rz*lip],[0,top,0]];}
export function stripProfile(d,lo,hi,scale=.977){const [w,,z]=d.dimensions;return [[w/2*scale,lo,z/2*scale],[w/2*scale,hi,z/2*scale]];}
export function triangleCount(g){return Math.floor((g.index?.count??g.attributes.position.count)/3);}
