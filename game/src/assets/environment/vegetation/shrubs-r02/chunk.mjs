/* Native donor buffer leases, chunk instancing and fit envelopes. The
 * extracted R02 generator and shader remain byte-identical to the donor. */
import {Structure,Geometry,Runtime} from './index.mjs';
import {HostedPlantLibrary} from './hosted-realism.mjs';
const hash=s=>[...String(s)].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261).toString(16).padStart(8,'0');
export const shrubIdentity=(owner,p)=>'shrub:r02:'+owner+':'+hash(p.identity);
export function shrubLOD(distance,quality='auto',prior=null){
 const limits=quality==='high'?[12,28]:quality==='low'?[0,12]:[8,21];let next=distance<limits[0]?0:distance<limits[1]?1:2;
 if(prior!==null&&Math.abs(next-prior)===1&&Math.abs(distance-limits[Math.min(next,prior)])<1.5)next=prior;
 return next;
}
export const shrubSeason=time=>['summer','autumn','winter','spring'][Math.floor(Math.max(0,time||0)/(90*86400))%4];
export function createShrubPool(T){
 const lib=new HostedPlantLibrary(T),footprints=new Map(),live=new Set();let closed=false;
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 function envelope(id,dimensions){
  const key=JSON.stringify([id,dimensions]);let cached=footprints.get(key);if(cached)return cached;
  const d=Structure.definition(id),small=d.kind>=4&&d.kind!==7,states=small?[{state:'mature'},{state:'trampled'},{state:'regrowing'},{state:'mature',cut:true}]:d.kind<2?[{state:'mature'},{state:'trimmed'}]:[{state:'mature'}];
  let radius=0,top=0,minY=Infinity;
  for(const state of states)for(let lod=0;lod<3;lod++){
   const g=Structure.createStructure(id,{...dimensions,...state}),meshes=Geometry.createPlantMesh(g,lod);
   for(const m of Object.values(meshes))for(let i=0;i<m.positions.length;i+=3){const [x,y,z]=m.positions.slice(i,i+3);radius=Math.max(radius,Math.hypot(x,z));top=Math.max(top,y);minY=Math.min(minY,y);}
  }
  cached={radius,top,minY,kind:d.kind,seed:d.seed};footprints.set(key,cached);return cached;
 }
 function fit(owner,p,heightAt,normalAt){
  const dimensions=p.dimensions??{},e=envelope(p.id,dimensions),normal=normalAt(p.x,p.z);if(!normal.every(Number.isFinite)||normal[1]<.96)return null;
  const tilt=Math.sqrt(Math.max(0,1-normal[1]**2)),wind=.12+.09*e.top,extent=e.radius+e.top*tilt+wind;
  // Preserve natural proportions. Reject a full-size hedge that doesn't fit;
  // compact decorative species may be uniformly adjusted at most 20%.
  const scale=p.hedge?1:Math.min(1,(p.pad-.015)/extent);if(extent*scale>p.pad+.0001||scale<.8)return null;
  const y=heightAt(p.x,p.z),orientation=new T.Quaternion().setFromUnitVectors(up,new T.Vector3(...normal)).multiply(new T.Quaternion().setFromAxisAngle(up,p.yaw));
  const pos=[p.x,y+.012,p.z],id=shrubIdentity(owner,p),support=hash(JSON.stringify([p.id,p.x,p.z,p.yaw,p.pad,dimensions,normal.map(x=>Math.round(x*1e5)),scale,y]));
  // Check the four oriented ground-contact extents against real terrain.
  // Do not lift the whole plant to hide a steep or irregular footprint.
  const g=Structure.createStructure(p.id,{...dimensions}),rx=Math.min(e.radius,g.width*.4)*scale,rz=Math.min(e.radius,g.depth*.4)*scale;
  for(const x of [-rx,rx])for(const z of [-rz,rz]){const q=new T.Vector3(x,0,z).applyQuaternion(orientation).add(new T.Vector3(...pos));if(Math.abs(q.y-heightAt(q.x,q.z))>.16)return null;}
  const block=p.hedge&&g.collision?.type==='box'?{x:p.x,z:p.z,y:y-.07,h:g.collision.size[1]*scale+.14,hx:g.collision.size[0]*scale/2,hz:g.collision.size[2]*scale/2,yaw:p.yaw}:null;
  return {id,asset:p.id,seed:e.seed,support,placement:p,dimensions,position:pos,quaternion:orientation.toArray(),scale,kind:e.kind,block,baseGraph:g,graph:g,lod:null,detailKey:null};
 }
 function buildChunk(parent,rows){
  if(closed)throw Error('Shrub pool closed');
  const group=new T.Group();group.name='Hillview shrubs R02 chunk';parent.updateWorldMatrix(true,false);group.matrix.copy(parent.matrixWorld).invert();group.matrixAutoUpdate=false;parent.add(group);const batches=new Map();let disposed=false;
  function drop(b){for(const m of b.meshes){m.removeFromParent();m.dispose();}lib.release(b.entry);}
  function refresh(desired,quality){
   if(disposed)throw Error('Shrub chunk disposed');
   const wanted=new Map();
   for(const d of desired){if(d.hidden)continue;const k=JSON.stringify([d.row.asset,d.lod,d.options]);let v=wanted.get(k);if(!v){v={...d,rows:[]};wanted.set(k,v);}v.rows.push(d.row);}
   const staged=new Map();
   try{
    for(const [key,w] of wanted){
     const ids=w.rows.map(r=>r.id).join(','),existing=batches.get(key);
     if(existing?.ids===ids)continue;
     const entry=lib.acquire(w.row.asset,w.lod,w.options),meshes=[],b={entry,meshes,ids,rows:w.rows,lod:w.lod};staged.set(key,b);
     for(const [name,g] of Object.entries(entry.geometries)){
      const mesh=new T.InstancedMesh(g,entry.materials[name],w.rows.length);mesh.name='Shrubs R02 '+w.row.asset+' '+name;mesh.customDepthMaterial=entry.depth[name];mesh.castShadow=quality!=='low'&&w.lod===0;mesh.receiveShadow=true;
      for(let i=0;i<w.rows.length;i++){const r=w.rows[i];dummy.position.fromArray(r.position);dummy.quaternion.fromArray(r.quaternion);dummy.scale.setScalar(r.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.55;meshes.push(mesh);
     }
    }
   }catch(e){for(const b of staged.values())drop(b);throw e;}
   for(const [key,b] of [...batches])if(!wanted.has(key)||staged.has(key)){drop(b);batches.delete(key);}
   for(const [key,b] of staged){batches.set(key,b);group.add(...b.meshes);}
   for(const b of batches.values())for(const mesh of b.meshes)mesh.castShadow=quality!=='low'&&b.lod===0;
  }
  function dispose(){if(disposed)return;disposed=true;for(const b of batches.values())drop(b);batches.clear();group.removeFromParent();group.clear();live.delete(handle);}
  const handle={group,rows,refresh,dispose,stats(){let draws=0,triangles=0,selected=0;for(const b of batches.values()){selected+=b.rows.length;for(const mesh of b.meshes){draws++;triangles+=mesh.geometry.index.count/3*mesh.count;}}return {plants:rows.length,selected,draws,triangles,batches:batches.size};}};live.add(handle);return handle;
 }
 return {fit,buildChunk,structure:Structure.createStructure,applyEvent:Runtime.applyEvent,initialState:Runtime.initialState,setWind:(...args)=>lib.setWind(...args),stats:()=>({chunks:live.size,leases:[...lib.cache.values()].reduce((n,e)=>n+e.refs,0),prototypes:lib.cache.size,footprints:footprints.size}),dispose(){if(closed)return;closed=true;for(const c of [...live])c.dispose();lib.dispose();footprints.clear();}};
}
