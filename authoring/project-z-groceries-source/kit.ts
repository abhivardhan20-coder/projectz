import * as THREE from 'three';

export const mm=(v:number)=>v/1000;
export type AssetId='GROC_MilkCarton'|'GROC_CerealBox'|'GROC_RiceBag'|'GROC_FlourBag'|'GROC_PastaPacket'|'GROC_SnackPacket'|'GROC_ChocolateBar'|'GROC_WaterBottle'|'GROC_JuiceCarton';
export type Condition='fresh'|'spoiled';
export type ClosurePose='closed'|'open'|'detached';
export type Definition={id:AssetId;panel:number;name:string;dimensions:readonly [number,number,number];family:string;color:number;accent:number;closures:string[];capabilities:string[];labelFace:'+Z'|'+Y';lodDistances:[number,number]};
const mk=(id:AssetId,panel:number,name:string,dim:[number,number,number],family:string,color:number,accent:number,closures:string[],capabilities:string[],labelFace:'+Z'|'+Y'='+Z' as '+Z'):Definition=>({id,panel,name,dimensions:dim.map(mm) as [number,number,number],family,color,accent,closures,capabilities,labelFace,lodDistances:[0.9,2.5]});
export const DEFINITIONS:Record<AssetId,Definition>={
 GROC_MilkCarton:mk('GROC_MilkCarton',14,'MILK',[70,70,210],'gable-carton',0xf4ecd8,0x277aab,['spout'],['fold','reclose']),
 GROC_CerealBox:mk('GROC_CerealBox',15,'CEREAL',[190,65,290],'folding-box',0xedba43,0xb76a22,['carton','liner'],['fold','tear','reclose']),
 GROC_RiceBag:mk('GROC_RiceBag',16,'RICE',[160,70,240],'gusset-bag',0xd6d4c7,0x4c6b45,['top'],['tear','reclose']),
 GROC_FlourBag:mk('GROC_FlourBag',17,'FLOUR',[120,80,220],'paper-sack',0xc4a275,0x705137,['top'],['unfold','reclose']),
 GROC_PastaPacket:mk('GROC_PastaPacket',18,'PASTA',[90,55,280],'film-packet',0x315d3d,0xb58c47,['top'],['tear','reclose']),
 GROC_SnackPacket:mk('GROC_SnackPacket',19,'SNACKS',[150,55,220],'pillow-pack',0x933b2e,0xf1c76a,['top'],['tear','reclose']),
 GROC_ChocolateBar:mk('GROC_ChocolateBar',20,'CHOCOLATE',[160,80,12],'wrapper',0x9d6b49,0xe1c7a7,['wrapper'],['unwrap','takePiece'],'+Y'),
 GROC_WaterBottle:mk('GROC_WaterBottle',21,'WATER',[65,65,220],'pet-bottle',0xd6e5ea,0x337ca0,['cap'],['unscrew','reclose']),
 GROC_JuiceCarton:mk('GROC_JuiceCarton',22,'JUICE',[75,75,220],'brick-carton',0xf7cf75,0xf09b23,['cap'],['unscrew','reclose'])
};
export type Quantity={unit:'normalizedFraction';value:number};
export type ProductState={instanceId:string;assetId:AssetId;seed:number;condition:Condition;quantity:Quantity;seals:Record<string,boolean>;closures:Record<string,ClosurePose>;missingSegments:string[];detachedParts:string[];deformation:'intact'|'dented'|'torn';version:1};
export type Command={type:'open'|'close'|'detach'|'take'|'setQuantity'|'setCondition';closureId?:string;segmentId?:string;amount?:number;condition?:Condition};
export type CommandResult={ok:boolean;reason?:string;transferred?:Quantity|{segmentId:string}};
export type Collider={shape:'box'|'cylinder'|'convex';size:[number,number,number];center:[number,number,number]};
export type KitOptions={seed?:number;inventoryAdapter?:{transfer:(id:string,amount:number,unit:'normalizedFraction',token:string)=>boolean}};
const mat=(color:number,roughness=0.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness,side:THREE.DoubleSide});
const canvasCache=new Map<string,THREE.CanvasTexture>();
function label(name:string,color:number,accent:number,side=false):THREE.CanvasTexture{
 const key=`${name}/${color}/${accent}/${side}`;const cached=canvasCache.get(key);if(cached)return cached;
 const c=document.createElement('canvas');c.width=512;c.height=768;const ctx=c.getContext('2d')!;
 const base=new THREE.Color(color),a=new THREE.Color(accent);const toCss=(v:THREE.Color)=>`#${v.getHexString()}`;
 ctx.fillStyle=toCss(base);ctx.fillRect(0,0,512,768);
 ctx.fillStyle=toCss(a);ctx.beginPath();ctx.moveTo(0,570);ctx.bezierCurveTo(90,530,260,665,512,550);ctx.lineTo(512,768);ctx.lineTo(0,768);ctx.fill();
 ctx.fillStyle='#17221b';ctx.textAlign='center';ctx.font=`900 ${name.length>7?65:87}px Arial`;ctx.fillText(name,256,side?325:238,470);
 if(!side){ctx.lineWidth=7;ctx.strokeStyle='#ffffff80';ctx.beginPath();ctx.ellipse(255,425,142,102,-0.1,0,Math.PI*2);ctx.stroke();ctx.font='66px serif';ctx.fillStyle='#53412a';ctx.fillText(({MILK:'♜',CEREAL:'◌ ◌',RICE:'♧',FLOUR:'❧',PASTA:'≋',SNACKS:'◒',CHOCOLATE:'▦',WATER:'◉',JUICE:'●'})[name]||'•',255,448)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;canvasCache.set(key,t);return t;
}
function add(parent:THREE.Object3D,geo:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0,name='part'){const mesh=new THREE.Mesh(geo,material);mesh.position.set(x,y,z);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function box(parent:THREE.Object3D,w:number,h:number,d:number,material:THREE.Material,x=0,y=0,z=0,name='body'){return add(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z,name)}
function face(parent:THREE.Object3D,w:number,h:number,texture:THREE.Texture,y:number,z:number,name='label'){return add(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:texture,transparent:false,roughness:.8,side:THREE.DoubleSide}),0,y,z,name)}
function hinge(parent:THREE.Object3D,w:number,d:number,material:THREE.Material,x:number,y:number,z:number,name:string){const pivot=new THREE.Group();pivot.position.set(x,y,z);pivot.name=name;parent.add(pivot);box(pivot,w,.0015,d,material,0,0,-d/2,name+'-panel');return pivot}
function profile(parent:THREE.Object3D,points:[number,number][],material:THREE.Material,segments=32,name='lathe'){return add(parent,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(p[0],p[1])),segments),material,0,0,0,name)}
function rng(seed:number){let a=seed>>>0;return ()=>{a+=0x6d2b79f5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function packetPanel(w:number,h:number,d:number,seed:number,inflation=.14,segments=16){const rand=rng(seed),verts:number[]=[],uv:number[]=[],indices:number[]=[];for(let s=0;s<2;s++){for(let iy=0;iy<=segments;iy++)for(let ix=0;ix<=segments;ix++){const u=ix/segments,v=iy/segments,x=(u-.5)*w,y=v*h;const bulge=Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*d*inflation;const wrinkle=(rand()-.5)*d*.018*Math.sin(Math.PI*v);verts.push(x,y,(s===0?1:-1)*(d*.5+bulge+wrinkle));uv.push(u,v)}const off=s*(segments+1)**2;for(let j=0;j<segments;j++)for(let i=0;i<segments;i++){const a=off+j*(segments+1)+i,b=a+1,c=a+(segments+1),e=c+1;if(s===0)indices.push(a,b,c,b,e,c);else indices.push(a,c,b,b,c,e)}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo}
function contents(group:THREE.Group,def:Definition,state:ProductState,lod:number){const [w,d,h]=def.dimensions,q=state.quantity.value,r= rng(state.seed+882),name=def.name;
 if(q<=0)return;
 if(name==='WATER'||name==='JUICE'||name==='MILK'){
  const inner=mat(name==='WATER'?0x91c9e2:name==='JUICE'?0xf2aa23:0xfaf5e9,.16);inner.transparent=true;inner.opacity=name==='WATER'?.53:.9;const height=name==='WATER'?Math.max(.005,(h-.064)*q):Math.max(.005,(h-.039)*q);if(name==='WATER')add(group,new THREE.CylinderGeometry(w*.37,w*.41,height,24),inner,0,.007+height/2,0,'liquid');else box(group,w*.87,height,d*.86,inner,0,.005+height/2,0,'liquid');return;
 }
 if(name==='CHOCOLATE'){const brown=mat(0x60331f,.46);for(let row=0;row<3;row++)for(let col=0;col<4;col++){const id=`segment-${row}-${col}`;if(state.missingSegments.includes(id))continue;const sw=w/4-.002,sd=d/3-.002;const piece=box(group,sw,.007,sd,brown,-w/2+sw/2+.001+col*(w/4),.0035,-d/2+sd/2+.001+row*d/3,id);piece.geometry.computeVertexNormals()}return;}
 if(name==='FLOUR'){const powder=mat(state.condition==='fresh'?0xece2c5:0xc8b993,1);box(group,w*.87,.003,d*.83,powder,0,.025+(h-.055)*q,0,'flour-surface');return;}
 const pieceGeo=name==='RICE'?new THREE.SphereGeometry(.0015,5,3):name==='PASTA'?new THREE.CylinderGeometry(.00085,.00085,.07,5):name==='CEREAL'?new THREE.TorusGeometry(.004,.0015,4,8):new THREE.CylinderGeometry(.011,.011,.002,12);
 const material=mat(name==='RICE'?(state.condition==='fresh'?0xe7dab8:0xb9ac87):name==='PASTA'?0xe6b552:name==='CEREAL'?0xcba45c:0xe5ba4a,.82);const count=lod===0?name==='RICE'?170:95:lod===1?45:12;const mesh=new THREE.InstancedMesh(pieceGeo,material,count);mesh.name='representative-food';const object=new THREE.Object3D();let visible=0;for(let i=0;i<count;i++){if(i/count>q)break;const x=(r()-.5)*w*.78,z=(r()-.5)*d*.68,y=.012+r()*Math.max(.008,(h-.065)*q);object.position.set(x,y,z);object.rotation.set(r()*Math.PI,r()*Math.PI,r()*Math.PI);object.scale.setScalar(.85+r()*.25);object.updateMatrix();mesh.setMatrixAt(i,object.matrix);visible++}mesh.count=visible;mesh.instanceMatrix.needsUpdate=true;group.add(mesh);
 }
function build(def:Definition,state:ProductState,lod:number){const root=new THREE.Group();root.name=def.id;const [w,d,h]=def.dimensions,open=(id:string)=>state.closures[id]!=='closed';const body=mat(def.color),accent=mat(def.accent),edge=mat(0xd9c6a6),clear=new THREE.MeshPhysicalMaterial({color:0xeef8ee,transparent:true,opacity:.32,roughness:.21,metalness:0,side:THREE.DoubleSide,depthWrite:false}),foil=mat(0xb2b7b5,.27,.78);
 const semantic=new Map<string,THREE.Object3D>();const mark=(name:string,obj:THREE.Object3D)=>{obj.name=name;semantic.set(name,obj);return obj};
 const food=new THREE.Group();food.name='contents';root.add(food);
 if(def.name==='MILK'){
  const main=h*.80;if(open('spout')){box(root,w,main,.0016,body,0,main/2,-d/2,'carton-rear');box(root,w,main,.0016,body,0,main/2,d/2,'carton-front');box(root,.0016,main,d,body,-w/2,main/2,0,'carton-side-left');box(root,.0016,main,d,body,w/2,main/2,0,'carton-side-right')}else box(root,w,main,d,body,0,main/2,0,'sealed-carton');face(root,w*.93,main*.75,label(def.name,def.color,def.accent),main*.51,d/2+.0003);
  const roofY=main;const ridge=h-.007;const roof= new THREE.BufferGeometry();const v=[-w/2,roofY,d/2,w/2,roofY,d/2,0,ridge,d/2,-w/2,roofY,-d/2,w/2,roofY,-d/2,0,ridge,-d/2];roof.setAttribute('position',new THREE.Float32BufferAttribute(v,3));roof.setIndex([0,1,2,3,5,4,0,2,3,3,2,5,1,4,5,1,5,2]);roof.computeVertexNormals();if(!open('spout'))add(root,roof,body,0,0,0,'gable-roof');else{const p=hinge(root,w*.5,d*.52,body,-w*.25,roofY,d/2,'spout-hinge');p.rotation.x=-.85;mark('spout',p);box(root,w*.55,.0015,d*.45,edge,w*.24,roofY+.003,0,'inner-spout-fold')}
  box(root,w*.90,.007,d*.18,body,0,h-.0035,0,'sealed-ridge');box(root,w*.96,.002,d*.95,edge,0,.002,0,'folded-base');
 }else if(def.name==='CEREAL'){
  const wall=.0016;if(open('carton')){box(root,w,h-wall,wall,body,0,(h-wall)/2,-d/2+wall/2,'rear-wall');box(root,w,h-wall,wall,body,0,(h-wall)/2,d/2-wall/2,'front-wall');box(root,wall,h-wall,d,body,-w/2+wall/2,(h-wall)/2,0,'left-wall');box(root,wall,h-wall,d,body,w/2-wall/2,(h-wall)/2,0,'right-wall');box(root,w,wall,d,body,0,wall/2,0,'bottom');}else box(root,w,h-wall,d,body,0,(h-wall)/2,0,'sealed-cardboard');if(open('carton')){box(root,w-2*wall,.003,d-2*wall,edge,0,h-.011,0,'cutout-rim-interior');const top=box(root,w-2*wall,.002,d-2*wall,mat(0x33281a),0,h-.0005,0,'dark-open-mouth');top.visible=false;
   for(const [name,x,z,fw,fd,rot] of [['front',0,d/2,w,d*.52,-1.1],['rear',0,-d/2,w,d*.52,1.15],['left',-w/2,0,d,w*.25,-.9],['right',w/2,0,d,w*.25,.9]] as const){let p:THREE.Group;if(name==='left'||name==='right'){p=hinge(root,fd,fw,edge,x,h-.002,z,`flap-${name}`);p.rotation.z=rot}else{p=hinge(root,fw,fd,edge,x,h-.002,z,`flap-${name}`);p.rotation.x=rot}mark(`flap-${name}`,p)}
  }else box(root,w,.002,d,body,0,h-.001,0,'closed-top');face(root,w*.9,h*.83,label(def.name,def.color,def.accent),h*.51,d/2+.0004);
  const liner=box(root,w*.87,h*.74,d*.77,clear,0,h*.48,0,'separate-inner-film-bag');liner.visible=open('carton');if(open('liner')){liner.scale.y=.79;liner.position.y=h*.39;box(root,w*.82,.004,d*.70,foil,0,h*.74,0,'folded-liner-rim')}
 }else if(['RICE','FLOUR','PASTA','SNACKS'].includes(def.name)){
  const isFlour=def.name==='FLOUR',isSnack=def.name==='SNACKS',topOpen=open('top');const wallMat=isFlour?mat(0xbf9c6c,.96):def.name==='RICE'||def.name==='PASTA'?clear:isSnack?mat(0x8d3025,.35,.17):mat(0x416749,.38);
  const usableH=topOpen?h*.83:h*.92;const inflated=packetPanel(w,usableH,d,state.seed,isSnack?.22:.055,lod===0?16:lod===1?8:4);add(root,inflated,wallMat,0,0,0,'deformed-front-and-rear');
  // add side gussets without capping the opening
  box(root,.002,usableH,d,wallMat,-w/2,usableH/2,0,'gusset-left');box(root,.002,usableH,d,wallMat,w/2,usableH/2,0,'gusset-right');box(root,w,.002,d,wallMat,0,.001,0,'folded-bottom');
  if(!topOpen)box(root,w,h-usableH,d*.65,wallMat,0,usableH+(h-usableH)/2,0,'crimped-seal');else{box(root,w,.002,d*.12,foil,0,usableH, -d*.37,'exposed-lining');const rim=box(root,w,.002,d*.7,edge,0,usableH,0,'open-mouth-rim');rim.visible=true;}
  const labelY=usableH*.55;
  face(root,w*.86,usableH*.44,label(def.name,def.color,def.accent),labelY,d/2+.0035);
  if(['RICE','PASTA'].includes(def.name)){const pane=box(root,w*.72,usableH*.24,.0005,clear,0,usableH*.26,d/2+.0038,'transparent-content-window');pane.renderOrder=2;}
  if(isFlour){box(root,w*.90,.005,d*.96,edge,0,.004,0,'creased-paper-base');}
  if(topOpen&& !isFlour){const strip=box(root,w,.004,d*.25,wallMat,w*.65,h*.9,0,'torn-seal-strip');strip.rotation.z=.3;mark('tear-strip',strip)}
 }else if(def.name==='CHOCOLATE'){
  // Flat canonical pose, front label toward +Y
  if(!open('wrapper')){box(root,w,.011,d,body,0,.006,0,'wrapped-bar');const top=add(root,new THREE.PlaneGeometry(w*.94,d*.82),new THREE.MeshStandardMaterial({map:label(def.name,def.color,def.accent),roughness:.78,side:THREE.DoubleSide}),0,.0122,0,'top-label');top.rotation.x=-Math.PI/2;
   for(const x of [-w/2+.003,w/2-.003])box(root,.005,.012,d,foil,x,.006,0,'crimped-side-foil');
  }else{box(root,w,.001,d,foil,0,.0004,0,'inner-foil-wrapper');const flap=box(root,w*.35,.001,d,body,w*.66,.002,0,'peeled-outer-wrapper');flap.rotation.z=.2}
 }else if(def.name==='WATER'){
  const pts:[number,number][]=[[0,.002],[w*.38,.002],[w*.48,.009],[w*.50,.019],[w*.48,.038],[w*.47,.06],[w*.49,.075],[w*.48,.11],[w*.48,.142],[w*.45,.16],[w*.36,.177],[w*.17,.191],[w*.17,.206],[w*.21,.210]];
  const pet=new THREE.MeshPhysicalMaterial({color:0xc9e6f0,transparent:true,opacity:.32,roughness:.13,metalness:0,side:THREE.DoubleSide,depthWrite:false});profile(root,pts,pet,lod===0?48:lod===1?24:12,'PET-shell');
  for(let j=0;j<(lod===2?2:6);j++){const y=.044+j*.019;add(root,new THREE.TorusGeometry(w*.47,.0008,lod===0?6:3,lod===0?48:20),pet,0,y,0,'molded-rib').rotation.x=Math.PI/2}
  for(let j=0;j<5&&lod===0;j++){const foot=add(root,new THREE.SphereGeometry(.010,8,5),pet,Math.sin(j*2*Math.PI/5)*.019,.006,Math.cos(j*2*Math.PI/5)*.019,'petaloid-foot');foot.scale.set(.7,.35,1)}
  const neck=add(root,new THREE.CylinderGeometry(.011,.011,.013,lod===0?32:12,1,true),pet,0,.204,0,'open-neck');mark('neck',neck);
  if(!open('cap')){const cap=add(root,new THREE.CylinderGeometry(.013,.013,.014,lod===0?32:12),mat(0x277ab0,.4),0,.213,0,'screw-cap');mark('cap',cap)}else{const cap=add(root,new THREE.CylinderGeometry(.013,.013,.014,18),mat(0x277ab0,.4),.060,.230,0,'removed-cap');mark('cap',cap)}
  add(root,new THREE.TorusGeometry(.012,.0013,5,20),mat(0x2b84bd),0,.200,0,'tamper-ring').rotation.x=Math.PI/2;
  const labelMat=new THREE.MeshStandardMaterial({map:label(def.name,0xf1f4f4,def.accent),roughness:.7,side:THREE.DoubleSide});const wrap=add(root,new THREE.CylinderGeometry(w*.483,w*.483,.047,32,1,true),labelMat,0,.101,0,'bottle-label');wrap.rotation.y=Math.PI;
 }else if(def.name==='JUICE'){
  box(root,w,h-.017,d,body,0,(h-.017)/2,0,'brick-carton');face(root,w*.91,h*.73,label(def.name,def.color,def.accent),h*.47,d/2+.0005);
  for(const sign of [-1,1]){const fold=box(root,w*.18,.003,d*.46,accent,sign*w*.39,h-.019,0,'laminate-corner-fold');fold.rotation.z=sign*.21}
  const nx=w*.23,nz=-d*.18;const neck=add(root,new THREE.CylinderGeometry(.011,.011,.014,24,1,true),mat(0xe5e4d9,.45),nx,h-.015,nz,'pouring-neck');mark('neck',neck);
  const cap=add(root,new THREE.CylinderGeometry(.014,.014,.011,24),mat(0xebede7,.46),open('cap')?w*.90:nx,open('cap')?h+.018:h-.0055,nz,'screw-cap');mark('cap',cap);
  add(root,new THREE.TorusGeometry(.012,.001,5,20),mat(0xcacbc9),nx,h-.011,nz,'tamper-ring').rotation.x=Math.PI/2;
 }
 // food group remains separate from package; obscured visual food may be culled by future host renderer
 contents(food,def,state,lod);
 if(['RICE','FLOUR','PASTA','SNACKS','CEREAL'].includes(def.name)&&state.closures[def.closures[0]]==='closed')food.visible=['RICE','PASTA'].includes(def.name);
 for(const name of def.closures){if(!semantic.has(name)){const anchor=new THREE.Object3D();anchor.position.set(0,h,0);root.add(anchor);mark(name,anchor)}}
 root.userData={assetId:def.id,panel:def.panel,sourceDimensions:def.dimensions};return {root,parts:semantic};
}
export class GroceryInstance{
 readonly root=new THREE.Group();readonly parts=new Map<string,THREE.Object3D>();readonly definition:Definition;private view:THREE.Group|null=null;private currentLOD=0;private released=false;private inventory?:KitOptions['inventoryAdapter'];state:ProductState;
 constructor(def:Definition,initial:Partial<ProductState>={},options:KitOptions={}){this.definition=def;this.inventory=options.inventoryAdapter;const seals=Object.fromEntries(def.closures.map(c=>[c,true]));const closures=Object.fromEntries(def.closures.map(c=>[c,'closed' as ClosurePose]));this.state={version:1,instanceId:initial.instanceId||`${def.id}_${Math.round(Math.random()*1e8)}`,assetId:def.id,seed:initial.seed??options.seed??42,condition:initial.condition||'fresh',quantity:{unit:'normalizedFraction',value:initial.quantity?.value??1},seals:{...seals,...initial.seals},closures:{...closures,...initial.closures},missingSegments:[...(initial.missingSegments||[])],detachedParts:[...(initial.detachedParts||[])],deformation:initial.deformation||'intact'};this.root.name=this.state.instanceId;this.render()}
 get lod(){return this.currentLOD}
 get collider():Collider{const [w,d,h]=this.definition.dimensions;return {shape:this.definition.name==='WATER'?'cylinder':this.definition.name==='SNACKS'?'convex':'box',size:[w,d,h],center:[0,h/2,0]}}
 get canonicalBounds(){return [...this.definition.dimensions] as [number,number,number]}
 get renderBounds(){const b=new THREE.Box3().setFromObject(this.root),size=new THREE.Vector3();b.getSize(size);return [size.x,size.z,size.y] as [number,number,number]}
 get anchors(){return this.parts}
 getState(){return JSON.parse(JSON.stringify(this.state)) as ProductState}
 serialize(){return {state:this.getState(),transform:{position:this.root.position.toArray(),quaternion:this.root.quaternion.toArray(),scale:this.root.scale.toArray()},lod:this.currentLOD}}
 command(cmd:Command):CommandResult{if(this.released)return {ok:false,reason:'Instance released'};
  if(cmd.type==='setCondition'){if(!cmd.condition)return{ok:false,reason:'Missing condition'};this.state.condition=cmd.condition;this.render();return{ok:true}}
  if(cmd.type==='setQuantity'){if(cmd.amount===undefined||cmd.amount<0||cmd.amount>1)return{ok:false,reason:'Fraction must be in [0,1]'};this.state.quantity.value=cmd.amount;this.render();return{ok:true}}
  if(cmd.type==='take'){if(this.definition.name==='CHOCOLATE'){const id=cmd.segmentId||Array.from({length:12},(_,i)=>`segment-${Math.floor(i/4)}-${i%4}`).find(x=>!this.state.missingSegments.includes(x));if(!id||this.state.missingSegments.includes(id)||!/^segment-[0-2]-[0-3]$/.test(id))return{ok:false,reason:'Segment unavailable'};const amount=1/12;if(this.inventory&&!this.inventory.transfer(this.state.instanceId,amount,'normalizedFraction',id))return{ok:false,reason:'Transfer rejected'};this.state.missingSegments.push(id);this.state.quantity.value=Math.max(0,(12-this.state.missingSegments.length)/12);this.render();return{ok:true,transferred:{segmentId:id}}}
    const amount=cmd.amount??.1;if(!(amount>0&&amount<=this.state.quantity.value))return{ok:false,reason:'Insufficient quantity'};const token=`${this.state.instanceId}/${this.state.quantity.value}/${amount}`;if(this.inventory&&!this.inventory.transfer(this.state.instanceId,amount,'normalizedFraction',token))return{ok:false,reason:'Transfer rejected'};this.state.quantity.value=Math.max(0,this.state.quantity.value-amount);this.render();return{ok:true,transferred:{unit:'normalizedFraction',value:amount}}}
  const c=cmd.closureId||this.definition.closures[0];if(!(c in this.state.closures))return{ok:false,reason:`Unsupported closure ${c}`};const old=this.state.closures[c];
  if(cmd.type==='open'){if(old==='open')return{ok:false,reason:'Already open'};this.state.closures[c]='open';this.state.seals[c]=false}
  else if(cmd.type==='close'){if(old==='closed')return{ok:false,reason:'Already closed'};if(old==='detached')return{ok:false,reason:'Detached part cannot close'};this.state.closures[c]='closed'}
  else if(cmd.type==='detach'){if(old==='detached')return{ok:false,reason:'Already detached'};this.state.closures[c]='detached';this.state.seals[c]=false;const part=`${this.state.instanceId}/${c}`;if(!this.state.detachedParts.includes(part))this.state.detachedParts.push(part)}
  else return{ok:false,reason:'Unknown command'};this.render();return{ok:true};
 }
 setLOD(level:0|1|2){if(level===this.currentLOD)return;this.currentLOD=level;this.render()}
 updateLOD(cameraDistance:number){const [near,far]=this.definition.lodDistances;const desired=cameraDistance>far+.1?2:cameraDistance>near+.08?1:0;if(desired!==this.currentLOD)this.setLOD(desired as 0|1|2)}
 private render(){if(this.view){this.root.remove(this.view);disposeTree(this.view)}const b=build(this.definition,this.state,this.currentLOD);this.view=b.root;this.root.add(b.root);this.parts.clear();for(const [k,v] of b.parts)this.parts.set(k,v)}
 release(){if(this.released)return;this.released=true;if(this.view){this.root.remove(this.view);disposeTree(this.view);this.view=null}this.parts.clear()}
}
function disposeTree(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}})}
export function createGroceryKit(options:KitOptions={}){const instances=new Set<GroceryInstance>();return {definitions:DEFINITIONS,list:()=>Object.values(DEFINITIONS),create:(id:AssetId,initial:Partial<ProductState>={})=>{const obj=new GroceryInstance(DEFINITIONS[id],initial,options);instances.add(obj);return obj},restore:(snapshot:ReturnType<GroceryInstance['serialize']>)=>{const item=new GroceryInstance(DEFINITIONS[snapshot.state.assetId],snapshot.state,options);item.root.position.fromArray(snapshot.transform.position);item.root.quaternion.fromArray(snapshot.transform.quaternion);item.root.scale.fromArray(snapshot.transform.scale);item.setLOD(snapshot.lod as 0|1|2);instances.add(item);return item},release:(obj:GroceryInstance)=>{obj.release();instances.delete(obj)},dispose:()=>{for(const x of instances)x.release();instances.clear();for(const t of canvasCache.values())t.dispose();canvasCache.clear()}}}
export function localInventoryAdapter(){const transfers=new Map<string,number>();const tokens=new Set<string>();return{transfers,transfer:(id:string,amount:number,_unit:'normalizedFraction',token:string)=>{if(tokens.has(token))return false;tokens.add(token);transfers.set(id,(transfers.get(id)||0)+amount);return true}}}
