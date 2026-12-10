/* Native surface utilities for the original F28 body. Use right-handed metre inputs. */
export const lerp=(a,b,t)=>a+(b-a)*t;
export const mix3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export function sample(profile,z,column=1){
 for(let i=1;i<profile.length;i++)if(z<=profile[i][0]){
  const a=profile[i-1],b=profile[i];return lerp(a[column],b[column],Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0]))));
 }
 return profile.at(-1)[column];
}

// Stable indexed geometry, including a UV basis for later native material variations.
export function surface(T,cols,rows,fn,flip=false){
 const p=[],uv=[],idx=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const u=i/cols,v=j/rows;p.push(...fn(u,v));uv.push(u,v);}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=j*(cols+1)+i,b=a+1,c=b+cols+1,d=c-1;
  if(flip)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.userData.grid={cols,rows,flip};g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function quad(T,a,b,c,d,us=1,vs=1,bulge=()=>[0,0,0]){
 return surface(T,us,vs,(u,v)=>mix3(mix3(a,b,u),mix3(d,c,u),v).map((x,i)=>x+bulge(u,v)[i]));
}
export function shellBetween(T,left,right,cols=10,rows=5,bulge=0){
 return surface(T,cols,rows,(u,v)=>{const q=mix3(left(u),right(u),v);q[1]+=Math.sin(Math.PI*v)*Math.sin(Math.PI*u)*bulge;return q;},true);
}
export function roundedBox(T,x,y,z,r){
 const g=new T.BoxGeometry(x,y,z,3,3,3),p=g.attributes.position,h=[x/2,y/2,z/2];
 r=Math.min(r,...h);
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i),p.getY(i),p.getZ(i)],c=v.map((n,k)=>Math.max(-h[k]+r,Math.min(h[k]-r,n))),d=v.map((n,k)=>n-c[k]);
  const l=Math.hypot(...d)||1;p.setXYZ(i,...c.map((n,k)=>n+d[k]*r/l));
 }
 // BoxGeometry's faces have split vertices, so assign consistent rounded normals.
 const normal=g.attributes.normal;
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i),p.getY(i),p.getZ(i)],d=v.map((n,k)=>n-Math.max(-h[k]+r,Math.min(h[k]-r,n)));
  const l=Math.hypot(...d)||1;normal.setXYZ(i,...d.map(n=>n/l));
 }
 g.computeBoundingSphere();return g;
}
export function poly(T,outline,depth=.025){
 const s=new T.Shape();outline.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
 return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:2});
}

// Bake each rigid motion island once. Preserve source normals under scale and
// the original UVs; a separate coarse variant drops interior grid points only.
export function mergePlaced(T,list,coarse=false){
 const p=[],n=[],uv=[],idx=[],pos=new T.Vector3(),normal=new T.Vector3();
 for(const {mesh,matrix} of list){
  const g=mesh.geometry,offset=p.length/3,nm=new T.Matrix3().getNormalMatrix(matrix);
  const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
  const add=i=>{pos.fromBufferAttribute(P,i).applyMatrix4(matrix);p.push(pos.x,pos.y,pos.z);normal.fromBufferAttribute(N,i).applyNormalMatrix(nm);n.push(normal.x,normal.y,normal.z);uv.push(U?.getX(i)??0,U?.getY(i)??0);};
  const s=g.userData.grid;
  if(coarse&&s&&(s.cols>=8||s.rows>=6)){
   const cuts=(n,k)=>[...new Set([...Array.from({length:Math.ceil(n/k)},(_,i)=>i*k),n])];
   const xs=cuts(s.cols,s.cols>=8?3:1),ys=cuts(s.rows,s.rows>=6?2:1);
   for(const y of ys)for(const x of xs)add(y*(s.cols+1)+x);
   for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
    const a=offset+j*xs.length+i,b=a+1,c=b+xs.length,d=c-1;
    if(s.flip)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d);
   }
  }else{
   for(let i=0;i<P.count;i++)add(i);
   if(g.index)for(const i of g.index.array)idx.push(offset+i);
   else for(let i=0;i<P.count;i++)idx.push(offset+i);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeBoundingSphere();return g;
}
