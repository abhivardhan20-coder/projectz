/* Offline-only conversion of the exact supplied R02 HTML into the existing
 * PZ-native-v1 schema. No GLB parsing or compression decoding in gameplay. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
export const sourcePath='authoring/characters/adventurer-r02/source/PZ_Adventurer_Realistic_R02_Optimized.html';
export const sourceSHA256='83fc4691e7f842f1f2dd2380d1bf1c7dfd31c988b5794bf552ac5827adb1d89f';
export const assetId='PZ_Adventurer_R02';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const types={5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const expectedClips=['Death','Gun_Shoot','HitRecieve','HitRecieve_2','Idle','Idle_Gun','Idle_Gun_Pointing','Idle_Gun_Shoot','Idle_Neutral','Idle_Sword','Interact','Kick_Left','Kick_Right','Punch_Left','Punch_Right','Roll','Run','Run_Back','Run_Left','Run_Right','Run_Shoot','Sword_Slash','Walk','Wave'];
const jsonBytes=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
export function extractAdventurer(source){
 assert.equal(source.byteLength,1650498,'Unexpected source byte count');
 assert.equal(digest(source),sourceSHA256,'Unapproved R02 source revision');
 const html=source.toString('utf8'),match=html.match(/<script id="reconstructed" type="application\/octet-stream">([A-Za-z0-9+/=\s]+)<\/script>/);
 assert.ok(match,'Missing embedded asset');
 const raw=gunzipSync(Buffer.from(match[1].replace(/\s/g,''),'base64'),{maxOutputLength:3*1024*1024});
 assert.equal(raw.length,2763136);assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(4),2);assert.equal(raw.readUInt32LE(8),raw.length);
 const chunks=new Map();
 for(let p=12;p<raw.length;){
  assert.ok(p+8<=raw.length);const len=raw.readUInt32LE(p),kind=raw.toString('ascii',p+4,p+8);p+=8;
  assert.ok(len%4===0&&p+len<=raw.length&&!chunks.has(kind),'Invalid GLB chunk');
  chunks.set(kind,raw.subarray(p,p+len));p+=len;
 }
 assert.equal(chunks.size,2);const j=JSON.parse(chunks.get('JSON')),bin=chunks.get('BIN\0');
 assert.ok(bin&&j.buffers.length===1&&!j.buffers[0].uri&&j.buffers[0].byteLength<=bin.length);
 assert.equal(j.extensionsUsed?.length??0,0);assert.equal(j.images?.length??0,0);assert.equal(j.textures?.length??0,0);
 assert.equal(j.meshes.length,5);assert.equal(j.nodes.length,86);assert.equal(j.skins.length,5);assert.equal(j.materials.length,19);assert.equal(j.animations.length,24);
 // Repack typed arrays, rather than wrapping or retaining the original GLB.
 // Preserve every source scalar byte, including the two inverse bind arrays.
 let length=0;const blocks=[],arrays=[],views=[];
 for(const a of j.accessors){
  const C=types[a.componentType],size=sizes[a.type],v=j.bufferViews[a.bufferView],count=a.count;
  assert.ok(C&&size&&Number.isSafeInteger(count)&&count>0&&count<=1000000&&!a.sparse&&v.buffer===0&&!v.byteStride&&!a.normalized);
  const begin=(v.byteOffset??0)+(a.byteOffset??0),n=count*size*C.BYTES_PER_ELEMENT;
  assert.ok(begin>=0&&begin+n<=(v.byteOffset??0)+v.byteLength&&begin+n<=bin.length);
  const bytes=Buffer.from(bin.subarray(begin,begin+n)),offset=(length+3)&~3;
  if(offset>length)blocks.push(Buffer.alloc(offset-length));
  blocks.push(bytes);length=offset+n;
  const copy=new Uint8Array(bytes),values=new C(copy.buffer);
  if(C===Float32Array)assert.ok(values.every(Number.isFinite),'Nonfinite accessor');
  views.push(values);arrays.push({offset,count,size,type:C.name,normalized:false,min:a.min??null,max:a.max??null});
 }
 const packed=Buffer.concat(blocks);assert.equal(packed.length,length);
 let triangles=0,vertices=0,maxWeightError=0,maxJoint=0;const geometries=[],models=[];
 for(const mesh of j.meshes){
  const parts=[];
  for(const p of mesh.primitives){
   assert.equal(p.mode??4,4);assert.ok(!p.targets?.length&&Number.isInteger(p.material));
   const at=p.attributes,position=arrays[at.POSITION],index=p.indices??null,count=position.count;
   assert.deepEqual(Object.keys(at).sort(),['JOINTS_0','NORMAL','POSITION','TEXCOORD_0','WEIGHTS_0']);
   for(const a of Object.values(at))assert.equal(arrays[a].count,count);
   assert.equal(position.size,3);assert.equal(arrays[at.JOINTS_0].size,4);assert.equal(arrays[at.WEIGHTS_0].size,4);
   const weights=views[at.WEIGHTS_0],joints=views[at.JOINTS_0];
   for(let i=0;i<weights.length;i+=4){
    const total=weights[i]+weights[i+1]+weights[i+2]+weights[i+3];maxWeightError=Math.max(maxWeightError,Math.abs(total-1));
    for(let k=i;k<i+4;k++){assert.ok(weights[k]>=0&&weights[k]<=1&&joints[k]<62);maxJoint=Math.max(maxJoint,joints[k]);}
   }
   assert.ok(maxWeightError<1e-5);const n=index===null?count:arrays[index].count;assert.equal(n%3,0);
   if(index!==null)assert.ok(views[index].every(v=>v<count));
   parts.push(geometries.length);triangles+=n/3;vertices+=count;
   geometries.push({attributes:at,index,material:p.material,triangleCount:n/3,morphs:[],extras:p.extras??{}});
  }
  models.push({name:mesh.name,parts,weights:[],extras:mesh.extras??{}});
 }
 assert.equal(triangles,50792);assert.equal(vertices,27449);assert.equal(geometries.length,64);
 const nodes=j.nodes.map((n,i)=>({name:n.name??'node_'+i,children:n.children??[],model:n.mesh??null,skin:n.skin??null,position:n.translation??[0,0,0],quaternion:n.rotation??[0,0,0,1],scale:n.scale??[1,1,1],matrix:n.matrix??null,extras:n.extras??{}}));
 const skins=j.skins.map(s=>{assert.equal(s.joints.length,62);assert.deepEqual(s.joints,j.skins[0].joints);assert.equal(arrays[s.inverseBindMatrices].size,16);assert.equal(arrays[s.inverseBindMatrices].count,62);return {joints:s.joints,inverseBindMatrices:s.inverseBindMatrices,skeleton:s.skeleton};});
 const animations=[],clips=j.animations.map(a=>{
  const name=a.name.split('|').at(-1);let duration=0;
  const tracks=a.channels.map(c=>{
   const s=a.samplers[c.sampler],property={translation:'position',rotation:'quaternion',scale:'scale'}[c.target.path];
   assert.ok(property&&Number.isInteger(c.target.node)&&nodes[c.target.node]);
   assert.equal(s.interpolation??'LINEAR','LINEAR');assert.equal(arrays[s.input].size,1);assert.equal(arrays[s.output].count,arrays[s.input].count);assert.equal(arrays[s.output].size,property==='quaternion'?4:3);
   const times=views[s.input];assert.ok(times[0]>=0&&times.every((v,i)=>i===0||v>times[i-1]));duration=Math.max(duration,times.at(-1));
   return {node:c.target.node,property,times:s.input,values:s.output,interpolation:'LINEAR'};
  });animations.push({sourceName:a.name,name,duration,tracks:tracks.length});return {name:a.name,tracks};
 });
 assert.deepEqual(animations.map(a=>a.name),expectedClips);
 const meta={format:'PZ-native-v1',id:assetId,source:sourcePath,sourceSHA256:digest(raw),geometryBuffer:digest(packed)+'.bin',arrays,geometries,models,nodes,roots:j.scenes[j.scene??0].nodes,skins,clips,materials:j.materials,textures:[],samplers:j.samplers??[],images:[],extras:{adventurerSourceBind:'identity'},extensions:[],stats:{triangles,vertices,nodes:nodes.length,joints:62,skins:skins.length,clips:clips.length,images:0}};
 const rig={schema:1,joints:skins[0].joints.map(i=>({node:i,name:nodes[i].name})),skins:skins.map(s=>({...s,inverseBindSHA256:digest(Buffer.from(views[s.inverseBindMatrices].buffer))})),modelTransforms:nodes.filter(n=>n.model!==null).map(n=>({name:n.name,position:n.position,quaternion:n.quaternion,scale:n.scale,skin:n.skin})),binding:'Source GLTFLoader identity bind; native adapter explicitly retains this convention. Node and joint transforms are not normalized independently.'};
 const report={schema:1,sourceSHA256,embeddedSHA256:meta.sourceSHA256,geometrySHA256:digest(packed),nativeBytes:packed.length,descriptorBytes:jsonBytes(meta).length,triangles,vertices,primitives:geometries.length,materials:meta.materials.length,skins:skins.length,jointsPerSkin:62,clips:clips.length,animationTracks:clips.reduce((n,c)=>n+c.tracks.length,0),maxWeightError,maxJoint,licenseStatus:'authoring only; public runtime approval and release budget pending',runtimeGLB:false};
 return {meta,packed,rig,animations,report};
}
export async function writeAdventurerPayload(out,{input=path.join(repo,sourcePath)}={}){
 const data=extractAdventurer(await fs.readFile(input));
 await fs.mkdir(out,{recursive:true});
 const files=new Map([[assetId+'.json',jsonBytes(data.meta)],[data.meta.geometryBuffer,data.packed],['rig-manifest.json',jsonBytes(data.rig)],['animation-manifest.json',jsonBytes({schema:1,animations:data.animations})],['conversion-report.json',jsonBytes(data.report)]]);
 for(const [name,bytes] of files)await fs.writeFile(path.join(out,name),bytes);
 return data.report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const out=process.argv[2]?path.resolve(process.argv[2]):path.join(repo,'qa-artifacts/adventurer-r02/native');
 console.log(JSON.stringify(await writeAdventurerPayload(out),null,2));
}
