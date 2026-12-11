// Native authoring source recovered from the Hillview showcase. No showcase boot code.
// PZ woodland blueprint R03; native Three.js, no external 3D models.
const profiles={
 oak:{id:"T1",h:[12,18],w:[12,20],d:[.8,1.6],n:13,b:.23,shape:.55,bark:[116,91,70],leaf:[76,108,44],fall:[158,114,52],flex:.65,names:"broad tall low-branched dense open-grown asymmetric forked leaning part-dead storm-damaged gnarled aging".split(" ")},
 maple:{id:"T2",h:[10,16],w:[10,16],d:[.6,1.2],n:14,b:.31,shape:.8,bark:[132,119,101],leaf:[79,115,48],fall:[193,95,33],flex:.9,names:"rounded tall broad dense sparse forked leaning asymmetric aging storm-damaged part-dead irregular".split(" ")},
 birch:{id:"T3",h:[8,14],w:[6,10],d:[.3,.6],n:17,b:.39,shape:1.1,bark:[210,208,191],leaf:[95,132,52],fall:[196,171,46],flex:1.35,names:"single double multi-stem narrow leaning open-crown dense sparse weathered storm-damaged".split(" ")},
 young:{id:"T4",h:[3,7],w:[2,6],d:[.08,.25],n:8,b:.28,shape:.86,bark:[136,122,95],leaf:[85,124,49],fall:[174,132,43],flex:1.6,names:"oak maple birch sapling narrow broad forked leaning garden part-dead".split(" ")},
 dead:{id:"T5",h:[6,16],w:[4,10],d:[.4,1.2],n:10,b:.25,shape:.85,bark:[114,107,97],leaf:[80,100,40],fall:[130,100,55],flex:.3,names:"recent leafless broken-top lightning hollow collapsed stripped snag".split(" ")},
 stump:{id:"T6",h:[.3,1.5],w:[1,3],d:[.4,2],n:0,b:0,shape:1,bark:[118,100,79],leaf:[80,110,40],fall:[130,100,50],flex:0,names:"fresh-oak fresh-maple birch weathered moss hollow jagged rotten".split(" ")}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function seeded(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
function freeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v);}return o;}
function sample(points,t){const u=clamp(t,0,1)*(points.length-1),i=Math.min(points.length-2,Math.floor(u));return lerp(points[i],points[i+1],u-i);}
const variants=freeze(Object.entries(profiles).flatMap(([family,p],fi)=>p.names.map((name,i)=>({id:p.id+'-'+String(i+1).padStart(2,'0'),family,name,seed:840125+fi*10007+i*197}))));
const texturePools=new WeakMap();
function createWoodlandStructure(id,{seed,dimensions}={}){
 const v=variants.find(a=>a.id===id);if(!v)throw Error('Unknown woodland ID '+id);
 seed=seed??v.seed;if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid seed');
 const p=profiles[v.family],rng=seeded(seed),R=(a,b)=>mix(a,b,rng()),name=v.name,stump=v.family==='stump',dead=v.family==='dead',young=v.family==='young';
 const leafSpecies=young?(name==='birch'?'birch':name==='maple'?'maple':'oak'):v.family;
 const oak=leafSpecies==='oak',maple=leafSpecies==='maple',birch=leafSpecies==='birch';
 const damaged=/part-dead|storm-damaged|aging|weathered/.test(name),broad=/broad|open-grown|low-branched/.test(name),tall=/tall|narrow/.test(name),leaning=/leaning|collapsed|gnarled/.test(name);
 const H=dimensions?.height??mix(...p.h,tall?.92:R(.16,.84)),W=dimensions?.width??mix(...p.w,broad?.93:tall?.15:R(.2,.85)),D=dimensions?.diameter??Math.min(W*.85,mix(...p.d,R(.18,.86)));
 if(![H,W,D].every(n=>Number.isFinite(n)&&n>0)||D>W)throw Error('Invalid dimensions');
 const barkSpecies=young?leafSpecies:stump?(name==='birch'?'birch':name==='fresh-maple'?'maple':'stump'):v.family;
 const phase=R(0,6.2831853),ang=R(0,6.2831853),lean=H*(leaning?.17:dead?.085:birch?.055:stump?.025:.046),nodes=[],anchors=[];
 const vec=(a,y=0)=>[Math.cos(a),y,Math.sin(a)];
 const radius=(a)=>D*.5*Math.pow(Math.max(.01,1-a),.77);
 function node(parent,order,points,r0,r1,health=1,kind='branch'){const n={id:nodes.length,parent,order,points,r0,r1,health,kind,phase:rng()};nodes.push(n);return n;}
 const trunk=Array.from({length:21},(_,i)=>{let t=i/20;return [Math.cos(ang)*lean*t*t+H*(oak?.028:dead?.035:.009)*Math.sin(t*8+phase)*t,H*t,Math.sin(ang)*lean*t*t+H*.012*Math.sin(t*10+phase*.8)*t];});
 const trunkNode=node(null,0,trunk,D*.5,stump?D*.39:dead&&/broken|lightning|snag|hollow/.test(name)?D*.16:Math.max(.005,D*.009),1,'trunk');
 const rootN=stump?10:young?5:oak?9:7;
 for(let i=0;i<rootN;i++){const a=phase+6.2831853*i/rootN+R(-.24,.24),dir=vec(a),reach=stump?W*R(.34,.48):D*R(.85,1.7),y=Math.min(H*.55,D*R(.55,1.04));
  node(0,0,[mul(dir,D*.15).map((q,k)=>k===1?y:q),add(mul(dir,reach*.27),[0,y*.44,0]),add(mul(vec(a+R(-.2,.2)),reach*.61),[0,y*.13,0]),add(mul(vec(a+R(-.3,.3)),reach),[0,.008,0])],D*R(.12,.22),.004,1,'root');
 }
 if(stump)return freeze({id,seed,family:v.family,name,leafSpecies,barkSpecies,height:H,width:W,diameter:D,phase,flex:0,nodes,anchors});
 function limb(parent,order,start,end,bend,rad,tip,health,kind='branch'){
  const points=[start];const d=sub(end,start),flat=unit([d[0],0,d[2]]),side=[-flat[2],0,flat[0]],N=order===1?7:order===2?5:4;
  const sway=R(-1,1)*bend,up=R(-.4,.6)*bend;
  for(let k=1;k<N;k++){const t=k/N;points.push(add(lerp(start,end,t),add(mul(side,Math.sin(Math.PI*t)*sway+Math.sin(t*6.28)*sway*.2),[0,Math.sin(Math.PI*t)*up,0])));}
  points.push(end);return node(parent,order,points,rad,tip,health,kind);
 }
 function spray(n,t,rich=1){const point=sample(n.points,t),a=R(0,6.2831853),d=unit(sub(n.points.at(-1),n.points[0]));const size=(young?W*.125:birch?W*.095:W*.095)*R(.62,1.26)*rich;anchors.push({branch:n.id,point,phase:rng(),angle:a,size,direction:d,shade:R(.75,1.15)});}
 // Broad oaks carry a small number of thick, long, low scaffold limbs; birches have a slender central leader and finer hanging shoots.
 const base=dead?.21:young?.26:oak?(broad?.16:.22):maple?.27:.36;
 const n=Math.round((dead?11:young?9:oak?12:maple?15:19)*(/dense/.test(name)?1.15:/sparse|open-crown/.test(name)?.78:1));
 for(let i=0;i<n;i++){
  const t=clamp((i+.5)/n+R(-.040,.040),.025,.975),f=mix(base,.91,t),a=phase+i*2.399963+R(-.54,.54),out=vec(a),start=sample(trunk,f),rel=(f-base)/(1-base);
  const envelope=oak?Math.pow(Math.sin(Math.PI*clamp(rel*1.07+.16,.07,.985)),.76):maple?Math.pow(Math.sin(Math.PI*clamp(rel*1.07+.12,.07,.985)),.84):Math.pow(Math.sin(Math.PI*clamp(rel*1.04+.10,.07,.985)),.98);const branchScale=clamp(envelope*.87+.10,.23,1);
  const asym=1+.14*Math.sin(a*2+phase)+(/asymmetric|irregular/.test(name)?.22*Math.sin(a+phase):0);
  const reach=W*.46*envelope*R(.74,1.03)*asym;
  const rise=Math.min(H*.95-start[1],H*R(oak?.095:birch?.045:.095,oak?.24:birch?.16:.23)*(1-rel*.52));
  const isBroken=dead&&rng()<.2||/storm-damaged/.test(name)&&rng()<.17,healthy=dead||isBroken||damaged&&rng()<.19?0:1;
  const end=add(start,add(mul(out,reach*(isBroken?.4:1)),[0,rise*(isBroken?.45:1),0]));
  const r0=Math.max(.009,radius(f)*R(oak?.35:.27,oak?.62:.48));
  const major=limb(0,1,start,end,reach*(oak?.19:.10),r0,isBroken?r0*.24:r0*.075,healthy,isBroken?'broken':'branch');
  if(isBroken)continue;
  const m=young?4:oak?5:maple?5:5;
  for(let j=0;j<m;j++){
   const q=.25+.69*(j+.5)/m,b=sample(major.points,q),sign=j%2?1:-1,sa=a+sign*R(.42,1.24),dir=vec(sa),length=W*R(.105,.215)*(1-q*.40)*branchScale;
   const end2=add(b,add(mul(dir,length),[0,Math.min(H*.963-b[1],H*R(birch?-.022:.032,birch?.075:.105)*(.53+.47*branchScale)),0]));
   const r2=r0*R(.23,.39)*(1-q*.25),secondary=limb(major.id,2,b,end2,length*.22,r2,r2*.10,healthy);
   const twigN=young?3:birch?4:4;
   for(let k=0;k<twigN;k++){
    const q2=.29+.65*(k+.5)/twigN,c=sample(secondary.points,q2),ta=sa+(k%2?1:-1)*R(.5,1.4),length2=W*R(.038,.10)*(1-q2*.25)*(.40+.60*branchScale),rise2=birch?-H*R(.025,.075):H*R(.025,.075);
    const end3=add(c,add(mul(vec(ta),length2),[0,Math.min(H*.975-c[1],rise2*(.40+.60*branchScale)),0]));
    const twig=limb(secondary.id,3,c,end3,length2*.24,r2*R(.19,.32),.0012,healthy);
    if(healthy){spray(twig,.50);spray(twig,.95,1.04);}
    // Terminal twig fork remains attached to its support, with a naturally smaller diameter.
    if(!dead||rng()>.25){const b4=sample(twig.points,.58),a4=ta+(k%2?-.8:.8)+R(-.35,.35),len4=length2*R(.35,.62),end4=add(b4,add(mul(vec(a4),len4),[0,birch?-len4*.60:len4*.30,0]));
     const t4=limb(twig.id,4,b4,end4,len4*.16,Math.max(.002,r2*.065),.0008,healthy);if(healthy)spray(t4,.9,.82);
    }
   }
   if(healthy)spray(secondary,.9,1.10);
  }
  if(healthy)spray(major,.97,1.18);
 }
 // Forked leaders, actual distinct axes rather than repeated full tree copies.
 if(/forked|double|multi-stem/.test(name)||oak&&!young){const count=name==='multi-stem'?2:1;for(let i=0;i<count;i++){const a=phase+i*2.4,b=sample(trunk,oak?.37:.11),end=add(b,add(mul(vec(a),W*(oak?.25:.17)),[0,H*R(.76,.97)-b[1],0]));const n2=limb(0,1,b,end,W*.09,D*(oak?.19:.22),.012,dead?0:1,'stem');if(!dead){for(let j=0;j<5;j++){const u=.34+.60*j/4,c=sample(n2.points,u),aa=a+j*2.4,l=W*R(.08,.15),tip=add(c,add(mul(vec(aa),l),[0,Math.min(H*.995-c[1],H*.05),0]));const q=limb(n2.id,2,c,tip,l*.16,D*.045,.003,1);spray(q,.55);spray(q,.99);}}}}
 if(!dead){for(let i=0;i<5;i++){const b=sample(trunk,.83+i*.03),a=phase+i*2.4,e=add(b,add(mul(vec(a),W*R(.035,.10)),[0,Math.min(H*.99-b[1],H*.06),0]));const n2=limb(0,2,b,e,W*.012,D*.025,.002,1);spray(n2,.99,.62);}}
 const radial=Math.max(.01,...nodes.flatMap(n=>n.points.map(p=>Math.hypot(p[0],p[2])))),scale=Math.min(1,W*.46/radial);
 for(const n of nodes)for(const p of n.points){p[0]*=scale;p[2]*=scale;p[1]=clamp(p[1],0,H);}
 for(const a of anchors){a.point[0]*=scale;a.point[2]*=scale;a.point[1]=clamp(a.point[1],0,H);}
 return freeze({id,seed,family:v.family,name,leafSpecies,barkSpecies,height:H,width:W,diameter:D,phase,flex:birch?1.35:young?1.1:dead?.2:oak?.36:.54,nodes,anchors});
}
// Close-range foliage adapted from PZ's original leaf()/spray() method:
// PZ/Vegetation/PZ_Interactive_Woodland_Trees_V1.html (blob b1803664...)
// Individual curved laminae on attached, tapered shoots, not a whole-cluster card.
function buildBotanicalSprays(graph,lod,season,wood,leaf,vert){
 const species=graph.leafSpecies, birch=species==='birch',maple=species==='maple',young=graph.family==='young',H=graph.height;
 const nLeaf=birch?[.065,.125]:maple?[.108,.200]:[.115,.215],stride=lod===0?(birch?2:1):3;
 const density=season==='spring'?.65:season==='autumn'?.82:season==='winter'?0:1;
 const sections=lod===0?[0,.44,1]:[0,1];
 let leafCount=0,shootCount=0;
 function branch(p,q,radius,phase){
  const d=unit(sub(q,p)),ref=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],u=unit(cross(ref,d)),v=unit(cross(d,u)),sides=lod===0?4:3,base=wood.position.length/3;
  for(let j=0;j<2;j++)for(let k=0;k<sides;k++){const a=k*2*Math.PI/sides,rad=radius*(j?.32:1),point=add(j?q:p,add(mul(u,rad*Math.cos(a)),mul(v,rad*Math.sin(a))));vert(wood,point,[k/sides,j*.5],[.72,.76,.61],0,phase);}
  for(let k=0;k<sides;k++){const a=base+k,b=base+(k+1)%sides,c=base+sides+k,e=base+sides+(k+1)%sides;wood.index.push(a,b,c,b,e,c);}
 }
 function blade(base,d,len,width,rand,tone,phase){
  const R=(a,b)=>mix(a,b,rand()),ref=Math.abs(d[1])>.94?[1,0,0]:[0,1,0],s=unit(cross(ref,d)),n=unit(cross(d,s)),roll=R(-1.1,1.1),side=add(mul(s,Math.cos(roll)),mul(n,Math.sin(roll))),normal=unit(cross(d,side));
  const idx=leaf.position.length/3,tile=Math.floor(rand()*4),ax=tile%2,ay=Math.floor(tile/2),pad=.004,loX=ax*.5+pad,hiX=(ax+1)*.5-pad,loY=ay*.5+pad,hiY=(ay+1)*.5-pad;
  const curve=R(-.12,.18),twist=R(-.19,.19),crease=R(.05,.13),asym=R(-.09,.09),scale=season==='spring'?R(.77,.94):1;
  len*=scale;width*=scale;
  // The silhouette is one species-specific leaf alpha, mapped onto a curved folded blade.
  // The middle rail is raised and the two edges curl differently, as in the PZ lab.
  for(const t of sections){
   const mid=add(base,add(mul(d,len*t),mul(normal,Math.sin(Math.PI*t)*len*.095+curve*len*t*t)));
   for(const x of [-1,0,1]){
    const fold=(x===0?crease:-.035)*width*Math.sin(Math.PI*t)+twist*x*t*width,point=add(mid,add(mul(side,(x+asym*Math.sin(Math.PI*t))*width*.5),mul(normal,fold)));
    point[1]=Math.max(.002,point[1]);const shade=tone*(x===0?1.05:x===1?.93:1.01)*(.97+.07*t);
    vert(leaf,point,[mix(loX,hiX,(x+1)*.5),mix(loY,hiY,t)],[shade,shade,shade],t*.78,phase);
   }
  }
  for(let j=0;j<sections.length-1;j++){const a=idx+j*3,b=a+3;leaf.index.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2);}
  leafCount++;
 }
 for(let i=0;i<graph.anchors.length;i+=stride){
  const a=graph.anchors[i],rand=seeded((graph.seed^Math.imul(i+1,0x9e3779b1))>>>0),R=(x,y)=>mix(x,y,rand()),axis=unit(a.direction??[0,1,0]);
  const side=unit(cross(Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],axis)),normal=unit(cross(axis,side));
  const size=clamp(a.size,.35,1.9),mainLength=size*R(.23,.48),mainEnd=add(a.point,add(mul(axis,mainLength),[0,birch?-mainLength*.17:mainLength*.15,0]));
  branch(a.point,mainEnd,.0038,a.phase);shootCount++;
  const shoots=lod===0?(birch?6:maple?5:6):4;
  for(let j=0;j<shoots;j++){
   const f=(j+.5)/shoots,ang=j*2.399963+a.angle+R(-.40,.40),shootDir=unit(add(add(mul(axis,R(.35,.70)),mul(side,Math.cos(ang)*R(.45,.95))),add(mul(normal,Math.sin(ang)*R(.40,.85)),[0,birch?-.28:.10,0])));
   const start=lerp(a.point,mainEnd,f),length=size*R(.27,.57),tip=add(start,mul(shootDir,length)),mid=add(lerp(start,tip,.52),[0,birch?-.045:.024,0]);
   branch(start,mid,.0025,a.phase);branch(mid,tip,.0015,a.phase);shootCount++;
   const count=lod===0?(birch?12:maple?9:10):7;
   const s1=unit(cross(Math.abs(shootDir[1])>.95?[1,0,0]:[0,1,0],shootDir)),s2=unit(cross(shootDir,s1));
   for(let k=0;k<count;k++){
    // Maple pairs; oak and birch alternate, with a small natural angular offset.
    const f=(maple?(Math.floor(k/2)+.65)/Math.ceil(count/2):(k+.7)/count)*.88+.075;
    const point=f<.52?lerp(start,mid,f/.52):lerp(mid,tip,(f-.52)/.48);
    const ang=k%2*Math.PI+(maple?Math.floor(k/2):k)*.24+R(-.45,.45)+a.angle*.21;
    const direction=unit(add(add(mul(shootDir,R(.16,.68)),mul(s1,Math.cos(ang)*R(.65,1.05))),add(mul(s2,Math.sin(ang)*R(.45,.9)),[0,birch?R(-.34,.11):R(-.16,.29),0])));
    const leafLen=R(...nLeaf)*(1-.19*f)*(lod===1?1.24:1),width=leafLen*(maple?R(.91,1.22):birch?R(.62,.84):R(.56,.76));
    const exposure=clamp(Math.hypot(point[0],point[2])/(graph.width*.43),0,1),tone=clamp(R(.67,1.28)*(a.shade??1)*(.83+.28*exposure),.53,1.30),phase=rand(),keep=rand(),localSeed=Math.floor(rand()*4294967296);
    if(keep>density)continue;
    blade(point,direction,leafLen,width,seeded(localSeed),tone,phase);
   }
  }
 }
 return {leafCount,shootCount};
}

function buildWoodlandBuffers(graph,lod=0,season='summer'){
 if(!Number.isInteger(lod)||lod<0||lod>3||!['spring','summer','autumn','winter'].includes(season))throw Error('Invalid LOD or season');
 const data=()=>({position:[],uv:[],color:[],flex:[],phase:[],index:[]}),wood=data(),leaf=data(),cut=data(),H=graph.height,stump=graph.family==='stump';
 const decayed=stump&&/hollow|rotten/.test(graph.name),broken=/jagged|rotten|broken-top|lightning|snag/.test(graph.name);
 // LOD1 still renders real leaves. Retain every selected spray's support
 // chain, including the exact polyline on which the spray was authored.
 const support=new Set(),woodNodeIds=[];
 if(lod===1)for(let i=0;i<graph.anchors.length;i+=3){let n=graph.nodes[graph.anchors[i].branch];while(n&&!support.has(n.id)){support.add(n.id);n=n.parent===null?null:graph.nodes[n.parent];}}
 const rng=seeded(graph.seed^0x2f64abc1),R=(a,b)=>mix(a,b,rng());
 function vert(b,pt,uv,col,flex=0,phase=0){let i=b.position.length/3;b.position.push(...pt);b.uv.push(...uv);b.color.push(...col);b.flex.push(flex);b.phase.push(phase);return i;}
 function tube(n){
  const required=support.has(n.id);
  if(!required&&n.order>[4,3,2,1][lod])return;
  if(!required&&(lod===1&&n.order===3&&n.id%3===0||lod===2&&n.order===2&&n.id%2===0||lod===3&&n.order===1&&n.id%3!==1))return;
  if(n.kind==='root'&&lod>=2&&n.id%2!==1)return;
  const sides=n.kind==='trunk'?[24,14,9,6][lod]:n.kind==='root'?[10,7,5,3][lod]:n.order===1?[12,8,5,4][lod]:n.order===2?[7,5,4,3][lod]:n.order===3?[5,3,3,3][lod]:3;
  woodNodeIds.push(n.id);
  const stride=required?1:n.kind==='trunk'?[1,2,4,7][lod]:[1,2,3,4][lod];
  const pts=n.points.filter((_,i)=>i%stride===0||i===n.points.length-1);const start=wood.position.length/3;let dist=0,frame;const rings=[];
  for(let j=0;j<pts.length;j++){
   const pt=pts[j],t=n.points.indexOf(pt)/(n.points.length-1),tan=unit(sub(pts[Math.min(j+1,pts.length-1)],pts[Math.max(0,j-1)]));if(j)dist+=Math.hypot(...sub(pt,pts[j-1]));const ref=Math.abs(tan[1])>.90?[1,0,0]:[0,1,0];
   frame=frame?unit(sub(frame,mul(tan,dot(frame,tan)))):unit(cross(ref,tan));if(Math.hypot(...frame)<.5)frame=unit(cross(ref,tan));const side=unit(cross(tan,frame));
   const original=n.kind==='trunk'?graph.sourceTrunk:null,profileT=original?clamp(pt[1]/original.height,0,1):t;
   const rootFlare=n.kind==='trunk'?1+.32*Math.exp(-profileT*20):1;
   const base=mix(original?.r1??n.r1,original?.r0??n.r0,Math.pow(1-profileT,n.kind==='trunk'?.82:1.04))*rootFlare;
   const ring=[];
   for(let k=0;k<=sides;k++){
    const a=6.2831853*(k%sides)/sides,grain=.075*Math.sin(a*5+n.phase*9)+.04*Math.sin(a*9+j*.65)+.022*Math.cos(a*13+j*.35),rad=base*(1+grain+(n.kind==='trunk'?.10*Math.exp(-t*15)*Math.sin(a*7):0));
    const v=add(pt,add(mul(frame,Math.cos(a)*rad),mul(side,Math.sin(a)*rad)));
    if(j===pts.length-1&&(n.kind==='broken'||(n.kind==='trunk'&&broken)))v[1]-=Math.abs(Math.sin(a*4+n.phase*6))*Math.min(n.r0*.50,H*.08);
    v[1]=clamp(v[1],0,H);ring.push(v);
    const light=.79+.16*Math.sin(a*3+n.phase*6)+.06*t, moss=(stump||n.kind==='root')?.16*(1-t)*(.5+.5*Math.sin(a*2+n.phase*8)):0;
    vert(wood,v,[k/sides*Math.max(.6,n.r0*6),dist*.85],[light*(1-moss*.3),light*(1+moss*.1),light*(1-moss*.65)],0,n.phase);
   }rings.push(ring);
  }
  for(let j=0;j<pts.length-1;j++)for(let k=0;k<sides;k++){const a=start+j*(sides+1)+k,b=a+1,c=a+sides+1,d=c+1;wood.index.push(a,b,c,b,d,c);}
  const outer=rings.at(-1),center=pts.at(-1),ring=start+(pts.length-1)*(sides+1);
  if(n.kind==='trunk'&&(stump||broken||graph.family==='dead'&&graph.name==='hollow')||n.kind==='broken'){
   const hollow=decayed||graph.family==='dead'&&graph.name==='hollow';const outerI=[],innerI=[],inner=[];
   for(let k=0;k<=sides;k++){const a=6.2831853*k/sides,v=outer[k],uv=[.5+.49*Math.cos(a),.5+.49*Math.sin(a)];outerI.push(vert(cut,v,uv,[.82,.82,.82]));if(hollow){const q=lerp(center,v,.58+.05*Math.sin(a*5));inner.push(q);innerI.push(vert(cut,q,[.5+.28*Math.cos(a),.5+.28*Math.sin(a)],[.55,.51,.43]));}}
   if(hollow){const bottom=[];for(let k=0;k<=sides;k++){let v=inner[k].slice();v[1]=Math.max(.04,v[1]-Math.min(H*.7,n.r0*.95));bottom.push(vert(cut,v,[.5,.5],[.18,.15,.11]));}const c=vert(cut,[center[0],Math.max(.04,center[1]-Math.min(H*.7,n.r0*.95)),center[2]],[.5,.5],[.10,.08,.06]);for(let k=0;k<sides;k++){cut.index.push(outerI[k],outerI[k+1],innerI[k],outerI[k+1],innerI[k+1],innerI[k],innerI[k],innerI[k+1],bottom[k],innerI[k+1],bottom[k+1],bottom[k],c,bottom[k],bottom[k+1]);}}
   else{const c=vert(cut,center,[.5,.5],[1,1,1]);for(let k=0;k<sides;k++)cut.index.push(c,outerI[k],outerI[k+1]);}
  }else{const tip=vert(wood,center,[.5,dist*.85],[.76,.76,.76],0,n.phase);for(let k=0;k<sides;k++)wood.index.push(ring+k,ring+k+1,tip);}
 }
 for(const n of graph.nodes)tube(n);
 let foliageStats={leafCount:0,shootCount:0};
 if(lod<=1)foliageStats=buildBotanicalSprays(graph,lod,season,wood,leaf,vert);
 else if(season!=='winter'){
  const density=season==='spring'?.67:season==='autumn'?.83:1,stride=[1,2,4,10][lod],count=[3,3,2,2][lod],birch=graph.leafSpecies==='birch';
  for(let i=0;i<graph.anchors.length;i+=stride){const a=graph.anchors[i];if(a.phase>density)continue;
   for(let j=0;j<count;j++){
    const yaw=a.angle+j*2.399963+R(-.55,.55),tilt=R(.12,1.12),u=[Math.cos(yaw),0,Math.sin(yaw)],v=[-Math.sin(yaw)*Math.sin(tilt),Math.cos(tilt),Math.cos(yaw)*Math.sin(tilt)];
    const direction=a.direction??[0,1,0],s=a.size*[1,1.45,2.1,2.9][lod]*(season==='spring'?.86:1),w=s*(birch?.80:1.1),h=s*(birch?1.22:1.03);
    const c=add(a.point,add(mul(direction,s*R(-.1,.24)),[R(-.24,.24)*s,R(-.25,.25)*s,R(-.24,.24)*s]));c[1]=clamp(c[1],h*.50,H-h*.52);
    const atlas=(i+j*3)%4,ax=atlas%2,ay=Math.floor(atlas/2),pad=.006,loX=ax*.5+pad,loY=ay*.5+pad,hiX=(ax+1)*.5-pad,hiY=(ay+1)*.5-pad;
    const tint=clamp((a.shade??.9)*(.83+.15*a.phase),.57,1.1),k=leaf.position.length/3;
    // Two joined halves give each cluster a shallow crease instead of a perfectly flat billboard.
    if(lod===0){const normal=unit(cross(u,v));for(let xx=0;xx<3;xx++){const x=xx-1;for(const y of [-1,1]){const pt=add(c,add(add(mul(u,x*w*.5),mul(v,y*h*.5)),mul(normal,xx===1?s*.10:0)));pt[1]=clamp(pt[1],0,H);vert(leaf,pt,[mix(loX,hiX,xx*.5),y===-1?loY:hiY],[tint,tint,tint],.8,a.phase);}}leaf.index.push(k,k+2,k+1,k+2,k+3,k+1,k+2,k+4,k+3,k+4,k+5,k+3);}
    else {for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const pt=add(c,add(mul(u,x*w*.5),mul(v,y*h*.5)));pt[1]=clamp(pt[1],0,H);vert(leaf,pt,[x===-1?loX:hiX,y===-1?loY:hiY],[tint,tint,tint],.8,a.phase);}leaf.index.push(k,k+1,k+2,k,k+2,k+3);}
   }
  }
 }
 return {wood,leaf,cut,woodNodeIds,...foliageStats,triangles:(wood.index.length+leaf.index.length+cut.index.length)/3};
}
// Fully authored leaf atlases: real leaf silhouettes, shaded veins, layered woody shoots.
function leafAtlas(T,family,season){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d',{alpha:true});
 const S=512,p=profiles[family]??profiles.oak,r=seeded(98017+family.charCodeAt(0)*119+season.length*917),R=(a,b)=>mix(a,b,r());
 const color=(c,t)=>'rgb('+c.map(x=>Math.round(clamp(x*t,0,255))).join(',')+')';
 const autumn=season==='autumn',base=autumn?p.fall:season==='spring'?p.leaf.map(x=>Math.min(255,x*1.23)):p.leaf;
 function leaf(x,y,len,w,angle,tone){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(len,w);ctx.beginPath();
  // Longitudinal coordinate from petiole (0) to leaf tip (1), transverse in [-1,1].
  if(family==='maple'){
   const outline=[[0,0],[.15,-.48],[.12,-.82],[.28,-.59],[.34,-1],[.44,-.55],[.60,-.74],[.62,-.33],[.84,-.44],[.77,-.15],[1,0],[.77,.15],[.84,.44],[.62,.33],[.60,.74],[.44,.55],[.34,1],[.28,.59],[.12,.82],[.15,.48]];for(let i=0;i<outline.length;i++){const q=outline[i];i?ctx.lineTo(...q):ctx.moveTo(...q);}
  }else{
   const N=family==='oak'?38:45;ctx.moveTo(0,0);
   for(let i=1;i<=N;i++){const t=i/N,env=Math.pow(Math.sin(Math.PI*t),family==='birch'?.66:.75)*(family==='birch'?1.12-.40*t:1),lobe=family==='oak'?.80+.20*Math.cos(t*Math.PI*9):.91+.09*Math.cos(t*Math.PI*40);ctx.lineTo(t,-env*lobe);}
   for(let i=N-1;i>=0;i--){const t=i/N,env=Math.pow(Math.sin(Math.PI*t),family==='birch'?.66:.75)*(family==='birch'?1.12-.40*t:1),lobe=family==='oak'?.80+.20*Math.cos(t*Math.PI*9+.2):.91+.09*Math.cos(t*Math.PI*40+.25);ctx.lineTo(t,env*lobe);}
  }
  ctx.closePath();const local=autumn&&r()<.30?[161+R(-15,28),133+R(-15,20),39+R(-8,12)]:base;
  const gradient=ctx.createLinearGradient(0,-1,.35,1);gradient.addColorStop(0,color(local,tone*1.30));gradient.addColorStop(.43,color(local,tone*1.06));gradient.addColorStop(.52,color(local,tone*.86));gradient.addColorStop(1,color(local,tone*.74));ctx.fillStyle=gradient;ctx.fill();
  ctx.save();ctx.clip();ctx.strokeStyle=color(local,tone*1.60);ctx.globalAlpha=.46;ctx.lineWidth=.028;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.5,.035,.98,0);ctx.stroke();ctx.lineWidth=.018;
  for(let i=1;i<7;i++){const t=i/8;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(t,0);ctx.quadraticCurveTo(t+.10,s*.29,t+.18,s*Math.sin(t*Math.PI)*.88);ctx.stroke();}}
  ctx.restore();ctx.restore();
 }
 for(let tile=0;tile<4;tile++){
  const ox=(tile%2)*S,oy=Math.floor(tile/2)*S;ctx.save();ctx.translate(ox,oy);ctx.beginPath();ctx.rect(8,8,S-16,S-16);ctx.clip();
  const shoots=family==='birch'?10:9,items=[],branches=[];
  // Start near the centre with an irregular radial structure, creating gaps at the cluster edge.
  for(let i=0;i<shoots;i++){
   const a=i*2.399963+tile*.7+R(-.3,.3),reach=R(128,205),x=256+R(-22,22),y=256+R(-22,22),ex=x+Math.cos(a)*reach,ey=y+Math.sin(a)*reach,px=x+Math.cos(a+.22)*reach*.42,py=y+Math.sin(a+.22)*reach*.42;
   branches.push([x,y,px,py,ex,ey,1.3]);
   for(let j=0;j<6;j++){
    const t=.26+.68*(j+.5)/6,bx=mix(x,ex,t),by=mix(y,ey,t),sa=a+(j%2?1:-1)*R(.75,1.35),length=R(31,60),lx=bx+Math.cos(sa)*length*.24,ly=by+Math.sin(sa)*length*.24,sz=R(23,41)*(family==='birch'?.82:family==='maple'?1.02:1);
    branches.push([bx,by,lx,ly,lx+Math.cos(sa)*sz*.15,ly+Math.sin(sa)*sz*.15,.65]);
    items.push({x:lx,y:ly,len:sz,w:sz*(family==='maple'?.54:family==='birch'?.31:.33)*R(.80,1.13),a:sa+R(-.25,.25),tone:R(.70,1.38)});
    if(r()>.22){const sb=sa+R(-.65,.65),l=R(18,32);items.push({x:bx+Math.cos(sb)*15,y:by+Math.sin(sb)*15,len:l,w:l*(family==='maple'?.51:.32),a:sb,tone:R(.66,1.24)});}
   }
   items.push({x:ex,y:ey,len:R(18,31),w:R(7,14),a:a+R(-.3,.3),tone:R(.86,1.32)});
  }
  ctx.lineCap='round';for(const [x,y,px,py,ex,ey,w] of branches){ctx.strokeStyle=w>1?'rgba(94,76,47,.96)':'rgba(111,106,55,.91)';ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(px,py,ex,ey);ctx.stroke();}
  items.sort((a,b)=>a.tone-b.tone);for(const a of items)leaf(a.x,a.y,a.len,a.w,a.a,a.tone);ctx.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
// Four distinct single-leaf specimens per species. Texture is an original botanical
// illustration, not a scan. Visible midrib, secondary veins, fine reticulation and
// subtle mottling are procedural, with real lobed/serrated silhouettes.
function individualLeafAtlas(T,family,season){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d',{alpha:true}),S=512,rand=seeded(20893+family.charCodeAt(0)*531+season.length*997),R=(a,b)=>mix(a,b,rand());
 const oak=family==='oak',maple=family==='maple',birch=family==='birch',autumn=season==='autumn';
 const summer=oak?[80,105,41]:maple?[77,113,44]:[96,125,48],fall=oak?[155,106,49]:maple?[186,91,31]:[190,164,42];
 const color=(a,k=1)=>'rgb('+a.map(v=>Math.round(clamp(v*k,0,255))).join(',')+')';
 for(let tile=0;tile<4;tile++){
  const ox=(tile%2)*S,oy=(1-Math.floor(tile/2))*S;ctx.save();ctx.translate(ox,oy);ctx.beginPath();ctx.rect(5,5,502,502);ctx.clip();
  const base=autumn?fall.map((v,k)=>v+R(-14,14)):summer.map(v=>v*(season==='spring'?1.15:1)+R(-9,9));
  const root=503,tip=25,petiole=oak?38:maple?59:46,bladeBase=root-petiole,bladeLen=bladeBase-tip;
  const X=(x)=>256+x*223,Y=(t)=>bladeBase-t*bladeLen;
  ctx.lineCap='round';ctx.strokeStyle=color(autumn?[112,85,35]:[119,139,65]);ctx.lineWidth=oak?7:maple?6:4;ctx.beginPath();ctx.moveTo(256,root);ctx.quadraticCurveTo(250,root-petiole*.5,256,bladeBase-4);ctx.stroke();
  const outline=[];
  if(maple){
   // Five principal palmate lobes, including the shallow basal pair, with teeth.
   const p=[[0,0],[-.18,.025],[-.40,.07],[-.58,.04],[-.48,.18],[-.80,.27],[-.98,.48],[-.72,.47],[-.78,.58],[-.50,.47],[-.43,.68],[-.52,.82],[-.28,.74],[-.18,.88],[0,1],[.17,.87],[.27,.75],[.47,.83],[.38,.65],[.50,.48],[.74,.58],[.70,.46],[.97,.49],[.79,.28],[.49,.18],[.59,.045],[.39,.08],[.18,.025]];
   for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];outline.push([a[0]*(1+R(-.035,.035)),a[1]]);if(Math.hypot(a[0]-b[0],a[1]-b[1])>.16)outline.push([mix(a[0],b[0],.53)+R(-.035,.035),mix(a[1],b[1],.53)+R(-.018,.018)]);}
  }else{
   const N=oak?100:128,phase=R(-.55,.55),skew=R(-.055,.055);outline.push([0,0]);
   for(const sign of [-1,1]){for(let j=1;j<N;j++){const t=sign<0?j/N:1-j/N,env=Math.pow(Math.sin(Math.PI*t),oak?.69:.65)*(birch?1.28-.62*t:.94+.12*t),lobe=oak?.79+.21*Math.cos(t*Math.PI*10+phase+sign*.30+.36*Math.sin(t*15+tile)):.92+.08*Math.cos(t*Math.PI*44+sign*.5+.3*Math.sin(t*33));outline.push([sign*env*lobe*(1+.065*Math.sin(t*12+tile+sign*.4)+.015*Math.sin(t*63+tile))+skew*Math.sin(t*Math.PI),t]);}if(sign<0)outline.push([0,1]);}
  }
  ctx.beginPath();outline.forEach(([x,t],i)=>i?ctx.lineTo(X(x),Y(t)):ctx.moveTo(X(x),Y(t)));ctx.closePath();const shape=new Path2D();outline.forEach(([x,t],i)=>i?shape.lineTo(X(x),Y(t)):shape.moveTo(X(x),Y(t)));shape.closePath();
  const gradient=ctx.createLinearGradient(46,340,470,112);gradient.addColorStop(0,color(base,.76));gradient.addColorStop(.43,color(base,1.04));gradient.addColorStop(.53,color(base,.94));gradient.addColorStop(1,color(base,1.18));ctx.fillStyle=gradient;ctx.fill(shape);ctx.save();ctx.clip(shape);
  // Low-frequency pigment variation and fine irregular leaf-cell grain.
  for(let i=0;i<1200;i++){const x=R(22,490),y=R(20,450),rr=R(2,23),g=ctx.createRadialGradient(x,y,0,x,y,rr),c=rand()<.48?'44,72,22':'192,204,93';g.addColorStop(0,'rgba('+c+','+R(.025,.12)+')');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(x-rr,y-rr,rr*2,rr*2);}
  for(let i=0;i<10500;i++){const x=R(20,490),y=R(22,450),a=R(.025,.11);ctx.fillStyle=rand()<.52?'rgba(21,48,13,'+a+')':'rgba(209,217,130,'+a+')';ctx.fillRect(x,y,R(.6,2.1),R(.7,2.4));}
  // Branching vein architecture: maple radiates from the petiole; oak/birch pinnate.
  ctx.lineCap='round';const veinColor=autumn?[218,182,84]:[165,187,100];
  function vein(x0,t0,x1,t1,w,alpha){ctx.globalAlpha=alpha;ctx.lineWidth=w;ctx.strokeStyle=color(veinColor,.96);ctx.beginPath();ctx.moveTo(X(x0),Y(t0));ctx.quadraticCurveTo(X(mix(x0,x1,.44)),Y(mix(t0,t1,.67)),X(x1),Y(t1));ctx.stroke();ctx.globalAlpha=1;}
  vein(0,0,0,1,4.1,.68);
  if(maple){for(const [x,t] of [[-.88,.46],[-.43,.75],[0,1],[.43,.75],[.88,.46],[-.43,.13],[.43,.13]]){vein(0,0,x,t,2.7,.6);for(let j=1;j<5;j++){const f=j/5,bx=x*f,bt=t*f;vein(bx,bt,bx+(x>=0?1:-1)*(.19*(1-f)),bt+.12,1,.43);vein(bx,bt,bx-(x>=0?1:-1)*(.18*(1-f)),bt+.14,.8,.31);}}}
  else{const N=oak?6:9;for(let j=1;j<=N;j++){const t=.08+j*(.76/(N+1)),endT=Math.min(.96,t+(birch?.12:.15)),width=Math.pow(Math.sin(Math.PI*endT),.7)*(birch?1.18-.55*endT:.91);for(const sign of [-1,1]){const x=width*sign;vein(0,t,x,endT,1.9,.55);for(let k=1;k<=4;k++){const f=k/5;vein(x*f,mix(t,endT,f),x*f+sign*.08,mix(t,endT,f)+.095,.7,.28);}}}}
  // Fine reticulation and occasional naturally discolored areas, never a uniform neon fill.
  ctx.globalAlpha=.11;ctx.strokeStyle=color(veinColor);ctx.lineWidth=.8;for(let j=0;j<390;j++){const x=R(30,480),y=R(35,430);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+R(-6,6),y+R(-9,-3));ctx.lineTo(x+R(-12,12),y+R(-15,-8));ctx.stroke();}ctx.globalAlpha=1;
  if(tile===2||autumn){for(let i=0;i<(autumn?15:5);i++){const x=R(55,461),y=R(40,420),rad=R(2,7);ctx.fillStyle=autumn?'rgba(99,63,25,.28)':'rgba(98,86,30,.21)';ctx.beginPath();ctx.ellipse(x,y,rad,rad*R(.6,1.5),R(0,6.28),0,6.28);ctx.fill();}}
  ctx.restore();ctx.lineWidth=1.6;ctx.strokeStyle=color(base,.71);ctx.globalAlpha=.48;ctx.stroke(shape);ctx.globalAlpha=1;ctx.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}

function makeTexture(T,kind,family,season){
 if(kind==='individualLeaf')return individualLeafAtlas(T,family,season);
 if(kind==='leaf')return leafAtlas(T,family,season);
 const p=profiles[family]??profiles.oak,W=512,H=kind==='bark'?1024:512,bytes=new Uint8Array(W*H*4),birch=family==='birch';
 function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
 // Reuse each field's tiny hash lattice and separable interpolation weights.
 // The old sampler calculated the same four hash corners for every texel.
 function field(sx,sy){
  const stride=sx+1,lattice=new Float64Array(stride*(sy+1));
  for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++)lattice[y*stride+x]=hash(x,y);
  const xi=new Uint16Array(W),yi=new Uint32Array(H),xs=new Float64Array(W),ys=new Float64Array(H);
  for(let x=0;x<W;x++){const u=x/W*sx,a=Math.floor(u),f=u-a;xi[x]=a;xs[x]=f*f*(3-2*f);}
  for(let y=0;y<H;y++){const v=y/H*sy,b=Math.floor(v),f=v-b;yi[y]=b*stride;ys[y]=f*f*(3-2*f);}
  return (x,y)=>{const k=xi[x]+yi[y],U=xs[x];return mix(mix(lattice[k],lattice[k+1],U),mix(lattice[k+stride],lattice[k+stride+1],U),ys[y]);};
 }
 const bark=kind==='bark';
 const coarseField=bark&&field(19,8),fineField=bark&&field(115,65),warpField=bark&&!birch&&field(9,9);
 const slitField=bark&&birch&&field(15,29),slitMask=bark&&birch&&field(40,45),scarField=bark&&birch&&field(8,23);
 const creviceField=bark&&!birch&&field(28,17),crackField=bark&&!birch&&field(20,18),plateField=bark&&!birch&&(family==='maple'?field(27,39):field(16,9));
 const flakeField=bark&&!birch&&field(31,12),flakeMask=bark&&!birch&&field(35,20),lichCoarse=bark&&!birch&&field(14,17),lichFine=bark&&!birch&&field(53,66),mossField=bark&&!birch&&field(11,12);
 const ringField=!bark&&field(8,8),spokeField=!bark&&field(20,20),grainField=!bark&&field(170,25);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W,v=y/H,i=(y*W+x)*4;let red,green,blue;
  if(kind==='bark'){
   const coarse=coarseField(x,y),fine=fineField(x,y),micro=hash(x,y);
   if(birch){const slit=Math.pow(.5+.5*Math.sin(v*225+slitField(x,y)*2),24)*clamp((slitMask(x,y)-.44)*4,0,1),tear=Math.pow(.5+.5*Math.sin(v*70+Math.sin(u*32)*1.1),13)*clamp((coarse-.40)*2.1,0,1),scar=Math.pow(clamp((scarField(x,y)-.68)*3,0,1),1.3);let k=.83+.17*coarse+.12*fine+.07*(micro-.5)-.60*slit-.40*tear-.55*scar;red=222*k;green=219*k;blue=203*k;}
   else{
    const warped=u*32+(warpField(x,y)-.5)*1.75+Math.sin(v*24+u*18)*.23;
    const ridges=.5+.5*Math.sin(warped*6.283),crevice=Math.pow(ridges,16)*(.55+.45*creviceField(x,y)),fineCracks=Math.pow(.5+.5*Math.sin(u*185+crackField(x,y)*7),20)*.19,plate=plateField(x,y),gray=family==='dead'?.80:family==='stump'?.77:.88;
    const flake=Math.pow(.5+.5*Math.sin(v*80+flakeField(x,y)*9),16)*clamp((flakeMask(x,y)-.30)*1.5,0,1);const k=gray+.24*(coarse-.5)+.32*(plate-.5)+.17*(fine-.5)+.09*(micro-.5)-.40*crevice-fineCracks-.19*flake;
    const lich=clamp((lichCoarse(x,y)*.66+lichFine(x,y)*.34-.67)*4,0,.6),moss=clamp((mossField(x,y)-.58)*1.5,0,.35)*(family==='stump'?1:.40);
    red=mix(mix(p.bark[0]*k,132,lich),68,moss);green=mix(mix(p.bark[1]*k,139,lich),88,moss);blue=mix(mix(p.bark[2]*k,113,lich),42,moss);
   }
  }else{
   const dx=u-.49,dz=v-.50,rr=Math.hypot(dx,dz),a=Math.atan2(dz,dx),w=rr*(1+.045*Math.sin(a*3)+.025*Math.cos(a*7))+ringField(x,y)*.008;
   const rings=.88+.09*Math.sin(w*180)+.045*Math.sin(w*376)-.19*Math.pow(.5+.5*Math.sin(w*180+.8),8),spoke=Math.pow(.5+.5*Math.cos(a*13+rr*4+spokeField(x,y)),70),crack=rr>.10&&spoke>.76?.46:1;
   const grain=.93+.12*grainField(x,y)+.08*(hash(x,y)-.5),heart=rr<.32?1.0:1.12,edge=rr>.455?.60:1;
   red=180*rings*grain*crack*heart*edge;green=142*rings*grain*crack*heart*edge;blue=99*rings*grain*crack*heart*edge;
  }
  bytes[i]=Math.round(clamp(red,0,255));bytes[i+1]=Math.round(clamp(green,0,255));bytes[i+2]=Math.round(clamp(blue,0,255));bytes[i+3]=255;
 }
 const tex=new T.DataTexture(bytes,W,H,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=kind==='bark'?T.RepeatWrapping:T.ClampToEdgeWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function leaseTexture(T,kind,family,season){let pool=texturePools.get(T);if(!pool){pool=new Map();texturePools.set(T,pool);}const key=kind==="cut"?kind:[kind,family,season].join(":");let e=pool.get(key);if(!e){e={refs:0,tex:makeTexture(T,kind,family,season)};pool.set(key,e);}e.refs++;let done=false;return {texture:e.tex,release(){if(done)return;done=true;if(--e.refs===0){e.tex.dispose();pool.delete(key);}}};}
// Lease immutable canonical geometry while live. Keep per-tree wind and
// interaction materials independent; caller-supplied graphs/dimensions cannot
// collide with a canonical recipe merely because they reuse an ID.
const woodlandGeometryPools=new WeakMap();
function leaseWoodlandGeometry(T,{id,seed,dimensions,lod,season,structure}){
 const canonical=structure==null&&dimensions==null,key=canonical?JSON.stringify([id,seed??variants.find(v=>v.id===id)?.seed,lod,season]):null;
 let pool=woodlandGeometryPools.get(T);if(!pool){pool=new Map();woodlandGeometryPools.set(T,pool);}
 let e=key===null?null:pool.get(key);
 if(!e){
  const graph=structure??createWoodlandStructure(id,{seed,dimensions}),buffers=buildWoodlandBuffers(graph,lod,season),parts={};
  try{for(const kind of ['wood','leaf','cut']){const b=buffers[kind];if(!b.index.length)continue;const g=new T.BufferGeometry();parts[kind]=g;
   for(const [name,a,size] of [["position",b.position,3],["uv",b.uv,2],["color",b.color,3],["aFlex",b.flex,1],["aPhase",b.phase,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,size));
   g.setIndex(b.index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const pad=graph.flex*1.2;g.boundingSphere.radius+=pad;g.boundingBox.expandByScalar(pad);
  }}catch(error){for(const g of Object.values(parts))g.dispose();throw error;}
  e={graph,parts,stats:{triangles:buffers.triangles,leafCount:buffers.leafCount,shootCount:buffers.shootCount},refs:0};if(key!==null)pool.set(key,e);
 }
 e.refs++;let released=false;
 return {graph:e.graph,parts:e.parts,stats:e.stats,
  placementBounds(matrix){
   // Lazy exact vertex union across the four authored seasons. Called by
   // the terrain owner at its existing LOD3; never regenerate per frame.
   // One accepted placement/collider must not depend on foliage season.
   if(!e.placementPoints){
    const points=Object.values(e.parts).map(g=>g.attributes.position.array);
    for(const s of ['spring','summer','autumn','winter'])if(s!==season){const b=buildWoodlandBuffers(e.graph,lod,s);for(const k of ['wood','leaf','cut'])if(b[k].position.length)points.push(new Float32Array(b[k].position));}
    e.placementPoints=points;
   }
   const bounds=new T.Box3(),v=new T.Vector3();
   for(const points of e.placementPoints)for(let i=0;i<points.length;i+=3)bounds.expandByPoint(v.fromArray(points,i).applyMatrix4(matrix));
   return bounds;
  },release(){if(released)return;released=true;if(--e.refs===0){if(key!==null)pool.delete(key);for(const g of Object.values(e.parts))g.dispose();}}};
}
function createBlueprintWoodlandTree(T,{id="T1-01",seed,dimensions,lod=0,season="summer",structure}={}){
 const geometry=leaseWoodlandGeometry(T,{id,seed,dimensions,lod,season,structure}),graph=geometry.graph,group=new T.Group();group.name="PZ_WOODLAND_BLUEPRINT_"+graph.id;
 const resources=[],leases=[];
 const uniforms={uPzTime:{value:0},uPzWind:{value:new T.Vector3(1,0,0)},uPzStrength:{value:.65},uPzHeight:{value:graph.height},uPzFlex:{value:graph.flex},uPzPhase:{value:graph.phase}};
 const glsl="uniform float uPzTime,uPzStrength,uPzHeight,uPzFlex,uPzPhase; uniform vec3 uPzWind; attribute float aFlex,aPhase; vec3 pzWoodMove(vec3 p){float t=clamp(p.y/uPzHeight,0.,1.);vec3 wind=uPzWind;float phase=uPzPhase;\n#ifdef USE_INSTANCING\nwind=vec3(dot(normalize(instanceMatrix[0].xyz),uPzWind),0.,dot(normalize(instanceMatrix[2].xyz),uPzWind));phase+=dot(instanceMatrix[3].xz,vec2(.17,.23));\n#endif\nfloat w=sin(uPzTime*1.6+p.y*.37+phase)*.28+.5;vec3 side=vec3(-wind.z,0.,wind.x);return p+uPzFlex*uPzStrength*(wind*w*t*t*.32+side*aFlex*t*sin(uPzTime*6.+aPhase*6.283+phase)*.035);}";
 function deform(m){m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\n"+glsl).replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed=pzWoodMove(transformed);");};m.customProgramCacheKey=()=>"PZBlueprintWoodlandR03_"+m.type;return m;}
 function build(g,kind,name){
  if(!g)return;
  const foliage=kind==="leaf",lease=leaseTexture(T,foliage&&lod<=1?"individualLeaf":kind,foliage?graph.leafSpecies:graph.barkSpecies,foliage?season:"summer");leases.push(lease);
  const opts={map:lease.texture,vertexColors:true,roughness:foliage?.66:.96,side:(foliage||kind==='cut')?T.DoubleSide:T.FrontSide,alphaTest:foliage?.38:0};if(kind==="bark"){opts.bumpMap=lease.texture;opts.bumpScale=graph.family==='birch'?.025:.135;}
  if(foliage){opts.emissive=0x243419;opts.emissiveIntensity=.065;}const m=deform(new T.MeshStandardMaterial(opts)),d=deform(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:foliage?lease.texture:null,alphaTest:opts.alphaTest,side:opts.side}));resources.push(m,d);
  const mesh=new T.Mesh(g,m);mesh.name=name;mesh.castShadow=lod<=1;mesh.receiveShadow=true;mesh.customDepthMaterial=d;group.add(mesh);
 }
 try{build(geometry.parts.wood,"bark","VIS_Trunk_Branches");build(geometry.parts.leaf,"leaf","VIS_Leaf_Crown");build(geometry.parts.cut,"cut","VIS_Cut_Surface");}
 catch(error){group.clear();for(const x of resources)x.dispose();for(const l of leases)l.release();geometry.release();throw error;}
 let disposed=false;const height=graph.family==="stump"?graph.height:graph.height*.76;
 return {group,structure:graph,placementBounds:geometry.placementBounds,stats:{height:graph.height,...geometry.stats,drawCalls:group.children.length,lod,season},collider:{type:"cylinder",radius:graph.diameter*.5,height,center:[0,height*.5,0]},setWind(strength,angle=0){uniforms.uPzStrength.value=clamp(Number(strength)||0,0,2);uniforms.uPzWind.value.set(Math.cos(angle),0,Math.sin(angle));},update(dt){if(!disposed)uniforms.uPzTime.value+=clamp(Number(dt)||0,0,.1);},setTime(t){if(Number.isFinite(t))uniforms.uPzTime.value=t;},dispose(){if(disposed)return;disposed=true;group.removeFromParent();group.clear();for(const x of resources)x.dispose();for(const l of leases)l.release();geometry.release();}};
}
function selectWoodlandLOD(distance,previous=0,quality="medium"){
 if(!Number.isFinite(distance)||distance<0||!Number.isInteger(previous)||previous<0||previous>3)throw Error("Invalid LOD input");
 const factor=quality==="low"?.75:quality==="high"||quality==="ultra"?1.25:1,limits=[13,30,58].map(n=>n*factor);let n=previous;
 while(n<3&&distance>limits[n]+2)n++;while(n>0&&distance<limits[n-1]-2)n--;return n;
}
function deriveWoodlandStump(graph,cutHeight=.5){
 if(graph.family==="stump"||!Number.isFinite(cutHeight)||cutHeight<=0||cutHeight>=graph.height)throw Error("Invalid cut height");
 const src=graph.nodes[0],t=cutHeight/graph.height,end=sample(src.points,t),points=src.points.filter(p=>p[1]<cutHeight).map(p=>p.slice());end[1]=cutHeight;points.push(end);
 const r1=mix(src.r1,src.r0,Math.pow(1-t,.82));
 const nodes=[{...src,points,r1},...graph.nodes.filter(n=>n.kind==="root").map((n,i)=>({...n,id:i+1,points:n.points.map(p=>[p[0],Math.min(p[1],cutHeight),p[2]])}))];
 const width=2*Math.max(graph.diameter*.5,...nodes.flatMap(n=>n.points.map(p=>Math.hypot(p[0],p[2]))));
 return freeze({...graph,id:graph.id+"-stump",family:"stump",height:cutHeight,width,flex:0,sourceTrunk:{height:graph.height,r0:src.r0,r1:src.r1},nodes,anchors:[]});
}
function sampleWoodlandPlacements({bounds=[0,0,100,100],count=80,seed=840125,sampleGround=()=>0,classify=()=>"woodland",blocked=()=>false,minDistance=3,existing=[]}={}){
 if(bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]<=bounds[0]||bounds[3]<=bounds[1]||!Number.isInteger(count)||count<0||count>1000||!Number.isFinite(minDistance)||minDistance<=0)throw Error("Invalid placement parameters");
 const r=seeded(seed),out=[],sites={garden:["oak","maple","young"],roadside:["maple","birch","young"],park:["oak","maple","birch"],woodland:["oak","maple","birch","young","dead","stump"],edge:["young","birch","oak"],abandoned:["young","dead","stump"]};
 const grid=new Map(),cell=minDistance,coord=(x,z)=>[Math.floor(x/cell),Math.floor(z/cell)],key=(x,z)=>x+","+z;
 function insert(p){const c=coord(p.x,p.z),k=key(...c);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}
 for(const p of existing)if(Number.isFinite(p.x)&&Number.isFinite(p.z))insert(p);
 for(let i=0;i<count*120&&out.length<count;i++){
  const x=mix(bounds[0],bounds[2],r()),z=mix(bounds[1],bounds[3],r()),site=classify(x,z),families=Object.hasOwn(sites,site)?sites[site]:null;if(!families||blocked(x,z,site))continue;
  const c=coord(x,z);let clear=true;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if((grid.get(key(c[0]+dx,c[1]+dz))??[]).some(p=>Math.hypot(x-p.x,z-p.z)<minDistance))clear=false;
  if(!clear)continue;const y=sampleGround(x,z);if(!Number.isFinite(y))continue;
  const family=families[Math.floor(r()*families.length)],choices=variants.filter(v=>v.family===family),v=choices[Math.floor(r()*choices.length)];
  const p={id:"woodland-preview-"+out.length,variantId:v.id,seed:v.seed,x,y,z,yaw:r()*Math.PI*2,scale:mix(.9,1.1,r()),site};out.push(p);insert(p);
 }
 return out;
}
function createWoodlandStaticBatch(T,{placements,season="summer",chunkSize=16,quality="medium",shadowDistance=30}={}){
 if(!Array.isArray(placements)||!Number.isFinite(chunkSize)||chunkSize<=0)throw Error("Invalid batch input");
 const group=new T.Group(),chunks=new Map(),prototypes=new Map(),active=new Set(),ids=new Set();group.name="PZ_WOODLAND_BLUEPRINT_STATIC_BATCH";
 const dummy=new T.Object3D();let time=0,wind=.65,angle=0,disposed=false,lastStats={trees:0,batches:0,triangles:0};
 for(const p of placements){
  if(typeof p.id!=="string"||ids.has(p.id)||!variants.some(v=>v.id===p.variantId)||![p.x,p.y,p.z,p.yaw??0,p.scale??1].every(Number.isFinite)||(p.scale??1)<=0)throw Error("Invalid woodland placement");
  ids.add(p.id);const i=Math.floor(p.x/chunkSize),j=Math.floor(p.z/chunkSize),key=i+","+j;
  if(!chunks.has(key))chunks.set(key,{x:(i+.5)*chunkSize,z:(j+.5)*chunkSize,placements:[],lods:new Map(),current:3});chunks.get(key).placements.push({...p});
 }
 function prototype(p,lod){const key=[p.variantId,p.seed??"",lod,season].join(":");let a=prototypes.get(key);if(!a){a=createBlueprintWoodlandTree(T,{id:p.variantId,seed:p.seed,lod,season});prototypes.set(key,a);}return a;}
 function batch(c,lod){
  if(c.lods.has(lod))return c.lods.get(lod);
  const bucket=new Map(),meshes=[];let triangles=0;
  for(const p of c.placements){const a=prototype(p,lod);if(!bucket.has(a))bucket.set(a,[]);bucket.get(a).push(p);}
  for(const [a,ps] of bucket){
   triangles+=a.stats.triangles*ps.length;
   for(const template of a.group.children){
    const m=new T.InstancedMesh(template.geometry,template.material,ps.length);m.name=template.name+"_BATCH";m.receiveShadow=true;m.customDepthMaterial=template.customDepthMaterial;m.castShadow=lod<=1;
    for(let i=0;i<ps.length;i++){const p=ps[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw??0,0);dummy.scale.setScalar(p.scale??1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
    m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();m.visible=false;group.add(m);meshes.push(m);
   }
  }
  const result={meshes,triangles,protos:[...bucket.keys()]};c.lods.set(lod,result);return result;
 }
 function update(camera,dt=0,nextQuality=quality){
  if(disposed)return lastStats;time+=clamp(Number(dt)||0,0,.1);active.clear();let trees=0,batches=0,triangles=0;
  for(const c of chunks.values()){
   const d=Math.hypot(camera.x-c.x,camera.z-c.z),visible=d<=115,lod=Math.max(2,selectWoodlandLOD(d,c.current,nextQuality));
   if(c.current!==lod||!visible){const previous=c.lods.get(c.current);if(previous)for(const m of previous.meshes)m.visible=false;}c.current=lod;if(!visible)continue;
   const a=batch(c,lod);for(const m of a.meshes){m.visible=true;m.castShadow=lod<=1&&d<=shadowDistance;}for(const p of a.protos)active.add(p);trees+=c.placements.length;batches+=a.meshes.length;triangles+=a.triangles;
  }
  for(const p of active){p.setWind(wind,angle);p.setTime(time);}
  return lastStats={trees,batches,triangles,prototypeCount:prototypes.size,chunks:chunks.size};
 }
 return {group,update,setWind(strength,dir=0){wind=clamp(Number(strength)||0,0,2);angle=Number.isFinite(dir)?dir:0;},getStats:()=>({...lastStats}),dispose(){if(disposed)return;disposed=true;for(const c of chunks.values())for(const a of c.lods.values())for(const m of a.meshes){m.removeFromParent();m.dispose();}for(const p of prototypes.values())p.dispose();group.removeFromParent();group.clear();chunks.clear();prototypes.clear();active.clear();}};
}



export {variants,createWoodlandStructure,buildWoodlandBuffers,createBlueprintWoodlandTree,selectWoodlandLOD,deriveWoodlandStump,sampleWoodlandPlacements,createWoodlandStaticBatch};
export const models=variants;
