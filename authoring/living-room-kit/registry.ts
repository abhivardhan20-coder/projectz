import { Box3, Group, Matrix4, Mesh, Object3D, OrthographicCamera, PerspectiveCamera, Quaternion, Vector3, type Camera } from 'three';
import { furnitureDefinitions } from './furniture';
import { decorDefinitions } from './decor';
import { createBuildContext, ResourceCache } from './resources';
import { hashString } from './geometry';
import type { AssetDefinition, AssetInstance, AssetState, BoundsData, ColliderDescriptor, CreateOptions, Detail, SerializedAsset, Vec3 } from './types';

const vector=new Vector3();
export function boundsData(box:Box3):BoundsData {return {min:box.min.toArray() as Vec3,max:box.max.toArray() as Vec3,size:box.getSize(new Vector3()).toArray() as Vec3};}
/** Measure vertices, including active morphs, relative to an explicit stable root. */
function assembledMatrix(object:Object3D,relativeTo:Object3D):Matrix4 {
  const matrix=new Matrix4();let current:Object3D|null=object;
  while(current&&current!==relativeTo){const position=current.userData.assemblyPosition?new Vector3().fromArray(current.userData.assemblyPosition):current.position;matrix.premultiply(new Matrix4().compose(position,current.quaternion,current.scale));current=current.parent;}
  return matrix;
}
export function measureBounds(group:Object3D,relativeTo:Object3D=group,assembled=false):BoundsData {
  relativeTo.updateWorldMatrix(true,true);group.updateWorldMatrix(true,true);
  const inverse=new Matrix4().copy(relativeTo.matrixWorld).invert(),bounds=new Box3();
  const visibleWalk=(o:Object3D,visit:(o:Object3D)=>void)=>{visit(o);for(const child of o.children)if(child.visible)visibleWalk(child,visit);};
  visibleWalk(group,o=>{if(!(o instanceof Mesh))return;const a=o.geometry.getAttribute('position');if(!a)return;const matrix=assembled?assembledMatrix(o,relativeTo):new Matrix4().multiplyMatrices(inverse,o.matrixWorld);
    for(let i=0;i<a.count;i++){o.getVertexPosition(i,vector);bounds.expandByPoint(vector.applyMatrix4(matrix));}
  });
  if(bounds.isEmpty())bounds.set(new Vector3(),new Vector3());return boundsData(bounds);
}
export function geometryStats(group:Object3D):{triangles:number;meshes:number;vertices:number} {
  let triangles=0,meshes=0,vertices=0;
  const visibleWalk=(o:Object3D,visit:(o:Object3D)=>void)=>{visit(o);for(const child of o.children)if(child.visible)visibleWalk(child,visit);};
  visibleWalk(group,o=>{if(o instanceof Mesh){meshes++;const g=o.geometry;vertices+=g.getAttribute('position')?.count??0;triangles+=(g.index?g.index.count:g.getAttribute('position')?.count??0)/3;}});
  return {triangles:Math.round(triangles),meshes,vertices};
}

export interface KitOptions { resourceCache?:ResourceCache;seed?:number;lodPixels?:[number,number];lodHysteresis?:number }
export class LivingRoomKit {
  readonly cache:ResourceCache;readonly definitions:AssetDefinition[]=[...furnitureDefinitions,...decorDefinitions];
  readonly seed:number;private serial=0;private active=new Set<AssetInstance>();
  private pixels:[number,number];private hysteresis:number;
  constructor(options:KitOptions={}){this.cache=options.resourceCache??new ResourceCache();this.seed=options.seed??42;this.pixels=options.lodPixels??[170,65];this.hysteresis=options.lodHysteresis??.15;}
  create(assetId:string,options:CreateOptions={}):AssetInstance {
    const definition=this.definitions.find(d=>d.id===assetId);if(!definition)throw new Error(`Unknown asset: ${assetId}`);
    const instanceId=options.instanceId??`${assetId}_${++this.serial}`,seed=options.seed??hashString(`${this.seed}:${instanceId}`),wear=Math.max(0,Math.min(1,options.wear??.15)),finish=options.finish??'reference';
    const root=new Group();root.name=instanceId;root.userData={assetId,instanceId,seed,version:definition.version};
    const render=new Group();render.name='render';root.add(render);const anchors=new Group();anchors.name='semantic_anchors';root.add(anchors);
    const scope=this.cache.createScope();
    const levels=([0,1,2] as Detail[]).map(lod=>{const visual=definition.build(createBuildContext(scope,lod,seed,wear,finish));visual.group.name=`LOD${lod}`;render.add(visual.group);return visual;});
    const sockets=structuredClone(definition.sockets);
    for(const socket of sockets){const anchor=new Group();anchor.name=`socket:${socket.id}`;anchor.position.fromArray(socket.position);anchor.quaternion.fromArray(socket.orientation);anchor.userData.socket=socket;anchors.add(anchor);}
    let state:AssetState={...definition.defaultState},mode:Detail|'auto'=options.lod??'auto',current:Detail=0,released=false;
    const explodeParts: {object:Object3D;position:Vector3;delta:Vector3}[]=[];
    for(const l of levels)l.group.traverse(o=>{if(o.userData.explodeVector){o.userData.assemblyPosition=o.position.toArray();explodeParts.push({object:o,position:o.position.clone(),delta:new Vector3().fromArray(o.userData.explodeVector)});}});
    const selectLOD=(index:Detail)=>{current=index;levels.forEach((l,i)=>l.group.visible=i===index);instance.currentLOD=index;};
    const apply=()=>{for(const visual of levels)visual.applyState?.(state);root.updateMatrixWorld(true);};
    const setState=(patch:Partial<AssetState>)=>{
      for(const [key,value] of Object.entries(patch)){
        if(value===undefined)continue;
        if(key==='curtainOpenness'){const v=Math.max(0,Math.min(1,Number(value)));state.curtainLeft=v;state.curtainRight=v;continue;}
        if(!(key in definition.defaultState))continue;
        state[key]=typeof definition.defaultState[key]==='number'?(key==='bookCount'?Math.round(Math.max(1,Math.min(6,Number(value)))):Math.max(0,Math.min(1,Number(value)))):typeof definition.defaultState[key]==='boolean'?Boolean(value):String(value);
      }apply();
    };
    const instance:AssetInstance={assetId,instanceId,seed,root,render,anchors,definition,levels,currentLOD:0,
      canonicalBounds:{min:[-definition.dimensions.width/2,0,-definition.dimensions.depth/2],max:[definition.dimensions.width/2,definition.dimensions.height,definition.dimensions.depth/2],size:[definition.dimensions.width,definition.dimensions.height,definition.dimensions.depth]},
      measuredBounds:{min:[0,0,0],max:[0,0,0],size:[0,0,0]},
      stateBounds:()=>measureBounds(levels[0].group,root,true),sockets,
      getColliders:()=>{
        root.updateWorldMatrix(true,true);const inverse=new Matrix4().copy(root.matrixWorld).invert();
        return definition.colliders.map(c=>{
          const d:ColliderDescriptor=structuredClone(c);if(c.owner){const owner=levels[0].group.getObjectByName(c.owner);if(owner){const matrix=assembledMatrix(owner,root);d.position=new Vector3(...c.position).applyMatrix4(matrix).toArray() as Vec3;const rot=new Quaternion();matrix.decompose(new Vector3(),rot,new Vector3());if(c.orientation)rot.multiply(new Quaternion(...c.orientation));d.orientation=rot.toArray() as [number,number,number,number];delete d.owner;}}
          return d;
        });
      },setState,getState:()=>({...state}),
      setLOD:next=>{mode=next;if(next!=='auto')selectLOD(next);},
      updateLOD:(camera:Camera,height:number)=>{
        if(mode!=='auto'||released)return;root.getWorldPosition(vector);const maxSize=Math.max(definition.dimensions.width,definition.dimensions.height,definition.dimensions.depth);
        let px=500;
        if(camera instanceof PerspectiveCamera){const distance=Math.max(.1,camera.getWorldPosition(new Vector3()).distanceTo(vector));px=maxSize*height/(2*Math.tan(camera.fov*Math.PI/360)*distance);}
        else if(camera instanceof OrthographicCamera)px=maxSize*height*camera.zoom/(camera.top-camera.bottom);
        const h=this.hysteresis;let next=current;
        if(current===0&&px<this.pixels[0]*(1-h))next=1;
        if(current===1&&px>this.pixels[0]*(1+h))next=0;
        if(current===1&&px<this.pixels[1]*(1-h))next=2;
        if(current===2&&px>this.pixels[1]*(1+h))next=1;
        if(next!==current)selectLOD(next);
      },
      setExploded:amount=>{for(const part of explodeParts)part.object.position.copy(part.position).addScaledVector(part.delta,Math.max(0,Math.min(1,amount)));apply();},
      getComponent:name=>levels[current].group.getObjectByName(name),
      serialize:()=>({assetId,version:definition.version,instanceId,seed,wear,finish,position:root.position.toArray() as Vec3,rotation:root.quaternion.toArray() as [number,number,number,number],state:{...state},lod:mode}),
      release:()=>{if(released)return;released=true;root.removeFromParent();root.clear();scope.release();this.active.delete(instance);}
    };
    apply();instance.measuredBounds=measureBounds(levels[0].group,root);
    if(assetId.startsWith('LR_WallFrame_')){const d=definition.dimensions;instance.canonicalBounds={min:[-d.width/2,-d.height/2,0],max:[d.width/2,d.height/2,d.depth],size:[d.width,d.height,d.depth]};}
    if(assetId==='LR_CurtainSet'){const d=definition.dimensions;instance.canonicalBounds={min:[-d.width/2,.025-d.height,0],max:[d.width/2,.025,d.depth],size:[d.width,d.height,d.depth]};}
    setState(options.state??{});selectLOD(mode==='auto'?0:mode);this.active.add(instance);return instance;
  }
  restore(data:SerializedAsset):AssetInstance {const i=this.create(data.assetId,{...data,state:data.state});i.root.position.fromArray(data.position);i.root.quaternion.fromArray(data.rotation);return i;}
  releaseAll():void {for(const i of [...this.active])i.release();}
  manifest(){return {schemaVersion:1,kitVersion:'1.0.0',threeVersion:'0.180.0',units:'meters',up:'+Y',front:'+Z',grid:.10,assets:this.definitions.map(def=>{const instance=this.create(def.id,{instanceId:`manifest:${def.id}`,seed:42,lod:0});const {build,...definition}=def;const result={...definition,canonicalDimensions:def.dimensions,measuredBounds:instance.measuredBounds,stateBounds:instance.stateBounds(),lods:instance.levels.map((l,i)=>({level:i,...geometryStats(l.group)}))};instance.release();return result;})};}
}
export const createLivingRoomKit=(options:KitOptions={})=>new LivingRoomKit(options);
