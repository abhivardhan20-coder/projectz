/* Native R02 host adapter. The original graph and botanical buffer generator
 * remain immutable. Only host projection, shared materials and ownership
 * are new; no preview scene, host demo mesh or second Three namespace. */
import {createClimbingStructure,buildClimbingBuffers,pruneClimbingStructure,leafTexture,stemTexture} from './index.mjs';
export function climbingGraph(recipe,cuts=[]){
 let g=createClimbingStructure(recipe.variantId,recipe);
 const original=new Map(g.stems.map(s=>[s.id,s]));
 // Ascending stable source branch IDs: cutting a parent subsumes its children.
 for(const id of cuts){const stem=original.get(id);if(!stem||stem.order===0)throw Error('Invalid R02 side-branch cut '+id);if(g.stems.some(s=>s.id===id))g=pruneClimbingStructure(g,id);}
 return g;
}
export function canonicalCuts(recipe,cuts){
 if(!cuts.length)return [];
 const g=climbingGraph(recipe),unique=[...new Set(cuts)].sort((a,b)=>a-b),out=[];let current=g;
 for(const id of unique){const s=g.stems.find(s=>s.id===id);if(!s||s.order===0)throw Error('Invalid R02 side-branch cut '+id);if(current.stems.some(s=>s.id===id)){out.push(id);current=pruneClimbingStructure(current,id);}}
 return out;
}
const attrSpec=[['position','position',3],['uv','uv',2],['color','color',3],['aFlex','flex',1],['aPhase','phase',1],['aNormalHint','normalHint',3]];
export function projectedClimbingBuffers(g,lod,season,project){
 const src=buildClimbingBuffers(g,lod,{season}),parts={};let triangles=0,vertices=0;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const [key,b] of Object.entries(src.parts)){
  if(!b.index.length)continue;
  const position=new Float32Array(b.position.length),normalHint=new Float32Array(b.normalHint.length);
  for(let i=0;i<b.position.length;i+=3){
   const q=project(b.position.slice(i,i+3),b.normalHint.slice(i,i+3));
   if(!q||!q.p.every(Number.isFinite)||!q.n.every(Number.isFinite))return null;
   position.set(q.p,i);normalHint.set(q.n,i);
   for(let k=0;k<3;k++){min[k]=Math.min(min[k],q.p[k]);max[k]=Math.max(max[k],q.p[k]);}
  }
  parts[key]={...b,position,normalHint};vertices+=position.length/3;triangles+=b.index.length/3;
 }
 return {parts,triangles,vertices,draws:Object.keys(parts).length,leafCount:src.leafCount,min,max};
}
export function fitClimbingGraph(recipe,project){
 const g=climbingGraph(recipe);
 // Summer contains the full leaf set. Autumn only changes leaf color,
 // spring/winter remove leaves; all four shape LODs must fit the same support.
 for(let lod=0;lod<4;lod++)if(!projectedClimbingBuffers(g,lod,'summer',project))return null;
 return g;
}
export function createHostedClimbingPool(T,{maxIdle=24,maxIdleBytes=16*1024*1024}={}){
 const materials=new Map(),geometryCache=new Map(),live=new Set();let disposed=false,clock=0;
 const u={uTime:{value:0},uWind:{value:new T.Vector3(1,0,0)},uStrength:{value:.35},uGust:{value:0}};
 // Same R02 wind kernel and safe outward normal projection; the geometry is
 // already in world metres. One set of wind uniforms for all active hosts.
 const shader=`uniform float uTime,uStrength,uGust,uHanging;uniform vec3 uWind;attribute float aFlex,aPhase;attribute vec3 aNormalHint;
 vec3 pzClimbMove(vec3 p){float wave=.54+.31*sin(uTime*1.7+p.y*.8+p.x*.22)+.15*sin(uTime*3.5+p.x*.8);float f=(uStrength+uGust)*aFlex;vec3 safeWind=mix(uWind-aNormalHint*min(0.,dot(uWind,aNormalHint)),uWind,uHanging);vec3 d=safeWind*f*wave*mix(.035,.32,uHanging);d+=aNormalHint*(abs(sin(uTime*6.1+aPhase*6.28))*f*.009);return p+d;}`;
 function material(key,hanging){
  const id=key+'|'+Number(hanging);if(materials.has(id))return materials.get(id);
  const leaf=key.startsWith('leaf:'),[,shape,state]=key.split(':'),b=leaf?leafTexture(shape,state):stemTexture(),texture=new T.DataTexture(b.data,b.width,b.height,T.RGBAFormat);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=leaf?T.ClampToEdgeWrapping:T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
  const deform=m=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uHanging:{value:hanging?1:0}});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+shader).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=pzClimbMove(transformed);');};m.customProgramCacheKey=()=>`PZHostedClimbingR02:${m.type}`;return m;};
  const mat=deform(new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:leaf?.59:.94,metalness:0,side:leaf?T.DoubleSide:T.FrontSide,alphaTest:leaf?.4:0,bumpMap:texture,bumpScale:leaf?.00038:.0018,emissive:leaf?0x243b16:0,emissiveIntensity:leaf?.065:0}));
  const depth=deform(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leaf?texture:null,side:mat.side,alphaTest:mat.alphaTest}));
  const r={mat,depth,texture};materials.set(id,r);return r;
 }
 function evict(){
  const idle=[...geometryCache.values()].filter(e=>e.refs===0).sort((a,b)=>a.last-b.last);
  let bytes=idle.reduce((n,e)=>n+e.bytes,0);while(idle.length>maxIdle||bytes>maxIdleBytes){const e=idle.shift();bytes-=e.bytes;geometryCache.delete(e.key);for(const p of e.parts)p.geo.dispose();}
 }
 function acquire(spec,graph,cuts,lod,season){
  if(disposed)throw Error('Hosted climbing pool disposed');
  const key=JSON.stringify([spec.id,spec.signature,spec.recipe,cuts,lod,season]);let e=geometryCache.get(key);
  if(!e){
   const data=projectedClimbingBuffers(graph,lod,season,spec.project);if(!data)throw Error('Climbing host fit changed '+spec.id);
   const parts=[];
   try{for(const [name,b] of Object.entries(data.parts)){
    const geo=new T.BufferGeometry();parts.push({name,geo});for(const [attr,src,n] of attrSpec)geo.setAttribute(attr,new T.Float32BufferAttribute(b[src],n));
    geo.setIndex(b.index);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
    // Max hosted wind strength is .65; keep the complete displaced bounds.
    const margin=graph.hanging?.24:.04;geo.boundingBox.expandByScalar(margin);geo.boundingSphere.radius+=margin;
   }}catch(err){for(const p of parts)p.geo.dispose();throw err;}
   e={key,parts,bytes:parts.reduce((n,p)=>n+p.geo.index.array.byteLength+Object.values(p.geo.attributes).reduce((a,v)=>a+v.array.byteLength,0),0),refs:0,last:0,stats:{triangles:data.triangles,vertices:data.vertices,draws:data.draws,leafCount:data.leafCount,min:data.min,max:data.max}};geometryCache.set(key,e);
  }
  e.refs++;e.last=++clock;let active=true;return {entry:e,release(){if(!active)return;active=false;e.refs--;e.last=++clock;evict();}};
 }
 function create(spec,{lod=2,season='summer',cuts=[]}={}){
  if(disposed)throw Error('Hosted climbing pool disposed');
  const group=new T.Group();group.name=spec.id;group.userData.hillviewAsset={key:'climbing-r02',id:spec.recipe.variantId,host:spec.kind};
  let current=null,graph=null,closed=false,currentCuts=[],currentLOD=-1,currentSeason='';
  function replace(nextLOD,nextSeason,nextCuts){
   if(closed)throw Error('Hosted climbing asset disposed');if(![0,1,2,3].includes(nextLOD)||!['spring','summer','autumn','winter'].includes(nextSeason))throw Error('Invalid hosted climbing detail');
   const normalized=canonicalCuts(spec.recipe,nextCuts);
   if(nextLOD===currentLOD&&nextSeason===currentSeason&&JSON.stringify(normalized)===JSON.stringify(currentCuts))return false;
   const nextGraph=graph&&JSON.stringify(normalized)===JSON.stringify(currentCuts)?graph:climbingGraph(spec.recipe,normalized),lease=acquire(spec,nextGraph,normalized,nextLOD,nextSeason),staged=new T.Group();
   try{for(const p of lease.entry.parts){
    const m=material(p.name,nextGraph.hanging),mesh=new T.Mesh(p.geo,m.mat);mesh.name=p.name;mesh.customDepthMaterial=m.depth;mesh.castShadow=nextLOD<=1;mesh.receiveShadow=true;staged.add(mesh);
   }}catch(e){staged.clear();lease.release();throw e;}
   const old=current;group.add(staged);current={lease,staged};graph=nextGraph;currentLOD=nextLOD;currentSeason=nextSeason;currentCuts=normalized;
   if(old){old.staged.removeFromParent();old.staged.clear();old.lease.release();}return true;
  }
  function dispose(){if(closed)return;closed=true;live.delete(handle);group.removeFromParent();group.clear();current?.staged.clear();current?.lease.release();current=null;}
  const handle={group,spec,get graph(){return graph;},get cuts(){return currentCuts.slice();},get lod(){return currentLOD;},get season(){return currentSeason;},replace,stats:()=>({...current.lease.entry.stats,lod:currentLOD,season:currentSeason,cuts:currentCuts.length}),dispose};
  try{replace(lod,season,cuts);live.add(handle);return handle;}catch(e){dispose();throw e;}
 }
 function advance(dt,environment={}){u.uTime.value+=Math.max(0,Math.min(.1,dt||0));const wind=Array.isArray(environment.wind)?environment.wind:null,angle=Number.isFinite(environment.windAngle)?environment.windAngle:wind?Math.atan2(wind[1],wind[0]):0.51;const speed=Number.isFinite(environment.windSpeed)?environment.windSpeed:wind?Math.hypot(...wind):Number.isFinite(environment.wind)?environment.wind:.35;u.uWind.value.set(Math.cos(angle),0,Math.sin(angle));u.uStrength.value=Math.max(0,Math.min(.55,speed));u.uGust.value=Math.max(0,Math.min(.10,environment.gust||0));}
 function dispose(){if(disposed)return;disposed=true;for(const h of [...live])h.dispose();for(const e of geometryCache.values())for(const p of e.parts)p.geo.dispose();for(const m of materials.values()){m.mat.dispose();m.depth.dispose();m.texture.dispose();}geometryCache.clear();materials.clear();}
 return {create,fit:fitClimbingGraph,advance,dispose,stats:()=>({live:live.size,geometries:geometryCache.size,materials:materials.size,refs:[...geometryCache.values()].reduce((n,e)=>n+e.refs,0)})};
}
