// Developer-only compatibility scene. No duplicated game simulation or runtime assets.
import * as T from '../../../game/src/vendor/three.mjs';
import {SuburbanHouseFactory} from '../../../game/src/assets/architecture/house.mjs';
import {sites,scale,grade,fitSite} from '../../../game/src/world/layout.mjs';

export const PROBE_SITE='A01';
export function createHillviewProbe(){
 const site=sites.find(s=>s.id===PROBE_SITE);
 if(!site||site.family!=='house'||site.entry!=='S')throw Error('Canonical probe parcel changed; revalidate framing');
 const factory=new SuburbanHouseFactory(T,{textureSize:128});
 const seed=48291+sites.indexOf(site)*7919;
 let house,ground;
 try{
  house=factory.createHouse({id:site.id,variant:site.variant,floors:site.storeys,seed,lod:0});
  house.setPowerState(false);
  const local=new T.Box3().setFromObject(house,true);
  const dimensions=local.getSize(new T.Vector3()).toArray();
  if(!fitSite(site.id,dimensions).fits)throw Error('Probe asset exceeds canonical parcel');
  // Same transform as native-sites.mjs for residential shells.
  house.rotation.y=Math.PI;
  const center=local.getCenter(new T.Vector3());
  center.y=local.min.y;
  center.applyAxisAngle(new T.Vector3(0,1,0),house.rotation.y);
  const x=site.center[0]*scale,z=site.center[1]*scale,y=grade(...site.center);
  house.position.set(x-center.x,y-center.y,z-center.z);
  house.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(house,true);
  const [x0,z0,x1,z1]=site.bounds.map(v=>v*scale);
  if(bounds.min.x<x0-.01||bounds.min.z<z0-.01||bounds.max.x>x1+.01||bounds.max.z>z1+.01)throw Error('Probe placement exceeds parcel');
  const scene=new T.Scene();
  scene.name='PZ_Hillview_A01_native_probe';
  scene.background=new T.Color(0xadb9c5);
  scene.add(house);
  // Diagnostic parcel floor only, not canonical terrain or gameplay.
  ground=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshStandardMaterial({color:0x626950,roughness:.91}));
  ground.rotation.x=-Math.PI/2;
  ground.position.set(x,y-.02,z);
  scene.add(ground);
  const sun=new T.DirectionalLight(0xffe4bc,3.2);
  sun.position.set(x-18,y+22,z+16);
  sun.target.position.set(x,y,z);
  scene.add(sun,sun.target,new T.HemisphereLight(0xc5d6ea,0x777264,.65));
  const camera=new T.PerspectiveCamera(46,16/9,.1,160);
  camera.position.set(x+13,y+5.2,z+19);
  camera.lookAt(x,y+2.2,z);
  let meshCount=0,dataTextures=0;
  const textures=new Set();
  house.traverse(o=>{
   if(!o.isMesh)return;
   meshCount++;
   if(!o.geometry?.isBufferGeometry)throw Error('Unsupported house geometry');
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m?.isMeshStandardMaterial||m.isShaderMaterial)throw Error('Unsupported house material');
    for(const t of [m.map,m.normalMap,m.roughnessMap])if(t?.isDataTexture)textures.add(t);
   }
  });
  dataTextures=textures.size;
  if(meshCount<=0||dataTextures<=0)throw Error('Real textured house required');
  scene.updateMatrixWorld(true);
  let disposed=false;
  return {scene,camera,house,site,meshCount,dataTextures,dispose(){
   if(disposed)return;
   disposed=true;scene.clear();ground.geometry.dispose();ground.material.dispose();factory.dispose();
  }};
 }catch(e){
  if(ground){ground.geometry.dispose();ground.material.dispose();}
  factory.dispose();throw e;
 }
}
