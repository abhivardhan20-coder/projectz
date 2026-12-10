/**
 * L66 | Native, deterministic Project Z surface library.
 * Pass the host's Three.js namespace. No renderer, DOM, network, or global shared state.
 * Geometry UVs should repeat once per material's declared tileMetres dimension.
 */
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const fract=n=>n-Math.floor(n);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mod=(n,m)=>((n%m)+m)%m;
const mix=(a,b,t)=>a+(b-a)*t;
const byte=x=>Math.round(clamp(x,0,255));
function hash(x,y,s){
 let n=(Math.imul(x+32768,374761393)^Math.imul(y+32768,668265263)^Math.imul(s,1274126177))>>>0;
 n=Math.imul(n^(n>>>13),2246822519)>>>0;
 return ((n^(n>>>16))>>>0)/4294967296;
}
function noise(u,v,nx,ny,seed){
 const X=u*nx,Y=v*ny,x=Math.floor(X),y=Math.floor(Y),fx=smooth(0,1,X-x),fy=smooth(0,1,Y-y);
 const h=(i,j)=>hash(mod(i,nx),mod(j,ny),seed);
 return mix(mix(h(x,y),h(x+1,y),fx),mix(h(x,y+1),h(x+1,y+1),fx),fy);
}
function cells(u,v,n,seed){
 const X=u*n,Y=v*n,x=Math.floor(X),y=Math.floor(Y);
 let nearest=3,second=3,color=0;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const xx=x+i,yy=y+j,ix=mod(xx,n),iy=mod(yy,n);
  const dx=xx+.2+.6*hash(ix,iy,seed)-X,dy=yy+.2+.6*hash(ix,iy,seed+5)-Y;
  const d=dx*dx+dy*dy;
  if(d<nearest){second=nearest;nearest=d;color=hash(ix,iy,seed+9);}else if(d<second)second=d;
 }
 return [Math.sqrt(nearest),Math.sqrt(second)-Math.sqrt(nearest),color];
}

const table={
 asphalt:[[68,69,68],.88,0,[1.2,1.2],.45,'aggregate',.85],
 concrete:[[151,148,139],.79,0,[.9,.9],.35,'concrete',.68],
 brick:[[141,79,62],.78,0,[.75,.42],.88,'brick',.66],
 plaster:[[205,198,180],.79,0,[.65,.65],.24,'plaster',.36],
 drywall:[[218,213,198],.81,0,[.85,.85],.16,'paper',.30],
 ceramic:[[183,181,164],.32,0,[.5,.5],.62,'tile',.22],
 hardwood:[[151,113,75],.49,0,[1.35,.45],.29,'wood',.47],
 plywood:[[167,137,96],.76,0,[.90,.60],.22,'plywood',.52],
 galvanized_steel:[[147,153,153],.43,.91,[.48,.48],.16,'galvanized',.28],
 painted_steel:[[78,101,85],.45,.25,[.55,.55],.23,'paint',.26],
 rusted_metal:[[118,71,45],.87,.18,[.42,.42],.46,'rust',.48],
 rubber:[[47,47,45],.87,0,[.32,.32],.28,'rubber',.27],
 clear_glass:[[209,225,225],.09,0,[1,1],0,'clear',0,.23],
 frosted_glass:[[203,219,218],.53,0,[1,1],.13,'frost',0,.64],
 soil:[[105,76,53],.93,0,[.72,.72],.52,'soil',1],
 mud:[[81,59,43],.61,0,[.75,.75],.38,'mud',.62],
 gravel:[[129,123,107],.86,0,[.54,.54],.91,'gravel',.58],
 bark:[[107,80,61],.85,0,[.46,1.0],.88,'bark',.73],
 grass:[[88,107,61],.95,0,[.55,.55],.46,'grass',.69],
 leather:[[113,77,57],.62,0,[.31,.31],.24,'leather',.41],
 denim:[[61,81,102],.86,0,[.24,.24],.16,'denim',.56],
 canvas:[[153,137,110],.85,0,[.24,.24],.17,'canvas',.54],
 plastic:[[182,177,159],.53,0,[.42,.42],.20,'plastic',.24],
 plastic_charcoal:[[61,65,64],.60,0,[.42,.42],.25,'plastic',.25],
};
export const forgeMaterialSpecs=Object.freeze(Object.fromEntries(Object.entries(table).map(([id,[color,roughness,metalness,tileMetres,normalStrength,pattern,absorption,opacity=1]])=>[
 id,Object.freeze({id,color:Object.freeze(color),roughness,metalness,tileMetres:Object.freeze(tileMetres),normalStrength,pattern,absorption,opacity})
])));
export const forgeMaterialIds=Object.freeze(Object.keys(forgeMaterialSpecs));

function surface(spec,u,v,seed){
 const coarse=noise(u,v,4,4,seed)-.5,fine=noise(u,v,33,33,seed+51)-.5,middle=noise(u,v,12,12,seed+24)-.5;
 let height=.18*coarse+.08*fine,light=13*coarse+5*fine,reliefRough=.02*middle;
 let tint=null;
 switch(spec.pattern){
  case 'aggregate':{
   const [d,edge,c]=cells(u,v,29,seed),chip=(1-smooth(.08,.37,d+.10*fine))*smooth(.13,.38,edge+c*.24);
   height+=.37*chip;light+=chip*(8+c*25)+fine*13-4;reliefRough+=.08*chip;break;
  }
  case 'concrete':{
   const [d]=cells(u,v,26,seed+65),pit=(1-smooth(.04,.12,d))*smooth(.14,.41,middle);
   height+=.10*fine-.18*Math.max(0,middle-.32)-.35*pit;light+=11*middle+12*fine-20*pit;break;
  }
  case 'brick':{
   const row=Math.floor(v*6),x=fract(u*3+(row%2)*.5),y=fract(v*6);
   const edge=Math.min(x,1-x,y,1-y)+fine*.010,face=smooth(.024,.059,edge);
   height=.65*face+face*(.11*fine+.09*middle);light+=13*fine*face+face*(hash(Math.floor(mod(u*3+row%2*.5,3)),row,seed)-.5)*19;
   tint=[mix(157,spec.color[0],face),mix(141,spec.color[1],face),mix(120,spec.color[2],face)];
   reliefRough+=.11*(1-face);break;
  }
  case 'plaster':height+=.23*fine;light+=5*middle;break;
  case 'paper':height+=.07*fine;light*=.55;break;
  case 'tile':{
   const ex=fract(u*2),ey=fract(v*2),face=smooth(.009,.028,Math.min(ex,1-ex,ey,1-ey));
   height=.76*face+.025*fine;light+=face*coarse*4;
   tint=spec.color.map((c,i)=>mix([114,108,97][i],c,face));
   reliefRough+=.46*(1-face);break;
  }
  case 'wood':
  case 'plywood':{
   const g=noise(u,v,5,35,seed+19),warp=noise(u,v,3,6,seed+120)-.5;
   const du=Math.min(Math.abs(u-.61),1-Math.abs(u-.61)),dv=Math.min(Math.abs(v-.44),1-Math.abs(v-.44)),knot=(1-smooth(.02,.16,Math.hypot(du*.77,dv)));
   const strand=Math.sin((v*(spec.pattern==='wood'?27:17)+warp*.40+g*.54+.58*knot)*Math.PI*2);
   height+=.19*g+.07*strand;light+=25*(g-.5)+8*strand-14*knot;
   if(spec.pattern==='wood'){const seam=1-smooth(.002,.009,Math.min(fract(v*3),1-fract(v*3)));height-=.24*seam;light-=26*seam;}
   else light+=Math.cos(v*Math.PI*10+warp)*3;
   break;
  }
  case 'galvanized':{
   const [,,c]=cells(u,v,14,seed);light+=29*(c-.5);height+=.045*c;reliefRough+=(c-.5)*.15;break;
  }
  case 'paint':{
   const wear=smooth(.60,.78,middle+.5+.2*fine)*smooth(.37,.51,coarse+.5);
   tint=spec.color.map((c,i)=>mix(c,[131,125,115][i],.77*wear));
   height-=.19*wear;reliefRough+=wear*.25;break;
  }
  case 'rust':{
   const pit=smooth(.43,.64,coarse+.5+.40*middle);
   tint=[mix(121,151,pit),mix(114,73,pit),mix(106,40,pit)];
   height+=.31*middle-.28*pit;light+=fine*28-pit*20;reliefRough+=.06*middle;break;
  }
  case 'rubber':height+=.16*fine;light+=5*middle+8*fine;break;
  case 'frost':height+=.25*fine;light*=.25;break;
  case 'soil':{
   const [d,,c]=cells(u,v,19,seed),clod=1-smooth(.20,.56,d);
   height+=.42*clod;light+=clod*23*(c+.15)-6;break;
  }
  case 'mud':{
   const streak=noise(u,v,9,4,seed+13)-.5,pore=smooth(-.31,-.21,streak);
   height+=.20*middle+.20*streak;light+=streak*23;reliefRough+=.12*streak-.34*(1-pore);break;
  }
  case 'gravel':{
   const [d,edge,c]=cells(u,v,14,seed),stone=smooth(.025,.17,edge)*(1-smooth(.41,.83,d));
   height+=stone*(.42+.24*c);light+=stone*(12+33*c)-13;break;
  }
  case 'bark':{
   const long=noise(u,v,16,4,seed+23)-.5;
   const ridge=(.5+.5*Math.cos(Math.PI*2*(u*13+long*.63+.15*middle)))**4;
   height+=.7*ridge;light+=22*ridge+15*long-4;break;
  }
  case 'grass':{
   const stripe=noise(u,v,32,16,seed+19)-.5;
   const strand=smooth(.14,.43,stripe+.35*middle);height+=strand*.22;
   light+=strand*28+8*middle;break;
  }
  case 'leather':{
   const [,gap,c]=cells(u,v,28,seed),edge=c-.5,crease=(1-smooth(.008,.034,gap))*smooth(.06,.28,coarse+middle*.4);
   height+=.18*edge-.13*crease;light+=9*fine+7*edge+8*crease;break;
  }
  case 'denim':
  case 'canvas':{
   // Diagonal twill for denim, crossed warp/weft for canvas. Frequency stays
   // recoverable in the highest detail tile; mip filtering tames at distance.
   const weave=spec.pattern==='denim'?Math.sin((u*20+v*10)*Math.PI*2)*Math.sin(v*24*Math.PI*2)
     :Math.cos(u*18*Math.PI*2)*Math.cos(v*21*Math.PI*2);
   height+=weave*.12;light+=weave*9;break;
  }
  case 'plastic':light+=8*fine;height+=.07*middle+.11*fine;break;
 }
 return [height,tint??spec.color,light,reliefRough];
}

/** Logically periodic world-scale tiles, sampled on a centered pixel lattice. */
export function bakeForgeMaterial(id,{size=64,seed=17003}={}){
 const spec=forgeMaterialSpecs[id];
 if(!Object.hasOwn(forgeMaterialSpecs,id))throw Error('Unknown Forge PBR surface: '+id);
 if(![32,64,128,256].includes(size))throw Error('Unsupported Forge texture resolution');
 if(!Number.isInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid Forge texture seed');
 if(spec.pattern==='clear')return null;
 const base=new Uint8Array(size*size*4),packed=new Uint8Array(base.length),normal=new Uint8Array(base.length),heights=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const p=y*size+x,k=p*4;
  const [h,color,l,r]=surface(spec,(x+.5)/size,(y+.5)/size,seed);
  heights[p]=h;
  for(let c=0;c<3;c++)base[k+c]=byte(color[c]+l);
  base[k+3]=packed[k+3]=normal[k+3]=255;
  packed[k]=byte(255-clamp(.2-h,0,1)*35);           // Optional ambient occlusion.
  packed[k+1]=byte(clamp(spec.roughness+r,.08,1)*255); // Roughness, Three.js G.
  packed[k+2]=255;                                  // Uniform metalness remains a scalar.
 }
 const height=(x,y)=>heights[mod(y,size)*size+mod(x,size)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4,dx=(height(x-1,y)-height(x+1,y))*spec.normalStrength,
    dy=(height(x,y-1)-height(x,y+1))*spec.normalStrength,w=1/Math.hypot(dx,dy,1);
  normal[k]=byte((dx*w*.5+.5)*255);normal[k+1]=byte((dy*w*.5+.5)*255);normal[k+2]=byte((w*.5+.5)*255);
 }
 return {size,base,packed,normal,heights};
}

function texture(T,bytes,size,id,channel,space,anisotropy){
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat,T.UnsignedByteType);
 t.name='Forge PBR · '+id+' · '+channel;t.colorSpace=space;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
 t.anisotropy=anisotropy;t.needsUpdate=true;
 return t;
}
function bucket(v){return Number.isFinite(v)?Math.round(clamp(v)*4):0;}

/**
 * One pool per owner (viewer, streaming district or factory host). Returned
 * materials and maps are shared and immutable by convention. Release each
 * lease when its model is removed; use per-mesh UVs, not texture.repeat.
 */
export function createForgeMaterialPool(T,{size=64,seed=17003,idleLimit=16,anisotropy=1}={}){
 if(!T?.MeshStandardMaterial||!T?.DataTexture||T.REVISION!=='170')throw Error('Forge PBR requires the host Three.js r170 renderer namespace');
 if(![32,64,128,256].includes(size)||!Number.isInteger(idleLimit)||idleLimit<0||idleLimit>64||
  !Number.isInteger(anisotropy)||anisotropy<1||anisotropy>8||!Number.isInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid Forge pool parameters');
 const maps=new Map(),models=new Map();let closed=false,serial=0;
 function buildMaps(id){
  const pixels=bakeForgeMaterial(id,{size,seed});
  if(!pixels)return null;
  return {refs:0,base:texture(T,pixels.base,size,id,'albedo',T.SRGBColorSpace,anisotropy),
   packed:texture(T,pixels.packed,size,id,'AO/roughness',T.NoColorSpace,anisotropy),
   normal:texture(T,pixels.normal,size,id,'normal',T.NoColorSpace,anisotropy)};
 }
 function erase(id,e){
  e.material.dispose();models.delete(id);
  const m=e.maps;if(m&&!--m.refs){m.base.dispose();m.packed.dispose();m.normal.dispose();maps.delete(e.spec.id);}
 }
 function trim(){
  const free=[...models].filter(([,e])=>e.refs===0).sort(([,a],[,b])=>a.age-b.age);
  for(let i=0,count=free.length-idleLimit;i<count;i++)erase(...free[i]);
 }
 function acquire(id,{wetness=0,wear=0,detail='full'}={}){
  if(closed)throw Error('Forge material pool closed');
  if(!Object.hasOwn(forgeMaterialSpecs,id))throw Error('Unknown Forge PBR surface: '+id);
  if(!['full','reduced','flat'].includes(detail))throw Error('Unknown Forge material detail: '+detail);
  const spec=forgeMaterialSpecs[id],wet=bucket(wetness),age=bucket(wear),key=[id,detail,wet,age].join(':');
  let e=models.get(key);
  if(!e){
   let m=null;
   if(detail!=='flat'&&spec.pattern!=='clear'){
    if(!maps.has(id))maps.set(id,buildMaps(id));
    m=maps.get(id);m.refs++;
   }
   const w=wet/4,wearing=age/4;
   const strength=1-w*spec.absorption*.29;
   const color=m?new T.Color(0xffffff):new T.Color().setRGB(...spec.color.map(x=>x/255),T.SRGBColorSpace);
   color.multiplyScalar(strength);
   // Color composition is linear; non-color roughness remains multiplicative.
   if(wearing)color.lerp(m?new T.Color(.78,.70,.58):new T.Color('#796d5a'),wearing*.18);
   const scalar=clamp(1-w*(.32+spec.absorption*.33)+wearing*.09,.31,1);
   const material=new T.MeshStandardMaterial({name:'Forge · '+key,color,metalness:spec.metalness,
    roughness:m?scalar:clamp(spec.roughness*scalar,.05,1),
    transparent:spec.opacity<1,opacity:spec.opacity,depthWrite:spec.opacity===1});
   if(m){
    material.map=m.base;material.roughnessMap=m.packed;
    if(detail==='full'&&spec.normalStrength)material.normalMap=m.normal;
    // AO is packed for compatible UV1 geometry but not assumed for generic mesh callers.
   }
   material.userData.forge={id,tileMetres:[...spec.tileMetres],wetness:w,wear:wearing,detail};
   e={spec,maps:m,material,refs:0,age:0};models.set(key,e);
  }
  e.refs++;e.age=++serial;trim();
  let released=false;
  return {material:e.material,spec,release(){if(released)return;released=true;if(closed)return;e.refs--;e.age=++serial;trim();}};
 }
 return {acquire,dispose(){if(closed)return;closed=true;for(const [id,e] of [...models])erase(id,e);},
  stats(){const count=maps.size*3;return {materials:models.size,textures:count,leases:[...models.values()].reduce((n,e)=>n+e.refs,0),
   estimatedTextureBytes:count*Math.ceil(size*size*4*4/3),disposed:closed};}};
}
