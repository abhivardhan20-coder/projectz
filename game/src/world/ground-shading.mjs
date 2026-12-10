/* Ground-contact shading is deliberately cheap and independent of collision.
 * Two texture-backed batches, terrain-conforming vertices, no extra lights.
 * Directional cast shadows are a separate high-quality option. */
import * as T from '../vendor/three.mjs';
import {heightAt} from './civil-mesh.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n);};
export function contactTexture(kind,n=64){
 const a=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,d=kind==='rect'?Math.max(Math.abs(u),Math.abs(v)):Math.hypot(u,v);
  const opacity=kind==='rect'?1-smooth((d-.58)/.42):Math.pow(Math.max(0,1-d*d),2);
  const i=(y*n+x)*4;a[i]=a[i+1]=a[i+2]=255;a[i+3]=Math.round(opacity*255);
 }
 const t=new T.DataTexture(a,n,n,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
export function contactPlan(buildings,trees){
 const out=[];
 for(const a of buildings){
  if(a.id==='G01'||!a.bounds)continue;const b=a.bounds,w=b.max.x-b.min.x,d=b.max.z-b.min.z;
  if(w<=0||d<=0||w>60||d>60)continue;
  out.push({kind:'rect',x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,w:w+2.2,d:d+2.2,alpha:.46});
 }
 for(const t of trees){
  if(!(t.pad>0)||!Number.isFinite(t.x+t.z))continue;
  out.push({kind:'ellipse',x:t.x,z:t.z,w:t.pad*1.7,d:t.pad*1.7,alpha:.23});
  out.push({kind:'ellipse',x:t.x,z:t.z,w:Math.max(.55,t.radius*5),d:Math.max(.55,t.radius*5),alpha:.49});
 }
 return out;
}
export function buildContactGeometry(rows){
 const p=[],uv=[],c=[],index=[];
 for(const r of rows){
  if(![r.x,r.z,r.w,r.d,r.alpha].every(Number.isFinite)||r.w<=0||r.d<=0)continue;
  const x0=clamp(r.x-r.w/2,0,300),x1=clamp(r.x+r.w/2,0,300),z0=clamp(r.z-r.d/2,0,300),z1=clamp(r.z+r.d/2,0,300);
  if(x1<=x0||z1<=z0)continue;
  const step=r.kind==='ellipse'?2.5:1.5,nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),off=p.length/3;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;
   p.push(x,heightAt(x,z)+.028,z);uv.push((x-r.x)/r.w+.5,(z-r.z)/r.d+.5);c.push(1,1,1,clamp(r.alpha,0,1));
   if(i<nx&&j<nz){const a=off+j*(nx+1)+i,b=a+1,d=a+nx+1,e=d+1;index.push(a,d,b,b,d,e);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(index);if(p.length)g.computeBoundingSphere();return g;
}
export function localContactPlan(plan,position,quality='auto'){
 if(!position)return plan;const radius=quality==='high'?96:quality==='low'?45:62;
 // Camera-relative budget: only nearby terrain contributes, regardless of map-wide tree count.
 return plan.filter(r=>Math.hypot(Math.max(0,Math.abs(r.x-position[0])-r.w/2),Math.max(0,Math.abs(r.z-position[2])-r.d/2))<=radius);
}
export function createGroundShading(parent){
 const root=new T.Group();root.name='Ground contact shading';parent.add(root);
 const layers=['rect','ellipse'].map(kind=>{const map=contactTexture(kind),material=new T.MeshBasicMaterial({map,color:0x253025,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});const mesh=new T.Mesh(buildContactGeometry([]),material);mesh.visible=false;mesh.renderOrder=2;root.add(mesh);return {kind,map,material,mesh,rows:[]};});
 let patches=0;
 // Compare the actual visible descriptors, not object counts or array identities.
 // Unchanged building patches survive tree streaming and vice versa.
 const sameRows=(a,b)=>a.length===b.length&&a.every((r,i)=>['x','z','w','d','alpha'].every(k=>Object.is(r[k],b[i][k])));
 function update(buildings,trees,day=1,position=null,quality='auto'){
  const anchor=position?[Math.floor(position[0]/12)*12+6,position[1],Math.floor(position[2]/12)*12+6]:null;
  const plan=localContactPlan(contactPlan(buildings,trees),anchor,quality);patches=plan.length;
  for(const l of layers){const rows=plan.filter(p=>p.kind===l.kind);if(sameRows(rows,l.rows))continue;
   const geometry=buildContactGeometry(rows),previous=l.mesh.geometry;l.mesh.geometry=geometry;l.mesh.visible=geometry.index.count>0;l.rows=rows;previous.dispose();
  }
  for(const l of layers)l.material.opacity=.32+.68*clamp(day,0,1);
 }
 return {update,stats:()=>({patches,draws:layers.filter(l=>l.mesh.visible).length}),dispose(){root.removeFromParent();for(const l of layers){l.mesh.geometry.dispose();l.material.dispose();l.map.dispose();}root.clear();}};
}
