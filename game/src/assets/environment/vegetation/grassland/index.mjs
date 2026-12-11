// Native authoring source recovered from the Hillview showcase. No showcase boot code.
import * as Three from "../../../../vendor/three.mjs";
import {buildRuntimeGrassAtlas} from "./atlas-64.mjs";
const Botany=(()=>{
// Blueprint-driven, deterministic metric botanical mesh generator. No renderer dependency.
const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
function rng(seed){let a=hash(seed);return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
const FAMILIES=Object.freeze([
 {id:'G1',name:'Short lawn grass',height:[.02,.08],width:[.002,.005],blades:[3,12],radius:.045,count:12,flex:.38,palette:['#39531e','#779344'],forms:['fine turf','fresh cut','uneven lawn','sparse lawn','flattened turf','yellow tips']},
 {id:'G2',name:'Medium meadow grass',height:[.08,.30],width:[.003,.008],blades:[8,24],radius:.11,count:12,flex:.78,palette:['#344e20','#819b41'],forms:['arched meadow','upright meadow','sparse meadow','dense meadow','summer tips','wide leaves']},
 {id:'G3',name:'Tall wild grass',height:[.30,1.20],width:[.004,.010],blades:[12,40],radius:.24,count:12,flex:1,palette:['#314a20','#869d48'],forms:['drooping','upright','twisted','old tips','splayed','seed-bearing']},
 {id:'G4',name:'Dry grass',height:[.10,.80],width:[.002,.006],blades:[10,36],radius:.20,count:10,flex:.48,palette:['#74603c','#bda276'],forms:['straw tuft','brittle stems','collapsed','mixed green','cut remnants']},
 {id:'G5',name:'Broadleaf weeds',height:[.10,1.00],width:[.010,.040],blades:[6,12],radius:.20,count:12,flex:.63,palette:['#344c20','#719547'],forms:['dandelion','plantain','serrated weed','creeping weed','upright weed','flowering weed']},
 {id:'G6',name:'Grass seed heads',height:[.30,1.50],width:[.001,.004],blades:[6,20],radius:.18,count:10,flex:.9,palette:['#68703a','#b49b60'],forms:['narrow spike','wheat-like','feathery panicle','branched panicle','green spike']},
 {id:'G7',name:'Clover',height:[.05,.20],width:[.010,.025],blades:[5,12],radius:.13,count:10,flex:.55,palette:['#285321','#729846'],forms:['young clover','white blossom','pink blossom','spreading mat','damaged clover']},
 {id:'G8',name:'Dense roadside grass',height:[.20,1.00],width:[.004,.012],blades:[20,60],radius:.30,count:12,flex:.86,palette:['#435125','#98a34e'],forms:['fresh dense','dry mixed','wide verge','tall layered','weed mix','seed mix']}
].map(f=>Object.freeze({...f,height:Object.freeze(f.height),width:Object.freeze(f.width),blades:Object.freeze(f.blades),palette:Object.freeze(f.palette),forms:Object.freeze(f.forms)})));
const STAGES=Object.freeze({young:[.42,.48,.0],juvenile:[.72,.73,.05],mature:[1,1,.08],overgrown:[1.13,1.18,.16],aging:[.96,.88,.48],dead:[.72,.67,1]});
const STATES=Object.freeze(['normal','wind','displaced','trampled','severely-trampled','cut','damaged','dry','dead','regrowing']);
const registry=FAMILIES.flatMap(f=>Array.from({length:f.count},(_,i)=>{
 const form=f.forms[i%f.forms.length]; const t=(i+.5)/f.count;const r=rng(f.id+':'+i);
 const low=['creeping weed','spreading mat','fine turf','young clover','fresh cut','flattened turf','collapsed','cut remnants'].includes(form);
 const high=['upright','seed-bearing','upright weed','flowering weed','tall layered','branched panicle'].includes(form);
 return Object.freeze({id:`${f.id}-${String(i+1).padStart(2,'0')}`,family:f.id,form,seed:hash(f.id+':'+i),height:mix(...f.height,clamp((low?.18:high?.80:.30)+t*.28+(r()-.5)*.18)),density:mix(.72,1.16,t),radius:f.radius*mix(.78,1.24,r()),dryness:f.id==='G4'?(form==='mixed green'?.58:.94):/dry mixed|old tips|summer tips|yellow tips/.test(form)?.40:.06,flexibility:f.flex,harvestable:['G5','G6','G7'].includes(f.id)});
}));
const REGISTRY=Object.freeze(registry);
function getVariant(id){const v=REGISTRY.find(x=>x.id===id);if(!v)throw Error('Unknown botanical asset: '+id);return v}
const getFamily=id=>FAMILIES.find(x=>x.id===id);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const srgb=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055;
const lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const mul=(a,n)=>a.map(v=>v*n);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
class Builder{
 constructor(){this.p=[];this.c=[];this.uv=[];this.i=[];this.b=[];this.h=[]}
 v(p,c,uv=[0,0],bend=1){const i=this.p.length/3;this.p.push(...p);this.c.push(...c.map(x=>lin(clamp(x))));this.uv.push(...uv);this.b.push(clamp(bend));return i}
 tri(a,b,c){this.i.push(a,b,c)}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(b,d,c)}
 finish(meta){let maxY=0;for(let i=1;i<this.p.length;i+=3)maxY=Math.max(maxY,this.p[i]);maxY=Math.max(maxY,.001);return {positions:new Float32Array(this.p),colors:new Float32Array(this.c),uvs:new Float32Array(this.uv),indices:new Uint32Array(this.i),bend:new Float32Array(this.p.length/3).map((_,i)=>clamp(this.p[i*3+1]/maxY)*meta.flexibility),maxY,meta}}
}
function botanicalColor(f,dry,t,noise=1){const green=lerp3(rgb(f.palette[0]),rgb(f.palette[1]),Math.pow(t,.72));const straw=lerp3(rgb('#695333'),rgb('#d0b382'),t);return mul(lerp3(green,straw,dry),noise)}
// Ribbon with independent centerline curvature, rotating cross section, central fold, and a true single tip.
function ribbon(b,{base=[0,0,0],height,width,angle,lean,twist=0,fold=.2,segments=5,dry=0,color,broken=false,shape='blade',horizontal=0,curve=1}){
 const rows=[]; const forward=[Math.cos(angle),0,Math.sin(angle)]; const n=fold>0?3:2;
 for(let j=0;j<segments;j++){
  const t=j/segments;const theta=angle+twist*t;const right=[-Math.sin(theta),0,Math.cos(theta)];const taper=shape==='leaf'?(.15+.85*Math.sin(Math.PI*Math.pow(t,.8))):Math.max(.045,(1-t**1.35)*(.75+.25*Math.sin(t*Math.PI)));
  const w=width*taper*.5*(shape==='serrated'?(j%2?.72:1):1);const bend=lean*t**1.65;const y=height*(t-horizontal*t*t)+Math.sin(t*Math.PI)*height*.08*curve;
  const p=add(base,[forward[0]*bend,y,forward[2]*bend]);const row=[];
  row.push(b.v(add(p,mul(right,-w)),color(t),[0,t],t));
  if(n===3)row.push(b.v(add(p,[forward[0]*w*fold,w*fold*.15,forward[2]*w*fold]),color(t).map(x=>x*.95),[.5,t],t));
  row.push(b.v(add(p,mul(right,w)),color(t),[1,t],t));rows.push(row);
  if(j>0)for(let k=0;k<n-1;k++)b.quad(rows[j-1][k],rows[j-1][k+1],row[k],row[k+1]);
 }
 const tip=add(base,[forward[0]*lean,height*(1-horizontal),forward[2]*lean]);const last=rows.at(-1);
 if(broken){const r=[-Math.sin(angle+twist),0,Math.cos(angle+twist)];const left=b.v(add(tip,mul(r,-width*.20)),color(1),[0,1]);const right=b.v(add(tip,mul(r,width*.16)),color(1),[1,1]);b.quad(last[0],last.at(-1),left,right)}else{const i=b.v(tip,color(1),[.5,1]);for(let k=0;k<n-1;k++)b.tri(last[k],last[k+1],i)}
}
function stem(b,a,z,r,color,sides=4){const d=norm(z.map((v,i)=>v-a[i]));const q=norm(cross(d,Math.abs(d[1])>.93?[1,0,0]:[0,1,0]));const w=cross(d,q);let lo=[],hi=[];for(let j=0;j<sides;j++){const t=TAU*j/sides;const off=add(mul(q,r*Math.cos(t)),mul(w,r*Math.sin(t)));lo.push(b.v(add(a,off),color,[j/sides,0]));hi.push(b.v(add(z,mul(off,.62)),mul(color,1.12),[j/sides,1]))}for(let j=0;j<sides;j++){const k=(j+1)%sides;b.quad(lo[j],lo[k],hi[j],hi[k])}}
// Anatomical broad leaf with serrated margins, raised central vein and tapered petiole.
function leaf(b,base,length,width,angle,rise,color,segments=6,serrated=false,clover=false){const f=[Math.cos(angle),0,Math.sin(angle)],r=[-f[2],0,f[0]];let prev=null;for(let j=0;j<=segments;j++){
 const t=j/segments,sh=clover?Math.pow(Math.sin(Math.PI*t),.62):Math.sin(Math.PI*t)**.82;const w=Math.max(clover&&j===segments?width*.16:.0002,width*.5*sh*(serrated?(j%2?.7:1):1));const p=add(base,[f[0]*length*t,rise*t+Math.sin(t*Math.PI)*length*.15,f[2]*length*t]);
 const col=lerp3(mul(color,.83),color,t);const vein=clover&&t>.27&&t<.66?lerp3(col,rgb('#d6dfac'),.34):lerp3(col,rgb('#b1bd78'),.14);
 const row=[b.v(add(p,mul(r,-w)),col,[0,t]),b.v(add(p,clover&&j===segments?[-f[0]*length*.12,0,-f[2]*length*.12]:[0,w*.19,0]),vein,[.5,t]),b.v(add(p,mul(r,w)),col,[1,t])];if(prev)for(let k=0;k<2;k++)b.quad(prev[k],prev[k+1],row[k],row[k+1]);prev=row;
 }}
function flower(b,p,r,color,petals=9,round=false){const core=rgb(round?'#a7a66b':'#bc8e25');const center=b.v(add(p,[0,r*.15,0]),core,[.5,.5]);for(let i=0;i<petals;i++){const a=i*TAU/petals;const f=[Math.cos(a),0,Math.sin(a)],side=[-f[2],0,f[0]];const inner=add(p,mul(f,r*.20)),tip=add(add(p,mul(f,r)),[0,round?r*.65:r*.20,0]);const mid=add(p,mul(f,r*.61));const x=b.v(add(mid,mul(side,r*.25)),color,[0,.5]);const y=b.v(add(mid,mul(side,-r*.25)),color,[1,.5]);const z=b.v(tip,mul(color,1.03),[.5,1]);const w=b.v(inner,mul(color,.82),[.5,0]);b.tri(w,x,z);b.tri(w,z,y);b.tri(center,w,x)}}
function grass(b,f,v,o,lod,r){const n=Math.max(3,Math.round(Math.min(f.blades[1]*Math.max(1,o.density*o.stage[1]),mix(...f.blades,f.id==='G8'?.88:f.id==='G3'?.79:f.id==='G2'?.76:.68)*v.density*o.density*o.stage[1])*(lod===1?.48:1)));let s=lod===1?3:5;const isDry=f.id==='G4';const flat=/flattened|collapsed|cut remnants/.test(v.form);const upright=/upright|fresh cut/.test(v.form);const formDry=/dry mixed|mixed green/.test(v.form);const variation=v.height;
 for(let i=0;i<n;i++){const q=rng(v.seed+':blade:'+i+':'+o.seed),a=q()*TAU,rad=Math.sqrt(q())*o.radius*(f.id==='G1'?1:.55),base=[Math.cos(a)*rad,0,Math.sin(a)*rad];const h=variation*o.stage[0]*mix(.36,1,q())*(i%11===0?1:.96)*o.heightScale;const width=mix(...f.width,.22+.78*q())*o.widthScale;const dry=clamp(o.dry+(formDry&&i%3===0?.55:0)+(q()-.5)*.25);const lean=h*mix(upright?.035:.09,flat?1.25:isDry?.70:f.id==='G1'?.55:.50,q());const shade=mix(.82,1.12,q());const c=t=>botanicalColor(f,clamp(dry+(t>.75&&i%5===0?.22:0)),t,shade);
 ribbon(b,{base,height:h,width,angle:a+mix(-.7,.7,q()),lean,twist:mix(-1.15,1.15,q()),fold:lod===0?.32:0,segments:s,dry,color:c,broken:(isDry||o.dry>.4||o.state==='damaged')&&i%5===0,horizontal:flat?.64:mix(.025,.28,q()),curve:isDry?.2:1});
 if(lod===0&&i%7===0&&h>.17)ribbon(b,{base,height:h*.18,width:width*1.05,angle:a,lean:h*.028,fold:0,segments:2,color:t=>botanicalColor(f,dry,t,.7)});
 }
 if((f.id==='G3'&&v.form==='seed-bearing')||(f.id==='G8'&&v.form==='seed mix'))seedheads(b,f,{...v,height:v.height*.94},o,lod,r,3);
 if(f.id==='G8'&&v.form==='weed mix')weeds(b,getFamily('G5'),{...v,form:'dandelion',height:v.height*.65},o,lod,r,3);
}
function weeds(b,f,v,o,lod,r,limit){const rosette=/dandelion|plantain|creeping/.test(v.form);const h=v.height*o.stage[0]*o.heightScale;const n=limit??Math.max(4,Math.round((lod===1?5:9)*o.stage[1]*o.density));const c=botanicalColor(f,o.dry,.65);const stemC=botanicalColor(f,o.dry,.23);const head=o.stage[0]>.65&&!/creeping|serrated/.test(v.form)&&o.dry<.85;const segments=lod===1?4:7;
 for(let i=0;i<n;i++){const q=rng(v.seed+':weed:'+i+':'+o.seed),a=q()*TAU;const stalk=rosette?mix(.025,.13,q())*h:mix(.2,.88,q())*h;const spread=Math.min(o.radius*.9,h*.28);const end=[Math.cos(a)*spread*q(),stalk,Math.sin(a)*spread*q()];stem(b,[0,0,0],end,Math.min(.0025,h*.014)*o.widthScale,stemC,3);const len=h*mix(.26,.58,q())*(rosette?1:.65);leaf(b,end,len,Math.min(.04,len*.50)*o.widthScale,a,h*mix(.05,.25,q()),mul(c,mix(.82,1.08,q())),segments,/dandelion|serrated/.test(v.form));if(!rosette&&lod===0)leaf(b,mul(end,.58),len*.78,Math.min(.03,len*.35)*o.widthScale,a+Math.PI,h*.06,c,segments,true)}
 if(head){const k=lod===1?1:2;for(let i=0;i<k;i++){const a=r()*TAU,y=h*mix(.73,.99,r()),p=[Math.cos(a)*h*.10,y,Math.sin(a)*h*.10];stem(b,[0,0,0],p,.0018*o.widthScale,stemC,4);if(/dandelion|flowering/.test(v.form))flower(b,p,Math.min(.025,h*.15),rgb('#e2bd35'),lod===1?6:11);else {const tip=add(p,[0,h*.07,0]);stem(b,p,tip,.0038,botanicalColor(f,o.dry,.85),5)}}}
}
function seedheads(b,f,v,o,lod,r,limit){const h=v.height*o.stage[0]*o.heightScale,n=limit??Math.max(3,Math.round((lod===1?5:10)*o.stage[1]*o.density));const green=/green spike/.test(v.form)||o.stage[0]<.65;const c=green?rgb('#738b49'):lerp3(rgb('#b89b61'),rgb('#cbb88b'),o.dry*.5);for(let i=0;i<n;i++){const q=rng(v.seed+':seed:'+i+':'+o.seed),a=q()*TAU,len=h*mix(.56,1,q()),reach=len*mix(.07,.25,q()),base=[Math.cos(a)*o.radius*.2*q(),0,Math.sin(a)*o.radius*.2*q()],mid=add(base,[Math.cos(a)*reach*.28,len*.52,Math.sin(a)*reach*.28]),top=add(base,[Math.cos(a)*reach,len,Math.sin(a)*reach]);const stemC=green?rgb('#56713d'):rgb('#817144');stem(b,base,mid,.0018*o.widthScale,stemC,3);stem(b,mid,top,.0014*o.widthScale,stemC,3);ribbon(b,{base:mid,height:len*.26,width:.004*o.widthScale,angle:a+.7,lean:len*.22,segments:lod===0?4:2,color:t=>botanicalColor(f,o.dry,t),fold:0});
 if(o.stage[0]<.55)continue;const span=Math.min(.12,len*.19),panicle=/panicle/.test(v.form);let steps=lod===0?(panicle?6:7):3;for(let j=0;j<steps;j++){const t=(j+.25)/steps,p=add(top,[-Math.cos(a)*span*.18*(1-t),-span*(1-t),-Math.sin(a)*span*.18*(1-t)]),side=a+j*2.399;const k=panicle?2:1;for(let m=0;m<k;m++){const an=side+m*2.8;const reach=(panicle?.047:.015)*(1-t*.64);const tip=add(p,[Math.cos(an)*reach,span*.17,Math.sin(an)*reach]);if(panicle)stem(b,p,tip,.00065,c,3);ribbon(b,{base:panicle?tip:p,height:span*.22,width:panicle?.004:.008,angle:an,lean:panicle?.013:.010,segments:lod===0?2:1,fold:0,color:t=>mul(c,mix(.78,1.05,t))})}}}}
function clover(b,f,v,o,lod,r){const h=v.height*o.stage[0]*o.heightScale,n=Math.max(3,Math.round((lod===1?5:9)*o.density*o.stage[1]));const c=botanicalColor(f,o.dry,.74);for(let i=0;i<n;i++){const q=rng(v.seed+':clover:'+i+':'+o.seed),a=q()*TAU,rad=o.radius*Math.sqrt(q())*(v.form==='spreading mat'?1:.73);const p=[Math.cos(a)*rad,h*mix(.38,.88,q()),Math.sin(a)*rad];stem(b,[p[0]*.22,0,p[2]*.22],p,.0012*o.widthScale,mul(c,.7),3);for(let j=0;j<3;j++){if(v.form==='damaged clover'&&i%4===0&&j===2)continue;const angle=a+j*TAU/3;const len=mix(.014,.025,q())*o.widthScale;leaf(b,p,len,len*.83,angle,len*mix(-.15,.22,q()),mul(c,mix(.9,1.08,q())),lod===0?5:3,false,true)}if(o.stage[0]>.68&&/blossom/.test(v.form)&&i%4===0){const top=add(p,[0,h*.13,0]);stem(b,p,top,.0012,mul(c,.8),3);flower(b,top,.011*o.widthScale,rgb(v.form==='pink blossom'?'#d0a2ae':'#e8e4cf'),lod===0?12:7,true)}}}
function makeBotanicalData(id,{lod=0,stage='mature',state='normal',seed=0,heightScale=1,widthScale=1,density=1,dryness,palette,flexibility,radiusScale=1}={}){
 const v=typeof id==='string'?getVariant(id):id;const f=getFamily(v.family);if(!f||!Object.hasOwn(STAGES,stage)||!STATES.includes(state)||![0,1,2,3].includes(lod))throw Error('Invalid botanical configuration');
 if(![heightScale,widthScale,density,radiusScale].every(n=>Number.isFinite(n)&&n>0&&n<=3))throw Error('Invalid scale or density');
 if(dryness!==undefined&&!Number.isFinite(dryness)||flexibility!==undefined&&!Number.isFinite(flexibility)||palette!==undefined&&(!Array.isArray(palette)||palette.length!==2||!palette.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))))throw Error('Invalid botanical appearance');
 const stageV=STAGES[state==='dead'?'dead':stage],dry=clamp(dryness??Math.max(v.dryness,stageV[2],state==='dry'? .90:0));const o={stage:stageV,dry,density:clamp(density*(state==='damaged'?.73:1),.2,2),state,seed,heightScale,widthScale,radius:v.radius*radiusScale,flexibility:clamp(flexibility??v.flexibility,.05,1.5)};
 const b=new Builder(),r=rng(v.seed+':'+seed);const ff=palette?{...f,palette}:f;
 if(lod>=2){ // cards use the shared atlas; use nominal dimensions derived from actual full mesh
  const near=makeBotanicalData(v,{lod:0,stage,state,seed,heightScale,widthScale,density,dryness,palette,flexibility,radiusScale});return makeCardData(near,lod);
 }
 if(f.id==='G5')weeds(b,ff,v,o,lod,r);else if(f.id==='G6')seedheads(b,ff,v,o,lod,r);else if(f.id==='G7')clover(b,ff,v,o,lod,r);else grass(b,ff,v,o,lod,r);
 // Keep nominal metric height consistent across LODs and growth stages.
 let actual=0;for(let i=1;i<b.p.length;i+=3)actual=Math.max(actual,b.p[i]);const nominal=v.height*o.stage[0]*heightScale;if(actual>0)for(let i=1;i<b.p.length;i+=3)b.p[i]=Math.max(0,b.p[i]*nominal/actual);
 // Static state variants are useful for inspector/export; live state uses GPU field.
 if(state==='wind')for(let i=0;i<b.p.length;i+=3){const y=b.p[i+1];b.p[i]+=y*y/Math.max(.001,nominal)*.20;}
 const crush=state==='trampled'?.56:state==='severely-trampled'?.22:state==='displaced'?.65:1;
 if(crush!==1)for(let i=0;i<b.p.length;i+=3){const y=b.p[i+1];b.p[i]+=y*(1-crush)*.85;b.p[i+1]*=crush;}
 if(state==='cut'||state==='regrowing')clipHeight(b,v.height*(state==='cut'?.14:.48)*heightScale);
 return b.finish({id:v.id,family:v.family,lod,stage,state,seed,flexibility:o.flexibility,harvestable:v.harvestable,pivot:[0,0,0]});
}
function clipHeight(b,cap){ // Sutherland-Hodgman clipping of each triangle at the cutting plane
 const p=b.p,c=b.c,u=b.uv,idx=b.i;const next=new Builder();const V=i=>({p:p.slice(i*3,i*3+3),c:c.slice(i*3,i*3+3),u:u.slice(i*2,i*2+2)});const I=(a,z)=>{const t=(cap-a.p[1])/(z.p[1]-a.p[1]);return {p:lerp3(a.p,z.p,t),c:lerp3(a.c,z.c,t),u:a.u.map((v,i)=>mix(v,z.u[i],t))}};
 for(let i=0;i<idx.length;i+=3){let poly=[V(idx[i]),V(idx[i+1]),V(idx[i+2])],out=[];for(let j=0;j<poly.length;j++){const a=poly[j],z=poly[(j+1)%poly.length],inside=a.p[1]<=cap,end=z.p[1]<=cap;if(inside)out.push(a);if(inside!==end)out.push(I(a,z));}if(out.length>=3){const base=next.p.length/3;for(const v of out){next.p.push(...v.p);next.c.push(...v.c);next.uv.push(...v.u)}for(let j=1;j<out.length-1;j++)next.tri(base,base+j,base+j+1)}}Object.assign(b,next);
}
function bounds(data){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<data.positions.length;i+=3)for(let j=0;j<3;j++){min[j]=Math.min(min[j],data.positions[i+j]);max[j]=Math.max(max[j],data.positions[i+j])}return {min,max,width:Math.max(max[0]-min[0],max[2]-min[2]),height:max[1]-min[1]}}
function makeCardData(near,lod){const f=getFamily(near.meta.family),tile=FAMILIES.indexOf(f),b=new Builder(),bb=bounds(near),w=Math.max(bb.width,.05)*.64,h=near.maxY;const U=(tile%4),V=Math.floor(tile/4),pad=.014;const uv=(x,y)=>[(U+pad+x*(1-2*pad))/4,(V+pad+y*(1-2*pad))/2];for(let j=0;j<(lod===2?3:2);j++){let a=j*Math.PI/(lod===2?3:2),x=Math.cos(a)*w,z=Math.sin(a)*w,white=[1,1,1];const p=b.v([-x,0,-z],white,uv(0,0)),q=b.v([x,0,z],white,uv(1,0)),s=b.v([-x,h,-z],white,uv(0,1)),t=b.v([x,h,z],white,uv(1,1));b.quad(p,q,s,t)}return b.finish({...near.meta,lod,atlas:true})}
function makeRoots(id,seed=0){const v=getVariant(id),r=rng(v.seed+':root:'+seed),b=new Builder(),depth=clamp(v.height*.20,.03,.2);for(let i=0;i<14;i++){const a=r()*TAU,mid=[Math.cos(a)*v.radius*.18,-depth*.4,Math.sin(a)*v.radius*.18],end=[Math.cos(a)*v.radius*.48,-depth*mix(.6,1,r()),Math.sin(a)*v.radius*.48];stem(b,[0,0,0],mid,.0015,rgb('#81704d'),3);stem(b,mid,end,.0008,rgb('#9a8258'),3)}return b.finish({id:v.id+'-roots',family:v.family,lod:0,stage:'mature',state:'uprooted',flexibility:0,pivot:[0,0,0]})}
const GENERATORS=Object.freeze(Object.fromEntries(FAMILIES.map(f=>[f.id,(variant=0,options={})=>makeBotanicalData(REGISTRY.filter(v=>v.family===f.id)[variant%f.count],options)])));

return {TAU,clamp,mix,hash,rng,FAMILIES,STAGES,STATES,REGISTRY,getVariant,getFamily,srgb,makeBotanicalData,bounds,makeCardData,makeRoots,GENERATORS};
})();
const Field=(()=>{
const {clamp,rng,hash,FAMILIES,REGISTRY} = Botany;
// Sparse CPU state; one shared RGBA texture sampled in the GPU vertex shader.
// RG=transient direction; B=persistent compression; A=remaining growth/cut fraction.
class InteractionField{
 constructor({size=256,extent=100,origin=[-50,-50]}={}){if(!Number.isInteger(size)||size<8||size>1024||!Number.isFinite(extent)||extent<=0||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite))throw Error('Invalid field size');this.size=size;this.extent=extent;this.origin=[...origin];this.data=new Uint8Array(size*size*4);this.active=new Map();this.dirty=true;this.regrowth=true;for(let i=0;i<this.data.length;i+=4){this.data[i]=this.data[i+1]=128;this.data[i+3]=255}}
 stamp({x,z,radius=.75,strength=.7,dx=0,dz=0,kind='walk',dt=1/60}){if(![x,z,radius,strength,dx,dz,dt].every(Number.isFinite)||radius<=0||dt<0)return;const s=this.size/this.extent,fx=(x-this.origin[0])*s,fz=(z-this.origin[1])*s,rr=radius*s;for(let j=Math.max(0,Math.floor(fz-rr));j<=Math.min(this.size-1,Math.ceil(fz+rr));j++)for(let i=Math.max(0,Math.floor(fx-rr));i<=Math.min(this.size-1,Math.ceil(fx+rr));i++){const px=(i+.5-fx)/s,pz=(j+.5-fz)/s,d=Math.hypot(px,pz);if(d>=radius)continue;const w=clamp((1-d/radius)**.55*strength);const id=j*this.size+i;let a=this.active.get(id);if(!a){a={x:0,z:0,crush:0,cut:1};this.active.set(id,a)}if(kind==='cut'){a.cut=Math.min(a.cut,1-.88*clamp(w*2));continue}if(kind==='restore'){a.x=a.z=a.crush=0;a.cut=1;continue}const n=Math.max(d,.08);a.x=clamp(a.x+(px/n*.8+dx*.2)*w,-1,1);a.z=clamp(a.z+(pz/n*.8+dz*.2)*w,-1,1);const factor=kind==='vehicle'?5:kind==='trample'?4:kind==='run'?1.9:kind==='animal'?1.25:kind==='crouch'?.5:kind==='object'?3:.7;a.crush=clamp(a.crush+w*factor*dt);}}
 tick(dt){dt=clamp(Number(dt)||0,0,.15);let dirty=false;for(const [id,a] of this.active){a.x*=Math.exp(-dt*2.1);a.z*=Math.exp(-dt*2.1);a.crush=Math.max(0,a.crush-dt*.018);if(this.regrowth)a.cut=Math.min(1,a.cut+dt*.018);const i=id*4;if(Math.hypot(a.x,a.z)<.004&&a.crush<.004&&a.cut>.998){a.x=a.z=a.crush=0;a.cut=1;this.active.delete(id)}const values=[Math.round(128+a.x*127),Math.round(128+a.z*127),Math.round(a.crush*255),Math.round(a.cut*255)];for(let j=0;j<4;j++)if(this.data[i+j]!==values[j]){this.data[i+j]=values[j];dirty=true}}this.dirty||=dirty;return dirty}
 clear(){for(const id of this.active.keys()){const i=id*4;this.data[i]=this.data[i+1]=128;this.data[i+2]=0;this.data[i+3]=255}this.active.clear();this.dirty=true}
 snapshot(){return {version:1,size:this.size,extent:this.extent,origin:[...this.origin],cells:[...this.active].filter(([,a])=>a.crush>.004||a.cut<.998).map(([i,a])=>[i,a.crush,a.cut])}}
 restore(snapshot){
  if(snapshot?.version!==1||snapshot.size!==this.size||snapshot.extent!==this.extent||!Array.isArray(snapshot.origin)||snapshot.origin.length!==2||snapshot.origin.some((v,i)=>v!==this.origin[i])||!Array.isArray(snapshot.cells)||snapshot.cells.length>this.size*this.size)throw Error('Incompatible vegetation state');
  const cells=new Map();
  for(const row of snapshot.cells){if(!Array.isArray(row)||row.length!==3)throw Error('Invalid vegetation cell');const [i,c,u]=row;if(!Number.isInteger(i)||i<0||i>=this.size*this.size||cells.has(i)||![c,u].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error('Invalid vegetation cell');cells.set(i,{x:0,z:0,crush:c,cut:u});}
  this.clear();for(const [i,v] of cells)this.active.set(i,v);this.tick(0);
 }
}
const QUALITY=Object.freeze({low:{density:.36,lod:[5,11,24,43],shadow:0,interactions:4},medium:{density:.62,lod:[7,15,32,57],shadow:7,interactions:8},high:{density:1,lod:[9,20,39,68],shadow:10,interactions:12},ultra:{density:1.35,lod:[12,24,48,83],shadow:14,interactions:16}});
const ZONES={lawn:[['G1',.81],['G7',.12],['G5',.045],['G4',.025]],garden:[['G2',.48],['G3',.22],['G5',.14],['G7',.11],['G4',.05]],meadow:[['G2',.48],['G3',.23],['G6',.09],['G4',.09],['G7',.08],['G5',.03]],roadside:[['G8',.55],['G4',.20],['G3',.10],['G5',.10],['G6',.05]],foundation:[['G8',.34],['G5',.37],['G2',.15],['G4',.14]],fence:[['G8',.55],['G3',.25],['G5',.15],['G4',.05]],crack:[['G5',.70],['G1',.20],['G4',.10]],forest:[['G3',.38],['G2',.39],['G5',.18],['G4',.05]],path:[['G1',.62],['G4',.23],['G7',.15]]};
const zoneWeights=Object.freeze(ZONES);
function showcaseZone(x,z){if(Math.abs(x)<3.1||Math.abs(z)<2.1)return 'blocked';if(Math.abs(x)<4.1||Math.abs(z)<3.1)return 'blocked';if(Math.abs(x)<5.9||Math.abs(z)<4.7)return 'roadside';if(x>19&&x<34&&z<-18&&z>-33)return 'blocked';if(x>17&&x<36&&z<-16&&z>-35)return 'foundation';if(x<-24&&z<-25&&x>-42&&z>-43)return 'blocked';if(Math.abs(z+15+Math.sin(x*.13)*2)<.85&&x<0)return 'path';if(x>0&&z<0)return 'lawn';if(x<0&&z<0)return 'garden';if(x>24&&z>15)return 'forest';return 'meadow'}
function select(weights,t){for(const [id,w] of weights){t-=w;if(t<=0)return id}return weights.at(-1)[0]}
function createPlacement({origin=[-50,-50],extent=100,chunkSize=10,seed=20261209,density=3.1,maxDensity=1.35,zoneAt=showcaseZone,heightAt=()=>0,blocked=()=>false}={}){
 if(![extent,chunkSize,density,maxDensity].every(Number.isFinite)||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite)||!(extent>0&&chunkSize>0&&density>=0&&maxDensity>0))throw Error('Invalid placement parameters');if(density===0)return [];const chunks=[];const byFamily=Object.fromEntries(FAMILIES.map(f=>[f.id,REGISTRY.filter(v=>v.family===f.id)]));const cell=Math.sqrt(1/Math.max(.01,density*maxDensity));const n=Math.ceil(extent/chunkSize);
 for(let cz=0;cz<n;cz++)for(let cx=0;cx<n;cx++){const x0=origin[0]+cx*chunkSize,z0=origin[1]+cz*chunkSize,w=Math.min(chunkSize,origin[0]+extent-x0),d=Math.min(chunkSize,origin[1]+extent-z0);const points=[];const groups={};const q=rng(seed+':chunk:'+cx+':'+cz);const nx=Math.max(1,Math.ceil(w/cell)),nz=Math.max(1,Math.ceil(d/cell));
  for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=x0+(ix+q()*.88+.06)*w/nx,z=z0+(iz+q()*.88+.06)*d/nz;const zone=zoneAt(x,z);if(!Object.hasOwn(ZONES,zone)||blocked(x,z))continue;const patch=.58+.27*Math.sin(x*.51+Math.cos(z*.24)*2)+.15*Math.cos(z*.57+x*.11);const acceptance=zone==='path'?.15:zone==='crack'?.20:zone==='lawn'?.96:zone==='roadside'?.90:.56+patch*.36;if(q()>acceptance)continue;const family=select(ZONES[zone],q()),variants=byFamily[family];if(!groups[family])groups[family]=variants[hash(seed+':'+cx+':'+cz+':'+family)%variants.length].id;const y=heightAt(x,z);if(!Number.isFinite(y))continue;const rank=q()*maxDensity,scale=.78+q()*.37;points.push({x,y,z,rank,zone,family,id:groups[family],yaw:q()*Math.PI*2,scale,wide:.86+q()*.30,tint:.78+patch*.25+q()*.10});}
  if(points.length)chunks.push({id:`${cx}:${cz}`,center:[x0+w/2,z0+d/2],points});
 }return chunks;
}
function chooseLOD(distance,distances,current=-1,hysteresis=1.5){let next=distances.findIndex(x=>distance<x);if(next===-1)next=4;if(current>=0&&next>current&&distance<distances[current]+hysteresis)return current;if(current>0&&next<current&&distance>distances[current-1]-hysteresis)return current;return next}

return {InteractionField,QUALITY,zoneWeights,showcaseZone,createPlacement,chooseLOD};
})();
const Runtime=(()=>{
const {FAMILIES,REGISTRY,makeBotanicalData,makeRoots,bounds,srgb,clamp,getVariant} = Botany;
const {InteractionField,QUALITY,createPlacement,chooseLOD} = Field;
function toGeometry(T,data){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data.positions,3));g.setAttribute('color',new T.BufferAttribute(data.colors,3));g.setAttribute('uv',new T.BufferAttribute(data.uvs,2));g.setAttribute('grassBend',new T.BufferAttribute(data.bend,1));g.setAttribute('grassHeight',new T.BufferAttribute(new Float32Array(data.bend.length).fill(data.maxY),1));const idx=data.positions.length/3<65536?new Uint16Array(data.indices):data.indices;g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData={...data.meta,triangles:idx.length/3};return g}
// Generate padded alpha-test atlas from the actual model geometry, not the reference image.
// Painter's algorithm is sufficient for tiny orthographic impostor source tiles.
function buildAtlasCanvas(tile=192){const canvas=document.createElement('canvas');canvas.width=tile*4;canvas.height=tile*2;const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);for(let j=0;j<FAMILIES.length;j++){const f=FAMILIES[j];const all=REGISTRY.filter(v=>v.family===f.id);const v=all[f.id==='G5'?0:f.id==='G7'?1:Math.floor(all.length/2)];const d=makeBotanicalData(v.id);const bb=bounds(d),pad=.014*tile;const wx=Math.max(Math.abs(bb.min[0]),Math.abs(bb.max[0]))*1.12;const sy=(tile-2*pad-3)/Math.max(.001,d.maxY),sx=(tile-2*pad-3)/(wx*2);const x0=(j%4)*tile+tile/2,y0=(1-Math.floor(j/4))*tile+tile-pad;const p=d.positions,colors=d.colors,idx=d.indices;const tri=[];for(let k=0;k<idx.length;k+=3){const ids=[idx[k],idx[k+1],idx[k+2]];tri.push({ids,z:ids.reduce((a,i)=>a+p[i*3+2],0)/3})}tri.sort((a,b)=>a.z-b.z);c.save();c.beginPath();c.rect((j%4)*tile+pad,(1-Math.floor(j/4))*tile+pad,tile-2*pad,tile-2*pad);c.clip();for(const {ids} of tri){const col=[0,1,2].map(k=>Math.round(clamp(srgb(ids.reduce((a,i)=>a+colors[i*3+k],0)/3))*255));c.fillStyle=`rgb(${col.join(',')})`;c.strokeStyle=c.fillStyle;c.lineWidth=.32;c.beginPath();ids.forEach((i,k)=>{const x=x0+p[i*3]*sx,y=y0-p[i*3+1]*sy;k?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.fill();c.stroke()}c.restore()}
 // Extend RGB into transparent texels to prevent dark/white fringes with linear filtering.
 const image=c.getImageData(0,0,canvas.width,canvas.height),p=image.data,w=canvas.width,h=canvas.height;for(let pass=0;pass<3;pass++){const a=new Uint8ClampedArray(p);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;if(a[i+3]||a[i]||a[i+1]||a[i+2])continue;for(const n of [i-4,i+4,i-w*4,i+w*4])if(a[n+3]||a[n]||a[n+1]||a[n+2]){p[i]=a[n];p[i+1]=a[n+1];p[i+2]=a[n+2];break}}}c.putImageData(image,0,0);return canvas}
const GLSL_HEAD=`attribute float grassBend; attribute float grassHeight;
uniform float vegTime; uniform float vegWind; uniform vec2 vegDir; uniform float vegGust; uniform float vegExtent; uniform vec2 vegOrigin; uniform sampler2D vegField; uniform float vegFieldOn; varying float vVegCut; varying float vVegLight;`;
const GLSL_VERTEX=`
#include <begin_vertex>
mat4 vegM=modelMatrix;
#ifdef USE_INSTANCING
vegM=modelMatrix*instanceMatrix;
#endif
vec3 vegRoot=(vegM*vec4(0.,0.,0.,1.)).xyz;
float h=max(0.,position.y); float b=clamp(grassBend,0.,1.5); float flex=b*b;
float phase=dot(vegRoot.xz,vec2(.71,.49));
float wave=sin(vegTime*1.65-phase)+.36*sin(vegTime*3.8+phase*.73)+.18*sin(vegTime*6.2+dot(vegRoot.xz,vec2(1.7,-.9)));
float gust=.60+.40*sin(vegTime*.47+phase*.31);
vec2 bend=vegDir*(vegWind*.16*wave+vegWind*.09+vegGust*.17*gust)*grassHeight*flex;
vec2 fuv=(vegRoot.xz-vegOrigin)/vegExtent;
vec4 state=vec4(128./255.,128./255.,0.,1.);
if(vegFieldOn>.5&&all(greaterThanEqual(fuv,vec2(0.)))&&all(lessThanEqual(fuv,vec2(1.))))state=texture2D(vegField,fuv);
vec2 push=(state.rg*255.-128.)/127.;
bend+=push*grassHeight*flex*.78;
float crush=state.b;
bend+=normalize(vec2(.71,.42)+push*.42)*grassHeight*crush*flex*.82;
// World XZ deformation transformed back to mesh local coordinates (orthogonal TRS).
vec3 disp=vec3(bend.x,0.,bend.y);vec3 vx=vegM[0].xyz,vy=vegM[1].xyz,vz=vegM[2].xyz;
transformed+=vec3(dot(disp,vx)/max(dot(vx,vx),.000001),dot(disp,vy)/max(dot(vy,vy),.000001),dot(disp,vz)/max(dot(vz,vz),.000001));
transformed.y*=1.-.77*crush*clamp(b,0.,1.);
vVegCut=state.a>=.998?1000.:max(.012,grassHeight*state.a)-h;
vVegLight=.75+.25*clamp(h/max(.001,grassHeight),0.,1.);
`;
function patch(material,uniforms,kind){material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=GLSL_HEAD+'\n'+shader.vertexShader.replace('#include <begin_vertex>',GLSL_VERTEX);shader.fragmentShader='varying float vVegCut; varying float vVegLight;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(vVegCut<0.) discard;');if(kind==='color')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight *= vVegLight;\n// Small backlit leaf response; not a full transmission model.\noutgoingLight += diffuseColor.rgb * 0.045 * vVegLight;\n#include <opaque_fragment>')};material.customProgramCacheKey=()=>`PZ-grassland-v1-${kind}-${material.map?'atlas':'mesh'}`;return material}
class BotanicalLibrary{
 constructor(T,{field=new InteractionField(),atlasTile=192,atlasCanvas=null,fieldTexture=null}={}){this.T=T;this.field=field;this.disposed=false;this.cache=new Map();this.ownsFieldTexture=!fieldTexture;this.texture=fieldTexture??new T.DataTexture(field.data,field.size,field.size,T.RGBAFormat,T.UnsignedByteType);if(this.ownsFieldTexture){this.texture.minFilter=this.texture.magFilter=T.LinearFilter;this.texture.generateMipmaps=false;this.texture.needsUpdate=true;}this.atlasCanvas=atlasCanvas??buildAtlasCanvas(atlasTile);this.atlas=new T.CanvasTexture(this.atlasCanvas);this.atlas.colorSpace=T.SRGBColorSpace;this.atlas.anisotropy=4;this.atlas.needsUpdate=true;this.uniforms={vegTime:{value:0},vegWind:{value:.40},vegDir:{value:new T.Vector2(.83,.55).normalize()},vegGust:{value:.25},vegExtent:{value:field.extent},vegOrigin:{value:new T.Vector2(...field.origin)},vegField:{value:this.texture},vegFieldOn:{value:1}};const make=(atlas,depth)=>patch(depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map:atlas?this.atlas:null,alphaTest:atlas?.38:0}):new T.MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:0,vertexColors:true,side:T.DoubleSide,map:atlas?this.atlas:null,alphaTest:atlas?.38:0,transparent:false}),this.uniforms,depth?'depth':'color');this.materials=[make(false,false),make(true,false)];this.depthMaterials=[make(false,true),make(true,true)];this.rootMaterial=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide});}
 geometry(id,options={}){if(this.disposed)throw Error('Library disposed');const key=JSON.stringify([id,Object.entries(options).sort(([a],[b])=>a.localeCompare(b))]);if(!this.cache.has(key)){const d=makeBotanicalData(id,options);this.cache.set(key,toGeometry(this.T,d))}return this.cache.get(key)}
 createAsset(id,options={}){const lod=options.lod??0;const mesh=new this.T.Mesh(this.geometry(id,options),this.materials[lod>=2?1:0]);mesh.customDepthMaterial=this.depthMaterials[lod>=2?1:0];mesh.name=id;mesh.castShadow=lod===0&&!id.startsWith('G1');mesh.receiveShadow=true;mesh.userData.asset={...getVariant(id),...options,pivot:[0,0,0]};return mesh}
 roots(id){const mesh=new this.T.Mesh(toGeometry(this.T,makeRoots(id)),this.rootMaterial);mesh.name=id+' roots';mesh.userData.ownsGeometry=true;return mesh}
 setWind(strength,direction=0,gust=.25){this.uniforms.vegWind.value=clamp(strength,0,2);this.uniforms.vegDir.value.set(Math.cos(direction),Math.sin(direction));this.uniforms.vegGust.value=clamp(gust,0,2)}
 update(dt){this.uniforms.vegTime.value+=clamp(dt,0,.15);this.field.tick(dt);if(this.field.dirty){this.texture.needsUpdate=true;this.field.dirty=false}}
 dispose(){if(this.disposed)return;this.disposed=true;for(const g of this.cache.values())g.dispose();this.cache.clear();for(const m of [...this.materials,...this.depthMaterials,this.rootMaterial])m.dispose();this.atlas.dispose();if(this.ownsFieldTexture)this.texture.dispose();this.field.clear()}
}
class VegetationSystem{
 constructor(T,{library=null,quality='medium',placement={},atlasTile=192}={}){this.T=T;this.ownsLibrary=!library;this.library=library??new BotanicalLibrary(T,{field:new InteractionField({extent:placement.extent??100,origin:placement.origin??[-50,-50]}),atlasTile});this.group=new T.Group();this.group.name='PZ_GRASSLAND_BOTANICAL_SET';this.quality=quality;this.preset=QUALITY[quality]??QUALITY.medium;this.placement=createPlacement(placement);this.chunks=[];this.acc=10;this.disposed=false;this.actorLast=new Map();this.stats={};this.build()}
 build(){const T=this.T,tmp=new T.Object3D(),col=new T.Color();for(const ch of this.placement){const bins=new Map();for(const p of ch.points){if(!bins.has(p.id))bins.set(p.id,[]);bins.get(p.id).push(p)}const group=new T.Group();group.name='vegetation-chunk-'+ch.id;this.group.add(group);const batches=[];for(const [id,points] of bins){points.sort((a,b)=>a.rank-b.rank);const g=this.library.geometry(id,{lod:2}),m=new T.InstancedMesh(g,this.library.materials[1],points.length);m.name=id;m.customDepthMaterial=this.library.depthMaterials[1];m.receiveShadow=true;m.castShadow=false;for(let i=0;i<points.length;i++){const p=points[i];tmp.position.set(p.x,p.y-.002,p.z);tmp.rotation.set(0,p.yaw,0);tmp.scale.set(p.wide,p.scale,p.wide);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);col.setRGB(p.tint,p.tint*.99,p.tint*.95);m.setColorAt(i,col)}m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.boundingSphere.radius+=1.7;m.frustumCulled=true;group.add(m);batches.push({id,points,m,lod:2});}this.chunks.push({id:ch.id,center:ch.center,group,batches,lod:2})}}
 setQuality(q){if(!QUALITY[q])throw Error('Unknown preset: '+q);this.quality=q;this.preset=QUALITY[q];this.acc=10}
 setDensity(mult){this.densityMultiplier=clamp(mult,.05,1.5);this.acc=10}
 interact(source){this.library.field.stamp(source)}
 cut(x,z,radius=.9,strength=1){this.interact({x,z,radius,strength,kind:'cut'})}
 reset(){this.library.field.clear();this.actorLast.clear()}
 update(dt,camera,{actors=[],wind,direction,gust}={}){if(this.disposed)return this.stats;dt=clamp(dt,0,.15);if(wind!==undefined)this.library.setWind(wind,direction??0,gust??.25);for(const a of actors.slice(0,this.preset.interactions)){const prev=this.actorLast.get(a.id),dx=prev?a.x-prev.x:0,dz=prev?a.z-prev.z:0;const moved=Math.hypot(dx,dz);this.actorLast.set(a.id,{x:a.x,z:a.z});if(moved>.005||a.kind==='object')this.interact({...a,dx,dz,dt})}const activeIds=new Set(actors.map(a=>a.id));for(const id of this.actorLast.keys())if(!activeIds.has(id))this.actorLast.delete(id);this.library.update(dt);this.acc+=dt;if(this.acc<.18)return this.stats;this.acc=0;let visible=0,draws=0,tris=0;const cam=camera.position??camera;for(const ch of this.chunks){const dist=Math.hypot(cam.x-ch.center[0],cam.z-ch.center[1],Math.max(0,cam.y-3));const lod=chooseLOD(dist,this.preset.lod,ch.lod);ch.lod=lod;ch.group.visible=lod<4;if(lod>=4)continue;for(const b of ch.batches){if(b.lod!==lod){b.lod=lod;b.m.geometry=this.library.geometry(b.id,{lod});b.m.material=this.library.materials[lod>=2?1:0];b.m.customDepthMaterial=this.library.depthMaterials[lod>=2?1:0];const saved=b.m.count;b.m.count=b.points.length;b.m.computeBoundingSphere();b.m.boundingSphere.radius+=1.7;b.m.count=saved;}let cap=this.preset.density*(this.densityMultiplier??1)*(lod===3?.56:lod===2?.8:1);let lo=0,hi=b.points.length;while(lo<hi){let mid=(lo+hi)>>1;if(b.points[mid].rank<=cap)lo=mid+1;else hi=mid}b.m.count=lo;b.m.visible=lo>0;b.m.castShadow=lod===0&&dist<this.preset.shadow&&!b.id.startsWith('G1');if(lo){visible+=lo;draws++;tris+=lo*b.m.geometry.index.count/3}}}this.stats={total:this.placement.reduce((n,c)=>n+c.points.length,0),visible,draws,triangles:tris,chunks:this.chunks.length,activeCells:this.library.field.active.size};return this.stats}
 snapshot(){return this.library.field.snapshot()}
 restore(s){this.library.field.restore(s)}
 dispose(){if(this.disposed)return;this.disposed=true;for(const ch of this.chunks)for(const b of ch.batches)b.m.dispose?.();this.group.clear();this.chunks.length=0;this.actorLast.clear();if(this.ownsLibrary)this.library.dispose()}
}

return {toGeometry,buildAtlasCanvas,buildRuntimeGrassAtlas,BotanicalLibrary,VegetationSystem};
})();
export {Botany,Field,Runtime};
export const models=Botany.REGISTRY;
