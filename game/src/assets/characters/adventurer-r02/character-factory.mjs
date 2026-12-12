/* Adventurer R02 adapter for the existing native typed scene format.
 * The archived GLB's inverse binds already contain the source mesh transform.
 * Do not apply the generic template's world bind a second time. */
import * as T from '../../../vendor/three.mjs';
import {createNativeTemplate,loadNativeTemplate} from '../../native/native-asset.mjs';
import {validateNativeDescriptor,validateNativeBuffer} from '../../native/native-security.mjs';
import {upgrade} from './surface-detail.mjs';
const fail=(ok,message)=>{if(!ok)throw Error('Adventurer R02: '+message);};
const socketNames={'hand.left':'Wrist.L','hand.right':'Wrist.R',head:'Head',chest:'Chest',back:'Chest',waist:'Hips','hip.left':'UpperLeg.L','hip.right':'UpperLeg.R'};
function check(meta){
 fail(meta?.id==='PZ_Adventurer_R02'&&meta.extras?.adventurerSourceBind==='identity','wrong native descriptor');
 fail(meta.stats.triangles===50792&&meta.skins.length===5&&meta.clips.length===24&&meta.geometries.length===64&&meta.skins.every(s=>s.joints.length===62),'source inventory changed');
}
export function adaptAdventurerTemplate(base){
 check(base.meta);const variants=new Map();let retired=false;
 function material(original,part){
  const scale=part==='Backpack'?26.076885:100,key=original.uuid+':'+scale;
  if(!variants.has(key)){const m=original.clone();upgrade(m,part);variants.set(key,m);}return variants.get(key);
 }
 function instantiate({firstPerson=false}={}){
  fail(!retired,'template disposed');const instance=base.instantiate();
  try{
   const {root,nodes,clips,skeletons}=instance,parts=new Map(),bones=new Map(),sockets=new Map();
   base.meta.nodes.forEach((n,i)=>{
    if(n.skin===null||n.skin===undefined)return;
    const part=nodes[i];parts.set(n.name,part);
    for(const mesh of part.children){
     if(!mesh.isSkinnedMesh)continue;
     mesh.bind(skeletons[n.skin],new T.Matrix4());mesh.material=material(mesh.material,n.name);
     // Only this explicitly selected local instance can bypass skin culling.
     // Other consumers get animated bounds refreshed before visibility tests.
     mesh.frustumCulled=!firstPerson;
     mesh.computeBoundingBox();mesh.computeBoundingSphere();
    }
   });
   root.updateMatrixWorld(true);for(const b of skeletons[0].bones){fail(!bones.has(b.name),'duplicate bone '+b.name);bones.set(b.name,b);}
   // These are bone-origin sockets, not certified grip/garment offsets.
   // Inverse scale makes a child metre-sized despite the 100x armature.
   for(const [semantic,name] of Object.entries(socketNames)){
    const bone=bones.get(name);fail(bone,'missing joint '+name);
    const socket=new T.Group();socket.name='Adventurer socket '+semantic;
    const scale=bone.getWorldScale(new T.Vector3());
    socket.scale.set(1/scale.x,1/scale.y,1/scale.z);bone.add(socket);sockets.set(semantic,socket);
   }
   const byName=new Map(clips.map(c=>[c.name.split('|').at(-1),c]));fail(byName.size===24,'duplicate clip basename');
   let pack=false,view=firstPerson,visible=true,done=false;
   function apply(){
    root.visible=visible;
    for(const [name,part] of parts)part.visible=name==='Backpack'?pack&&!view:!view||name==='Adventurer_Feet'||name==='Adventurer_Legs';
   }
   function refreshBounds(){root.updateMatrixWorld(true);root.traverse(o=>{if(o.isSkinnedMesh&&o.frustumCulled){o.computeBoundingBox();o.computeBoundingSphere();}});}
   apply();
   return {...instance,parts,bones,sockets,byName,refreshBounds,setFirstPerson(v){view=!!v;apply();},setBackpackVisible(v){pack=!!v;apply();},setVisible(v){visible=!!v;apply();},stats:()=>({triangles:base.meta.stats.triangles,primitives:64,materials:variants.size,joints:bones.size,clips:byName.size,backpack:parts.get('Backpack')?.visible===true,firstPerson:view,visible:root.visible}),dispose(){if(done)return;done=true;instance.dispose();}};
  }catch(error){instance.dispose();throw error;}
 }
 return {meta:base.meta,instantiate,get active(){return base.active;},dispose(){if(retired)return true;if(base.active)return false;if(!base.dispose())return false;for(const m of variants.values())m.dispose();variants.clear();retired=true;return true;}};
}
export function createAdventurerTemplate(meta,bytes){
 check(validateNativeDescriptor(meta));validateNativeBuffer(meta,bytes);
 return adaptAdventurerTemplate(createNativeTemplate(meta,bytes));
}
export async function loadAdventurerTemplate(url='/assets/adventurer-r02/PZ_Adventurer_R02.json',options){
 const base=await loadNativeTemplate(url,options);
 try{return adaptAdventurerTemplate(base);}catch(error){base.dispose();throw error;}
}
