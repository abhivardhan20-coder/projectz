import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMaterials, disposeGraph } from './materials';
import type { AssetDefinition, InstanceOptions, BuiltAsset, LODLevel, SavedAsset, ApplianceState, Command, SocketDef, ColliderDef, SurfaceDef, Vec3 } from './types';

export const KIT_VERSION='1.0.0';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function towelCountOf(value?:number):number {
  const count=value===undefined?3:value;
  if(!Number.isInteger(count)||count<1||count>5)throw new Error('towelCount must be an integer from 1 to 5.');
  return count;
}
type Template={root:THREE.Group; sockets:SocketDef[];colliders:ColliderDef[];surfaces:SurfaceDef[];notes:string[];refs:number;};

/** Merge immutable mesh leaves per material, keeping source-component triangle ranges. */
function batchVisual(group:THREE.Group): void {
  group.updateMatrixWorld(true);
  const inverse=new THREE.Matrix4().copy(group.matrixWorld).invert();
  const batches=new Map<THREE.Material,{geometries:THREE.BufferGeometry[];names:{name:string;firstTriangle:number;triangles:number}[];count:number}>();
  group.traverse(object=>{
    const mesh=object as THREE.Mesh;if(!mesh.isMesh || Array.isArray(mesh.material) || (mesh as THREE.InstancedMesh).isInstancedMesh)return;
    const geom=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geom.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));
    for(const key of Object.keys(geom.attributes))if(!['position','normal','uv'].includes(key))geom.deleteAttribute(key);
    if(!geom.attributes.normal)geom.computeVertexNormals();
    if(!geom.attributes.uv)geom.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geom.attributes.position.count*2),2));
    geom.clearGroups();
    let b=batches.get(mesh.material);if(!b){b={geometries:[],names:[],count:0};batches.set(mesh.material,b);}
    const triangles=geom.attributes.position.count/3;
    b.geometries.push(geom);b.names.push({name:mesh.name||'Component',firstTriangle:b.count,triangles});b.count+=triangles;
  });
  // Instancing is uncommon in build factories; retain it rather than flatten incorrectly.
  const preserved:THREE.Object3D[]=[];group.traverse(o=>{if((o as THREE.InstancedMesh).isInstancedMesh){const clone=o.clone();new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld).decompose(clone.position,clone.quaternion,clone.scale);preserved.push(clone);}});
  group.clear();
  for(const [material,b] of batches){const geometry=mergeGeometries(b.geometries,false);for(const g of b.geometries)g.dispose();if(!geometry)continue;geometry.computeBoundingBox();geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,material);mesh.name=b.names.length===1?b.names[0].name:`${material.name.split('/').pop()} · ${b.names.length} components`;mesh.userData.components=b.names;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
  if(preserved.length)group.add(...preserved);
}

function makeTemplate(def:AssetDefinition,options:InstanceOptions):Template {
  const root=new THREE.Group();root.name=def.id;
  const materials=createMaterials(options.finish,options.wear);
  const semantic=new Map<string,THREE.Group>();
  const body=new THREE.Group();body.name='body';root.add(body);semantic.set('body',body);
  let first:BuiltAsset|undefined;
  for(const lod of [0,1,2] as const){
    const built=def.build({lod,mats:materials,seed:options.seed??42,wear:options.wear??.12,shelfCount:options.shelfCount,towelCount:options.towelCount});
    if(!first)first=built;
    const parts=built.parts??{};
    for(const [name,part]of Object.entries(parts)){
      built.root.remove(part);
      let pivot=semantic.get(name);
      if(!pivot){pivot=new THREE.Group();pivot.name=name;pivot.position.copy(part.position);pivot.quaternion.copy(part.quaternion);pivot.scale.copy(part.scale);pivot.userData.restPosition=pivot.position.toArray();pivot.userData.restRotation=[pivot.rotation.x,pivot.rotation.y,pivot.rotation.z];semantic.set(name,pivot);root.add(pivot);}
      const visual=new THREE.Group();visual.name=`${name}_LOD${lod}`;visual.userData.lod=lod;while(part.children.length)visual.add(part.children[0]);batchVisual(visual);visual.visible=lod===0;pivot.add(visual);
    }
    const visual=new THREE.Group();visual.name=`body_LOD${lod}`;visual.userData.lod=lod;while(built.root.children.length)visual.add(built.root.children[0]);batchVisual(visual);visual.visible=lod===0;body.add(visual);
  }
  const sockets=first?.sockets??[];
  const socketRoot=new THREE.Group();socketRoot.name='sockets';root.add(socketRoot);
  for(const socket of sockets){const node=new THREE.Object3D();node.name=`socket:${socket.id}`;node.position.fromArray(socket.position);node.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...socket.direction).normalize());socket.orientation=node.quaternion.toArray() as [number,number,number,number];node.userData.socket={...socket};socketRoot.add(node);}
  root.userData.assetId=def.id;
  // Dispose material definitions not actually referenced by a visual, including their unique maps.
  const used=new Set<THREE.Material>();root.traverse(o=>{const m=(o as THREE.Mesh).material;if(m)(Array.isArray(m)?m:[m]).forEach(v=>used.add(v));});
  const usedMaps=new Set<THREE.Texture>();for(const m of used)for(const v of Object.values(m))if(v instanceof THREE.Texture)usedMaps.add(v);
  for(const m of Object.values(materials))if(!used.has(m)){for(const v of Object.values(m))if(v instanceof THREE.Texture&&!usedMaps.has(v))v.dispose();m.dispose();}
  return {root,sockets,colliders:first?.colliders??[],surfaces:first?.surfaces??[],notes:first?.notes??[],refs:0};
}

export class ResourceManager {
  private templates=new Map<string,Template>();
  acquire(def:AssetDefinition,options:InstanceOptions):{template:Template;release:()=>void}{
    const towelCount=towelCountOf(options.towelCount);
    const geometrySeed=/TowelStack|FoldedTowel/.test(def.id)?options.seed??42:42;
    const key=JSON.stringify([def.id,options.finish??'reference',options.wear??.12,options.shelfCount??5,towelCount,geometrySeed]);
    let template=this.templates.get(key);if(!template){template=makeTemplate(def,{...options,seed:geometrySeed,towelCount});this.templates.set(key,template);}template.refs++;
    let released=false;
    return {template,release:()=>{if(released)return;released=true;template!.refs--;if(!template!.refs){disposeGraph(template!.root);this.templates.delete(key);}}};
  }
  get stats(){return {templates:this.templates.size,references:[...this.templates.values()].reduce((s,t)=>s+t.refs,0)};}
}

export function visibleLocalBounds(root:THREE.Object3D):THREE.Box3 {
  root.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),bounds=new THREE.Box3();
  root.traverseVisible(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh)return;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox!;
    const matrix=new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld);
    if((mesh as THREE.InstancedMesh).isInstancedMesh){const im=mesh as THREE.InstancedMesh,instance=new THREE.Matrix4();for(let i=0;i<im.count;i++){im.getMatrixAt(i,instance);bounds.union(b.clone().applyMatrix4(matrix.clone().multiply(instance)));}}
    else bounds.union(b.clone().applyMatrix4(matrix));});return bounds;
}

export function visualStats(root:THREE.Object3D){let triangles=0,meshes=0;root.traverseVisible(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;meshes++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*((m as THREE.InstancedMesh).isInstancedMesh?(m as THREE.InstancedMesh).count:1);});return {triangles:Math.round(triangles),meshes};}

export class AssetInstance {
  readonly root:THREE.Group;readonly instanceId:string;readonly sockets:SocketDef[];readonly colliders:ColliderDef[];readonly surfaces:SurfaceDef[];readonly notes:string[];readonly parts:Record<string,THREE.Group>={};
  readonly seed:number;readonly wear:number;readonly finish:string;readonly shelfCount:number;readonly towelCount:number;
  readonly state:ApplianceState={power:false,cycle:'idle',progress:0,door:0,drawer:0,hatch:0,filter:0,drumAngle:0,speed:0};
  fixedLOD:LODLevel|null=0;currentLOD:LODLevel=0;exploded=0;released=false;
  private targets={door:0,drawer:0,hatch:0,filter:0};private releaseResources:()=>void;private displays:THREE.MeshStandardMaterial[]=[];
  private releaseCallback?:()=>void;
  constructor(readonly definition:AssetDefinition,options:InstanceOptions,resources:ResourceManager,onRelease?:()=>void){
    this.instanceId=options.instanceId??`${definition.id}_${options.seed??42}`;this.seed=options.seed??42;this.wear=options.wear??.12;this.finish=options.finish??'reference';this.shelfCount=options.shelfCount??5;this.towelCount=towelCountOf(options.towelCount);this.releaseCallback=onRelease;
    const shared=resources.acquire(definition,options);this.releaseResources=shared.release;this.root=shared.template.root.clone(true);this.root.name=this.instanceId;this.root.userData.instanceId=this.instanceId;
    this.sockets=structuredClone(shared.template.sockets);this.colliders=structuredClone(shared.template.colliders);this.surfaces=structuredClone(shared.template.surfaces);this.notes=[...shared.template.notes];
    for(const child of this.root.children)if(child.name!=='sockets')this.parts[child.name]=child as THREE.Group;
    this.root.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh&&!Array.isArray(mesh.material)&&mesh.material.name==='LU/display'){const mat=(mesh.material as THREE.MeshStandardMaterial).clone();mesh.material=mat;this.displays.push(mat);}});
  }
  get isAppliance(){return this.definition.category==='appliance';}
  command(command:Command):{ok:boolean;message:string}{
    if(this.released)return {ok:false,message:'This instance has been released.'};
    if(!this.isAppliance)return {ok:false,message:'This prop has no appliance controls.'};
    const state=this.state;
    if(command.type==='setPower'){state.power=command.enabled;if(!state.power&&state.cycle==='running')state.cycle='stopping';return {ok:true,message:state.power?'Power connected.':'Power disconnected; drum stopping.'};}
    if(command.type==='start'){
      if(!state.power)return {ok:false,message:'Connect power before starting.'};
      if(this.exploded>0)return {ok:false,message:'Reassemble the asset before starting.'};
      if(Math.max(state.door,state.drawer,state.filter,state.hatch,this.targets.door,this.targets.drawer,this.targets.filter,this.targets.hatch)>.005)return {ok:false,message:'Close the door and all access parts first.'};
      if(state.cycle==='running')return {ok:false,message:'Cycle already running.'};
      if(state.cycle==='stopping')return {ok:false,message:'Wait for the drum to stop.'};
      state.progress=0;state.cycle='running';return {ok:true,message:'Preview cycle started · 45 seconds.'};
    }
    if(command.type==='stop'){if(state.cycle==='running')state.cycle='stopping';return {ok:true,message:'Drum stopping.'};}
    const map={setDoor:'door',setDrawer:'drawer',setHatch:'hatch',setFilter:'filter'} as const;
    const part=map[command.type];if(!this.parts[part])return {ok:false,message:`This asset has no ${part}.`};
    if(!Number.isFinite(command.value))return {ok:false,message:'Openness must be a finite number.'};
    this.targets[part]=clamp(command.value);
    if(this.targets[part]>0 && state.cycle==='running')state.cycle='stopping';
    return {ok:true,message:state.cycle==='stopping'?'Stopping before opening access.':`${part.charAt(0).toUpperCase()+part.slice(1)} ${command.value>0?'opening':'closing'}.`};
  }
  update(dt:number):void {
    if(this.released)return;dt=Number.isFinite(dt)?Math.min(Math.max(dt,0),5):0;
    const s=this.state;
    if(this.isAppliance){
      const targetSpeed=s.cycle==='running'&&s.power?1.65:0;s.speed=THREE.MathUtils.damp(s.speed,targetSpeed,3.6,dt);if(s.speed<.012)s.speed=0;
      if(s.cycle==='stopping'&&s.speed===0)s.cycle=s.progress>=1?'complete':'idle';
      if(s.cycle==='running'){s.progress=clamp(s.progress+dt/45);if(s.progress>=1-1e-9){s.progress=1;s.cycle='stopping';}}
      s.drumAngle=(s.drumAngle+s.speed*dt)%(Math.PI*2);
      for(const part of ['door','drawer','hatch','filter'] as const){if(this.targets[part]>s[part]&&s.speed>.012)continue;s[part]=THREE.MathUtils.damp(s[part],this.targets[part],9,dt);if(Math.abs(s[part]-this.targets[part])<.0001)s[part]=this.targets[part];}
      for(const mat of this.displays)mat.emissiveIntensity=s.power?(s.cycle==='running'?1.1:.6):.03;
    }
    this.applyTransforms();
  }
  private applyTransforms(){
    const s=this.state;
    for(const [name,p]of Object.entries(this.parts)){
      const pos=p.userData.restPosition??[0,0,0],rot=p.userData.restRotation??[0,0,0];p.position.fromArray(pos);p.rotation.set(...rot as Vec3);
      if(name==='door')p.rotation.y-=s.door*THREE.MathUtils.degToRad(108);
      if(name==='drum')p.rotation.z+=s.drumAngle;
      if(name==='drawer')p.position.z+=s.drawer*.19;
      if(name==='hatch')p.rotation.y-=s.hatch*THREE.MathUtils.degToRad(100);
      if(name==='filter')p.position.z+=s.filter*.23;
      // Only the presentation children move for exploded inspection. Semantic nodes stay assembled.
      for(const visual of p.children){const offset=name==='door'?.37:name==='drum'?.17:name==='drawer'?.30:name==='hatch'?.30:name==='filter'?.35:0;visual.position.z=offset*this.exploded;}
    }
  }
  setExploded(value:number){this.exploded=clamp(value);if(this.exploded&&this.state.cycle==='running')this.state.cycle='stopping';this.applyTransforms();}
  setLOD(level:LODLevel|null){this.fixedLOD=level;if(level!==null)this.selectLOD(level);}
  private selectLOD(level:LODLevel){this.currentLOD=level;for(const p of Object.values(this.parts))for(const v of p.children)if(typeof v.userData.lod==='number')v.visible=v.userData.lod===level;}
  updateLOD(camera:THREE.Camera,viewportHeight:number){if(this.fixedLOD!==null)return;
    const height=this.definition.id==='LU_TowelStack'?this.towelCount*.065:this.definition.dimensions[2],world=new THREE.Vector3();this.root.getWorldPosition(world);
    let pixels:number;if((camera as THREE.PerspectiveCamera).isPerspectiveCamera){const c=camera as THREE.PerspectiveCamera;const cameraWorld=c.getWorldPosition(new THREE.Vector3());pixels=height*viewportHeight/(2*Math.tan(THREE.MathUtils.degToRad(c.getEffectiveFOV()/2))*Math.max(.01,cameraWorld.distanceTo(world)));}else{const c=camera as THREE.OrthographicCamera;pixels=height*viewportHeight*c.zoom/(c.top-c.bottom);}
    let next=this.currentLOD;if(next===0&&pixels<145)next=1;else if(next===1&&pixels>180)next=0;else if(next===1&&pixels<48)next=2;else if(next===2&&pixels>65)next=1;if(next!==this.currentLOD)this.selectLOD(next);
  }
  get bounds(){return visibleLocalBounds(this.root);}
  getConnection(id:string){const def=this.sockets.find(s=>s.id===id);if(!def)throw new Error(`Unknown socket ${this.instanceId}/${id}`);this.root.updateWorldMatrix(true,true);const node=this.root.getObjectByName(`socket:${id}`)!;const position=node.getWorldPosition(new THREE.Vector3());const direction=new THREE.Vector3(...def.direction).transformDirection(this.root.matrixWorld);return {...def,position:position.toArray() as Vec3,direction:direction.toArray() as Vec3};}
  serialize():SavedAsset{return {assetId:this.definition.id,version:this.definition.version,instanceId:this.instanceId,seed:this.seed,wear:this.wear,finish:this.finish,shelfCount:this.shelfCount,towelCount:this.towelCount,position:this.root.position.toArray() as Vec3,rotation:[this.root.rotation.x,this.root.rotation.y,this.root.rotation.z],state:{...this.state}};}
  restore(record:SavedAsset){
    if(this.released)throw new Error('Cannot restore a released instance.');
    if(record.assetId!==this.definition.id||record.version!==this.definition.version)throw new Error('Saved asset/version does not match the factory.');
    if(towelCountOf(record.towelCount)!==this.towelCount)throw new Error('Saved towel count does not match this instance; restore through the kit to construct the matching variant.');
    const s=record.state;if(!s||!['idle','running','stopping','complete'].includes(s.cycle)||typeof s.power!=='boolean')throw new Error('Invalid saved appliance state.');
    for(const v of [s.progress,s.door,s.drawer,s.hatch,s.filter])if(!Number.isFinite(v)||v<0||v>1)throw new Error('Saved normalized values must be in [0,1].');
    if(!Number.isFinite(s.speed)||s.speed<0||s.speed>2||!Number.isFinite(s.drumAngle))throw new Error('Invalid saved drum motion.');
    if((s.cycle==='idle'||s.cycle==='complete')&&s.speed!==0)throw new Error('An idle or complete appliance must be stopped.');
    if(s.speed>0&&Math.max(s.door,s.drawer,s.hatch,s.filter)>0)throw new Error('Moving drums require closed access.');
    if(!this.isAppliance&&(s.power||s.cycle!=='idle'||s.progress!==0||s.speed!==0||s.drumAngle!==0||Math.max(s.door,s.drawer,s.hatch,s.filter)>0))throw new Error('Non-appliance props cannot restore appliance state.');
    if(s.cycle==='running'&&(!s.power||Math.max(s.door,s.drawer,s.hatch,s.filter)>0))throw new Error('Running state requires power and closed access.');
    for(const part of ['drawer','filter','hatch']as const)if(!this.parts[part]&&s[part]!==0)throw new Error(`Unsupported saved ${part} state.`);
    for(const vector of [record.position,record.rotation])if(vector.length!==3||!vector.every(Number.isFinite))throw new Error('Invalid saved transform.');
    Object.assign(this.state,s);this.targets={door:s.door,drawer:s.drawer,hatch:s.hatch,filter:s.filter};this.root.position.fromArray(record.position);this.root.rotation.set(...record.rotation);this.applyTransforms();
  }
  release(){if(this.released)return;this.released=true;this.root.removeFromParent();for(const m of this.displays)m.dispose();this.releaseResources();this.releaseCallback?.();}
}

export class LaundryKit {
  readonly instances=new Set<AssetInstance>();readonly resources:ResourceManager;private nextId=0;
  constructor(readonly definitions:AssetDefinition[],readonly seed=42,resources?:ResourceManager){this.resources=resources??new ResourceManager();}
  create(id:string,options:InstanceOptions={}):AssetInstance{const def=this.definitions.find(d=>d.id===id);if(!def)throw new Error(`Unknown laundry asset: ${id}`);let instance:AssetInstance;instance=new AssetInstance(def,{seed:this.seed,...options,instanceId:options.instanceId??`${id}_${++this.nextId}`},this.resources,()=>this.instances.delete(instance));this.instances.add(instance);return instance;}
  update(dt:number,camera?:THREE.Camera,viewportHeight=1000){for(const i of this.instances){i.update(dt);if(camera)i.updateLOD(camera,viewportHeight);}}
  restore(record:SavedAsset){const i=this.create(record.assetId,{instanceId:record.instanceId,seed:record.seed,wear:record.wear,finish:record.finish as InstanceOptions['finish'],shelfCount:record.shelfCount,towelCount:record.towelCount});try{i.restore(record);return i;}catch(e){i.release();throw e;}}
  release(){for(const i of [...this.instances])i.release();}
}
