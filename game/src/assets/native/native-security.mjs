/* PZ-native-v1 trust boundary. Keep runtime limits above measured authored
 * payloads, but below unbounded typed array, bitmap and scene allocations. */
import {assertPlainData} from '../../core/plain-data.mjs';
const MiB=1024*1024;
export const nativeLimits=Object.freeze({registryBytes:2*MiB,descriptorBytes:2*MiB,geometryBytes:16*MiB,validationScalars:32*MiB,imageBytes:4*MiB,totalPayloadBytes:32*MiB,imagePixels:4096*4096,totalImagePixels:64*1024*1024});
const fail=(ok,why)=>{if(!ok)throw Error('Invalid native '+why);};
const own=(o,k)=>Object.hasOwn(o,k);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const index=(n,list)=>integer(n,0,list.length-1);
const vector=(v,size)=>Array.isArray(v)&&v.length===size&&v.every(n=>typeof n==='number'&&Number.isFinite(n));
const widths=Object.freeze({Int8Array:1,Uint8Array:1,Int16Array:2,Uint16Array:2,Uint32Array:4,Float32Array:4});
const attr=new Set(['POSITION','NORMAL','TANGENT','TEXCOORD_0','TEXCOORD_1','TEXCOORD_2','COLOR_0','JOINTS_0','WEIGHTS_0']);
const instanceSizes=Object.freeze({TRANSLATION:3,ROTATION:4,SCALE:3,_COLOR_0:3});
export function nativeFilename(name,kind){
 const ext=kind==='manifest'?'json':kind==='geometry'?'bin':'(?:png|jpe?g|webp)';
 return typeof name==='string'&&name.length<=128&&new RegExp('^[A-Za-z0-9_-]+\\.'+ext+'$').test(name);
}
export function nativeAccessorEnd(a){
 fail(a&&own(widths,a.type)&&integer(a.offset,0,nativeLimits.geometryBytes)&&integer(a.count,1,1000000)&&[1,2,3,4,16].includes(a.size),'accessor');
 const width=widths[a.type],end=a.offset+a.count*a.size*width;
 fail(a.offset%width===0&&end<=nativeLimits.geometryBytes,'accessor bounds');
 return end;
}
export function validateNativeDescriptor(m){
 assertPlainData(m,{maxValues:400000,maxDepth:48,maxStringBytes:4*MiB});
 fail(m?.format==='PZ-native-v1'&&nativeFilename(m.geometryBuffer,'geometry'),'format or geometry path');
 for(const [key,limit] of Object.entries({arrays:2048,images:64,textures:512,samplers:512,materials:512,geometries:1024,models:1024,nodes:2048,roots:2048,skins:64,clips:128}))
  fail(Array.isArray(m[key])&&m[key].length<=limit,key+' table');
 for(const a of m.arrays)nativeAccessorEnd(a);
 for(const i of m.images)fail(nativeFilename(i?.file,'image'),'image path');
 for(const t of m.textures)fail(t&&index(t.source,m.images)&&(t.sampler==null||index(t.sampler,m.samplers)),'texture reference');
 for(const g of m.geometries){
  fail(g?.attributes&&own(g.attributes,'POSITION')&&index(g.material,m.materials),'geometry reference');
  const position=m.arrays[g.attributes.POSITION];fail(position&&position.size===3,'position accessor');
  for(const [key,a] of Object.entries(g.attributes))fail(attr.has(key)&&index(a,m.arrays)&&m.arrays[a].count===position.count,'attribute '+key);
  if(g.index!=null)fail(index(g.index,m.arrays)&&m.arrays[g.index].size===1&&['Uint8Array','Uint16Array','Uint32Array'].includes(m.arrays[g.index].type),'index accessor');
  for(const morph of g.morphs??[])for(const [key,a] of Object.entries(morph))fail(attr.has(key)&&index(a,m.arrays)&&m.arrays[a].count===position.count,'morph accessor');
 }
 for(const model of m.models)fail(Array.isArray(model?.parts)&&model.parts.length<=1024&&model.parts.every(i=>index(i,m.geometries)),'model parts');
 const parents=new Int32Array(m.nodes.length).fill(-1);
 let expanded=0;
 for(let i=0;i<m.nodes.length;i++){
  const n=m.nodes[i];
  fail(n&&Array.isArray(n.children)&&n.children.length<=m.nodes.length&&(n.model==null||index(n.model,m.models))&&(n.skin==null||index(n.skin,m.skins)),'node reference');
  fail(n.matrix!=null?vector(n.matrix,16):vector(n.position,3)&&vector(n.quaternion,4)&&vector(n.scale,3),'node transform');
  for(const c of n.children){fail(index(c,m.nodes)&&parents[c]===-1&&c!==i,'node hierarchy');parents[c]=i;}
  let count=1;
  if(n.instances){
   fail(n.skin==null&&Object.keys(n.instances).length>0,'instancing');
   for(const [key,a] of Object.entries(n.instances))fail(own(instanceSizes,key)&&index(a,m.arrays)&&(m.arrays[a].size===instanceSizes[key]||key==='_COLOR_0'&&m.arrays[a].size===4),'instance accessor');
   count=m.arrays[Object.values(n.instances)[0]].count;
   fail(count<=10000&&Object.values(n.instances).every(a=>m.arrays[a].count===count),'instance count');
  }
  expanded+=count*(n.model==null?0:m.models[n.model].parts.length);
  fail(expanded<=100000,'expanded mesh limit');
 }
 // Validate every chain, including nodes not selected by this scene.
 for(let i=0;i<parents.length;i++){let p=i,depth=0;while(p!==-1){fail(++depth<=128,'cyclic or deep node hierarchy');p=parents[p];}}
 fail(new Set(m.roots).size===m.roots.length&&m.roots.every(i=>index(i,m.nodes)&&parents[i]===-1),'scene roots');
 for(const skin of m.skins)fail(Array.isArray(skin?.joints)&&skin.joints.length<=256&&skin.joints.every(j=>index(j,m.nodes))&&(skin.inverseBindMatrices==null||index(skin.inverseBindMatrices,m.arrays)&&m.arrays[skin.inverseBindMatrices].size===16&&m.arrays[skin.inverseBindMatrices].count===skin.joints.length),'skin reference');
 for(const clip of m.clips){
  fail(Array.isArray(clip?.tracks)&&clip.tracks.length<=2048,'animation tracks');
  for(const t of clip.tracks)fail(index(t.node,m.nodes)&&index(t.times,m.arrays)&&index(t.values,m.arrays)&&['position','quaternion','scale','morphTargetInfluences'].includes(t.property)&&m.arrays[t.times].size===1,'animation reference');
 }
 return m;
}
export function validateNativeBuffer(meta,bytes){
 // Reject oversized views before copying, and charge each distinct scalar
 // range before scanning any bytes. Equal ranges share one typed-array view.
 fail(bytes.byteLength<=nativeLimits.geometryBytes,'geometry byte limit');
 const ranges=new Map(),keys=[],indices=new Map(),floatRanges=new Set();let work=0;
 const charge=n=>{work+=n;fail(work<=nativeLimits.validationScalars,'aggregate binary validation work limit');};
 for(const a of meta.arrays){
  fail(nativeAccessorEnd(a)<=bytes.byteLength,'accessor outside binary');
  const key=a.type+':'+a.offset+':'+a.count*a.size;keys.push(key);
  if(!ranges.has(key))ranges.set(key,a);
  if(a.type==='Float32Array'&&!floatRanges.has(key)){floatRanges.add(key);charge(a.count*a.size);}
 }
 for(const g of meta.geometries)if(g.index!=null){
  const key=keys[g.index],count=meta.arrays[g.attributes.POSITION].count;
  if(!indices.has(key)){charge(meta.arrays[g.index].count);indices.set(key,count);}
  else indices.set(key,Math.min(indices.get(key),count));
 }
 const buffer=bytes instanceof ArrayBuffer?bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const view=key=>{const a=ranges.get(key),C={Int8Array,Uint8Array,Int16Array,Uint16Array,Uint32Array,Float32Array}[a.type];return new C(buffer,a.offset,a.count*a.size);};
 for(const key of floatRanges)fail(view(key).every(Number.isFinite),'nonfinite binary accessor');
 for(const [key,count] of indices)fail(view(key).every(i=>i<count),'vertex index outside geometry');
 return bytes;
}
export async function readBoundedBytes(response,limit,onBytes=()=>{}){
 const length=response.headers?.get?.('content-length');
 if(length!==null&&length!==undefined&&(!/^\d+$/.test(length)||Number(length)>limit)){await response.body?.cancel?.();throw Error('Native response exceeds byte limit');}
 if(!response.body?.getReader){const bytes=await response.arrayBuffer();if(bytes.byteLength>limit)throw Error('Native response exceeds byte limit');onBytes(bytes.byteLength);return new Uint8Array(bytes);}
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('Native response exceeds byte limit');}onBytes(value.byteLength);chunks.push(value);}}catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
 const result=new Uint8Array(total);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.byteLength;}return result;
}
export async function readBoundedJSON(response,limit){
 // Legacy injected test transports can provide json() only. Native fetch
 // responses always use the bounded stream reader.
 if(!response.body?.getReader&&!response.arrayBuffer){const value=await response.json();if(JSON.stringify(value).length>limit)throw Error('Native response exceeds byte limit');return value;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBoundedBytes(response,limit)));
}
export function imageDimensions(bytes){
 const b=bytes,v=new DataView(b.buffer,b.byteOffset,b.byteLength),is=(i,s)=>i+s.length<=b.length&&[...s].every((c,j)=>b[i+j]===c.charCodeAt(0));
 let w,h,mime;
 if(b.length>=24&&b[0]===137&&is(1,'PNG')&&is(12,'IHDR')){w=v.getUint32(16);h=v.getUint32(20);mime='image/png';}
 else if(b[0]===255&&b[1]===216){
  mime='image/jpeg';for(let p=2;p+4<=b.length;){if(b[p++]!==255)break;while(b[p]===255)p++;const marker=b[p++];if(marker===0xd9||marker===0xda)break;if(marker===1||marker>=0xd0&&marker<=0xd7)continue;if(p+2>b.length)break;const len=v.getUint16(p);if(len<2||p+len>b.length)break;
   if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&len>=7){h=v.getUint16(p+3);w=v.getUint16(p+5);break;}p+=len;}
 }else if(b.length>=30&&is(0,'RIFF')&&is(8,'WEBP')){
  mime='image/webp';if(is(12,'VP8X')){w=1+b[24]+256*b[25]+65536*b[26];h=1+b[27]+256*b[28]+65536*b[29];}
  else if(is(12,'VP8L')&&b[20]===47){const n=v.getUint32(21,true);w=1+(n&0x3fff);h=1+((n>>>14)&0x3fff);}
  else if(is(12,'VP8 ')&&b[23]===157&&b[24]===1&&b[25]===42){w=v.getUint16(26,true)&0x3fff;h=v.getUint16(28,true)&0x3fff;}
 }
 fail(integer(w,1,4096)&&integer(h,1,4096)&&w*h<=nativeLimits.imagePixels,'image dimensions');
 return {width:w,height:h,mime};
}
