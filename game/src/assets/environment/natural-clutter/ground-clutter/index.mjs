// Native authoring source recovered from the Hillview showcase. No showcase boot code.
import * as Three from "../../../../vendor/three.mjs";
import {Maths} from "../../../native/showcase-maths.mjs";
const Mesh=(()=>{
const {TAU,clamp,mix,rng,add,sub,mul,len,unit,lerp,cross,at} = Maths;
const WOOD=[.38,.24,.13];
class MeshData{constructor(){this.positions=[];this.uvs=[];this.colors=[];this.flex=[];this.indices=[]}vertex(p,uv,c,flex=0){const i=this.positions.length/3;this.positions.push(...p);this.uvs.push(...uv);this.colors.push(...c);this.flex.push(flex);return i}tri(a,b,c){this.indices.push(a,b,c)}quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}get triangles(){return this.indices.length/3}toGeometry(T){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2));g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));g.setAttribute('flex',new T.Float32BufferAttribute(this.flex,1));g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g}}
function frame(dir,prev){const d=unit(dir);let x=prev?sub(prev,mul(d,prev.reduce((s,v,i)=>s+v*d[i],0))):cross(d,Math.abs(d[1])>.9?[0,0,1]:[0,1,0]);if(len(x)<.001)x=cross(d,[1,0,0]);x=unit(x);return [x,unit(cross(d,x))]}
function tube(out,path,r0,r1,{sides=8,color=WOOD,seed=1,taper=1,flex=.05,root=false,rough=.10,cap=true}={}){const r=rng(seed),offset=r()*TAU,radial=Array.from({length:sides},()=>.91+r()*.18);let rings=[],lastX,travel=0;for(let j=0;j<path.length;j++){let p=path[j],dir=sub(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]),[x,z]=frame(dir,lastX);lastX=x;if(j)travel+=len(sub(p,path[j-1]));let t=j/(path.length-1),rr=mix(r0,r1,t**taper)*(root?1+.22*Math.exp(-t*9):1);const ring=[];for(let k=0;k<=sides;k++){let a=TAU*k/sides+offset,ir=rr*radial[k%sides]*(1+rough*Math.sin(a*3+t*5)),v=add(p,add(mul(x,Math.cos(a)*ir),mul(z,Math.sin(a)*ir)));let shade=.86+.16*Math.sin(a*5+offset)+.08*Math.sin(t*19+a);ring.push(out.vertex(v,[k/sides*Math.max(.4,TAU*r0)*1.7,travel*1.45],color.map(c=>clamp(c*shade,.02,1)),flex));}rings.push(ring);if(j)for(let k=0;k<sides;k++)out.quad(rings[j-1][k],rings[j-1][k+1],ring[k+1],ring[k]);}if(cap){const a=out.vertex(path[0],[.5,.5],color,flex),b=out.vertex(path.at(-1),[.5,.5],color,flex);for(let k=0;k<sides;k++){out.tri(a,rings[0][k+1],rings[0][k]);out.tri(b,rings.at(-1)[k],rings.at(-1)[k+1]);}}}

return {MeshData,frame,tube};
})();
const Registry=(()=>{
const NAMES = [
  [
    "Rounded river pebble.",
    "Flattened pebble.",
    "Smooth oval stone.",
    "Angular granite-style stone.",
    "Dark basalt-style stone.",
    "Pale quartz-rich stone.",
    "Small sandstone fragment.",
    "Layered stone fragment.",
    "Chipped pebble.",
    "Irregular triangular stone.",
    "Elongated stone.",
    "Compact rough stone.",
    "Weathered cracked stone.",
    "Thin slate-like fragment.",
    "Irregular fractured chip.",
    "Naturally pitted stone."
  ],
  [
    "Rounded granite-style rock.",
    "Angular granite-style rock.",
    "Dark volcanic-style rock.",
    "Layered sandstone-style rock.",
    "Flat sedimentary rock.",
    "Slate-like rock.",
    "Elongated rock.",
    "Broad low-profile rock.",
    "Tall irregular rock.",
    "Fractured rock.",
    "Split rock.",
    "Pitted weathered rock.",
    "Partially buried rock.",
    "Irregular eroded rock."
  ],
  [
    "Large rounded boulder.",
    "Angular fractured boulder.",
    "Broad low-profile boulder.",
    "Tall irregular boulder.",
    "Layered sedimentary boulder.",
    "Granite-style boulder.",
    "Dark volcanic-style boulder.",
    "Split boulder.",
    "Large flat rock slab.",
    "Weathered pitted boulder.",
    "Partially embedded boulder.",
    "Multi-lobed irregular boulder."
  ],
  [
    "Sparse fine gravel.",
    "Medium-density fine gravel.",
    "Dense fine gravel.",
    "Mixed coarse gravel.",
    "Angular crushed stone.",
    "Rounded natural gravel.",
    "Elongated gravel strip.",
    "Irregular roadside gravel patch.",
    "Trail-edge gravel scatter.",
    "Partially embedded gravel.",
    "Gravel mixed with soil.",
    "Mixed gravel and organic debris."
  ],
  [
    "Straight exposed root.",
    "Curved exposed root.",
    "Forked root.",
    "Multi-branch root system.",
    "Large structural root.",
    "Fine branching root cluster.",
    "Shallow surface root.",
    "Erosion-exposed root.",
    "Broken root section.",
    "Uprooted root fragment."
  ],
  [
    "Fresh-cut oak log.",
    "Fresh-cut maple log.",
    "Birch log.",
    "Pine log.",
    "Spruce log.",
    "Naturally broken log.",
    "Forked fallen log.",
    "Curved fallen log.",
    "Hollow decaying log.",
    "Partially collapsed rotten log.",
    "Moss-covered weathered log.",
    "Uprooted log with root remnants."
  ],
  [
    "Straight small twig.",
    "Curved twig.",
    "Forked twig.",
    "Multi-forked branch.",
    "Thin broken branch.",
    "Thick broken branch.",
    "Long slender branch.",
    "Knotted woody branch.",
    "Splintered branch.",
    "Bark-stripped branch.",
    "Branch with retained dry leaves.",
    "Decaying branch fragment."
  ],
  [
    "Small flat bark chip.",
    "Thick oak-style bark fragment.",
    "Thin maple-style bark fragment.",
    "Curled birch bark.",
    "Pine bark plate.",
    "Spruce bark fragment.",
    "Long narrow bark strip.",
    "Layered broken bark.",
    "Cracked weathered bark.",
    "Decaying irregular bark fragment."
  ],
  [
    "Flattened dry oak leaf.",
    "Curled oak leaf.",
    "Dry maple leaf.",
    "Folded maple leaf.",
    "Dry birch leaf.",
    "Oval dry leaf.",
    "Long narrow dry leaf.",
    "Torn leaf.",
    "Partially decomposed leaf.",
    "Sparse leaf scatter.",
    "Dense leaf pile.",
    "Mixed woodland leaf-litter patch."
  ],
  [
    "Thin sparse moss patch.",
    "Dense ground moss mat.",
    "Raised cushion moss.",
    "Irregular spreading moss.",
    "Rock-surface moss.",
    "Log-surface moss.",
    "Root-surface moss.",
    "Damp dark-green moss.",
    "Dry yellow-green moss.",
    "Mixed moss and exposed soil patch."
  ],
  [
    "Small rounded young mushroom.",
    "Mature brown-capped mushroom.",
    "Broad flat-capped mushroom.",
    "Umbrella-shaped mushroom.",
    "Pale cream mushroom.",
    "Orange woodland mushroom.",
    "Red-and-white fly agaric-inspired mushroom.",
    "Bolete-inspired mushroom with pore underside.",
    "Chanterelle-inspired mushroom.",
    "Small clustered mushrooms.",
    "Shelf fungus growing on deadwood.",
    "Aging collapsed mushroom."
  ],
  [
    "Mixed dry leaf and twig litter.",
    "Bark and wood-chip scatter.",
    "Leaf litter with small stones.",
    "Pine needle and cone litter.",
    "Moss and twig cluster.",
    "Damp woodland debris.",
    "Dry roadside organic debris.",
    "Tree-base debris accumulation.",
    "Fallen-log surrounding debris.",
    "Seed-pod and leaf cluster.",
    "Rich decaying forest-floor patch.",
    "Sparse mixed natural clutter."
  ]
];
const {rng,hash,mix} = Maths;
const FAMILIES=['Small stones','Medium rocks','Boulders','Gravel clusters','Exposed roots','Fallen logs','Broken branches','Bark fragments','Dry leaves','Moss patches','Mushrooms','Forest-floor debris'];
const ranges=[[.02,.10,.01,.06],[.10,.50,.05,.30],[.50,2.50,.30,1.80],[.10,1,.01,.10],[.10,2,.02,.20],[1,6,.10,.60],[.10,1.50,.005,.08],[.02,.40,.003,.05],[.03,.20,.001,.03],[.10,2,.01,.18],[.03,.28,.02,.30],[.20,2,.01,.20]];
const REGISTRY=Object.freeze(NAMES.flatMap((names,k)=>names.map((name,v)=>{const id=`GC-${String(k+1).padStart(2,'0')}-${String(v+1).padStart(2,'0')}`,seed=hash(id),r=rng(seed),[lo,hi,yl,yh]=ranges[k],length=k===8&&v>=9?.40+(v-9)*.21:k===5&&v===10?2.8:k===2&&v===5?1.85:k===4&&v===3?1.48:mix(lo,hi,.15+r()*.78),rawH=mix(yl,yh,.13+r()*.77),height=k<=2?Math.max(yl,Math.min(yh,length*(.42+r()*.37))):k===5?Math.min(yh,Math.max(yl,length*(.10+r()*.08))):rawH,depth=length*(.60+r()*.30);return Object.freeze({id,name,family:FAMILIES[k],kind:k,variant:v,seed,length,height,depth,pivot:[0,0,0],resource:k===0?'stone':k===5?'veg-log':k===6?'veg-branch':k===7?'bark':k===10?'fungus':null,collision:k===2?'box':k===5?'capsule':k===1&&length>.30?'box':'none',edibility:k===10?'unspecified-decorative':undefined})})));
const byId=new Map(REGISTRY.map(x=>[x.id,x]));
function definition(id){const d=byId.get(id);if(!d)throw Error('Unknown ground clutter asset: '+id);return d;}
const CONDITIONS=['fresh','dry','damp','weathered','mossy','broken','decaying','advanced decay'];
const ROCK_PROFILES=['river','granite','basalt','sandstone','slate','quartz'];
const ROCK_PALETTES={river:0x8b8373,granite:0x827e77,basalt:0x4c4e4b,sandstone:0xa79378,slate:0x656b70,quartz:0xc4baaa};
const SPECIES=['oak','maple','birch','pine','spruce'];
const WOOD_PALETTES={oak:0x765b42,maple:0x8c7457,birch:0xc4bca2,pine:0x80604a,spruce:0x6d6251};
const ZONES={woodland:[3,4,5,6,7,8,9,10,11],roadside:[0,1,3,6,8,11],garden:[0,1,6,7,8,9,10],lot:[0,1,2,3,6,11],slope:[1,2,3,4],treebase:[4,6,7,8,9,11],deadwood:[5,6,7,9,10,11]};

return {NAMES,FAMILIES,REGISTRY,definition,CONDITIONS,ROCK_PROFILES,ROCK_PALETTES,SPECIES,WOOD_PALETTES,ZONES};
})();
const Geometry=(()=>{
const {TAU,clamp,mix,rng,hash,add,sub,mul,len,unit,lerp,cross,at} = Maths;
const {MeshData,frame,tube} = Mesh;
const {definition,ROCK_PALETTES,WOOD_PALETTES} = Registry;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const color=(hex,s=1)=>[hex>>16&255,hex>>8&255,hex&255].map(x=>clamp(lin(x/255)*s,.002,1));
const tint=(c,s)=>c.map(x=>clamp(x*s,.001,1));
const mesh=(data,k)=>data[k]??(data[k]=new MeshData());
const icoV=[[-1,1.618,0],[1,1.618,0],[-1,-1.618,0],[1,-1.618,0],[0,-1,1.618],[0,1,1.618],[0,-1,-1.618],[0,1,-1.618],[1.618,0,-1],[1.618,0,1],[-1.618,0,-1],[-1.618,0,1]].map(unit);
const icoF=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const icoCache=new Map();
function ico(level){if(icoCache.has(level))return icoCache.get(level);let v=icoV.map(x=>[...x]),f=icoF.map(x=>[...x]);for(let n=0;n<level;n++){let m=new Map(),nf=[],mid=(a,b)=>{let k=a<b?a+','+b:b+','+a;if(!m.has(k)){m.set(k,v.length);v.push(unit(add(v[a],v[b])))}return m.get(k)};for(let [a,b,c] of f){let A=mid(a,b),B=mid(b,c),C=mid(c,a);nf.push([a,A,C],[b,B,A],[c,C,B],[A,B,C]);}f=nf;}let res={v,f};icoCache.set(level,res);return res;}
function params(d){let n=d.name.toLowerCase(),k=d.kind,v=d.variant;let profile=n.includes('granite')?'granite':n.includes('basalt')||n.includes('volcanic')?'basalt':n.includes('sandstone')||n.includes('sedimentary')||n.includes('layered')?'sandstone':n.includes('slate')?'slate':n.includes('quartz')?'quartz':n.includes('rounded')||n.includes('pebble')||n.includes('smooth')?'river':['granite','granite','basalt','sandstone','slate'][v%5];let flat=/flat|slab|slate|layered|low-profile/.test(n),tall=/tall/.test(n),angular=/angular|fractur|split|chip|slate|triangular/.test(n),round=/rounded|smooth|river|oval/.test(n);let species=['oak','maple','birch','pine','spruce'].find(x=>n.includes(x))??['oak','pine','spruce','maple','birch'][v%5];return {profile,species,flat,tall,angular,round,n};}
function conditionColor(c,opt){return tint(c,opt.condition==='damp'?.70:opt.condition==='dry'?1.04:opt.condition==='decaying'?.76:opt.condition==='advanced decay'?.61:1);}
function rock(data,{seed,L,H,D,profile='granite',angular=.6,flat=false,tall=false,pitted=false,level=1,origin=[0,0,0],yaw=0,condition='fresh',moss=0,multilobe=false,split=false}){let r=rng(seed),m=mesh(data,profile),base=color(ROCK_PALETTES[profile]),phase=Array.from({length:8},()=>r()*TAU),planes=Array.from({length:7},()=>[unit([r()-.5,r()-.5,r()-.5]),.65+r()*.30]);const {v,f}=ico(level),points=v.map((p,i)=>{let [x,y,z]=p;let radial=1+.10*Math.sin(x*4+phase[0])*Math.cos(y*4+phase[1])+.065*Math.sin(z*6+y*3+phase[2]);if(pitted)radial-=.075*Math.max(0,Math.sin(x*11+z*5)*Math.cos(y*8+phase[4]));let cap=radial;for(const [n,h] of planes){let a=dot(n,p);if(a>.08)cap=Math.min(cap,mix(radial,h/a,angular));}let q=mul(p,Math.max(.52,cap));q[0]*=1+.11*q[1];q[2]*=1+.12*Math.sin(q[0]*3+phase[5]);if(multilobe)q[0]+=Math.sin(q[2]*4+phase[6])*.12;if(split&&q[0]>.12)q[0]-=.055*Math.exp(-Math.pow((q[0]-.16)*10,2));return q;});let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let p of points)for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j]);}let rot=p=>[origin[0]+p[0]*Math.cos(yaw)-p[2]*Math.sin(yaw),origin[1]+p[1],origin[2]+p[0]*Math.sin(yaw)+p[2]*Math.cos(yaw)];let pp=points.map(p=>rot([(p[0]-(min[0]+max[0])/2)/(max[0]-min[0])*L,Math.max(0,(p[1]-min[1])/(max[1]-min[1])-.06)*H/0.94,(p[2]-(min[2]+max[2])/2)/(max[2]-min[2])*D]));let ids=pp.map((p,i)=>{let q=points[i],a=.82+.16*Math.sin(q[0]*7+q[1]*4+phase[3])+.12*Math.cos(q[2]*9+phase[4]);a*=.72+.28*clamp((p[1]-origin[1])/H*3);return m.vertex(p,[q[0]*.58+q[2]*.37+.5,q[1]*.72+q[2]*.32+.5],conditionColor(tint(base,a),{condition}));});for(let f0 of f)m.tri(...f0.map(i=>ids[i]));
// Moss is sampled on the actual upper triangles and lies along their plane, not on a separate sphere.
if(moss>0&&level>0){let mm=mesh(data,'moss'),cc=color(0x71833d),field=p=>Math.min((p[1]-origin[1])/H-(.72-.32*moss),(.62*Math.sin((p[0]-origin[0])/L*17+phase[0])+.48*Math.sin((p[2]-origin[2])/D*19+phase[3])+.33*Math.cos((p[0]-origin[0])/L*29+(p[2]-origin[2])/D*21+phase[4]))*.24+moss*.24-.07);for(let [a,b,c] of f){let A=pp[a],B=pp[b],C=pp[c],n=unit(cross(sub(B,A),sub(C,A)));if(n[1]<.07)continue;let pts=[A,B,C],poly=[];for(let i=0;i<3;i++){let p=pts[i],q=pts[(i+1)%3],f0=field(p),f1=field(q);if(f0>=0)poly.push(p);if((f0>=0)!==(f1>=0))poly.push(lerp(p,q,f0/(f0-f1)));}if(poly.length<3)continue;let ids=poly.map(p=>mm.vertex(add(p,[0,Math.min(.003,H*.009),0]),[p[0]*5,p[2]*5],tint(cc,.78+.24*Math.sin(p[0]*13+p[2]*17))));for(let j=1;j<ids.length-1;j++)mm.tri(ids[0],ids[j],ids[j+1]);}}

}
function swept(data,path,radii,{species='oak',seed=1,sides=12,broken=false,hollow=false,decay=0,condition='fresh',caps=true}={}){let r=rng(seed),m=mesh(data,species),end=mesh(data,'endgrain'),inner=hollow?mesh(data,'inner'):null,phase=r()*TAU,base=color(WOOD_PALETTES[species]),ring=[],frames=[],travel=0,last;for(let j=0;j<path.length;j++){let p=path[j],d=unit(sub(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)])),[u,v]=frame(d,last);last=u;frames.push([u,v,d]);if(j)travel+=len(sub(p,path[j-1]));let rr=radii[j],ids=[],points=[];for(let k=0;k<=sides;k++){let a=TAU*k/sides,rad=rr*(1+.085*Math.sin(a*5+phase)+.055*Math.cos(a*9+j*.4+phase));let pos=add(p,add(mul(u,Math.cos(a)*rad),mul(v,Math.sin(a)*rad)));if(broken&&(j===0||j===path.length-1))pos=add(pos,mul(d,(j===0?-1:1)*rr*.36*(.25+.75*Math.sin(a*7+phase))));points.push(pos);let shade=(.78+.16*Math.sin(a*6+phase)+.09*Math.cos(a*11+j*.6))*(.76+.24*clamp((pos[1]-(p[1]-rr))/(2*rr)));ids.push(m.vertex(pos,[k/sides*Math.max(.7,rr*5),travel*2],conditionColor(tint(base,shade),{condition})));}ring.push({ids,points});if(j)for(let k=0;k<sides;k++)m.quad(ring[j-1].ids[k],ring[j-1].ids[k+1],ids[k+1],ids[k]);}
let irings=[];if(hollow){for(let j=0;j<path.length;j++){let [u,v]=frames[j],p=path[j],rr=radii[j]*mix(.52,.78,decay),ids=[];for(let k=0;k<=sides;k++){let a=TAU*k/sides,rad=rr*(1+.08*Math.sin(a*5+phase));ids.push(inner.vertex(add(p,add(mul(u,Math.cos(a)*rad),mul(v,Math.sin(a)*rad))),[k/sides,j/(path.length-1)],color(0x624329,.64)));}irings.push(ids);if(j)for(let k=0;k<sides;k++)inner.quad(irings[j-1][k+1],irings[j-1][k],ids[k],ids[k+1]);}}
if(caps)for(let j of [0,path.length-1]){let [u,v,d]=frames[j],p=path[j],rr=radii[j],outer=[],inside=[],c=color(decay>.6?0x956e46:0xd6b17a),sign=j===0?-1:1;for(let k=0;k<=sides;k++){let a=k/sides*TAU,uv=[.5+.48*Math.cos(a),.5+.48*Math.sin(a)],q=ring[j].points[k];outer.push(end.vertex(q,uv,c));if(hollow){let ip=inner.positions.slice(irings[j][k]*3,irings[j][k]*3+3),f=mix(.52,.78,decay);inside.push(end.vertex(ip,[.5+.48*f*Math.cos(a),.5+.48*f*Math.sin(a)],tint(c,.78)));}}
let center=hollow?null:end.vertex(p,[.5,.5],c);for(let k=0;k<sides;k++){if(hollow){if(sign>0)end.quad(inside[k],outer[k],outer[k+1],inside[k+1]);else end.quad(inside[k+1],outer[k+1],outer[k],inside[k]);}else if(sign>0)end.tri(center,outer[k],outer[k+1]);else end.tri(center,outer[k+1],outer[k]);}}
return {path,ring,frames};}
function pathBetween(a,b,r,steps,bend=.1,arch=0){let d=sub(b,a),l=len(d),side=unit(cross(d,[0,1,0]));if(len(side)<.1)side=[1,0,0];let phase=r()*TAU;return Array.from({length:steps},(_,i)=>{let t=i/(steps-1);return add(lerp(a,b,t),add(mul(side,l*bend*Math.sin(Math.PI*t)*Math.sin(t*3+phase)),[0,l*arch*Math.sin(Math.PI*t),0]));});}
function rootOrBranch(data,d,lod,opt,origin=[0,0,0],size=1){let r=rng(d.seed),L=d.length*size,rad=d.height*.5*size,k=d.kind,v=d.variant,p=params(d),steps=[8,5,3,2][lod],sides=[9,6,4,3][lod],roots=k===4;let a=add(origin,[-L*.46,rad*.60,0]),b=add(origin,[L*.49,Math.max(.002,rad*.15),L*(v===0?.01:(r()-.5)*.21)]);let path=pathBetween(a,b,r,steps,v===0?.01:.08+.055*(v%3),roots?.015:.018);let count=roots?[0,0,1,4,2,6,2,3,1,5][v]:[0,0,1,4,1,2,1,3,2,1,3,2][v];swept(data,path,path.map((_,i)=>mix(rad,rad*.075,i/(path.length-1))),{species:p.species,seed:d.seed,sides,broken:!roots||v>=8,condition:opt.condition});for(let j=0;j<count;j++){if(lod>1&&j%2)continue;let t=.19+.63*(j+1)/(count+1),start=at(path,t),side=j%2?1:-1,reach=L*(.14+r()*.20),end=add(start,[L*(.08+r()*.12),roots?-rad*.4:rad*.15,side*reach]);end[1]=Math.max(origin[1]+.001,end[1]);let pp=pathBetween(start,end,r,Math.max(2,steps-2),.16,.015);swept(data,pp,pp.map((_,i)=>rad*(1-t)*.52*(1-i/(pp.length-1)*.93)),{species:p.species,sides:Math.max(3,sides-2),seed:d.seed+j+1,condition:opt.condition,broken:true});}if(k===6&&v===10&&lod<2)for(let i=0;i<4;i++)leaf(data,{seed:d.seed+i,L:L*.09,shape:i%3,origin:at(path,.25+i*.17),yaw:r()*TAU,lod,condition:'dry',curl:.4});}
function log(data,d,lod,opt,origin=[0,0,0],size=1){let r=rng(d.seed),p=params(d),L=d.length*size,R=d.height*.5*size,steps=[10,6,3,2][lod],sides=[24,14,8,6][lod],v=d.variant,hollow=v===8||v===9||opt.condition==='advanced decay'||opt.condition==='decaying',decay=v===9?.85:v===8?.58:opt.condition==='decaying'?.45:0;let start=add(origin,[-L*.5,R*.94,0]),end=add(origin,[L*.5,R*.79,L*(v===7?.14:.025)*(r()<.5?-1:1)]),path=pathBetween(start,end,r,steps,v===7?.10:.025,.014);let radii=path.map((_,i)=>R*(1-.20*i/(steps-1)+.035*Math.sin(i*2.3)));let res=swept(data,path,radii,{species:p.species,seed:d.seed,sides,broken:v>=5&&v!==8&&v!==10,hollow,decay,condition:opt.condition});let n=v===6?4:v===11?5:v===0||v===1?1:3;for(let i=0;i<n;i++){if(lod>1&&i>0)continue;let t=v===11?.07:.18+.65*(i+1)/(n+1),a=at(path,t),side=i%2?1:-1,b=add(a,[L*(v===11?-.09:.06)*(1+r()),R*(.40+r()*.7),side*R*(v===11?3.4:1.9)]);if(v===11)b[1]=origin[1]+R*.22;let q=pathBetween(a,b,r,Math.max(2,steps-3),.12);swept(data,q,q.map((_,j)=>R*(v===11?.27:.16)*(1-j/(q.length-1)*.87)),{species:p.species,seed:d.seed+i+9,sides:Math.max(4,sides/2|0),broken:true,condition:opt.condition});}
if((v===10||opt.condition==='mossy'||opt.moss>0)&&lod<3){let m=mesh(data,'moss'),c=color(0x657238);for(let j=1;j<res.ring.length;j++)for(let i=0;i<sides;i++){let a=res.ring[j-1].points[i],b=res.ring[j-1].points[i+1],c0=res.ring[j].points[i+1],e=res.ring[j].points[i];if((a[1]+b[1]+c0[1]+e[1])/4<origin[1]+R*1.43||Math.sin(j*.8+i*.6+v)+Math.cos(i*.5-j*.4)<.25-(opt.moss||.70))continue;let n=unit(cross(sub(b,a),sub(e,a)));let center=mul(add(add(a,b),add(c0,e)),.25),q=[a,b,c0,e].map(p=>add(p,[0,Math.min(.004,R*.025),0]));m.quad(...q.map(p=>m.vertex(p,[p[0]*5,p[2]*5],tint(c,.7+r()*.5))));}}
}
function leaf(data,{seed,L,shape=0,origin=[0,0,0],yaw=0,lod=0,condition='dry',curl=.5,tear=false,decay=false}){let r=rng(seed),m=mesh(data,'leaf'),n=[18,8,4,2][lod],W=L*[.61,.82,.55,.49,.23][shape%5],base=color([0xb18442,0xb87532,0xb4a25e,0x9f6d40,0x9c864d][shape%5]),side=[Math.cos(yaw),0,Math.sin(yaw)],along=[-Math.sin(yaw),0,Math.cos(yaw)],phase=r()*TAU;let rings=[];for(let j=0;j<=n;j++){let t=j/n,outline=Math.pow(Math.sin(Math.PI*t),.78);if(shape===0)outline*=.80+.20*Math.cos(t*TAU*4);if(shape===1)outline*=.75+.25*Math.pow(Math.abs(Math.sin(t*Math.PI*3.2)),.7);if(shape===2)outline*=.92+.08*Math.sin(t*TAU*9);let center=add(origin,add(mul(along,(t-.5)*L),[0,.001+L*curl*.12*(.5+.5*Math.cos(t*TAU+phase)),0]));let width=W*.5*outline,ids=[];for(let k=0;k<3;k++){let s=k-1,w=width*(tear&&j>n*.42&&j<n*.72&&s>0?.37:1);let q=add(center,add(mul(side,w*s),[0,L*curl*.11*Math.abs(s)*Math.sin(Math.PI*t)*(1+.30*Math.sin(t*12+phase)),0]));if(decay&&s<0)q=lerp(center,q,.7+.3*Math.sin(j*4)**2);let c=tint(base,.78+.22*Math.sin(t*11+phase)+.08*(k===1));ids.push(m.vertex(q,[k/2,t],conditionColor(c,{condition})));}rings.push(ids);if(j)for(let k=0;k<2;k++)m.quad(rings[j-1][k],rings[j-1][k+1],ids[k+1],ids[k]);}}
function bark(data,d,lod,opt,origin=[0,0,0],size=1){let r=rng(d.seed),L=d.length*size,D=d.depth*.62*size,H=d.height*.45*size,v=d.variant,p=params(d),n=[9,5,3,2][lod],layers=v===7?3:1;for(let layer=0;layer<layers;layer++){let m=mesh(data,p.species),ins=mesh(data,'inner'),outer=[],inside=[],phase=r()*TAU;for(let j=0;j<=n;j++){let t=j/n,edge=.8+.19*Math.sin(t*13+phase),xx=(t-.5)*L;let row=[],rr=[];for(let k=0;k<3;k++){let f=k-1,z=f*D*.5*edge*(.87+r()*.19),y=H*(.3+.7*Math.sin(Math.PI*t))+(v===3?.12*L:.035*L)*f*f+layer*H*.62;let pos=add(origin,[xx,y,z]);row.push(m.vertex(pos,[k*.5,t*1.3],conditionColor(color(WOOD_PALETTES[p.species],.83+r()*.2),opt)));rr.push(ins.vertex(add(pos,[0,-H*.33,0]),[k*.5,t],color(0x9d744c,.75)));}outer.push(row);inside.push(rr);if(j)for(let k=0;k<2;k++){m.quad(outer[j-1][k],row[k],row[k+1],outer[j-1][k+1]);ins.quad(inside[j-1][k+1],rr[k+1],rr[k],inside[j-1][k]);}}// connect jagged slab perimeter across material boundary
for(let j=0;j<n;j++)for(let k of [0,2]){let q=[outer[j][k],outer[j+1][k]],a=inside[j][k],b=inside[j+1][k],a0=m.vertex(ins.positions.slice(a*3,a*3+3),[0,0],color(0x835c3c)),b0=m.vertex(ins.positions.slice(b*3,b*3+3),[1,0],color(0x835c3c));m.quad(q[0],q[1],b0,a0);}}}
function patch(data,key,origin,L,D,H,seed,lod,col){let m=mesh(data,key),r=rng(seed),n=[16,10,6,5][lod],center=m.vertex(add(origin,[0,H,0]),[.5,.5],col),rings=[];for(let j=1;j<= (lod===0?3:2);j++){let f=j/(lod===0?3:2),row=[];for(let i=0;i<n;i++){let a=i/n*TAU,rr=f*(.80+.19*Math.sin(a*3+seed)+.10*Math.cos(a*7+seed)),x=Math.cos(a)*L*.5*rr,z=Math.sin(a)*D*.5*rr,y=H*(1-f*f)*(.78+.22*Math.sin(a*5+seed))+.001;row.push(m.vertex(add(origin,[x,y,z]),key==='patch'?[.5+x/L,.5+z/D]:[x*7,z*7],tint(col,.78+r()*.40)));}rings.push(row);if(j===1)for(let i=0;i<n;i++)m.tri(center,row[(i+1)%n],row[i]);else for(let i=0;i<n;i++)m.quad(rings[j-2][i],rings[j-2][(i+1)%n],row[(i+1)%n],row[i]);}}
function mossPatch(data,d,lod,opt,origin=[0,0,0],size=1){let r=rng(d.seed),v=d.variant,L=d.length*size,D=d.depth*size,H=(v===2?Math.max(.085,d.height):d.height*.35)*size,c=conditionColor(color(v===8?0x8a8841:v===7?0x3f592c:0x617b36),opt),n=lod===0?5:lod===1?3:1;for(let j=0;j<n;j++){let a=r()*TAU,rad=j?Math.sqrt(r())*.32:0,scale=j?.30+r()*.25:.65;patch(data,'moss',add(origin,[Math.cos(a)*L*rad,0,Math.sin(a)*D*rad]),L*scale,D*scale,H*(.45+r()*.55),d.seed+j,lod,c);}}
function lathe(data,key,profile,origin,n,c,seed,{upward=false}={}){let m=mesh(data,key),r=rng(seed),phase=r()*TAU,rows=[];for(let j=0;j<profile.length;j++){let [R,y]=profile[j],ids=[];for(let k=0;k<=n;k++){let a=k/n*TAU,rr=R*(1+.045*Math.sin(a*5+phase)+.032*Math.cos(a*9+phase));let p=add(origin,[Math.cos(a)*rr,y+R*.025*Math.sin(a*4+phase),Math.sin(a)*rr]);let uv=key==='cap'||key==='amanita'?[.5+.48*Math.cos(a)*R/profile.reduce((s,p)=>Math.max(s,p[0]),.001),.5+.48*Math.sin(a)*R/profile.reduce((s,p)=>Math.max(s,p[0]),.001)]:[k/n,j/(profile.length-1)];ids.push(m.vertex(p,uv,tint(c,.83+.17*Math.sin(a*3+phase)+.08*j/profile.length)));}rows.push(ids);if(j)for(let k=0;k<n;k++){if(upward)m.quad(rows[j-1][k],rows[j-1][k+1],ids[k+1],ids[k]);else m.quad(rows[j-1][k+1],rows[j-1][k],ids[k],ids[k+1]);}}}
function mushroom(data,d,lod,opt,origin=[0,0,0],size=1){let r=rng(d.seed),v=d.variant,H=d.height*size,n=[28,14,8,6][lod],count=v===9?(lod<2?5:3):1;for(let j=0;j<count;j++){let h=H*(j?.55+r()*.38:1),rad=h*([.38,.48,.71,.52,.43,.49,.55,.51,.65,.37,.74,.73][v]),stem=h*(v===7?.25:.11),a=j*2.39996,o=add(origin,[j?Math.cos(a)*H*.58:0,0,j?Math.sin(a)*H*.58:0]),baseH=h*(v===0?.46:v===2?.75:v===8?.57:.66),capRise=h-baseH;let capColor=color([0xb69b70,0x896041,0xa98660,0x9d8767,0xd8caa8,0xcd8d3f,0xffffff,0x8d653d,0xd6a74f,0xb18a61,0xb39876,0x927b58][v]);if(v===10){let L=h*1.9,hostR=h*.20,pp=[add(o,[-L*.5,hostR,0]),add(o,[L*.5,hostR,0])];swept(data,pp,[hostR,hostR*.9],{species:'oak',seed:d.seed,sides:[16,10,6,4][lod]});for(let f=0;f<(lod===0?3:2);f++){let m=mesh(data,'cap'),base=add(o,[(f-1)*L*.23,hostR*(1.25+f*.12),hostR*.76]),R=rad*(.68-.10*f),prev=null,c=color(0xb08f66);for(let a=0;a<=n/2;a++){let t=a/(n/2|0)*Math.PI,x=Math.cos(t)*R,z=Math.sin(t)*R*.85,inner=add(base,[x*.25,0,z*.15]),outer=add(base,[x,h*.025*Math.sin(t),z]),ridge=add(base,[x*.72,h*.10*Math.sin(t),z*.75]),row=[m.vertex(inner,[0,a/n],tint(c,.72)),m.vertex(ridge,[.68,a/n],c),m.vertex(outer,[1,a/n],color(0xd5bb93))];if(prev){m.quad(prev[0],row[0],row[1],prev[1]);m.quad(prev[1],row[1],row[2],prev[2]);}prev=row;}}continue;}
lathe(data,'stem',[[stem*.82,0],[stem*1.1,baseH*.13],[stem*.78,baseH*.53],[stem*.6,baseH]],o,Math.max(6,n/2|0),color(v===8?0xd5b466:0xd7c6a5),d.seed+j);let profile=v===8?[[0,baseH+.09*capRise],[rad*.36,baseH],[rad*.72,baseH+.20*capRise],[rad,baseH+.71*capRise]]:v===2||v===11?[[rad,baseH],[rad*.92,baseH+.26*capRise],[rad*.60,baseH+.65*capRise],[.001,h]]:[[rad*.96,baseH],[rad,baseH+.12*capRise],[rad*.94,baseH+.38*capRise],[rad*.81,baseH+.63*capRise],[rad*.61,baseH+.82*capRise],[rad*.32,baseH+.96*capRise],[.001,h]];lathe(data,v===6?'amanita':'cap',profile,o,n,capColor,d.seed+j+22,{upward:v===8});lathe(data,v===7?'stem':'gills',[[.001,baseH-.025*h],[rad*.42,baseH-.055*h],[rad*.82,baseH-.025*h],[rad,profile[0][1]+(v===8?.71*capRise:0)]],o,n,color(v===7?0xb8ae76:0xc3b18c),d.seed+j+7);
if(v===6&&lod<2)lathe(data,'stem',[[stem*.7,baseH*.69],[stem*2,baseH*.62],[stem*1.5,baseH*.57]],o,n,color(0xdacbb3),d.seed+88);if(v!==7&&lod===0){let m=mesh(data,'gills'),c=color(0xa48d6e);for(let k=0;k<32;k++){let a=k/32*TAU,co=Math.cos(a),si=Math.sin(a),p0=add(o,[co*stem,baseH-.045*h,si*stem]),p1=add(o,[co*rad*.91,baseH-.02*h,si*rad*.91]),p2=add(lerp(p0,p1,.57),[0,-h*.032,0]);m.tri(...[p0,p1,p2].map((p,i)=>m.vertex(p,[k/32,i/2],c)));}}}}
function child(d,kind,variant,seed,L,H,D){return {id:d.id+'-part',kind,variant,seed,name:kind===0?'angular granite stone':kind===6?'forked twig':kind===7?'pine bark plate':kind===10?'mushroom':kind===8?'dry leaf':'moss patch',length:L,height:H,depth:D};}
// Adapted from the previous PZ Conifer R03 spiral scale generator; ground-facing horizontal axis.
function pineCone(data,origin,size,seed,lod,yaw){let m=mesh(data,'cone'),r=rng(seed),H=size,rr=H*.30,c=color(0x83552d),dir=[Math.cos(yaw),0,Math.sin(yaw)],side=[-dir[2],0,dir[0]],base=add(origin,add(mul(dir,-H*.5),[0,rr*.78,0])),end=add(base,mul(dir,H));tube(m,[base,end],rr*.44,rr*.16,{sides:lod===0?7:5,color:c,seed});let n=lod===0?28:lod===1?16:9;for(let i=0;i<n;i++){let t=(i+.6)/n,a=i*2.399963,shape=Math.sin(Math.PI*(.12+.85*t))**.72,rad=rr*shape,U=add(mul(side,Math.cos(a)),[0,Math.sin(a),0]),V=add(mul(side,-Math.sin(a)),[0,Math.cos(a),0]),p=add(add(base,mul(dir,t*H)),mul(U,rad)),tip=add(p,add(mul(U,H*.078),mul(dir,H*.15))),w=rr*.33,mid=add(lerp(p,tip,.52),mul(U,rr*.12));let q=[add(p,mul(V,-w)),mid,add(p,mul(V,w)),tip];q=q.map(p=>[p[0],Math.max(origin[1]+.001,p[1]),p[2]]);let ix=q.map((p,i)=>m.vertex(p,[[0,0],[.5,.6],[1,0],[.5,1]][i],tint(c,.8+r()*.3)));m.tri(ix[0],ix[1],ix[2]);m.tri(ix[0],ix[3],ix[1]);m.tri(ix[1],ix[3],ix[2]);}}
function scatter(data,d,lod,opt){let r=rng(d.seed),k=d.kind,v=d.variant,L=d.length,D=d.depth,gravel=k===3,leaves=k===8,amount=gravel?[13,25,43,24,28,21,30,28,21,32,27,30][v]:leaves?v===10?35:16:[20,18,26,32,19,25,18,28,24,24,36,12][v],count=Math.max(2,Math.round(amount*[1,.48,.18,.06][lod]));if(lod===3){patch(data,'patch',[0,0,0],L,D,.003,d.seed,3,color(gravel?0x777266:0x806541));return;}for(let i=0;i<count;i++){let a=r()*TAU,rad=Math.sqrt(r())*(.35+.10*Math.sin(a*3+v)),o=[Math.cos(a)*L*rad,.002+Math.max(0,(1-rad*2))*(leaves&&v===10?.035:.008)*r(),Math.sin(a)*D*rad],q=gravel?(v===11&&i%5===0?8:0):leaves?8:(([[8,8,6],[7,7,6],[8,0,8],[8,6,7],[9,6,9],[9,8,7],[6,8,0],[4,8,7],[6,7,8],[8,7,8],[8,7,9],[0,8,6]][v])[i%3]),s=Math.min(gravel?.095:.18,L*(.055+r()*.15));let seed=hash(d.seed+'-'+i);if(k===11&&v===3){if(i%7===0)pineCone(data,o,Math.min(.11,s),seed,Math.min(2,lod),r()*TAU);else leaf(data,{seed,L:Math.min(.14,s*1.4),shape:4,origin:o,yaw:r()*TAU,lod:Math.min(2,lod+1),condition:'dry',curl:.23});continue;}if(q===0)rock(data,{seed,L:s,H:s*(.3+r()*.4),D:s*.7,level:lod===0&&i%4===0?1:0,profile:gravel&&v===4?'slate':'river',angular:gravel&&v===4?.9:.3,origin:o,yaw:r()*TAU,condition:opt.condition});else if(q===8)leaf(data,{seed,L:Math.min(.18,s*1.4),shape:i%5,origin:o,yaw:r()*TAU,lod:Math.min(2,lod+1),condition:opt.condition,curl:.45+r()*.55,tear:i%7===0});else if(q===6||q===4)rootOrBranch(data,child(d,6,i%4,seed,s*2.2,s*.13,s*.8),Math.min(3,lod+1),opt,o);else if(q===7)bark(data,child(d,7,i%8,seed,s,s*.16,s*.6),Math.min(3,lod+1),opt,o);else mossPatch(data,child(d,9,0,seed,s*1.4,s*.16,s),Math.min(3,lod+1),opt,o);}}
function createMesh(id,lod=0,options={}){let d=typeof id==='string'?definition(id):id;if(!Number.isInteger(lod)||lod<0||lod>3)throw Error('Invalid LOD');let opt={condition:'fresh',moss:0,...options},p=params(d),data={},k=d.kind,v=d.variant;d={...d,seed:opt.seed??d.seed};if(k<=2){let level=k===0?[1,0,0,0][lod]:k===1?[2,1,0,0][lod]:[3,2,1,0][lod],H=Math.min([.06,.30,1.80][k],Math.max([.01,.05,.30][k],d.height*(p.flat?.65:p.tall?1.20:1))),D=d.depth*(p.flat?1.08:1);let config={seed:d.seed,L:d.length,H,D,profile:p.profile,angular:p.round?.14:p.angular?.88:.48,pitted:p.n.includes('pitted')||p.n.includes('weathered'),level,condition:opt.condition,moss:opt.condition==='mossy'?.64:opt.moss,multilobe:p.n.includes('multi-lobed')};if(p.n.includes('split')){rock(data,{...config,L:d.length*.49,origin:[-d.length*.255,0,0],angular:.96});rock(data,{...config,seed:d.seed+1,L:d.length*.48,H:H*.87,D:D*.86,origin:[d.length*.26,0,D*.05],angular:.96});}else rock(data,config);}else if(k===3||k===12||k===11||k===8&&v>=9){scatter(data,d,lod,opt);}else if(k===4||k===6)rootOrBranch(data,d,lod,opt);else if(k===5)log(data,d,lod,opt);else if(k===7)bark(data,d,lod,opt);else if(k===8)leaf(data,{seed:d.seed,L:d.length,shape:[0,0,1,1,2,3,4,2,0][v],lod,condition:opt.condition==='fresh'?'dry':opt.condition,curl:[.15,.85,.23,.92,.43,.31,.58,.62,.70][v],tear:v===7,decay:v===8});else if(k===9)mossPatch(data,d,lod,opt);else if(k===10)mushroom(data,d,lod,opt);let minY=Infinity;for(let m of Object.values(data))for(let i=1;i<m.positions.length;i+=3)minY=Math.min(minY,m.positions[i]);for(let [key,m] of Object.entries(data)){let clean=[];for(let i=0;i<m.indices.length;i+=3){let a=m.indices[i],b=m.indices[i+1],c=m.indices[i+2],A=m.positions.slice(a*3,a*3+3),B=m.positions.slice(b*3,b*3+3),C=m.positions.slice(c*3,c*3+3);if(len(cross(sub(B,A),sub(C,A)))>1e-12)clean.push(a,b,c);}m.indices=clean;if(!m.indices.length){delete data[key];continue;}for(let i=1;i<m.positions.length;i+=3)m.positions[i]-=minY;}return data;}
function stats(data){let triangles=0,vertices=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let m of Object.values(data)){triangles+=m.triangles;vertices+=m.positions.length/3;for(let i=0;i<m.positions.length;i+=3)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],m.positions[i+j]);hi[j]=Math.max(hi[j],m.positions[i+j]);}}return {triangles,vertices,drawCalls:Object.keys(data).length,min:lo,max:hi,dimensions:hi.map((x,i)=>x-lo[i])};}

return {createMesh,stats};
})();
const Textures=(()=>{
const {clamp,mix,hash,rng} = Maths;
const smooth=x=>x*x*(3-2*x);
function h(x,y,s){let v=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;}
// Coordinates and lattice corners repeat along every row and column. Keep
// double precision and the original operation order for byte-identical maps.
function noiseGrid(w,height,sx,sy,s,octave=1){
 const stride=Math.ceil(sx*octave)+1,rows=Math.ceil(sy*octave)+1,corners=new Float64Array(stride*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<stride;x++)corners[y*stride+x]=h(x,y,s);
 const ix=new Uint16Array(w),iy=new Uint32Array(height),u=new Float64Array(w),v=new Float64Array(height);
 for(let x=0;x<w;x++){const at=(x/w*sx)*octave,k=Math.floor(at);ix[x]=k;u[x]=smooth(at-k);}
 for(let y=0;y<height;y++){const at=(y/height*sy)*octave,k=Math.floor(at);iy[y]=k*stride;v[y]=smooth(at-k);}
 return (x,y)=>{const k=ix[x]+iy[y],t=u[x];return mix(mix(corners[k],corners[k+1],t),mix(corners[k+stride],corners[k+stride+1],t),v[y]);};
}
function fractalGrid(w,height,sx,sy,s){
 const a=noiseGrid(w,height,sx,sy,s),b=noiseGrid(w,height,sx,sy,s+7,2.03),c=noiseGrid(w,height,sx,sy,s+13,4.07),d=noiseGrid(w,height,sx,sy,s+31,8.11);
 return (x,y)=>.53*a(x,y)+.26*b(x,y)+.14*c(x,y)+.07*d(x,y);
}
// The authored materials only sample coordinates in [0, maxX] and [0, maxY].
// Include a one-cell border for the original 3×3 nearest-feature search.
function cellGrid(maxX,maxY,s){
 const stride=maxX+3,rows=maxY+3,cx=new Float64Array(stride*rows),cy=new Float64Array(cx.length);
 for(let y=-1;y<=maxY+1;y++)for(let x=-1;x<=maxX+1;x++){
  const k=(y+1)*stride+x+1;cx[k]=x+.15+.7*h(x,y,s);cy[k]=y+.15+.7*h(x,y,s+9);
 }
 return (x,y)=>{
  const a=Math.floor(x),b=Math.floor(y),k=b*stride+a;let first=99,second=99;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const idx=k+j*stride+i,dx=cx[idx]-x,dy=cy[idx]-y,d=dx*dx+dy*dy;
   if(d<first){second=first;first=d;}else if(d<second)second=d;
  }
  const root=Math.sqrt(first);return [root,Math.sqrt(second)-root];
 };
}
const cache=new Map();
const MATERIAL_KEYS=['river','granite','basalt','sandstone','slate','quartz','oak','maple','birch','pine','spruce','endgrain','leaf','moss','soil','cap','amanita','gills','stem','inner','cone','patch'];
function materialPixels(key){if(cache.has(key))return cache.get(key);const w=256,H=256,n=w*H,s=hash(key)%9999,heights=new Float32Array(n),a=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4);let wrap= !['endgrain','leaf','cap','amanita','patch'].includes(key);let stone=['river','granite','basalt','sandstone','slate','quartz'].includes(key),bark=['oak','maple','birch','pine','spruce'].includes(key);let r=rng(s),spots=Array.from({length:26},()=>[r(),r(),.012+r()*.033]);
const gGrid=fractalGrid(w,H,7,7,s),fGrid=fractalGrid(w,H,38,38,s+5);
const mineralGrid=(key==='granite'||key==='quartz')&&noiseGrid(w,H,54,54,s+25);
const warpGrid=bark&&fractalGrid(w,H,6,3,s),lentGrid=key==='birch'&&noiseGrid(w,H,9,19,s+18),spotGrid=key==='leaf'&&fractalGrid(w,H,13,17,s+81);
const cell=stone?cellGrid(9,9,s):bark?cellGrid(18,10,s):key==='moss'?cellGrid(54,54,s):null;
for(let y=0;y<H;y++)for(let x=0;x<w;x++){let u=x/w,v=y/H,g=gGrid(x,y),fine=h(x,y,s),f=fGrid(x,y),value=.65,ht=.5,col=[1,1,1],alpha=255,rough=.85;
if(stone){let [dist,edge]=cell(u*8+g*.65,v*8+f*.45);let vein=Math.exp(-edge*36),grain=.40+.32*g+.22*f+.12*fine,band=.5+.5*Math.sin(v*57+g*4);let cracks=key==='river'?vein*.045:vein*(key==='granite'?.20:.14);value=.62+grain*.48-cracks+.09*(fine-.5);ht=.24+.39*g+.20*f+.07*fine-cracks*.8;if(key==='sandstone'||key==='slate'){value*=.83+.19*band;ht+=.055*band;}if(key==='granite'||key==='quartz'){let mineral=mineralGrid(x,y);value*=.66+.58*mineral;col=[1.05,1,.92+.12*g];}rough=key==='river'?.78:.93;}
else if(bark){let bx=u*16+1.25*warpGrid(x,y),by=v*(key==='pine'?6:10),[d,e]=cell(bx,by),fiss=Math.exp(-e*28),ridge=.5+.5*Math.sin(bx*10+g*5);value=.57+.36*g+.14*fine+.13*ridge-.40*fiss;ht=.45+.28*ridge+.15*f-.37*fiss;if(key==='birch'){let lent=Math.pow(.5+.5*Math.sin(v*190+g*7),18)*Math.max(0,lentGrid(x,y)-.28)*1.9;value=.87+.15*g-lent*.72;ht=.52+.13*f-lent*.26;}rough=.94;}
else if(key==='endgrain'){let dx=(u-.48)*2,dy=(v-.52)*2,rad=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);let warped=rad+.025*Math.sin(angle*3+rad*9)+.015*Math.sin(angle*7-rad*15);let ring=Math.pow(.5+.5*Math.sin(111*warped+2*Math.sin(rad*21)),13),crack=Math.pow(.5+.5*Math.cos(angle*5+.3),85)*clamp((rad-.48)*3)*(.65+.35*g);value=.96-.32*ring-.39*crack+.11*(fine-.5);ht=.55-.16*ring-.24*crack;col=[1,.88,.69];rough=.91;}
else if(key==='leaf'){let mid=Math.exp(-Math.abs(u-.5)*90),vein=Math.exp(-Math.abs(Math.sin(v*37-Math.abs(u-.5)*9))*15)*.75,spot=clamp((spotGrid(x,y)-.60)*5);value=.64+.32*g+.15*f+.16*mid+.12*vein-.24*spot;ht=.5+.22*mid+.09*vein+.10*f;col=[1,.93,.80];rough=.93;}
else if(key==='moss'){let [d,e]=cell(u*54,v*54);value=.40+.40*g+.17*f+.23*Math.max(0,1-d*2);ht=.23+.45*Math.max(0,1-d*1.6)+.20*f;col=[.88,1,.78];rough=.98;}
else if(key==='soil'||key==='patch'){value=.49+.42*g+.18*f+.11*fine;ht=.35+.3*f+.15*fine;col=[1,.92,.80];if(key==='patch'){let r0=Math.hypot((u-.5)*2,(v-.5)*2);alpha=clamp((1-r0+(g-.5)*.25)*12)*255;}}
else if(key==='cap'||key==='amanita'){value=.80+.17*g+.09*f;ht=.48+.11*f;rough=.64;if(key==='amanita'){let m=0;for(let [a,b,r] of spots)m=Math.max(m,clamp((r-Math.hypot(u-a,v-b))*300));col=[.78+.20*m,.15+.77*m,.09+.79*m];value=.77+.20*g;ht+=.22*m;}}
else if(key==='gills'){let band=.5+.5*Math.sin(u*200+g*.2);value=.55+.40*band;ht=.4+.35*band;col=[1,.94,.81];rough=.92;}
else if(key==='stem'||key==='inner'){let band=.5+.5*Math.sin(u*105+g*2);value=.81+.18*g+.10*band;ht=.4+.22*band+.09*f;col=key==='inner'?[1,.88,.7]:[1,.98,.89];}
else if(key==='cone'){value=.53+.40*f;ht=.45+.32*f;}
let i=y*w+x;heights[i]=ht;for(let j=0;j<3;j++)a[i*4+j]=Math.round(clamp(value*col[j])*255);a[i*4+3]=alpha;let rv=Math.round(rough*255);roughness[i*4]=roughness[i*4+1]=roughness[i*4+2]=rv;roughness[i*4+3]=255;
}for(let y=0;y<H;y++)for(let x=0;x<w;x++){let i=y*w+x,dx=(heights[y*w+(x+1)%w]-heights[y*w+(x+w-1)%w])*2.1,dy=(heights[((y+1)%H)*w+x]-heights[((y+H-1)%H)*w+x])*2.1,z=1,L=Math.hypot(dx,dy,z);normal[i*4]=Math.round(127.5*(1-dx/L));normal[i*4+1]=Math.round(127.5*(1-dy/L));normal[i*4+2]=Math.round(127.5*(1+z/L));normal[i*4+3]=255;}const wrapInfo={width:w,height:H,wrap};const out={albedo:{...wrapInfo,data:a},normal:{...wrapInfo,data:normal},roughness:{...wrapInfo,data:roughness}};cache.set(key,out);return out;}
function textureFrom(T,p,space=false){let t=new T.DataTexture(p.data,p.width,p.height,T.RGBAFormat);t.colorSpace=space?T.SRGBColorSpace:(T.NoColorSpace??'');t.wrapS=t.wrapT=p.wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=(T.LinearMipmapLinearFilter??1008);t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
function pixelsFor(mesh){return Object.fromEntries(Object.keys(mesh).map(k=>[k,materialPixels(k).albedo]));}
// A shared padded texture atlas for static merged chunk rendering. Power-of-two layout.
let atlasCache=null;
function buildMaterialAtlas(){
 if(atlasCache)return atlasCache;
 const tile=256,pad=6,cols=8,rows=4,width=cols*tile,height=rows*tile,out={},pixels={};
 const positions=Uint8Array.from({length:tile},(_,x)=>Math.round(clamp((x-pad)/(tile-pad*2-1))*255));
 for(const name of ['albedo','normal','roughness']){
  const data=new Uint8Array(width*height*4);
  out[name]={width,height,wrap:false,data};pixels[name]=new Uint32Array(data.buffer);
 }
 for(const [i,key] of MATERIAL_KEYS.entries()){
  const maps=materialPixels(key),tx=(i%cols)*tile,ty=Math.floor(i/cols)*tile;
  // Copy whole RGBA pixels without allocating a four-byte view for each one.
  // Both views use the same native byte order, so no channel conversion occurs.
  for(const name of Object.keys(out)){
   const data=maps[name].data,src=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4),dst=pixels[name];
   for(let y=0;y<tile;y++){
    const from=positions[y]*tile,to=(ty+y)*width+tx;
    for(let x=0;x<tile;x++)dst[to+x]=src[from+positions[x]];
   }
  }
 }
 atlasCache=out;return out;
}

return {MATERIAL_KEYS,materialPixels,textureFrom,pixelsFor,buildMaterialAtlas};
})();
const Impostor=(()=>{
// Software orthographic rasterizer uses the production indexed mesh and procedural textures.
// Also provides offline preview and genuine multi-view impostor textures without GPU readback.
const {TAU,add,mul,unit,cross,clamp} = Maths;
const {MeshData} = Mesh;
function viewAxes(yaw=.7,elevation=.16){let direction=[Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation)],right=[Math.cos(yaw),0,-Math.sin(yaw)],up=unit(cross(direction,right));return {direction,right,up};}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function projectBounds(data,yaw,elevation){const axes=viewAxes(yaw,elevation);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(let m of Object.values(data))for(let j=0;j<m.positions.length;j+=3){let p=m.positions.slice(j,j+3),x=dot(p,axes.right),y=dot(p,axes.up);minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);}return {minX,minY,maxX,maxY,axes}}
function rasterize(data,pixels,{width=256,height=320,yaw=.7,elevation=.13,bounds=null,wire=false,light=1}={}){let b=bounds??projectBounds(data,yaw,elevation),axes=b.axes??viewAxes(yaw,elevation),s=Math.min((width-6)/Math.max(.001,b.maxX-b.minX),(height-6)/Math.max(.001,b.maxY-b.minY)),cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,rgba=new Uint8Array(width*height*4),depth=new Float32Array(width*height);depth.fill(-Infinity);
 for(let [kind,m] of Object.entries(data)){if(!m.positions.length)continue;let pos=m.positions,uv=m.uvs,c=m.colors,n=pos.length/3,xp=new Float32Array(n),yp=new Float32Array(n),zp=new Float32Array(n);for(let i=0;i<n;i++){let p=[pos[i*3],pos[i*3+1],pos[i*3+2]];xp[i]=(dot(p,axes.right)-cx)*s+width/2;yp[i]=(dot(p,axes.up)-cy)*s+height/2;zp[i]=dot(p,axes.direction);}let tex=pixels[kind]??null;let id=m.indices,soft=['river','granite','basalt','sandstone','slate','quartz','cap','amanita','stem','gills','moss'].includes(kind),vn=soft?new Float32Array(n*3):null;if(soft){for(let k=0;k<id.length;k+=3){let A=id[k],B=id[k+1],C=id[k+2],a=pos.slice(A*3,A*3+3),b=pos.slice(B*3,B*3+3),c=pos.slice(C*3,C*3+3),N=cross(b.map((x,i)=>x-a[i]),c.map((x,i)=>x-a[i]));for(let j of [A,B,C])for(let q=0;q<3;q++)vn[j*3+q]+=N[q];}for(let j=0;j<n;j++){let V=unit(Array.from(vn.slice(j*3,j*3+3)));vn.set(V,j*3);}}for(let k=0;k<id.length;k+=3){let a=id[k],b=id[k+1],c0=id[k+2],ax=xp[a],ay=yp[a],bx=xp[b],by=yp[b],cx0=xp[c0],cy0=yp[c0],area=(bx-ax)*(cy0-ay)-(by-ay)*(cx0-ax);if(Math.abs(area)<.0001)continue;let x0=Math.max(0,Math.floor(Math.min(ax,bx,cx0))),x1=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx0))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy0))),y1=Math.min(height-1,Math.ceil(Math.max(ay,by,cy0)));let pa=pos.slice(a*3,a*3+3),pb=pos.slice(b*3,b*3+3),pc=pos.slice(c0*3,c0*3+3),normal=unit(cross(pb.map((v,i)=>v-pa[i]),pc.map((v,i)=>v-pa[i]))),shade=kind==='foliage'?.78+.24*Math.abs(dot(normal,[.32,.83,.44])):.37+.60*Math.abs(dot(normal,[.32,.83,.44]));shade=kind==='impostor'?1:shade;shade*=light;let inv=1/area;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let px=x+.5,py=y+.5,w1=((px-ax)*(cy0-ay)-(py-ay)*(cx0-ax))*inv,w2=((bx-ax)*(py-ay)-(by-ay)*(px-ax))*inv,w0=1-w1-w2;if(w0<-.001||w1<-.001||w2<-.001)continue;if(wire&&Math.min(w0,w1,w2)>.055)continue;let z=zp[a]*w0+zp[b]*w1+zp[c0]*w2,i=y*width+x;if(z<=depth[i])continue;let tr=1,tg=1,tb=1;if(tex){let u=uv[a*2]*w0+uv[b*2]*w1+uv[c0*2]*w2,v=uv[a*2+1]*w0+uv[b*2+1]*w1+uv[c0*2+1]*w2;if(tex.wrap){u-=Math.floor(u);v-=Math.floor(v);}else{u=clamp(u,0,.999999);v=clamp(v,0,.999999);}let j=(Math.floor(v*tex.height)*tex.width+Math.floor(u*tex.width))*4;if(tex.data[j+3]<102)continue;tr=tex.data[j]/255;tg=tex.data[j+1]/255;tb=tex.data[j+2]/255;if(['river','granite','basalt','sandstone','slate','quartz','moss'].includes(kind)){let P=[0,1,2].map(i=>pos[a*3+i]*w0+pos[b*3+i]*w1+pos[c0*3+i]*w2),N=unit([0,1,2].map(i=>vn[a*3+i]*w0+vn[b*3+i]*w1+vn[c0*3+i]*w2)),wt=N.map(x=>Math.abs(x)**4),total=wt.reduce((a,b)=>a+b,0)||1,scale=kind==='moss'?9:3.5,cols=[0,0,0];for(let q=0;q<3;q++){let U=P[(q+1)%3]*scale,V=P[(q+2)%3]*scale;U-=Math.floor(U);V-=Math.floor(V);let off=(Math.floor(V*tex.height)*tex.width+Math.floor(U*tex.width))*4;for(let c=0;c<3;c++)cols[c]+=tex.data[off+c]/255*wt[q]/total;}[tr,tg,tb]=cols;}}let cs=[tr,tg,tb],pixelShade=shade;if(soft){let N=unit([0,1,2].map(q=>vn[a*3+q]*w0+vn[b*3+q]*w1+vn[c0*3+q]*w2));pixelShade=(.41+.55*Math.abs(dot(N,[.32,.83,.44])))*light*.8+shade*.2;}for(let q=0;q<3;q++){let v=c[a*3+q]*w0+c[b*3+q]*w1+c[c0*3+q]*w2;rgba[i*4+q]=Math.round(clamp((tex?cs[q]:1)*(v<=.0031308?12.92*Math.max(0,v):1.055*Math.pow(Math.max(0,v),1/2.4)-.055)*pixelShade,0,1)*255);}rgba[i*4+3]=255;depth[i]=z;}}}
 return {width,height,data:rgba,bounds:b,scale:s};}
function createImpostor(data,pixels){const size=128,atlas={width:size*4,height:size,data:new Uint8Array(size*size*4*4)},mesh=new MeshData();for(let j=0;j<3;j++){let yaw=j*Math.PI/3,b=projectBounds(data,yaw,0),w=b.maxX-b.minX,h=b.maxY-b.minY,scale=(size-6)/Math.max(w,h),fullW=size/scale,fullH=size/scale,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;let bounds={...b,minX:cx-fullW/2,maxX:cx+fullW/2,minY:cy-fullH/2,maxY:cy+fullH/2};let p=rasterize(data,pixels,{width:size,height:size,yaw,elevation:0,bounds});for(let y=0;y<size;y++)atlas.data.set(p.data.subarray(y*size*4,(y+1)*size*4),(y*atlas.width+j*size)*4);let a=p.bounds.axes.right,ww=size/p.scale,hh=size/p.scale;const pts=[add(mul(a,cx-ww/2),[0,cy-hh/2,0]),add(mul(a,cx+ww/2),[0,cy-hh/2,0]),add(mul(a,cx+ww/2),[0,cy+hh/2,0]),add(mul(a,cx-ww/2),[0,cy+hh/2,0])];let ids=pts.map((v,i)=>mesh.vertex(v,[(j+([0,1,1,0][i])*.996+.002)/4,[.002,.002,.998,.998][i]],[1,1,1],0));mesh.quad(...ids);}return {atlas,mesh};}

return {viewAxes,projectBounds,rasterize,createImpostor};
})();
const Runtime=(()=>{
const {rng,hash,TAU,clamp} = Maths;
const {REGISTRY,definition,ZONES} = Registry;
const {createMesh,stats} = Geometry;
const {materialPixels,textureFrom,MATERIAL_KEYS,buildMaterialAtlas} = Textures;
const {MeshData} = Mesh;
const QUALITY={low:[3,9,20,42],medium:[6,15,32,65],high:[10,24,48,100],ultra:[15,32,62,140]};
const rocks=['river','granite','basalt','sandstone','slate','quartz','moss'];
class ClutterLibrary{
 constructor(T,{maxIdle=96}={}){this.T=T;this.maxIdle=maxIdle;this.cache=new Map();this.materials=new Map();this.clock=0;this.disposed=false;this.wetness={value:0};}
 material(k){if(this.materials.has(k))return this.materials.get(k).material;const T=this.T,px=materialPixels(k),map=textureFrom(T,px.albedo,true),normal=textureFrom(T,px.normal),roughness=textureFrom(T,px.roughness),triplanar=rocks.includes(k);let m=new T.MeshStandardMaterial({map,normalMap:triplanar?null:normal,roughnessMap:triplanar?null:roughness,roughness:k==='cap'||k==='amanita'?.68:.90,vertexColors:true,side:T.DoubleSide,alphaTest:k==='patch'?.45:0,polygonOffset:k==='patch',polygonOffsetFactor:-1,polygonOffsetUnits:-1});let wet=this.wetness;
 m.onBeforeCompile=sh=>{sh.uniforms.gcWetness=wet;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float gcWetness;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,max(.42,roughnessFactor*.64),gcWetness);');if(triplanar){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gcPos; varying vec3 gcN;').replace('#include <begin_vertex>','#include <begin_vertex>\ngcPos=position;gcN=normal;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 gcPos;varying vec3 gcN;').replace('#include <map_fragment>',`vec3 gcW=pow(abs(normalize(gcN)),vec3(4.));gcW/=max(.0001,gcW.x+gcW.y+gcW.z);vec3 gcP=gcPos*${k==='moss'?'9.0':'3.5'};vec4 gcTex=texture2D(map,gcP.yz)*gcW.x+texture2D(map,gcP.zx)*gcW.y+texture2D(map,gcP.xy)*gcW.z;diffuseColor*=gcTex;`);}sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.0,.78,gcWetness);');};m.customProgramCacheKey=()=>`PZGroundClutterR01:${k}`;this.materials.set(k,{material:m,textures:[map,normal,roughness]});return m;}
 atlasMaterial(){if(this.materials.has('atlas'))return this.materials.get('atlas').material;const T=this.T,atlas=buildMaterialAtlas(),map=textureFrom(T,atlas.albedo,true),wet=this.wetness,m=new T.MeshStandardMaterial({map,roughness:.88,vertexColors:true,side:T.DoubleSide,alphaTest:.43});m.onBeforeCompile=sh=>{sh.uniforms.gcWetness=wet;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float gcMaterial; attribute vec3 gcLocal; attribute vec3 gcLocalN; varying float gcMat; varying vec2 gcUV; varying vec3 gcP; varying vec3 gcN;').replace('#include <begin_vertex>','#include <begin_vertex>\ngcMat=gcMaterial;gcUV=uv;gcP=gcLocal;gcN=gcLocalN;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float gcWetness; varying float gcMat; varying vec2 gcUV; varying vec3 gcP; varying vec3 gcN;`).replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
vec4 gcSample(vec2 p,float id,bool wrapUV){vec2 q=wrapUV?fract(p):clamp(p,0.0,0.99999);vec2 cell=vec2(mod(id,8.0),floor(id/8.0));return texture2D(map,(cell+(vec2(6.5)+q*243.0)/256.0)/vec2(8.0,4.0));}`).replace('#include <map_fragment>',`float gcId=floor(gcMat+0.5);bool gcWrap=!(gcId==11.0||gcId==12.0||gcId==15.0||gcId==16.0||gcId==21.0);vec4 gcCol;
if(gcId<6.0||gcId==13.0){vec3 w=pow(abs(normalize(gcN)),vec3(4.0));w/=max(0.0001,w.x+w.y+w.z);vec3 p=gcP*(gcId==13.0?9.0:3.5);gcCol=gcSample(p.yz,gcId,true)*w.x+gcSample(p.zx,gcId,true)*w.y+gcSample(p.xy,gcId,true)*w.z;}else{gcCol=gcSample(gcUV,gcId,gcWrap);}diffuseColor*=gcCol;`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.0,0.78,gcWetness);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.53,gcWetness);');};m.customProgramCacheKey=()=> 'PZGroundClutterStaticAtlasR01';this.materials.set('atlas',{material:m,textures:[map]});return m;}
 setMoisture(v){this.wetness.value=clamp(v);}
 acquire(id,lod=0,options={}){if(this.disposed)throw Error('Library disposed');let opts={condition:options.condition??'fresh',moss:options.moss??0};if(options.seed!==undefined)opts.seed=options.seed;let key=JSON.stringify([id,lod,opts]),e=this.cache.get(key);if(!e){let data=createMesh(id,lod,opts),geometries={},materials={};for(let [k,m] of Object.entries(data)){geometries[k]=m.toGeometry(this.T);materials[k]=this.material(k);}e={key,id,lod,data,geometries,materials,stats:stats(data),refs:0,last:0};this.cache.set(key,e);}e.refs++;e.last=++this.clock;return e;}
 release(e){if(this.cache.get(e.key)!==e||e.refs<1)throw Error('Invalid lease');e.refs--;e.last=++this.clock;this.evict();}
 evict(){let idle=[...this.cache.values()].filter(e=>!e.refs).sort((a,b)=>a.last-b.last);while(idle.length>this.maxIdle){let e=idle.shift();for(let g of Object.values(e.geometries))g.dispose();this.cache.delete(e.key);}}
 create(id,lod=0,options={}){let e=this.acquire(id,lod,options),T=this.T,group=new T.Group(),d=definition(id);group.name='PZ_GROUND_'+id;for(let [k,g] of Object.entries(e.geometries)){let m=new T.Mesh(g,e.materials[k]);m.castShadow=lod<2&&[1,2,5,10].includes(d.kind);m.receiveShadow=true;group.add(m);}let disposed=false;return {group,entry:e,id,stats:e.stats,dispose:()=>{if(disposed)return;disposed=true;group.removeFromParent();group.clear();this.release(e);}};}
 dispose(){if([...this.cache.values()].some(e=>e.refs))throw Error('Active clutter leases');for(let e of this.cache.values())for(let g of Object.values(e.geometries))g.dispose();for(let e of this.materials.values()){e.material.dispose();for(let t of e.textures)t.dispose();}this.cache.clear();this.materials.clear();this.disposed=true;}}
function selectLOD(row,distance,quality='medium',last=-1){let d=definition(row.asset),q=QUALITY[quality]??QUALITY.medium,extent=Math.max(d.length,d.height),large=d.kind===2||d.kind===5,scale=large?1.8:extent<.15?.56:1;let th=q.map(x=>x*scale),next=th.findIndex(x=>distance<x);if(next<0)next=large?3:4;if(last>=0&&last<4&&next!==last){if(next>last&&distance<th[last]+.65)return last;if(next<last&&distance>th[next]-.65)return last;}return next;}
function testTerrain(x,z){return .24*Math.sin(x*.13)*Math.cos(z*.10)+.11*Math.sin(z*.21);}
function demoZone(x,z){if(Math.abs(x)<3.8||Math.abs(z)<2.8)return 'road';if(Math.abs(x)<8||Math.abs(z)<6)return 'roadside';if(x>8&&z>10&&x<29&&z<28)return 'building';if(z>12)return 'woodland';if(x<-19)return 'garden';if(x>28)return 'slope';return 'lot';}
const familyLists=Array.from({length:12},(_,k)=>REGISTRY.filter(d=>d.kind===k));
function supportPlacement(d,x,z,yaw,scale,heightAt){const large=[2,4,5].includes(d.kind),L=d.length*scale*.42,D=d.depth*scale*.32,c=Math.cos(yaw),s=Math.sin(yaw),a=[[0,0],[-L,0],[L,0],[0,-D],[0,D]].map(([u,v])=>heightAt(x+u*c-v*s,z+u*s+v*c));if(a.some(y=>!Number.isFinite(y)))return null;let delta=Math.max(...a)-Math.min(...a),limit=Math.max(.035,d.height*.43*scale);if(large&&delta>limit)return null;let y=large?Math.max(...a)-Math.min(limit*.45,delta*.5):a[0];return {y,variation:delta};}
function generatePlacement({seed=1309,count=850,origin=[-50,-50],extent=100,heightAt=testTerrain,zoneAt=demoZone,blocked=()=>false,resourceEligible=()=>false}={}){let r=rng(seed),out=[],cell=new Map(),cs=3,attempts=0;while(out.length<count&&attempts++<count*24){let x=origin[0]+r()*extent,z=origin[1]+r()*extent,zone=zoneAt(x,z);if(!ZONES[zone])continue;let ks=ZONES[zone],k=ks[Math.floor(r()*ks.length)],defs=familyLists[k],d=defs[Math.floor(r()*defs.length)],scale=.84+r()*.32,yaw=r()*TAU,rad=Math.max(.045,Math.max(d.length,d.depth)*scale*.55),min=.12+rad;let samples=[[x,z],[x+rad,z],[x-rad,z],[x,z+rad],[x,z-rad]];if(samples.some(([a,b])=>!ZONES[zoneAt(a,b)]||blocked(a,b,rad,d)))continue;let I=Math.floor(x/cs),J=Math.floor(z/cs),ok=true;for(let i=I-2;i<=I+2;i++)for(let j=J-2;j<=J+2;j++)for(let p of cell.get(i+','+j)??[])if(Math.hypot(p.x-x,p.z-z)<(p.radius+rad)*.84)ok=false;if(!ok)continue;let support=supportPlacement(d,x,z,yaw,scale,heightAt);if(!support)continue;let id=`GC-W-${seed}-${out.length}`,row={id,asset:d.id,x,z,y:support.y,yaw,scale,zone,radius:rad,condition:zone==='woodland'&&k===2&&r()<.35?'mossy':zone==='woodland'&&k===5&&r()<.3?'mossy':'fresh',harvestable:!!d.resource&&resourceEligible(d,id),collision:d.collision};out.push(row);let key=I+','+J;if(!cell.has(key))cell.set(key,[]);cell.get(key).push(row);}return out;}
function cluster(center,{assets=['GC-03-01','GC-01-03','GC-04-01'],seed=12,heightAt=()=>0}={}){let r=rng(seed),rows=[],used=[];for(let i=0;i<assets.length;i++){let d=definition(assets[i]),radius=Math.max(d.length,d.depth)*.55;let a=i*2.39996+r()*.25,distance=i?used[0]+radius+.08:0;used.push(radius);let x=center[0]+Math.cos(a)*distance,z=center[1]+Math.sin(a)*distance;rows.push({id:`GC-CL-${seed}-${i}`,asset:d.id,x,z,y:heightAt(x,z),scale:1,yaw:r()*TAU,radius,condition:'fresh',harvestable:false,collision:d.collision});}return rows;}
function initialState(rows){return {version:1,collected:[],revision:0,eligible:rows.filter(p=>p.harvestable).map(p=>p.id)};}
function collect(state,id,{approve=()=>false}={}){if(!state.eligible.includes(id)||state.collected.includes(id)||!approve(id))return state;return {...state,collected:[...state.collected,id],revision:state.revision+1};}
function restoreState(saved,rows){let state=initialState(rows);if(saved?.version!==1||!Array.isArray(saved.collected))throw Error('Invalid snapshot');let valid=new Set(state.eligible);if(new Set(saved.collected).size!==saved.collected.length||saved.collected.some(id=>!valid.has(id)))throw Error('Unknown or duplicate collected resource');return {...state,collected:[...saved.collected],revision:saved.collected.length};}
// Hybrid renderer: cache native prototypes, merge sparse static assets by chunk into one atlas mesh,
// and instance repeated near prominent objects. Gameplay identity remains in rows, not GPU indices.
function mergeChunk(T,entries){let nv=0,ni=0;for(let {e} of entries){nv+=e.stats.vertices;ni+=e.stats.triangles*3;}let pos=new Float32Array(nv*3),norm=new Float32Array(nv*3),colors=new Float32Array(nv*3),uv=new Float32Array(nv*2),mat=new Float32Array(nv),local=new Float32Array(nv*3),localN=new Float32Array(nv*3),idx=nv<65536?new Uint16Array(ni):new Uint32Array(ni),off=0,io=0;for(let {row,e} of entries){let co=Math.cos(row.yaw),si=Math.sin(row.yaw);for(let [k,m] of Object.entries(e.data)){let n=m.positions.length/3,id=MATERIAL_KEYS.indexOf(k),ns=e.geometries[k].getAttribute('normal').array;for(let i=0;i<n;i++){let j=i*3,o=(off+i)*3,x=m.positions[j]*row.scale,y=m.positions[j+1]*row.scale,z=m.positions[j+2]*row.scale,nx=ns[j],ny=ns[j+1],nz=ns[j+2];pos[o]=row.x+co*x-si*z;pos[o+1]=row.y+y;pos[o+2]=row.z+si*x+co*z;norm[o]=co*nx-si*nz;norm[o+1]=ny;norm[o+2]=si*nx+co*nz;mat[off+i]=id;}local.set(m.positions,off*3);localN.set(ns,off*3);colors.set(m.colors,off*3);uv.set(m.uvs,off*2);for(let j of m.indices)idx[io++]=j+off;off+=n;}}let g=new T.BufferGeometry();for(let [k,a,n] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',uv,2],['gcMaterial',mat,1],['gcLocal',local,3],['gcLocalN',localN,3]])g.setAttribute(k,new T.BufferAttribute(a,n));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();return g;}

class ClutterField{
 constructor(T,library,{rows=generatePlacement(),chunkSize=20,quality='medium',strategy='hybrid'}={}){this.T=T;this.lib=library;this.rows=rows.map(p=>({...p,lod:-1}));this.chunkSize=chunkSize;this.quality=quality;this.strategy=strategy;this.group=new T.Group();this.group.name='PZ_GROUND_CLUTTER';this.batches=new Map();this.protos=new Map();this.collected=new Set();this.last=null;}
 setCollected(ids){this.collected=new Set(ids);this.last=null;}
 drop(key,b){for(let m of b.meshes){m.removeFromParent();if(b.merged)m.geometry.dispose();else m.dispose();}this.batches.delete(key);}
 update(camera,quality=this.quality){let cx=camera.x,cz=camera.z;if(this.last&&this.last[0]===cx&&this.last[1]===cz&&this.last[2]===quality)return this.last[3];let T=this.T,wanted=new Map(),groups=new Map(),active=new Set();this.quality=quality;
 for(let row of this.rows){if(this.collected.has(row.id))continue;row.lod=selectLOD(row,Math.hypot(cx-row.x,cz-row.z),quality,row.lod);if(row.lod===4)continue;let proto=[row.asset,row.lod,row.condition].join('|'),chunk=[Math.floor(row.x/this.chunkSize),Math.floor(row.z/this.chunkSize)].join(':'),key=chunk+':'+proto;active.add(proto);if(!groups.has(key))groups.set(key,{proto,chunk,rows:[]});groups.get(key).rows.push(row);}
 for(let [key,g] of groups){let row=g.rows[0],d=definition(row.asset),near=row.lod===0&&[2,5,10].includes(d.kind),instance=this.strategy==='instanced'||(g.rows.length>=4&&near);let e=this.protos.get(g.proto);if(!e){e=this.lib.acquire(row.asset,row.lod,{condition:row.condition});this.protos.set(g.proto,e);}if(instance){wanted.set('I:'+key,{merged:false,e,rows:g.rows});}else{let k=(near?'H:':'M:')+g.chunk;if(!wanted.has(k))wanted.set(k,{merged:true,entries:[],shadow:near});for(let row of g.rows)wanted.get(k).entries.push({row,e});}}
 for(let [key,b] of this.batches)if(!wanted.has(key))this.drop(key,b);let triangles=0,drawCalls=0,instances=0,updates=0,mergedBatches=0,instancedBatches=0;
 for(let [key,w] of wanted){let signature=w.merged?w.entries.map(({row,e})=>row.id+':'+e.lod).join(','):w.rows.map(r=>r.id).join(','),b=this.batches.get(key);if(b&&b.signature!==signature){this.drop(key,b);b=null;}if(!b){let meshes=[];if(w.merged){let g=mergeChunk(T,w.entries),m=new T.Mesh(g,this.lib.atlasMaterial());m.receiveShadow=true;m.castShadow=!!w.shadow;this.group.add(m);meshes.push(m);}else{let obj=new T.Object3D();for(let [k,g] of Object.entries(w.e.geometries)){let m=new T.InstancedMesh(g,w.e.materials[k],w.rows.length);m.castShadow=w.rows[0].lod<2&&[1,2,5].includes(definition(w.rows[0].asset).kind);m.receiveShadow=true;for(let i=0;i<w.rows.length;i++){let p=w.rows[i];obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,-p.yaw,0);obj.scale.setScalar(p.scale);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);}m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();this.group.add(m);meshes.push(m);}}b={signature,meshes,merged:w.merged};this.batches.set(key,b);updates++;}if(w.merged){triangles+=w.entries.reduce((s,{e})=>s+e.stats.triangles,0);instances+=w.entries.length;mergedBatches++;}else{triangles+=w.e.stats.triangles*w.rows.length;instances+=w.rows.length;instancedBatches++;}drawCalls+=b.meshes.length;}
 if(this.protos.size>256)for(let [k,e] of this.protos){if(this.protos.size<=256)break;if(!active.has(k)){this.lib.release(e);this.protos.delete(k);}}
 let result={instances,triangles,drawCalls,batches:this.batches.size,prototypeCount:this.protos.size,updates,mergedBatches,instancedBatches};this.last=[cx,cz,quality,result];return result;}
 dispose(){for(let [key,b] of this.batches)this.drop(key,b);for(let e of this.protos.values())this.lib.release(e);this.protos.clear();this.group.removeFromParent();this.group.clear();}}
// Actual generated geometry merged for CPU scene preview (not a second asset generator).
function mergePlaced(rows,camera={x:0,z:0},quality='medium',{maxRows=Infinity}={}){let data={},cache=new Map();for(let p of rows.slice(0,maxRows)){let lod=selectLOD(p,Math.hypot(camera.x-p.x,camera.z-p.z),quality);if(lod===4)continue;let key=[p.asset,lod,p.condition].join('|'),src=cache.get(key);if(!src){src=createMesh(p.asset,lod,{condition:p.condition});cache.set(key,src);}let c=Math.cos(p.yaw),s=Math.sin(p.yaw);for(let [k,a] of Object.entries(src)){let m=data[k]??(data[k]=new MeshData()),off=m.positions.length/3;for(let i=0;i<a.positions.length;i+=3){let x=a.positions[i]*p.scale,y=a.positions[i+1]*p.scale,z=a.positions[i+2]*p.scale;m.positions.push(p.x+c*x-s*z,p.y+y,p.z+s*x+c*z);}m.colors.push(...a.colors);m.uvs.push(...a.uvs);m.flex.push(...a.flex);for(let j of a.indices)m.indices.push(j+off);}}return data;}

return {QUALITY,ClutterLibrary,selectLOD,testTerrain,demoZone,supportPlacement,generatePlacement,cluster,initialState,collect,restoreState,ClutterField,mergePlaced};
})();
export {Maths,Mesh,Registry,Geometry,Textures,Impostor,Runtime};
export const models=Registry.REGISTRY;
