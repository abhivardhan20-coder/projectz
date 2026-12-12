/* Project Z custom native scene format. No GLTFLoader or runtime GLB parser. */
import * as T from '../../vendor/three.mjs';
import {loadOwnedNativePayload} from './native-payload.mjs';
import {nativeFilename,nativeAccessorEnd,nativeLimits,validateNativeDescriptor,validateNativeBuffer,readBoundedBytes,imageDimensions} from './native-security.mjs';
const arrays={Int8Array,Uint8Array,Int16Array,Uint16Array,Uint32Array,Float32Array};
const attr={POSITION:'position',NORMAL:'normal',TANGENT:'tangent',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',TEXCOORD_2:'uv2',COLOR_0:'color',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
const filter={9728:T.NearestFilter,9729:T.LinearFilter,9984:T.NearestMipmapNearestFilter,9985:T.LinearMipmapNearestFilter,9986:T.NearestMipmapLinearFilter,9987:T.LinearMipmapLinearFilter};
const wrap={33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping,10497:T.RepeatWrapping};
const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
const bufferOf=b=>b instanceof ArrayBuffer?b:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
function retire(resources){
 const errors=[];for(const resource of resources){try{resource.dispose();resources.delete(resource);}catch(error){errors.push(error);}}
 if(errors.length)throw new AggregateError(errors,'Native resource disposal failed');
}
function rollback(error,resources){try{retire(resources);}catch(cleanup){throw new AggregateError([error,cleanup],'Native construction rollback failed');}throw error;}
export function createNativeTemplate(meta,bytes,{images=[]}={}){
  require(meta.format==='PZ-native-v1','Unknown native format');
  const buffer=bufferOf(bytes), a=meta.arrays.map(d=>{const end=nativeAccessorEnd(d),C=arrays[d.type];require(end<=buffer.byteLength,'Invalid native accessor');return new C(buffer,d.offset,d.count*d.size)});
  const owned=new Set(),textures=new Map(), texture=(info,srgb=false)=>{
    if(!info)return null;const key=JSON.stringify([info,srgb]);if(textures.has(key))return textures.get(key);
    const def=meta.textures[info.index],sampler=meta.samplers[def.sampler]||{},image=images[def.source];require(image,'Missing texture image '+def.source);
    const t=image.isTexture?image.clone():new T.Texture(image);owned.add(t);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=wrap[sampler.wrapS]??T.RepeatWrapping;t.wrapT=wrap[sampler.wrapT]??T.RepeatWrapping;t.magFilter=filter[sampler.magFilter]??T.LinearFilter;t.minFilter=filter[sampler.minFilter]??T.LinearMipmapLinearFilter;t.channel=info.texCoord??0;
    const tr=info.extensions?.KHR_texture_transform;if(tr){t.offset.fromArray(tr.offset??[0,0]);t.repeat.fromArray(tr.scale??[1,1]);t.rotation=tr.rotation??0;t.channel=tr.texCoord??t.channel;}t.needsUpdate=true;textures.set(key,t);return t;
  };
  function material(d,vertexColors=false){const p=d?.pbrMetallicRoughness??{},ex=d?.extensions??{},bc=p.baseColorFactor??[1,1,1,1];const opts={name:d?.name??'native',color:new T.Color().fromArray(bc),opacity:bc[3],transparent:d?.alphaMode==='BLEND',alphaTest:d?.alphaMode==='MASK'?(d.alphaCutoff??.5):0,side:d?.doubleSided?T.DoubleSide:T.FrontSide,vertexColors,map:texture(p.baseColorTexture,true),depthWrite:d?.alphaMode!=='BLEND'};
    if(ex.KHR_materials_unlit)return new T.MeshBasicMaterial(opts);
    const mr=texture(p.metallicRoughnessTexture),normal=texture(d?.normalTexture),em=d?.emissiveFactor??[0,0,0],ns=d?.normalTexture?.scale??1;
    Object.assign(opts,{roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,roughnessMap:mr,metalnessMap:mr,normalMap:normal,normalScale:new T.Vector2(ns,ns),aoMap:texture(d?.occlusionTexture),aoMapIntensity:d?.occlusionTexture?.strength??1,emissive:new T.Color().fromArray(em),emissiveMap:texture(d?.emissiveTexture,true),emissiveIntensity:ex.KHR_materials_emissive_strength?.emissiveStrength??1});
    const bump=ex.EXT_materials_bump;if(bump){opts.bumpMap=texture(bump.bumpTexture);opts.bumpScale=bump.bumpFactor??1;}
    const tr=ex.KHR_materials_transmission,vol=ex.KHR_materials_volume,ior=ex.KHR_materials_ior,cc=ex.KHR_materials_clearcoat;
    if(tr||vol||ior||cc){Object.assign(opts,{transmission:tr?.transmissionFactor??0,transmissionMap:texture(tr?.transmissionTexture),thickness:vol?.thicknessFactor??0,thicknessMap:texture(vol?.thicknessTexture),attenuationDistance:vol?.attenuationDistance??Infinity,attenuationColor:new T.Color().fromArray(vol?.attenuationColor??[1,1,1]),ior:ior?.ior??1.5,clearcoat:cc?.clearcoatFactor??0,clearcoatMap:texture(cc?.clearcoatTexture),clearcoatRoughness:cc?.clearcoatRoughnessFactor??0,clearcoatRoughnessMap:texture(cc?.clearcoatRoughnessTexture),clearcoatNormalMap:texture(cc?.clearcoatNormalTexture),clearcoatNormalScale:new T.Vector2().setScalar(cc?.clearcoatNormalTexture?.scale??1)});return new T.MeshPhysicalMaterial(opts)}
    return new T.MeshStandardMaterial(opts);
  }
  const mats=new Map();let geometry;try{geometry=meta.geometries.map(p=>{const g=new T.BufferGeometry();owned.add(g);for(const [name,i] of Object.entries(p.attributes)){require(attr[name],`unsupported attribute ${name}`);const d=meta.arrays[i];g.setAttribute(attr[name],new T.BufferAttribute(a[i],d.size,d.normalized))}if(p.index!=null)g.setIndex(new T.BufferAttribute(a[p.index],1));if(!g.getAttribute('normal'))g.computeVertexNormals();g.morphTargetsRelative=true;for(const target of p.morphs??[])for(const [name,i] of Object.entries(target)){require(Object.hasOwn(attr,name),'Unsupported morph attribute');const d=meta.arrays[i],k=attr[name];(g.morphAttributes[k]??=[]).push(new T.BufferAttribute(a[i],d.size,d.normalized));}g.computeBoundingBox();g.computeBoundingSphere();require(g.boundingBox.min.toArray().every(Number.isFinite)&&g.boundingBox.max.toArray().every(Number.isFinite),'Invalid bounds');const key=`${p.material}:${Boolean(g.attributes.color)}`;if(!mats.has(key)){const m=material(meta.materials[p.material],Boolean(g.attributes.color));owned.add(m);mats.set(key,m);}return {g,m:mats.get(key)};});}catch(error){rollback(error,owned);}
  let active=0,disposed=false;
  function instantiate(){require(!disposed,'Native template disposed');const joints=new Set(meta.skins.flatMap(s=>s.joints)),root=new T.Group(),nodes=meta.nodes.map((n,i)=>{const o=joints.has(i)?new T.Bone():new T.Group();o.name=n.name;o.userData={...n.extras,sourceNode:i};if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{o.position.fromArray(n.position);o.quaternion.fromArray(n.quaternion);o.scale.fromArray(n.scale)}return o;});
    meta.nodes.forEach((n,i)=>n.children.forEach(c=>nodes[i].add(nodes[c])));meta.roots.forEach(i=>root.add(nodes[i]));const bind=[],instanceOwned=new Set();try{
    meta.nodes.forEach((n,i)=>{if(n.model==null)return;const model=meta.models[n.model];for(const p of model.parts){const {g,m}=geometry[p];let mesh;if(n.instances){require(n.skin==null,'skinned instancing unsupported');const entries=n.instances, count=meta.arrays[Object.values(entries)[0]].count;mesh=new T.InstancedMesh(g,m,count);instanceOwned.add(mesh);const temp=new T.Object3D();for(let j=0;j<count;j++){temp.position.set(0,0,0);temp.quaternion.identity();temp.scale.set(1,1,1);if(entries.TRANSLATION!=null)temp.position.fromArray(a[entries.TRANSLATION],j*3);if(entries.ROTATION!=null)temp.quaternion.fromArray(a[entries.ROTATION],j*4);if(entries.SCALE!=null)temp.scale.fromArray(a[entries.SCALE],j*3);temp.updateMatrix();mesh.setMatrixAt(j,temp.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}else if(n.skin!=null){mesh=new T.SkinnedMesh(g,m);bind.push([mesh,n.skin]);}else mesh=new T.Mesh(g,m);
      mesh.name=model.name||n.name;mesh.castShadow=true;mesh.receiveShadow=true;if(mesh.morphTargetInfluences){(n.weights??model.weights??[]).forEach((x,j)=>mesh.morphTargetInfluences[j]=x)}nodes[i].add(mesh);}});
    root.updateMatrixWorld(true);const skeletons=meta.skins.map(s=>{const skeleton=new T.Skeleton(s.joints.map(j=>nodes[j]),s.inverseBindMatrices==null?undefined:s.joints.map((_,i)=>new T.Matrix4().fromArray(a[s.inverseBindMatrices],i*16)));instanceOwned.add(skeleton);return skeleton;});for(const [mesh,index] of bind){mesh.bind(skeletons[index],mesh.matrixWorld.clone());mesh.computeBoundingBox();mesh.computeBoundingSphere();}
    const clips=meta.clips.map(c=>new T.AnimationClip(c.name,-1,c.tracks.map(t=>{const Track=t.property==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;return new Track(nodes[t.node].uuid+'.'+t.property,a[t.times],a[t.values],t.interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear)})));root.animations=clips;active++;let done=false;
    return {root,nodes,clips,skeletons,dispose(){if(done)return;done=true;root.removeFromParent();try{retire(instanceOwned);}finally{active--;}}};}catch(error){root.removeFromParent();rollback(error,instanceOwned);}
  }
  return {meta,instantiate,get active(){return active},dispose(){if(active)return false;disposed=true;retire(owned);return true;}};
}
const temporaryStatus=new Set([502,503,504]);
async function readAssetResponse(url,fetcher,signal,read){
 for(let attempt=0;;attempt++){
  let response,result;
  try{
   signal?.throwIfAborted();
   response=await fetcher(url,{signal,redirect:'error'});
   signal?.throwIfAborted();
   if(response?.ok&&!response.redirected){
    // A response can arrive successfully and then fail during streaming.
    // Use the same single retry budget for headers and body transport.
    result=await read(response);signal?.throwIfAborted();return result;
   }
  }catch(error){
   if(signal?.aborted||attempt||!(error instanceof TypeError))throw error;
   await new Promise(resolve=>setTimeout(resolve,120));continue;
  }
  if(!response||response.redirected||attempt||!temporaryStatus.has(response.status))throw Error(`Asset request failed ${response?.status??'without a response'} ${url.pathname}`);
  await response.body?.cancel?.().catch(()=>{});
  await new Promise(resolve=>setTimeout(resolve,120));
 }
}
export async function loadNativeTemplate(url,{fetcher=fetch,signal,expected,decodeImage=blob=>createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}={}){
 const base=new URL(url,globalThis.location?.href??'http://localhost/');
 require(['http:','https:'].includes(base.protocol)&&nativeFilename(base.pathname.split('/').at(-1),'manifest')&&!base.username&&!base.password&&!base.search&&!base.hash,'Invalid native manifest URL');
 // Only the transport is retryable; invalid JSON/data is not. Retain the
 // existing injected JSON-only transport used by loader tests.
 const descriptor=await readAssetResponse(base,fetcher,signal,async r=>!r.body?.getReader&&r.json&&!r.headers
  ?{json:await r.json()}:{bytes:await readBoundedBytes(r,nativeLimits.descriptorBytes)});
 const meta=validateNativeDescriptor(descriptor.bytes===undefined?descriptor.json:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(descriptor.bytes)));
 if(expected?.geometryBuffer!==undefined)require(meta.geometryBuffer===expected.geometryBuffer,'Native descriptor geometry differs from registry');
 if(expected?.images!==undefined)require(JSON.stringify([...new Set(meta.images.map(i=>i.file))].sort())===JSON.stringify([...new Set(expected.images)].sort()),'Native descriptor images differ from registry');
 let transferred=0,pixels=0;
 const account=(n)=>{transferred+=n;require(transferred<=nativeLimits.totalPayloadBytes,'Native total payload byte limit');};
 const get=async file=>{
  const geometry=file===meta.geometryBuffer;require(nativeFilename(file,geometry?'geometry':'image'),'Invalid native payload filename');
  const url=new URL(file,base);
  if(geometry){
   const bytes=await readAssetResponse(url,fetcher,signal,r=>readBoundedBytes(r,nativeLimits.geometryBytes,account));
   validateNativeBuffer(meta,bytes);return {arrayBuffer:()=>bytes.buffer};
  }
  const data=await readAssetResponse(url,fetcher,signal,async r=>{
   // Injectable legacy test transports may return a synthetic bitmap key.
   if(!r.body?.getReader&&r.blob){const b=await r.blob();if(typeof b==='string')return b;const bytes=new Uint8Array(await b.arrayBuffer());require(bytes.byteLength<=nativeLimits.imageBytes,'Native image byte limit');account(bytes.byteLength);return bytes;}
   return readBoundedBytes(r,nativeLimits.imageBytes,account);
  });
  if(typeof data==='string')return {blob:()=>data};
  const size=imageDimensions(data);pixels+=size.width*size.height;require(pixels<=nativeLimits.totalImagePixels,'Native image pixel budget');
  return {blob:()=>new Blob([data],{type:size.mime})};
 };
 return loadOwnedNativePayload(meta,{get,decodeImage,build:(...args)=>{signal?.throwIfAborted();return createNativeTemplate(...args);}});
}
