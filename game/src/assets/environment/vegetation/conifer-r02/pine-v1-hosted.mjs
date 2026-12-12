// Hosted geometry from the exact Pine V1 lab; no standalone rendering or canvas reads.
import {Structure,Textures} from './index.mjs';
import {buildPineV1} from './pine-v1.generated.mjs';
export function choosePineDetail(d,prior=2){
 if(!Number.isFinite(d))return prior;
 const n=d<9?0:d<22?1:2;
 return Math.abs(n-prior)===1&&Math.abs(d-[9,22][Math.min(n,prior)])<1.5?prior:n;
}
export function createPinePresentationPool(T){
 const bark=Textures.barkPixels(),map=Textures.textureFrom(T,bark.albedo,{repeat:true}),normal=Textures.textureFrom(T,bark.normal,{color:false,repeat:true});
 const materials={wood:new T.MeshStandardMaterial({vertexColors:true,map,normalMap:normal,roughness:.94}),leaf:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89,emissive:0x313625,emissiveIntensity:.12})};
 const depth=Object.fromEntries(Object.entries(materials).map(([k,m])=>[k,new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:m.side})]));
 const cache=new Map(),live=new Set();let closed=false;
 function prototype(graph,lod){
  const key=JSON.stringify([graph.id,graph.seed,graph.height,graph.width,lod]);
  if(cache.has(key))return cache.get(key);
  const variant=graph.dead?(graph.traits.broken?'broken':'dying'):graph.traits.density<.8?'dying':'healthy';
  const data=buildPineV1(T,{seed:graph.seed,variant,quality:['high','medium','low'][lod]});
  let radius=0,height=0;
  for(const b of [data.wood,data.leaf])for(let i=0;i<b.p.length;i+=3){radius=Math.max(radius,Math.hypot(b.p[i],b.p[i+2]));height=Math.max(height,b.p[i+1]);}
  if(!(radius>0&&height>0))throw Error('Empty pine geometry');
  const sx=graph.width*.5/radius,sy=graph.height/height,geometries={};
  for(const [k,b] of [['wood',data.wood],['leaf',data.leaf]])if(b.i.length){
   const g=new T.BufferGeometry();
   for(let i=0;i<b.p.length;i+=3){b.p[i]*=sx;b.p[i+1]*=sy;b.p[i+2]*=sx;}
   for(const [name,values,size] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2],['flex',b.flex,1],['aPhase',b.phase,1]])g.setAttribute(name,new T.Float32BufferAttribute(values,size));
   g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.boundingSphere.radius+=3;geometries[k]=g;
  }
  const e={geometries,triangles:Object.values(geometries).reduce((n,g)=>n+g.index.count/3,0),clusters:data.clusters,variant};cache.set(key,e);return e;
 }
 function create(id,initial=2,settings={}){
  if(closed)throw Error('Pine pool closed');
  const graph=Structure.createStructure(id,settings),group=new T.Group(),meshes={};
  group.name='Hillview Pine V1 '+id;group.userData.pinePresentation='interactive-pine-v1';
  let lod=Math.min(2,Math.max(0,initial)),entry=prototype(graph,lod),disposed=false;
  for(const [k,g] of Object.entries(entry.geometries)){const m=new T.Mesh(g,materials[k]);m.name='Pine V1 '+k;m.customDepthMaterial=depth[k];m.castShadow=lod<2;m.receiveShadow=true;meshes[k]=m;group.add(m);}
  const handle={group,graph,get lod(){return lod;},get stats(){return {triangles:entry.triangles,clusters:entry.clusters,lod,variant:entry.variant};},
   needsDetail(d){return choosePineDetail(d,lod)!==lod;},
   setView(d){if(disposed)return;const n=choosePineDetail(d,lod);if(n===lod)return;const next=prototype(graph,n);for(const [k,m] of Object.entries(meshes)){if(!next.geometries[k])throw Error('Pine LOD topology changed');m.geometry=next.geometries[k];m.castShadow=n<2;}entry=next;lod=n;},
   placementBounds(matrix){const r=graph.width/2+.02;return new T.Box3(new T.Vector3(-r,-.3,-r),new T.Vector3(r,graph.height+.02,r)).applyMatrix4(matrix);},
   dispose(){if(disposed)return;disposed=true;live.delete(handle);group.removeFromParent();group.clear();}};
  live.add(handle);return handle;
 }
 return {create,dispose(){if(closed)return;closed=true;for(const h of [...live])h.dispose();for(const e of cache.values())for(const g of Object.values(e.geometries))g.dispose();cache.clear();for(const m of [...Object.values(materials),...Object.values(depth),map,normal])m.dispose();}};
}
