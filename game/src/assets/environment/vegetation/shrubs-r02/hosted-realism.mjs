// Live woody foliage, retaining every original branch identifier and reducer.
import {Maths,Mesh,Geometry,Runtime} from './index.mjs';
const {add,mul,cross,unit,rng,clamp}=Maths;
const woody=g=>g.kind<4||g.kind===7;
const linear=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4;
const rgb=n=>[16,8,0].map(s=>linear(((n>>s)&255)/255));
function reconstruct(g,lod,data){
 const out=new Mesh.MeshData();let radius=0,lo=Infinity,hi=-Infinity;
 for(let i=0;i<data.detail.positions.length;i+=3){const [x,y,z]=data.detail.positions.slice(i,i+3);radius=Math.max(radius,Math.hypot(x,z));lo=Math.min(lo,y);hi=Math.max(hi,y);}
 if(!radius)return data;
 const bound=p=>{const r=Math.hypot(p[0],p[2]);if(r>radius){p[0]*=radius/r;p[2]*=radius/r;}p[1]=clamp(p[1],lo,hi);return p;};
 const rows=[5,3,1][lod],ratio=[1,.57,.25][lod],scale=[1,1.10,1.25][lod];
 for(const l of g.leaves){
  if(rng(g.seed+':lod:'+l.id)()>=ratio)continue;
  const random=rng(g.seed+':hosted:'+l.id),d=unit(l.dir),s=unit(cross(d,Math.abs(d[1])>.96?[0,0,1]:[0,1,0])),n=unit(cross(s,d)),side=unit(add(mul(s,Math.cos(l.roll)),mul(n,Math.sin(l.roll)))),normal=unit(cross(side,d));
  const L=l.length*scale,W=l.width*scale*(g.kind<2?.84:.91),petiole=bound(add(l.pos,mul(d,L*.12)));
  if(lod<2)Mesh.tube(data.bark,[l.pos,petiole],Math.max(.0006,L*.015),Math.max(.0004,L*.008),{sides:3,color:rgb(g.dry?0x806340:0x626c39),seed:g.seed+Number(l.id.slice(1)),cap:false,flex:.34});
  const base=rgb(g.dry?0x72583b:g.kind===7?0x3c542c:0x40582f),tip=rgb(g.dry?0xb39b61:g.season==='autumn'&&g.kind>=2?0x9c954a:0x84945a);
  const color=t=>{const f=clamp(.23+.47*l.tone+.24*t+(random()-.5)*.08,0,1);return base.map((v,i)=>v+(tip[i]-v)*f);};
  const root=out.vertex(petiole,[.5,0],color(0),.2);let prev=null;
  for(let j=1;j<=rows;j++){const t=j/(rows+1),w=W*.5*Math.sin(Math.PI*t)**(l.shape==='serrated'?.66:.72)*(1.12-.24*t),center=add(petiole,add(mul(d,L*.88*t),mul(normal,L*(.09*Math.sin(Math.PI*t)-.10*t*t)))),ring=[];
   for(let k=0;k<3;k++){const u=k-1,edge=l.shape==='serrated'&&j%2===0?.88:1,pos=bound(add(center,add(mul(side,u*w*edge),mul(normal,W*(u===0?.075:-.05)*Math.sin(Math.PI*t)))));ring.push(out.vertex(pos,[k/2,t],color(t).map(v=>v*(u===0?1.10:.91)),.24+.72*t));}
   if(prev){out.quad(prev[0],ring[0],ring[1],prev[1]);out.quad(prev[1],ring[1],ring[2],prev[2]);}else{out.tri(root,ring[0],ring[1]);out.tri(root,ring[1],ring[2]);}prev=ring;
  }
  const end=out.vertex(bound(add(petiole,add(mul(d,L*.88),mul(normal,-L*.1)))),[.5,1],color(1),1);out.tri(prev[0],end,prev[1]);out.tri(prev[1],end,prev[2]);
 }
 data.detail=out;return data;
}
export class HostedPlantLibrary extends Runtime.PlantLibrary{
 acquire(id,lod=0,opts={}){
  const e=super.acquire(id,lod,opts);
  if(e.hostedRealism||lod>2||opts.leafless||!woody(e.graph)||!e.data.detail?.triangles)return e;
  try{const data=reconstruct(e.graph,lod,Geometry.createPlantMesh(e.graph,lod,opts)),replacement={};
   try{for(const k of ['detail','bark'])if(data[k].triangles)replacement[k]=data[k].toGeometry(this.T);}
   catch(error){for(const g of Object.values(replacement))g.dispose();throw error;}
   for(const [k,g] of Object.entries(replacement)){e.geometries[k]?.dispose();e.geometries[k]=g;}
   e.data=data;e.stats=Geometry.stats(data);e.hostedRealism=true;return e;
  }catch(error){this.release(e);throw error;}
 }
}
