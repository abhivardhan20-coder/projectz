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

/* Quantity-backed visual adapter for the existing resource-world ledger.
 * No new inventory ownership or harvesting rules. All possible remaining
 * quantities and both host resource LODs must fit the original envelope. */
export function fitGroundResource(T,library,models,Geometry,spec,originalBounds){
 const kinds=spec.asset==='RES_Branch'?[6]:['RES_Stone','RES_FlatStone'].includes(spec.asset)?[0,1]:spec.asset==='RES_ShortLog'?[5]:[];
 if(!kinds.length||spec.quantity<1||spec.quantity>3||spec.decorative||spec.legacy)return null;
 const targets=new Map();
 for(let n=1;n<=spec.quantity;n++)for(const lod of [1,2]){const b=originalBounds(lod,n);if(!b.size.every(v=>Number.isFinite(v)&&v>0))return null;targets.set(n+':'+lod,b.size);}
 const condition='weathered',candidates=[];
 for(const d of models.filter(d=>kinds.includes(d.kind))){
  // Surface-specific variants are never turned into pickups. Pebbles that
  // are too small to plausibly depict an existing stone unit fail the fit.
  const stats=[1,2].map(l=>Geometry.stats(Geometry.createMesh(d.id,l,{condition})));
  const min=[0,1,2].map(i=>Math.min(...stats.map(s=>s.min[i]))),max=[0,1,2].map(i=>Math.max(...stats.map(s=>s.max[i]))),dims=max.map((v,i)=>v-min[i]);
  for(const yaw of [0,Math.PI/2])for(const axis of [0,2]){
   const swapped=yaw!==0,unit=[swapped?dims[2]:dims[0],dims[1],swapped?dims[0]:dims[2]],gap=.003;
   let factor=1.15,valid=true;
   for(let n=1;n<=spec.quantity;n++)for(const lod of [1,2]){
    const target=targets.get(n+':'+lod),width=unit.map((v,i)=>i===axis?v*n:v);
    factor=Math.min(factor,...width.map((v,i)=>(target[i]-(i===axis?(n-1)*gap:0)-.001)/v));
   }
   if(factor<.82||!Number.isFinite(factor))continue;
   let error=0;
   for(let n=1;n<=spec.quantity;n++)for(const lod of [1,2]){
    const target=targets.get(n+':'+lod),width=unit.map((v,i)=>v*factor*(i===axis?n:1)+(i===axis?(n-1)*gap:0));
    if(width.some((v,i)=>v>target[i]+1e-7||v<target[i]*.42))valid=false;
    error+=width.reduce((a,v,i)=>a+(1-v/target[i])**2,0);
   }
   if(valid)candidates.push({d,min,max,unit,yaw,axis,factor,gap,error:error+Math.abs(1-factor)*.15});
  }
 }
 candidates.sort((a,b)=>a.error-b.error||a.d.id.localeCompare(b.d.id));const choice=candidates[0];if(!choice)return null;
 const root=new T.Group();root.name='Native resource projection '+spec.id;let qty=spec.quantity,lod=1,active=null,closed=false,bounds=null;
 function build(n,l){
  if(n===0)return {handle:null,bounds:{meshes:0,min:[0,0,0],max:[0,0,0],center:[0,0,0],size:[0,0,0]}};
  const {d,min,max,unit,yaw,axis,factor,gap}=choice,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),center=new T.Vector3((min[0]+max[0])/2,0,(min[2]+max[2])/2).applyQuaternion(q).multiplyScalar(factor),rows=[];
  for(let i=0;i<n;i++){
   const p=[-center.x,0,-center.z];p[axis]+=(i-(n-1)/2)*(unit[axis]*factor+gap);
   rows.push({id:spec.id+':'+i,asset:d.id,condition,x:p[0],y:0,z:p[2],quaternion:q.toArray(),scale:factor,solid:false});
  }
  const handle=createGroundClutterChunk(T,library,rows,{lod:l,limit:n});
  try{
   const b=new T.Box3().setFromObject(handle.group,true),size=b.getSize(new T.Vector3()).toArray(),target=targets.get(n+':'+l);
   if(b.isEmpty()||size.some((v,i)=>!Number.isFinite(v)||v>target[i]+.002)||Math.abs(b.min.y)>.002)throw Error('Natural resource escaped original envelope');
   return {handle,bounds:{meshes:handle.stats().draws,min:b.min.toArray(),max:b.max.toArray(),center:b.getCenter(new T.Vector3()).toArray(),size}};
  }catch(e){handle.dispose();throw e;}
 }
 function change(n,l){
  if(closed)return {ok:false,reason:'disposed'};
  if(!Number.isInteger(n)||n<0||n>spec.quantity||![1,2].includes(l))return {ok:false,reason:'invalid quantity or LOD'};
  if(bounds&&n===qty&&l===lod)return {ok:true};
  const next=build(n,l),old=active;active=next.handle;bounds=next.bounds;qty=n;lod=l;if(active)root.add(active.group);old?.dispose();return {ok:true};
 }
 try{change(qty,lod);}catch(e){active?.dispose();throw e;}
 return {root,visualAsset:choice.d.id,getBounds:()=>bounds,command(cmd){if(cmd?.type==='setQuantity')return change(cmd.value,lod);if(cmd?.type==='setLOD')return change(qty,cmd.value);return {ok:false,reason:'unsupported projection action'};},dispose(){if(closed)return;closed=true;root.removeFromParent();active?.dispose();root.clear();}};
}
