/* Conservative local XZ broad phase. The player still tests the exact
 * rotated rectangle, vertical interval and contact rules. */
const SIZE=4,EPS=1e-7;
const bin=n=>Math.floor(n/SIZE);
const key=(x,z)=>x+':'+z;

export function indexMarketSolids(solids){
 const bins=new Map(),unindexed=[];
 for(const s of solids){
  const {x,z,w,d,ry=0}=s;
  if(![x,z,w,d,ry].every(Number.isFinite)||w<0||d<0){unindexed.push(s);continue;}
  const sin=Math.abs(Math.sin(ry)),cos=Math.abs(Math.cos(ry));
  const hx=(cos*w+sin*d)/2+EPS,hz=(sin*w+cos*d)/2+EPS;
  const x0=bin(x-hx),x1=bin(x+hx),z0=bin(z-hz),z1=bin(z+hz);
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>4096){unindexed.push(s);continue;}
  for(let bz=z0;bz<=z1;bz++)for(let bx=x0;bx<=x1;bx++){
   const k=key(bx,bz),bucket=bins.get(k);
   if(bucket)bucket.push(s);else bins.set(k,[s]);
  }
 }
 return (x,z,radius)=>{
  // The narrow phase inflates both rotated axes by radius. Its maximum
  // projection onto either world axis is sqrt(2) * radius.
  const pad=Math.SQRT2*radius+EPS,x0=bin(x-pad),x1=bin(x+pad),z0=bin(z-pad),z1=bin(z+pad);
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||radius<0||(x1-x0+1)*(z1-z0+1)>bins.size)return solids;
  const out=new Set(unindexed);
  for(let bz=z0;bz<=z1;bz++)for(let bx=x0;bx<=x1;bx++){
   for(const s of bins.get(key(bx,bz))??[])out.add(s);
  }
  return out;
 };
}
