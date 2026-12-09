import { BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, SphereGeometry, TubeGeometry, Vector2, Vector3, type Material, type Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BuildContext, Vec3 } from './types';

export function random(seed:number):()=>number {let s=seed>>>0;return ()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function hashString(str:string):number {let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0;}
export function group(parent:Object3D,name:string,position:Vec3=[0,0,0],explode?:Vec3):Group {const g=new Group();g.name=name;g.position.fromArray(position);if(explode)g.userData.explodeVector=explode;parent.add(g);return g;}

export function add(ctx:BuildContext,parent:Object3D,name:string,geometry:BufferGeometry,position:Vec3,material:string|Material):Mesh {
  const mesh=new Mesh(geometry,typeof material==='string'?ctx.material(material):material);mesh.name=name;mesh.position.fromArray(position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

/** Face projections express UV distances in meters, with grain along the longest board axis. */
export function metricUV(geometry:BufferGeometry,grainAxis?:0|1|2):BufferGeometry {
  geometry.computeBoundingBox();const sz=geometry.boundingBox!.getSize(new Vector3()),p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++) {
    const a=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))],axis=a.indexOf(Math.max(...a));
    let axes=axis===0?[1,2]:axis===1?[0,2]:[0,1];const lengths=[sz.x,sz.y,sz.z];if(grainAxis!==undefined&&axes.includes(grainAxis)){if(axes[0]!==grainAxis)axes=axes.reverse();}else if(lengths[axes[1]]>lengths[axes[0]])axes=axes.reverse();
    const xyz=[p.getX(i),p.getY(i),p.getZ(i)];uv[i*2]=xyz[axes[0]];uv[i*2+1]=xyz[axes[1]];
  }
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));return geometry;
}

/** Economical contact wear follows bevels and compressed lower edges, independent of illumination. */
function contactWear(geometry:BufferGeometry,wear:number):BufferGeometry {
  const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal'),colors=new Float32Array(positions.count*3);
  geometry.computeBoundingBox();const b=geometry.boundingBox!,height=Math.max(.001,b.max.y-b.min.y);
  for(let i=0;i<positions.count;i++) {
    const largest=Math.max(Math.abs(normals.getX(i)),Math.abs(normals.getY(i)),Math.abs(normals.getZ(i)));
    const bevel=Math.min(1,(1-largest)*6);
    const lower=Math.max(0,1-(positions.getY(i)-b.min.y)/(height*.13));
    const variation=.72+.28*Math.sin(positions.getX(i)*91+positions.getZ(i)*73)**2;
    const rubbed=Math.min(1,bevel*.8+lower*.2)*variation*wear*.16;
    colors[i*3]=1-rubbed*.82;colors[i*3+1]=1-rubbed*.93;colors[i*3+2]=1-rubbed;
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));return geometry;
}

export function box(ctx:BuildContext,parent:Object3D,name:string,size:Vec3,position:Vec3,material:string|Material='oak',radius=.003,grainAxis?:0|1|2):Mesh {
  const r=ctx.lod===2?0:Math.min(radius,...size.map(v=>v*.48)),segments=ctx.lod===0?1:1;
  const wear=Math.round(ctx.wear*20)/20,key=`g:box:${size.join(',')}:${r}:${segments}:${wear}:${grainAxis??'auto'}`;
  const g=ctx.resources.get(key,()=>contactWear(metricUV(r>0?new RoundedBoxGeometry(...size,segments,r):new BoxGeometry(...size),grainAxis),wear));
  return add(ctx,parent,name,g,position,material);
}

export function pillow(ctx:BuildContext,parent:Object3D,name:string,size:Vec3,position:Vec3,material:string|Material='fabric'):Mesh {
  const segments=ctx.lod===0?4:ctx.lod===1?2:1,r=Math.min(size[0],size[1],size[2])*.29;
  const wear=Math.round(ctx.wear*20)/20;
  const g=ctx.resources.get(`g:pillow:${size}:${segments}:${wear}`,()=>{
    const geo=new RoundedBoxGeometry(...size,segments,r),p=geo.getAttribute('position');
    // A gentle crown and compression, kept inside a numerically fixed envelope.
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const crown=Math.max(0,1-Math.pow(x/(size[0]*.5),2))*Math.max(0,1-Math.pow(z/(size[2]*.5),2));
      const dy=Math.sign(y)*Math.min(size[1]*.055,.012)*crown*Math.pow(Math.abs(y)/(size[1]*.5),2);
      p.setXYZ(i,x,y+dy,z);
    }
    geo.computeBoundingBox();const b=geo.boundingBox!,actual=b.getSize(new Vector3());geo.scale(size[0]/actual.x,size[1]/actual.y,size[2]/actual.z);geo.computeVertexNormals();return contactWear(metricUV(geo),wear);
  });
  return add(ctx,parent,name,g,position,material);
}

export function cylinder(ctx:BuildContext,parent:Object3D,name:string,top:number,bottom:number,height:number,position:Vec3,material:string|Material='metal',segments?:number):Mesh {
  const count=segments??[24,12,8][ctx.lod];const g=ctx.resources.get(`g:cylinder:${top}:${bottom}:${height}:${count}`,()=>new CylinderGeometry(top,bottom,height,count));return add(ctx,parent,name,g,position,material);
}
export function sphere(ctx:BuildContext,parent:Object3D,name:string,radius:number,position:Vec3,material:string|Material,scale?:Vec3):Mesh {
  const segments=[20,12,8][ctx.lod],g=ctx.resources.get(`g:sphere:${radius}:${segments}:${scale??''}`,()=>{const geo=new SphereGeometry(radius,segments,Math.max(6,segments/2));if(scale)geo.scale(...scale);return geo;});return add(ctx,parent,name,g,position,material);
}
export function lathe(ctx:BuildContext,parent:Object3D,name:string,profile:[number,number][],position:Vec3,material:string|Material):Mesh {
  const n=[32,16,8][ctx.lod],g=ctx.resources.get(`g:lathe:${JSON.stringify(profile)}:${n}`,()=>new LatheGeometry(profile.map(p=>new Vector2(...p)),n));return add(ctx,parent,name,g,position,material);
}
export function tube(ctx:BuildContext,parent:Object3D,name:string,points:Vec3[],radius:number,material:string|Material='seam',closed=false):Mesh {
  const n=Math.max(4,points.length*[3,2,1][ctx.lod]),radial=[5,4,3][ctx.lod];
  const g=ctx.resources.get(`g:tube:${JSON.stringify(points)}:${radius}:${n}:${radial}:${closed}`,()=>new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p)),closed,'centripetal'),n,radius,radial,closed));return add(ctx,parent,name,g,[0,0,0],material);
}
