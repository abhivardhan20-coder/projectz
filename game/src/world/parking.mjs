import * as T from '../vendor/three.mjs';
import {heightAt,normalAt} from './civil-mesh.mjs';
import {terrainRegions} from './terrain-regions.mjs';
import {createSedan} from '../assets/vehicles/sedan.mjs';

// Closed, unpowered civilian cars. A single copy of the existing sedan LOD
// is baked in its rest pose. No door, engine, lamp or loot state is invented.
export const parkedCars=[
 [58.525,87,0,0x676c64],[133.475,115,Math.PI,0x723f38],
 [184.45,93.4,0,0xb9b8af],[229.25,93.4,Math.PI,0x476074],
 [174,123.98,Math.PI/2,0x75766e],[162,135.18,-Math.PI/2,0x8f918e],
 [109.05,211.3,Math.PI/2,0x4a5e67],[134.3,191.7,-Math.PI/2,0xb4ab96],
 [189.65,213.6,0,0x525963,'E01']
];
function donor(){
 const car=createSedan(T,{lod:2,condition:'worn'}),buckets=new Map();
 try{
  car.root.updateMatrixWorld(true);
  car.root.traverseVisible(m=>{
   if(!m.isMesh)return;
   const mat=m.material,kind=mat.transparent?'glass':mat.name==='Slate blue paint'?'paint':mat.metalness>.3?'metal':'trim';
   if(!buckets.has(kind))buckets.set(kind,{p:[],n:[],c:[],i:[]});
   const {p,n,c,i}=buckets.get(kind),first=p.length/3,g=m.geometry,{position,normal}=g.attributes;
   const a=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(m.matrixWorld);
   for(let k=0;k<position.count;k++){
    a.fromBufferAttribute(position,k).applyMatrix4(m.matrixWorld).toArray(p,p.length);
    a.fromBufferAttribute(normal,k).applyNormalMatrix(nm).toArray(n,n.length);
    // Road grime gathers below the sill. Keep the original body colour
    // and glass response under a shared, metre-space wear pattern.
    if(kind==='paint'){
     const [x,y,z]=p.slice(-3);
     const dirt=(1-T.MathUtils.smoothstep(y,.17,.84))*(.18+.09*Math.sin(9*x+4*z)+.07*Math.sin(z*36));
     c.push(1-dirt*.62,1-dirt*.78,1-dirt);
    }else c.push(mat.color.r,mat.color.g,mat.color.b);
   }
   for(let k=0;k<(g.index?.count??position.count);k++)i.push(first+(g.index?g.index.getX(k):k));
  });
 }finally{car.dispose();}
 return [...buckets].map(([kind,{p,n,c,i}])=>{
  const g=new T.BufferGeometry();
  for(const [k,v] of [['position',p],['normal',n],['color',c]])if(v.length)g.setAttribute(k,new T.Float32BufferAttribute(v,3));
  g.setIndex(i);g.computeBoundingSphere();
  const glass=kind==='glass',paint=kind==='paint';
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:paint?.29:kind==='metal'?.51:0,
   roughness:glass?.21:paint?.49:kind==='metal'?.55:.86,transparent:glass,opacity:glass?.45:1,depthWrite:!glass});
  return {g,mat,paint};
 });
}
function paintBays(parent){
 const p=[],indices=[];
 for(const lot of terrainRegions.filter(r=>r.type==='parking')){
  const [x0,z0,x1,z1]=lot.bounds;
  for(let z=z0+1.4;z<z1-.2;z+=2.8)for(const x of [x0+.45,x1-5.45]){
   for(let i=0;i<=10;i++){
    const u=x+i*.5,k=p.length/3;
    for(const v of [z-.046,z+.046])p.push(u,heightAt(u,v)+.029,v);
    if(i)indices.push(k-2,k-1,k,k-1,k+1,k);
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({color:0xb9b59f,roughness:.86,polygonOffset:true,polygonOffsetFactor:-1});
 const marks=new T.Mesh(g,m);marks.name='Clinic and east retail parking lines';marks.receiveShadow=true;parent.add(marks);
 return ()=>{marks.removeFromParent();g.dispose();m.dispose();};
}
export function createParking(parent){
 const shared=donor(),clear=paintBays(parent),up=new T.Vector3(0,1,0);
 const cars=parkedCars.map(([x,z,yaw,color,site],i)=>{
  const root=new T.Group(),y=heightAt(x,z)+(site?.15:i<2?.034:0);
  root.name='Parked sedan '+i;root.position.set(x,y,z);
  if(!site)root.quaternion.setFromUnitVectors(up,new T.Vector3(...normalAt(x,z)).normalize());
  root.rotateY(yaw);root.visible=false;parent.add(root);
  let finish;
  for(const {g,mat,paint} of shared){
   if(paint){finish=mat.clone();finish.color.setHex(color);}
   const mesh=new T.Mesh(g,paint?finish:mat);mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;root.add(mesh);
  }
  const wide=Math.abs(Math.sin(yaw))>.5;
  return {x,y,z,root,finish,site,w:wide?2.3:.96,d:wide?.96:2.3};
 });
 const gap=(a,p)=>Math.hypot(Math.max(0,Math.abs(a.x-p[0])-a.w),Math.max(0,Math.abs(a.z-p[2])-a.d));
 return {
  update(active,env){
   if(!env?.actorPosition)return;
   for(const a of cars){
    const d=gap(a,env.actorPosition);
    // A pre-existing save can occupy a previously empty parking space.
    // Leave that space free until the player moves out of the bay.
    a.root.visible=(a.root.visible||d>3)&&d<(env.quality==='high'?66:42)&&(!a.site||active.some(s=>s.id===a.site));
    a.finish.roughness=.49-.20*(env.wetness??0);
   }
  },
  obstructs(p,{radius,height,from}){
   return cars.some(a=>a.root.visible&&p[1]+height>a.y&&p[1]<a.y+1.45&&gap(a,p)<radius&&(!from||gap(a,p)<=gap(a,from)));
  },
  dispose(){clear();for(const a of cars){a.root.removeFromParent();a.finish?.dispose();}for(const {g,mat} of shared){g.dispose();mat.dispose();}}
 };
}
