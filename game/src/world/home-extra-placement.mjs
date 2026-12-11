/* Add optional authored furniture without relocating the original furniture or
 * sacrificing the room's existing reachable approaches. Dimensions are metres. */
import {collisionShape} from '../player/navigation.mjs';
const overlaps=(a,b,pad=0)=>a[0]<b[2]+pad&&a[2]>b[0]-pad&&a[1]<b[3]+pad&&a[3]>b[1]-pad;
const inside=(x,z,r,pad=0)=>x>=r[0]-pad&&x<=r[2]+pad&&z>=r[1]-pad&&z<=r[3]+pad;
export function roomObstacles(collisions,floor){
 const out=[];for(const c of collisions){if(c.walkable||c.blocksMovement===false)continue;const s=collisionShape(c);if(!s)continue;const [x,y,z]=s.center,[hx,hy,hz]=s.half;if(y+hy<=floor+.055||y-hy>=floor+1.68)continue;
  const a=Math.abs(Math.cos(s.yaw)),b=Math.abs(Math.sin(s.yaw)),X=a*hx+b*hz,Z=b*hx+a*hz;out.push([x-X,z-Z,x+X,z+Z]);
 }return out;
}
function reachGrid(room,obstacles){
 const [x0,x1,z0,z1]=room.bounds,step=.27,r=.245,nx=Math.max(0,Math.floor((x1-x0-2*r)/step)+1),nz=Math.max(0,Math.floor((z1-z0-2*r)/step)+1);
 const free=new Uint8Array(nx*nz),pts=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const p=[x0+r+i*step,z0+r+j*step];pts.push(p);free[j*nx+i]=obstacles.some(b=>inside(p[0],p[1],b,r))?0:1;}
 function components(block){
  const seen=new Uint8Array(free.length),out=[];
  for(let k=0;k<free.length;k++){if(seen[k]||!free[k]||(block&&inside(...pts[k],block,r)))continue;
   const q=[k];seen[k]=1;for(let a=0;a<q.length;a++){const i=q[a],x=i%nx;for(const n of [x>0?i-1:-1,x<nx-1?i+1:-1,i-nx,i+nx])if(n>=0&&n<free.length&&!seen[n]&&free[n]&&(!block||!inside(...pts[n],block,r))){seen[n]=1;q.push(n);}}
   out.push(q);
  }return out.sort((a,b)=>b.length-a.length);
 }
 return {pts,components};
}
export function planExtraFurniture(room,dimensions,blocked,used,staticObstacles,{center=false,frontClearance=.55,requiredApproaches=[]}={}){
 const [x0,x1,z0,z1]=room.bounds,[w,h,d]=dimensions;
 if(![w,h,d].every(v=>Number.isFinite(v)&&v>0)||w>4||d>4)return null;
 const walls=staticObstacles.filter(b=>overlaps(b,[x0,z0,x1,z1])),obstacles=[...walls,...used];
 const grid=reachGrid(room,obstacles),base=grid.components(null)[0]??[];if(base.length<12)return null;
 // Preserve the original accessible points nearest each door, rather than
 // accepting a new object merely because its bounding box fits the room.
 const doors=blocked.filter(b=>overlaps(b,[x0,z0,x1,z1])).map(b=>[(b[0]+b[2])/2,(b[1]+b[3])/2]);
 const anchors=[...doors,...requiredApproaches].map(([x,z])=>base.reduce((best,k)=>Math.hypot(grid.pts[k][0]-x,grid.pts[k][1]-z)<Math.hypot(grid.pts[best][0]-x,grid.pts[best][1]-z)?k:best,base[0]));
 const proposals=[];
 for(const q of [0,1,2,3]){
  const hx=(q%2?d:w)/2,hz=(q%2?w:d)/2,xa=x0+hx+.19,xb=x1-hx-.19,za=z0+hz+.19,zb=z1-hz-.19;if(xa>xb||za>zb)continue;
  const yaw=q*Math.PI/2,fx=Math.sin(yaw),fz=Math.cos(yaw);
  const add=(x,z)=>{
   const rect=[x-hx,z-hz,x+hx,z+hz];
   if([...obstacles,...blocked].some(b=>overlaps(rect,b,.06))||requiredApproaches.some(p=>inside(...p,rect,.27)))return;
   const f=[x+fx*(d/2+frontClearance),z+fz*(d/2+frontClearance)];
   if(!inside(f[0],f[1],[x0+.25,z0+.25,x1-.25,z1-.25])||obstacles.some(b=>inside(...f,b,.25)))return;
   const c=[(x0+x1)/2,(z0+z1)/2],score=center?Math.hypot(x-c[0],z-c[1]):Math.min(x-xa,xb-x,z-za,zb-z);
   proposals.push({x,z,rect,yaw,front:f,score});
  };
  // +Z is the original furniture module's front. Always point the appliance
  // into the room, not toward the wall. Dining can also use an island position.
  if(q===0||q===2){for(let x=xa;x<=xb+.001;x+=.27)add(x,q===0?za:zb);add(xb,q===0?za:zb);}
  else{for(let z=za;z<=zb+.001;z+=.27)add(q===1?xa:xb,z);add(q===1?xa:xb,zb);}
  if(center)for(let z=za+.35;z<=zb-.35;z+=.55)for(let x=xa+.35;x<=xb-.35;x+=.55)add(x,z);
 }
 proposals.sort((a,b)=>a.score-b.score);
 for(const fit of proposals){
  const components=grid.components(fit.rect),ok=components.find(c=>c.length>=Math.max(10,base.length*.68)&&anchors.every(a=>c.includes(a))&&c.some(k=>Math.hypot(grid.pts[k][0]-fit.front[0],grid.pts[k][1]-fit.front[1])<.43));
  if(ok)return {...fit,reachableBefore:base.length,reachableAfter:ok.length};
 }
 return null;
}
