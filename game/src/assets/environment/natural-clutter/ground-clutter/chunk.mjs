/* Host-facing native chunk renderer. Donor meshes and texture/material
 * functions are reused without the lab's demo terrain, viewer or ledger.
 * Instance transforms use the planner's terrain-normal quaternion. */
export function createGroundClutterChunk(T,library,rows,{lod=2,limit=rows.length}={}){
 const group=new T.Group();group.name='Hillview natural clutter chunk';
 group.userData.hillviewAsset={key:'ground-clutter',id:'chunk'};
 let batches=[],detail=null,closed=false,last={instances:0,triangles:0,draws:0,prototypes:0,mergedBatches:0,instancedBatches:0};
 const retire=list=>{const errors=[];for(const b of list)for(const step of [()=>b.mesh.removeFromParent(),()=>b.mesh.dispose(),...(b.release?[b.release]:[])])try{step();}catch(e){errors.push(e);}if(errors.length)throw new AggregateError(errors,'Natural clutter batch disposal failed');};
 function setDetail(nextLOD,nextLimit){
  if(closed)throw Error('Ground clutter chunk disposed');
  if(!Number.isInteger(nextLOD)||nextLOD<0||nextLOD>3||!Number.isInteger(nextLimit)||nextLimit<0)throw Error('Invalid clutter detail');
  const key=nextLOD+':'+nextLimit;if(detail===key)return false;
  // Density never removes a physical obstacle. Deterministic ordering is
  // independent of streaming, weather, quality and the inventory ledger.
  const selected=rows.filter((r,i)=>r.solid||i<nextLimit),byPrototype=new Map();
  for(const row of selected){const id=row.asset,condition=row.condition,prototype=id+'|'+condition;
   if(!byPrototype.has(prototype))byPrototype.set(prototype,{id,condition,rows:[]});byPrototype.get(prototype).rows.push(row);}
  const stage=[],leases=[],dummy=new T.Object3D();let triangles=0;
  try{
   for(const p of byPrototype.values()){
    const e=library.acquire(p.id,nextLOD,{condition:p.condition});leases.push(e);triangles+=e.stats.triangles*p.rows.length;
    let first=true;
    for(const [name,geo] of Object.entries(e.geometries)){
     const mesh=new T.InstancedMesh(geo,e.materials[name],p.rows.length);
     const batch={mesh,release:first?()=>library.release(e):null};stage.push(batch);first=false;
     mesh.name='Natural '+p.id+' '+name;mesh.receiveShadow=true;mesh.castShadow=nextLOD===0&&p.rows.some(r=>r.solid);
     for(let i=0;i<p.rows.length;i++){const r=p.rows[i];dummy.position.set(r.x,r.y,r.z);dummy.quaternion.fromArray(r.quaternion);dummy.scale.setScalar(r.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
     mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
    }
    if(first)throw Error('Empty natural clutter prototype '+p.id);
   }
  }catch(error){const errors=[error];for(const {mesh} of stage)try{mesh.dispose();}catch(e){errors.push(e);}for(const e of leases.reverse())try{library.release(e);}catch(x){errors.push(x);}if(errors.length>1)throw new AggregateError(errors,'Ground clutter build rollback failed');throw error;}
  const old=batches;batches=stage;for(const b of stage)group.add(b.mesh);detail=key;
  last={instances:selected.length,triangles,draws:stage.length,prototypes:byPrototype.size,mergedBatches:0,instancedBatches:stage.length,lod:nextLOD,limit:nextLimit};
  retire(old);return true;
 }
 function dispose(){if(closed)return;closed=true;group.removeFromParent();try{retire(batches);}finally{batches=[];group.clear();}}
 try{setDetail(lod,limit);}catch(e){try{dispose();}catch(cleanup){throw new AggregateError([e,cleanup],'Natural clutter chunk rollback failed');}throw e;}
 return {group,rows,setDetail,stats:()=>({...last}),dispose};
}
