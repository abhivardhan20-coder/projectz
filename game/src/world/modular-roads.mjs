/* Native 32-module road kit adapter. Keep the existing Hillview graph,
 * parcels and physical corridor dimensions authoritative. */
import * as T from '../vendor/three.mjs';
import {RK,MaterialLibrary} from '../assets/infrastructure/roads.mjs';
import {RK as JunctionKit} from '../assets/infrastructure/road-junction-core.mjs';
import {roads,roadNodes,roadSection,scale,sites} from './layout.mjs';
import {meshHeightAt,surfaceAt,terrainAllowsVegetation,WORLD_METRES} from './civil-mesh.mjs';
import {stopBarPlan} from './traffic-dressing.mjs';
import {roadPaintUV,appendPaintTriangles,buildRoadPaintAtlas,installRoadPaintLayer,roadSurfaceUV} from './road-paint-atlas.mjs';
import {createRoadsideBladeGeometry,createRoadsideVegetation} from './roadside-vegetation.mjs';
const HALF=roadSection.total/2,ASPHALT=roadSection.asphalt/2,VERGE=ASPHALT+roadSection.verge;
const BOUNDARY=new Set(['NR','SR']),EPS=1e-6,OFFSET=.055;
const pos=id=>roadNodes[id].map(v=>v*scale);
const direction=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1];return Math.abs(dx)>Math.abs(dz)?dx>0?'E':'W':dz>0?'S':'N';};
const seed=(x,z)=>((48291^Math.imul(Math.round(x*100),19349663)^Math.imul(Math.round(z*100),83492791))>>>0);
export function roadModulePlan(){
 const out=[];
 for(const id of Object.keys(roadNodes)){
  if(BOUNDARY.has(id))continue;
  const [x,z]=pos(id),openPorts=roads.filter(r=>r.a===id||r.b===id).map(r=>direction([x,z],pos(r.a===id?r.b:r.a))).sort();
  const asset=openPorts.length===4?'R03':openPorts.length===3?'R02':openPorts.length===1?'R06':'R03';
  out.push({id:'junction:'+id,asset,x,z,rotation:0,length:2*HALF,openPorts,corner:openPorts.length===2,junction:true,lod:1,stormDrains:openPorts.length>=3,seed:seed(x,z)});
 }
 for(const r of roads){
  const a=pos(r.a),b=pos(r.b),dx=b[0]-a[0],dz=b[1]-a[1],dist=Math.hypot(dx,dz),ux=dx/dist,uz=dz/dist;
  const first=BOUNDARY.has(r.a)?0:HALF,last=dist-(BOUNDARY.has(r.b)?0:HALF),n=Math.ceil((last-first)/10),length=(last-first)/n;
  for(let j=0;j<n;j++){
   const t=first+(j+.5)*length,x=a[0]+ux*t,z=a[1]+uz*t,crossing=r.id==='WR-MR'&&j===Math.floor(n/2);
   out.push({id:r.id+':'+j,road:r.id,asset:crossing?'R09':'R01',x,z,rotation:Math.atan2(ux,uz),length,junction:false,lod:crossing?1:2,stormDrains:j%4===1,seed:seed(x,z)});
  }
 }
 return out;
}
const walkMaterial=k=>['concrete','concreteSide','joint','tactile','tactileDome'].includes(k);
function cross(v,key){
 const a=Math.abs(v),start=walkMaterial(key)?VERGE:ASPHALT+.15;
 const n=a<=3.5?a*ASPHALT/3.5:a<=3.65?ASPHALT+(a-3.5)*(start-ASPHALT)/.15:start+(a-3.65)*(HALF-start)/1.35;
 return Math.sign(v)*n;
}
export function transformRoadPoint(q,p,key='asphalt2'){
 const x=cross(p[0],key),z=q.junction?cross(p[2],key):p[2]*q.length/10;
 const [dx,dz]=RK.rotateXZ(x,z,q.rotation),X=q.x+dx,Z=q.z+dz;
 return [X,meshHeightAt(X,Z)+OFFSET+p[1],Z];
}
// Reuse only existing donor vegetation slots. The kit puts them just
// inside its sidewalk skin, where they read as grass sprouting from intact
// slabs. Find exposed terrain immediately outside the paved footprint.
const TUFT_PAD=.125; // Bounds the full horizontal leaf extent, not just roots.
const tuftProbes=[0,-TUFT_PAD,TUFT_PAD];
const parcels=sites.map(s=>s.bounds.map(v=>v*scale));
// Preserve a conservative gap for yard walks and garage approaches where
// a parcel-front path meets the public sidewalk outside the terrain mask.
const houseAprons=sites.filter(s=>s.family==='house').map(s=>{
 const [left,north,right,south]=s.bounds.map(v=>v*scale),x=(left+right)*.5,half=6.2;
 if(s.entry==='N')return [x-half,north-13,x+half,north];
 if(s.entry==='S')return [x-half,south,x+half,south+13];
 const z=(north+south)*.5;
 return s.entry==='W'?[left-13,z-half,left,z+half]:[right,z-half,right+13,z+half];
});
function vergeRootAllowed(x,z,roadHeight){
 if(x-TUFT_PAD<0||z-TUFT_PAD<0||x+TUFT_PAD>WORLD_METRES||z+TUFT_PAD>WORLD_METRES)return false;
 const intersects=([a,b,c,d])=>x-TUFT_PAD<c&&x+TUFT_PAD>a&&z-TUFT_PAD<d&&z+TUFT_PAD>b;
 if(parcels.some(intersects)||houseAprons.some(intersects))return false;
 for(const dx of tuftProbes)for(const dz of tuftProbes){
  const a=x+dx,b=z+dz;
  if(!['grass','woodland'].includes(surfaceAt(a,b))||!terrainAllowsVegetation(a,b)||roadHeight(a,b)!==null)return false;
 }
 return meshHeightAt(x,z)>.16;
}
export function roadTuft(q,plant,roadHeight){
 const [ax,,az]=transformRoadPoint(q,plant.p,'concrete');
 const a=ax-q.x,b=az-q.z,lon=Math.hypot(a,b)||1,sx=Math.sign(a),sz=Math.sign(b);
 // On a straight adapter the donor lateral axis is authoritative; a
 // junction corner may need both axes to clear the intersecting sidewalks.
 const directions=q.junction?[[a/lon,b/lon],...(Math.abs(a)>=Math.abs(b)?[[sx,0],[0,sz]]:[[0,sz],[sx,0]])]
  :[RK.rotateXZ(Math.sign(plant.p[0]),0,q.rotation)];
 const seedTone=.5+.5*Math.sin(plant.angle*3.17+ax*.71);
 let root;
 search:for(const d of [.18,.31,.44,.58]){
  for(const [u,v] of directions){
   if(!u&&!v)continue;
   const shift=d+seedTone*.072,x=ax+shift*u,z=az+shift*v;
   if(vergeRootAllowed(x,z,roadHeight)){root=[x,meshHeightAt(x,z)-.009,z];break search;}
  }
 }
 if(!root)return null; // No reachable soil: keep a clear, unplanted gap.
 const [x,,z]=root,patch=.5+.5*Math.sin(x*1.36+z*1.07+1.6*Math.sin(z*.73-x*.39));
 const tint=.79+.18*patch+.13*seedTone;
 const h=Math.min(.225,plant.h*(.99+.65*patch)),w=Math.min(.04,plant.w*(1.08+.30*patch));
 return {...plant,p:root,h,w,angle:plant.angle+q.rotation,
  color:plant.color.map((v,k)=>v*tint*(k===0?.91+.24*seedTone:k===2?.83+.14*seedTone:1))};
}
export function roadPorts(q){
 const data=q.junction?JunctionKit.portsFor(q.asset,{openPorts:q.openPorts}):RK.portsFor(q.asset);
 return data.map(p=>{const [x,,z]=transformRoadPoint(q,p.position);const d=RK.rotateXZ(p.direction[0],p.direction[2],q.rotation);return {position:[x,z],direction:d};});
}
export function validateRoadPlan(plan=roadModulePlan()){
 const errors=[],ports=plan.flatMap(q=>roadPorts(q).map(p=>({...p,owner:q.id}))),pairs=[];
 for(const p of ports){const matches=ports.filter(q=>q.owner!==p.owner&&Math.hypot(q.position[0]-p.position[0],q.position[1]-p.position[1])<EPS);if(!matches.length&&(Math.abs(p.position[1])<EPS||Math.abs(p.position[1]-300)<EPS))continue;if(matches.length!==1||matches[0].direction[0]*p.direction[0]+matches[0].direction[1]*p.direction[1]>-.9999){errors.push('Unmatched port '+p.owner);continue;}pairs.push([p.owner,matches[0].owner]);}
 const seen=new Set([plan[0]?.id]);for(let i=0;i<plan.length;i++)for(const [p,q] of pairs)if(seen.has(p)||seen.has(q)){seen.add(p);seen.add(q);}
 if(seen.size!==plan.length)errors.push('Disconnected road modules');
 return {errors,ports:ports.length,connected:seen.size,modules:plan.length};
}
// Reuse the showcase's own PBR/paint generation. Avoid generating unused
// surfaces and wear levels, keeping startup and texture memory bounded.
// Keep metre-space UVs shared across every road sector. These are actual
// texture repeat lengths, not per-module stretch factors. At 512px / 3.2m
// asphalt provides 160 source texels per metre (previously 40).
export const ROAD_TEXTURE_POLICY=Object.freeze({asphaltSize:512,asphaltMetres:3.2,gutterSize:256,gutterMetres:2,repairMetres:1.25,paintSize:256,paintMetres:.7,anisotropy:16});
export class GameplayRoadMaterials extends MaterialLibrary{
 texture(canvas,color=false,metres=1){
  const t=super.texture(canvas,color,metres);t.userData.hillviewRoadSampling=true;return t;
 }
 // Keep wear in the color of the independent paint mesh. A canvas with
 // zero-alpha chips can premultiply black RGB into its lower mips even
 // when the consuming material is opaque. Generate fully opaque pixels.
 paint(color){
  const n=ROAD_TEXTURE_POLICY.paintSize,bytes=new Uint8Array(n*n*4),base=color==='yellow'?[190,146,42]:[195,191,176];
  const hash=(x,y,s)=>{let h=Math.imul(x+s,374761393)^Math.imul(y+s,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
  const seed=color==='yellow'?101:103;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const grain=(hash(x,y,seed)-.5)*15,weather=(hash(x>>3,y>>3,seed+17)-.5)*8,i=(y*n+x)*4;
   for(let k=0;k<3;k++)bytes[i+k]=Math.max(0,Math.min(255,Math.round(base[k]+grain+weather)));bytes[i+3]=255;
  }
  const t=new T.DataTexture(bytes,n,n,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/ROAD_TEXTURE_POLICY.paintMetres);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=this.maxAniso;t.userData.hillviewRoadSampling=true;t.needsUpdate=true;return t;
 }
 create(){
  this.maxAniso=Math.max(1,Math.min(ROAD_TEXTURE_POLICY.anisotropy,this.renderer.capabilities?.getMaxAnisotropy?.()??1));
  const make=(k,base,rough,scale,wear,kind,detail=128,extra={})=>{this.detail=detail;const m=this.maps(k,base,rough,scale,wear,kind);this.textureGroups.set(k,m);this.add(k,0xffffff,1,{map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,aoMap:m.aoMap,aoMapIntensity:.42,normalScale:new T.Vector2(.46,.46),...extra});return m;};
  const as=make('asphalt2',[77,76,72],.9,ROAD_TEXTURE_POLICY.asphaltMetres,2,'asphalt',ROAD_TEXTURE_POLICY.asphaltSize);
  this.add('asphaltSide',0xaaa394,1,{map:as.map,normalMap:as.normalMap});
  make('gutter',[89,86,79],.94,ROAD_TEXTURE_POLICY.gutterMetres,1,'asphalt',ROAD_TEXTURE_POLICY.gutterSize);
  const con=make('concrete',[154,147,132],.91,3.6,0,'concrete',256);
  this.add('curb',0xd7d2c6,1,{map:con.map,normalMap:con.normalMap,roughnessMap:con.roughnessMap,normalScale:new T.Vector2(.35,.35)});
  this.add('concreteSide',0xa39b86,1,{map:con.map,normalMap:con.normalMap});this.add('joint',0x494a40,1);
  make('repair',[58,57,54],.88,ROAD_TEXTURE_POLICY.repairMetres,1,'asphalt');
  make('iron',[68,60,51],.68,1.1,0,'metal',128,{metalness:.55});make('rust',[105,68,37],.88,.7,0,'metal',128,{metalness:.22});
  make('tactile',[181,141,46],.86,.7,0,'concrete');this.add('tactileDome',0xb48b33,.84);
  this.add('drainDark',0x1c1a17,1);const gt=this.canvas(128),gx=gt.getContext('2d');gx.fillStyle='#24211d';gx.fillRect(0,0,128,128);gx.fillStyle='#6b5541';for(let i=0;i<10;i++)gx.fillRect(0,i*13+2,128,4);gx.strokeStyle='#77604b';gx.lineWidth=9;gx.strokeRect(0,0,128,128);this.add('grateTexture',0xffffff,.78,{map:this.texture(gt,true,.65),metalness:.25});
  this.add('vegetation',0xffffff,.95);for(const k of ['yellow','white'])this.add(k+'2',0xffffff,.75,{map:this.paint(k,2),alphaTest:0,transparent:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  // Stable depth priority over the underlying civil terrain. Keep the original
  // paved geometry, RGB weathering and metric collision surface unchanged.
  for(const k of ['asphalt2','gutter'])Object.assign(this.materials.get(k),{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  this.setQuality('ultra');
 }
}
function geometry(b){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeVertexNormals();const n=g.attributes.normal,uv=[];
 for(let i=0;i<n.count;i++)uv.push(...roadSurfaceUV(b.p[i*3],b.p[i*3+1],b.p[i*3+2],n.getX(i),n.getY(i),n.getZ(i)));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('uv1',new T.Float32BufferAttribute(uv,2));
 if(b.paintUV)g.setAttribute('roadPaintUV',new T.Float32BufferAttribute(b.paintUV,3));
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const tops=new Set(['asphalt2','gutter','curb','concrete','joint','repair','iron','grateTexture','tactile','tactileDome']);
const binKey=(x,z)=>Math.floor(x/3)+':'+Math.floor(z/3);
export function addHeightTriangles(index,p,ids,paintIndex=null){
 for(let i=0;i<ids.length;i+=3){const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3,ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2],den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
  if(Math.abs(den)<1e-8)continue;
  const t={p,a,b,c,den},x0=Math.floor(Math.min(ax,bx,cx)/3),x1=Math.floor(Math.max(ax,bx,cx)/3),z0=Math.floor(Math.min(az,bz,cz)/3),z1=Math.floor(Math.max(az,bz,cz)/3);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const k=x+':'+z;if(!index.has(k))index.set(k,[]);index.get(k).push(t);if(paintIndex){if(!paintIndex.has(k))paintIndex.set(k,[]);paintIndex.get(k).push(t);}}
 }
}
// Project each paint triangle onto the actual transformed asphalt/gutter
// triangles. Clip in XZ so a long decal never crosses a crown/grade break
// between vertices. This is presentation-only and does not alter heightAt.
const crossXZ=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const paintLift=.008;
export function drapeRoadPaint(buffer,index,{coverageOnly=false}={}){
 const out={p:[],c:[],uv:[],i:[]};let sourceArea=0,coveredArea=0;
 for(let i=0;i<buffer.i.length;i+=3){
  const tri=buffer.i.slice(i,i+3).map(k=>[buffer.p[3*k],buffer.p[3*k+2],...(coverageOnly?[]:buffer.c.slice(3*k,3*k+3))]);
  const area=Math.abs(crossXZ(...tri))*.5;if(area<1e-9)continue;sourceArea+=area;
  const minX=Math.floor(Math.min(...tri.map(v=>v[0]))/3),maxX=Math.floor(Math.max(...tri.map(v=>v[0]))/3),minZ=Math.floor(Math.min(...tri.map(v=>v[1]))/3),maxZ=Math.floor(Math.max(...tri.map(v=>v[1]))/3),candidates=new Set();
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++)for(const t of index.get(x+':'+z)??[])candidates.add(t);
  for(const {p,a,b,c,den} of candidates){
   const surface=[a,b,c].map(k=>[p[k],p[k+2]]);
   const orientation=Math.sign(crossXZ(...surface));if(!orientation)continue;
   let polygon=tri;
   for(let edge=0;edge<3&&polygon.length;edge++){
    const A=surface[edge],B=surface[(edge+1)%3],next=[];
    let from=polygon.at(-1),df=orientation*crossXZ(A,B,from);
    for(const to of polygon){
     const dt=orientation*crossXZ(A,B,to),inside=dt>=-1e-9,previous=df>=-1e-9;
     if(inside!==previous){const u=Math.max(0,Math.min(1,df/(df-dt)));next.push(from.map((v,k)=>v+(to[k]-v)*u));}
     if(inside)next.push(to);
     from=to;df=dt;
    }
    polygon=next;
   }
   for(let j=1;j<polygon.length-1;j++){
    const verts=[polygon[0],polygon[j],polygon[j+1]],signed=crossXZ(...verts);
    if(Math.abs(signed)<2e-9)continue;
    coveredArea+=Math.abs(signed)*.5;
    // The shader path consumes coverage only. Do not allocate discarded
    // decal vertices, colours, indices or UVs for the same triangles.
    if(coverageOnly)continue;
    if(signed>0)[verts[1],verts[2]]=[verts[2],verts[1]];
    for(const [x,z,r,g,bColor] of verts){
     const u=((p[b+2]-p[c+2])*(x-p[c])+(p[c]-p[b])*(z-p[c+2]))/den,v=((p[c+2]-p[a+2])*(x-p[c])+(p[a]-p[c])*(z-p[c+2]))/den;
     const y=u*p[a+1]+v*p[b+1]+(1-u-v)*p[c+1]+paintLift;
     out.i.push(out.p.length/3);out.p.push(x,y,z);out.c.push(r,g,bColor);out.uv.push(x,z);
    }
   }
  }
 }
 return {...out,sourceArea,coveredArea};
}

// Synchronous callers drain exactly the same deterministic construction steps.
export function createModularRoadSystem(...args){
 const jobs=buildRoads(...args);
 let result;
 do{result=jobs.next();}while(!result.done);
 return result.value;
}
export function* buildRoads({parent,renderer,materials=null,sectorSize=75,weather=null}={}){
 const plan=roadModulePlan(),validation=validateRoadPlan(plan);if(validation.errors.length)throw Error(validation.errors.join('; '));
 const root=new T.Group();root.name='Native modular Hillview roads';
 const library=materials?null:new GameplayRoadMaterials(renderer??{capabilities:{getMaxAnisotropy:()=>4}}),mats=materials??library.materials;
 const sectors=new Map(),heightIndex=new Map(),paintIndex=new Map(),features={},details=[],paintModules=[];let disposed=false,wet=false,triangles=0,plantCount=0,draws=0,paintSourceArea=0,paintCoveredArea=0,paintAtlas=null,roadsideGeometry=null;
 let published=false;
 try{
  parent?.add(root);
  const message='Preparing road geometry…',label='Road modules',total=plan.length;
  let completed=0;
  yield {message,measurement:{completed,total,label}};
  for(const q of plan){
   const key=Math.floor(q.x/sectorSize)+':'+Math.floor(q.z/sectorSize);let sector=sectors.get(key);if(!sector){sector={buffers:new Map(),veg:[],group:new T.Group()};sector.group.name='Road sector '+key;sectors.set(key,sector);}
   const kit=q.junction?JunctionKit:RK,data=kit.build(q.asset,{seed:q.seed,lod:q.lod,wearLevel:2,markingStyle:'double-yellow',potholes:true,stormDrains:q.stormDrains,vegetationDensity:.7,rotation:q.rotation,worldX:q.x,worldZ:q.z,openPorts:q.openPorts});
   const record=library?{id:q.id,q,yellow:[],white:[],surfaces:[]}:null;if(record)paintModules.push(record);
   for(const f of data.metadata.features)features[f.type]=(features[f.type]??0)+1;
   for(const [k,b] of data.buffers){
    if(!b.i.length)continue;const p=[];for(let i=0;i<b.p.length;i+=3)p.push(...transformRoadPoint(q,b.p.slice(i,i+3),k));
    if(tops.has(k))addHeightTriangles(heightIndex,new Float32Array(p),b.i,k==='asphalt2'||k==='gutter'?paintIndex:null);
    if(!sector.buffers.has(k))sector.buffers.set(k,{p:[],uv:[],c:[],i:[]});const dst=sector.buffers.get(k),off=dst.p.length/3;
    if(record&&(k==='yellow2'||k==='white2'))appendPaintTriangles(record,q,k,p,b.i);
    if(record&&(k==='asphalt2'||k==='gutter'))record.surfaces.push({dst,first:off,count:p.length/3});
    for(let i=0;i<p.length;i+=3){dst.p.push(p[i],p[i+1],p[i+2]);dst.uv.push(p[i],p[i+2]);}for(const v of b.c)dst.c.push(v);for(const i of b.i)dst.i.push(i+off);
   }
   for(const v of data.vegetation)sector.veg.push({q,v});
   yield {message,measurement:{completed:++completed,total,label}};
  }
  yield {message:'Assembling road sectors…'};
  // Existing crosswalks and road top geometry remain canonical. Add only the
  // approach stop bars missing from the junction donor, sampled on real road triangles.
  for(const bar of stopBarPlan()){
   const [cx,cz]=bar.center,[fx,fz]=bar.f,x=cx+fx*bar.distance,z=cz+fz*bar.distance;
   const sector=sectors.get(Math.floor(x/sectorSize)+':'+Math.floor(z/sectorSize));
   if(!sector)throw Error('Stop bar has no road sector: '+bar.id);
   const b={p:[],c:[],uv:[],i:[]};
   for(let j=0;j<=2;j++)for(let i=0;i<=8;i++){
    const t=bar.near+(bar.far-bar.near)*i/8,a=bar.distance+bar.depth*j/2,X=cx+fx*a+fz*t,Z=cz+fz*a-fx*t,y=heightAt(X,Z);
    if(y===null)throw Error('Stop bar leaves road surface: '+bar.id);
    b.p.push(X,y+.007,Z);b.c.push(1,1,1);b.uv.push(X,Z);
   }
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){const a=j*9+i;b.i.push(a,a+9,a+1,a+1,a+9,a+10);}
   const k='white2';if(!sector.buffers.has(k))sector.buffers.set(k,{p:[],c:[],uv:[],i:[]});
   const dst=sector.buffers.get(k),off=dst.p.length/3;dst.p.push(...b.p);dst.c.push(...b.c);dst.uv.push(...b.uv);dst.i.push(...b.i.map(i=>i+off));
   if(library){const owner=paintModules.find(m=>!m.q.junction&&b.p.every((_,i)=>i%3!==0||roadPaintUV(m.q,b.p[i],b.p[i+2]).every(v=>v>=-1e-6&&v<=1+1e-6)));if(!owner)throw Error('Missing stop-bar paint module '+bar.id);appendPaintTriangles(owner,owner.q,k,b.p,b.i);}
   features['stop-bar']=(features['stop-bar']??0)+1;
  }
  if(library){
   yield {message:'Filtering authored road markings…'};
   paintAtlas=yield* buildRoadPaintAtlas(paintModules,library.maxAniso);
   for(const record of paintModules)for(const {dst,first,count} of record.surfaces){
    dst.paintUV??=new Float32Array(dst.p.length).fill(NaN);
    for(let i=first;i<first+count;i++){const [u,v]=roadPaintUV(record.q,dst.p[i*3],dst.p[i*3+2]);const mapped=paintAtlas.uv(record.id,u,v);dst.paintUV.set(mapped,i*3);}
   }
   for(const k of ['asphalt2','gutter'])installRoadPaintLayer(mats.get(k),paintAtlas);
   if(weather)for(const k of ['asphalt2','gutter','concrete','repair'])weather.coat(mats.get(k),k);
   paintModules.length=0;
  }
  let assembled=0;
  for(const s of sectors.values()){for(const [k,original] of s.buffers){
   const paint=k==='yellow2'||k==='white2',b=paint?drapeRoadPaint(original,paintIndex,{coverageOnly:!!paintAtlas}):original;
   if(paint){paintSourceArea+=b.sourceArea;paintCoveredArea+=b.coveredArea;}
   if(!b.i.length||(paint&&paintAtlas))continue;
   if(b.paintUV&&b.paintUV.some(v=>!Number.isFinite(v)))throw Error('Incomplete road paint UVs '+k);
   const mat=mats.get(k);if(!mat)throw Error('Missing native road material '+k);
   const mesh=new T.Mesh(geometry(b),mat);mesh.name='Modular road '+k;mesh.receiveShadow=true;mesh.castShadow=false;mesh.matrixAutoUpdate=false;s.group.add(mesh);if(['iron','rust','grateTexture','tactileDome'].includes(k))details.push({mesh,bounds:mesh.geometry.boundingBox});triangles+=b.i.length/3;draws++;
  }s.buffers.clear();
   // Check the full pavement index, including that of adjoining modules,
   // before publishing any relocated visual-only instances.
   const vegetation=s.veg.map(({q,v})=>roadTuft(q,v,heightAt)).filter(Boolean);plantCount+=vegetation.length;
   if(library&&vegetation.length){
    roadsideGeometry??=createRoadsideBladeGeometry();
    const v=createRoadsideVegetation(roadsideGeometry,mats.get('vegetation'),vegetation);
    s.group.add(v);details.push({mesh:v,bounds:v.boundingBox});triangles+=v.count*roadsideGeometry.index.count/3;draws++;
   }s.veg.length=0;root.add(s.group);
   // A sector can be long and thin. Its enclosing sphere reaches far
   // behind a viewer on the opposite bank. Include the plants and wind.
   s.bounds=new T.Box3().setFromObject(s.group).expandByScalar(.15);
   yield {message:'Assembling road sectors…',measurement:{label:'Road sectors',completed:++assembled,total:sectors.size}};
  }
  paintIndex.clear();
  published=true;
 }finally{if(!published)dispose();}
 function heightAt(x,z){
  let best=null;for(const {p,a,b,c,den} of heightIndex.get(binKey(x,z))??[]){const u=((p[b+2]-p[c+2])*(x-p[c])+(p[c]-p[b])*(z-p[c+2]))/den,v=((p[c+2]-p[a+2])*(x-p[c])+(p[a]-p[c])*(z-p[c+2]))/den,w=1-u-v;if(u>=-1e-5&&v>=-1e-5&&w>=-1e-5){const y=u*p[a+1]+v*p[b+1]+w*p[c+1];if(best===null||y>best)best=y;}}return best;
 }
 const frustum=new T.Frustum(),clip=new T.Matrix4(),sectorBox=new T.Box3();
 function prepareCamera(camera){
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {group,bounds} of sectors.values()){
   group.visible=frustum.intersectsBox(sectorBox.copy(bounds).applyMatrix4(root.matrixWorld));
  }
 }
 function update(environment={}){const rain=(environment.rain??environment.weather?.rain??0)>.35;if(rain!==wet){wet=rain;if(!weather)library?.setWet(wet);}const p=environment.camera?.position;if(!p)return;const radius=environment.quality==='high'?130:environment.quality==='low'?48:75;for(const {mesh,bounds:b} of details){const d=Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z));mesh.visible=d<=radius+(mesh.visible?6:-6);}}
 function dispose(){if(disposed)return;disposed=true;for(const s of sectors.values())s.group.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.isMesh)m.geometry.dispose();});root.removeFromParent();root.clear();sectors.clear();heightIndex.clear();paintIndex.clear();paintModules.length=0;details.length=0;roadsideGeometry?.dispose();roadsideGeometry=null;paintAtlas?.dispose();library?.dispose();}
 return {root,plan,heightAt,update,prepareCamera,stats:()=>({modules:plan.length,assets:[...new Set(plan.map(q=>q.asset))],junctions:plan.filter(q=>q.junction).length,corners:plan.filter(q=>q.corner).length,sectors:sectors.size,triangles,draws,plants:plantCount,features,connected:validation.connected,materialMaps:!!library,roadSampling:library?{asphaltSize:mats.get('asphalt2').map.image.width,asphaltMetres:1/mats.get('asphalt2').map.repeat.x,asphaltTexelsPerMetre:mats.get('asphalt2').map.image.width*mats.get('asphalt2').map.repeat.x,anisotropy:mats.get('asphalt2').map.anisotropy,paintOpaque:mats.get('yellow2').alphaTest===0&&!mats.get('yellow2').transparent}:null,culledDetailDraws:details.filter(d=>!d.mesh.visible).length,paintCoverage:paintSourceArea?paintCoveredArea/paintSourceArea:1,paintAtlas:paintAtlas?.stats()??null,wet}),dispose};
}
