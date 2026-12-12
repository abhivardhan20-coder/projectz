/* D01 is the only Market V5 building. Coordinates are native metres (+Z rear,
 * +X west after the locked south-facing world transform). No demo site. */
import * as T from '../vendor/three.mjs';
import {MarketModel} from '../assets/retail/market.mjs';
import {makeMarketRetail,mountMarketRetail} from './market-retail-r02.mjs';
export const MARKET_ENTRY_X=-13;
export const MARKET_AISLES=Object.freeze([-8.4,-5.4,-2.4,.6,3.6,6.6,9.6]);
const pad=n=>String(n).padStart(2,'0');
const ownerFor=f=>f.type==='shelf'?'05-shelving':['checkout','refrigeration','produce','customer service','promotion'].includes(f.type)?'04-retail-interior':f.type==='storage'&&f.id.startsWith('STORAGE_')?'05-shelving':'03-market-v5';
const roomIds={Backroom:'BACKROOM',Receiving:'RECEIVING',Staff:'STAFF',Office:'OFFICE',Restroom:'RESTROOM',Aisles:'AISLES',Checkout:'CHECKOUT',Produce:'PRODUCE',Refrigeration:'REFRIGERATION'};
export class HillviewMarketModel extends MarketModel{
 constructor(seed){super({seed,storeName:'HILLVIEW SUPERMARKET',quality:'low',checkoutCount:3,aisleCount:7,loadingPosition:'side',bakeryDepartment:false,vegetation:0,deterioration:2,stockingLevel:.43,storageDensity:.42});}
 // Reallocate two original facade openings, using the existing native frame,
 // glazing, sliding door and material generators; retain all other modules.
 wall(axis,c,a,b,y,h,t,mat,openings=[],opt={}){
  if(this.zone==='FrontFacade'&&axis==='x'&&c===-11.85)openings=openings.map(o=>o.at===-13?{at:-13,w:3.6,h:3.25,bottom:0}:o.at===0?{at:0,w:3.6,h:3.25,bottom:.55}:o);
  return super.wall(axis,c,a,b,y,h,t,mat,openings,opt);
 }
 // Exterior walls run up to the parapet base at 6.5 m. The roof slab
 // spans between their inner faces, leaving the facade as the sole finish.
 slab(mat,x0,x1,z0,z1,...rest){
  if(this.zone==='RoofAssembly'&&mat==='roof'){
   const wall=.30;
   return super.slab(mat,x0+wall,x1-wall,z0+wall,z1-wall,...rest);
  }
  return super.slab(mat,x0,x1,z0,z1,...rest);
 }
 door(id,x,...args){return super.door(id,id==='MAIN_ENTRY'?MARKET_ENTRY_X:x,...args);}
 glazing(id,x,y,z,w,...args){if(id==='TRANSOM')x=MARKET_ENTRY_X;if(id==='FRONT_-13'){x=0;w=3.6;}return super.glazing(id,x,y,z,w,...args);}
 box(mat,x,y,z,w,h,d,opt={}){if(this.zone==='FrontFacade'&&x===-13&&((mat==='concrete'&&Math.abs(y-.69)<1e-6)||(mat==='stain'&&Math.abs(y-.34)<1e-6))){x=0;w=mat==='concrete'?3.72:2.88;}return super.box(mat,x,y,z,w,h,d,opt);}
 layout(){
  const Y=.15,zone=n=>{this.zone=n;this.fixture=null;},room=(...a)=>this.room(...a),O=(at,w=1.25)=>({at,w,h:2.2}),D=(id,x,z,w=1.25,ry=0,style='metal')=>this.door(id,x,Y,z,w,2.2,ry,style),wall=(axis,c,a,b,opens=[])=>this.wall(axis,c,a,b,Y,4.5,.15,'plaster',opens),finish=(x0,x1,z0,z1,mat='serviceFloor')=>this.slab(mat,x0,x1,z0,z1,.161,.003),sign=(x,z,w,name)=>this.sign(x,3.05,z,w,.36,name),B=(...a)=>this.box(...a);
  // Six by five metre stockroom directly connects to the west loading door.
  // The small service strip is not a new public bakery or service department.
  zone('InteriorPartitions');wall('z',11.625,-11.7,11.7,[O(-9.4),O(-5.5),O(-.7),O(4.4,1.50),O(9.4,1.5)]);
  D('RESTROOM_ENTRY',11.625,-9.4,1.25,-Math.PI/2);D('OFFICE_ENTRY',11.625,-5.5,1.25,-Math.PI/2);D('STAFF_ENTRY',11.625,-.7,1.25,-Math.PI/2);D('RECEIVING_ENTRY',11.625,4.4,1.50,-Math.PI/2,'double');D('STORAGE_ENTRY',11.625,9.4,1.5,-Math.PI/2,'double');
  for(const z of [-7.35,-3.65,2.25])wall('x',z,11.7,17.7);wall('x',6.625,11.7,17.7,[O(14.5,1.5)]);D('STORAGE_ADMIN',14.5,6.625,1.5,0,'double');
  room('BACKROOM','Stockroom',11.7,17.7,6.7,11.7);room('RECEIVING','Loading / receiving',11.7,17.7,2.325,6.55);room('STAFF','Staff break room',11.7,17.7,-3.575,2.175);room('OFFICE','Management office',11.7,17.7,-7.275,-3.725);room('RESTROOM','Restroom',11.7,17.7,-11.7,-7.425);
  room('SALES','Sales floor',-17.7,11.55,-11.7,11.7,{aggregate:true});room('VESTIBULE','Entrance',-16.6,-9.4,-11.7,-8.15,{subdivision:true});room('CHECKOUT','Three checkout lanes',-17.7,-9.5,-7.4,-2.4,{subdivision:true});room('PRODUCE','Entrance produce',-8.8,10.8,-11.6,-7.0,{subdivision:true});room('AISLES','Parallel retail aisles',-9.1,10.4,-6.0,6.5,{subdivision:true});room('REFRIGERATION','Refrigerators / freezers',-17.7,11.55,8.5,11.7,{subdivision:true});
  zone('Vestibule');finish(-16.55,-9.45,-11.68,-8.18,'vestibuleTile');this.slab('rubber',-14.65,-11.35,-11.55,-10.05,.174,.012);this.door('INNER_ENTRY',MARKET_ENTRY_X,Y,-8.15,3.6,2.55,0,'slide','open');for(const s of [-1,1]){this.glazing('VESTIBULE_SIDE_'+s,MARKET_ENTRY_X+s*2.7,Y,-8.15,1.8,2.55);this.glazing('VESTIBULE_RETURN_'+s,MARKET_ENTRY_X+s*3.6,Y,-9.925,3.55,2.55,Math.PI/2);}this.light(MARKET_ENTRY_X,3.47,-10.3,2);
  zone('Aisles');this.aislePlan=[];for(const [i,x] of MARKET_AISLES.entries()){const id='AISLE_'+pad(i+1);this.shelf(id+'_SHELF_01',x,-2.60,4.4,1,'grocery',Math.PI/2);this.shelf(id+'_SHELF_02',x,1.90,4.4,1,'grocery',Math.PI/2);this.endcap(id+'_ENDCAP_FRONT',x,-5.04,.40,0);this.endcap(id+'_ENDCAP_REAR',x,4.34,.40,Math.PI);this.aislePlan.push({x,z0:-5.24,z1:4.54,width:1});const name=['PANTRY','CEREAL','SNACKS','DRINKS','PASTA','HOUSEHOLD','CANNED'][i];sign(x,-5.65,1.10,(i+1)+' '+name);sign(x,4.97,1.10,(i+1)+' '+name);}
  zone('Checkout');for(let i=0;i<3;i++){const x=-15.8+i*2.55,z=-5.55;this.placeRot(x,z,Math.PI,()=>this.checkout('CHECKOUT_'+pad(i+1),x,z,i+1));for(let zz of [-3.7,-3.4])B('queueStripe',x+.75,.166,zz,.46,.004,.035,{lod:1});}sign(-13.25,-3.05,3.1,'CHECKOUT');
  zone('Produce');for(const [i,x] of [-6.7,-1.9,2.9,7.7].entries())this.produce('PRODUCE_'+i,x,-9.6,3,1.35,i);sign(-1.9,-8.3,3.1,'FRESH PRODUCE');
  zone('Refrigeration');for(const [i,x,w] of [[1,-15.2,2.4],[2,-12.55,2.6],[3,-7.15,2.7],[4,-4.15,2.8],[5,-1.05,2.95],[6,2.15,2.95],[7,5.35,2.95],[8,8.55,2.95]])this.fridge('REF_'+pad(i),x,10.85,w,.88,i<=5?'glass':'open',0);sign(-1,9.8,4.5,'DAIRY & FROZEN');
  zone('Backroom');finish(11.7,17.7,6.7,11.7);this.shelf('STORAGE_01',15.85,11.10,3.2,.87,'industrial',0,this.cfg.storageDensity);this.shelf('STORAGE_02',12.3,8.0,2.1,.86,'industrial',Math.PI/2,this.cfg.storageDensity);this.fixtureBegin('PALLET_01','storage',16.45,7.45,1.2,1,1.06);this.pallet(16.45,Y,7.45);this.carton(16.45,.30,7.45,.74,.43,.75);this.fixture=null;sign(14.5,6.48,2.1,'STOCKROOM');
  zone('Receiving');finish(11.7,17.7,2.325,6.55);this.table(14.4,3.12,1.55,.66);this.palletJack('BACKROOM_JACK',15.8,5.55);this.cabinet(16.9,4.08,.65,.42,1.5,'metal',{id:'RECEIVING_CABINET',ry:Math.PI/2,contents:false});
  zone('Staff');finish(11.7,17.7,-3.575,2.175);this.table(14.1,-.85,1.25,.72,.74);this.chair(14.1,-.08);this.placeRot(14.1,-1.58,Math.PI,()=>this.chair(14.1,-1.58));this.cabinet(16.8,.75,1.25,.60,.86,'counter',{id:'STAFF_BASE_LEFT',drawers:true,ry:-Math.PI/2,contents:false});this.cabinet(16.8,-1.0,1.25,.60,.86,'counter',{id:'STAFF_BASE_RIGHT',sink:true,ry:-Math.PI/2,contents:false});this.placeRot(16.8,-1,-Math.PI/2,()=>this.countertopSink(16.8,-1,16.175,17.425,1.01,.60));this.microwave('STAFF_MICROWAVE',16.8,1.046,.75,-Math.PI/2);this.cabinet(16.8,-2.6,.9,.55,1.75,'metal',{id:'STAFF_LOCKER',ry:-Math.PI/2,contents:false});
  zone('Office');finish(11.7,17.7,-7.275,-3.725);this.table(16,-6.65,1.65,.70,.75);this.chair(16,-5.85);this.cabinet(16.9,-4.88,.72,.48,1.35,'metal',{id:'OFFICE_FILES',drawers:true,ry:-Math.PI/2,contents:false});B('dark',16,1.02,-6.65,.27,.035,.18);B('posDisplay',16,1.32,-6.65,.35,.25,.04,{uvLocal:true});
  zone('Restroom');finish(11.7,17.7,-11.7,-7.425,'ceramicTile');this.toilet(16.6,-8.05);this.placeRot(16.4,-11.1,Math.PI,()=>this.sink(16.4,-11.1));B('mirror',16.4,1.66,-11.62,.70,.68,.022);B('metal',15.8,1.32,-11.62,.22,.30,.13);
  zone('Structure');for(const x of [-13.6,-7.8,-2,3.8,9.6]){B('duct',x,4.97,-.5,.49,.32,19);for(let z=-9;z<9;z+=2.4)B('grille',x,4.795,z,.35,.014,.38,{uvLocal:true});}for(const r of this.rooms.filter(r=>!r.subdivision&&!r.aggregate)){const [a,b,e,f]=r.bounds;this.light((a+b)/2,4.35,(e+f)/2,1.6);}
  zone('FrontFacade');B('metal',MARKET_ENTRY_X,3.85,-12.67,6.4,.2,1.25);B('dark',MARKET_ENTRY_X,3.72,-13.29,6.45,.32,.10);this.light(MARKET_ENTRY_X,3.59,-12.75,.65);
  this.fixture=null;
 }
 cart(...args){const old=this.fixture;this.fixture='V5_CARTS';super.cart(...args);this.fixture=old;}
 site(){
  this.zone='Site';this.slab('concrete',-20,19,-14,-12,.15,.15);this.slab('concrete',-19,19,12,13.6,.02,.07);this.slab('concrete',-20,-18,-12,12,.04,.07);this.slab('concrete',18,20,-12,12,.04,.07);
  this.ramp(MARKET_ENTRY_X,-14.9,3.6,1.8,0);this.ramp(-10,12.85,1.15,1.7,Math.PI);this.ramp(12.9,12.85,1.15,1.7,Math.PI);this.ramp(18.85,8.8,3.05,1.7,-Math.PI/2);for(const x of [-16,-10.5,-6.5,4,10,16])this.bollard(x,-13.15,.15);for(const z of [6.8,10.8])this.bollard(18.9,z,.04);
  for(let k=0;k<4;k++)this.cart(-3+k*.57,-13.05,0);for(const x of [-3.5,-.5]){this.box('metal',x,.69,-13.25,.055,1.02,.055);this.box('metal',x,.78,-13.10,.055,.055,1.4);}this.box('metal',-2,.78,-12.45,3,.055,.055);
  this.solid(-2,.57,-13.1,3,1.10,1.35,{kind:'trolley corral'});
  this.anchors=[{id:'pedestrian_entry',position:[MARKET_ENTRY_X,.15,-12]},{id:'cart_storage',position:[-2,.15,-13.1]},{id:'service_road',position:[20,0,8.8]},{id:'side_loading',position:[20,0,8.8]},{id:'emergency_exit',position:[-10,.15,12]},{id:'utility',position:[-3,0,12.5]}];
 }
}
// Source shelf/produce algorithms supply metric support slots. The host owns
// all quantities; the source's gallery merchandise/loot state is not a ledger.
const cans=['beans','soup','tomatoes','vegetables','fruit','tuna','meat'];
const produce=['apple','orange','banana','potato','onion','carrot','lettuce'];
const itemFor=p=>p.kind===0?cans[p.variant%cans.length]:p.kind===7?produce[p.variant%produce.length]:['','cereal','water','milk','jam','pasta','bread'][p.kind];
const rect=(x0,x1,z0,z1,y,kind='floor')=>({x0,x1,z0,z1,y,kind});
const ramp=(x0,x1,z0,z1,axis,start,end)=>({...rect(x0,x1,z0,z1,0,'ramp'),axis,start,end,rise:.15});
export function prepareHillviewMarket(seed){
 const m=new HillviewMarketModel(seed).build();
 // One abandoned storefront panel away from customer and fire exits.
 // Real native glazing state; saved component state takes precedence.
 if(!m.setState('FRONT_5.8_03','broken'))throw Error('Missing authored damaged storefront panel');
 m.fixtureSockets=m.fixtures.map(f=>({id:'D01:'+f.id,localId:f.id,department:roomIds[f.zone]??f.zone,type:f.type,center:[f.x,.15,f.z],bounds:[f.w,f.h,f.d],yaw:f.orientation??0,owner:'03-market-v5',replacementOwner:ownerFor(f),fallback:ownerFor(f)!=='03-market-v5'}));
 const byId=new Map(),fixtures=new Map(m.fixtures.map(f=>[f.id,f]));for(const p of m.products){const f=fixtures.get(p.fixture);if(!f)continue;let entry=byId.get(f.id);if(!entry){entry={id:'D01:stock:'+f.id,asset:'market-stock',room:roomIds[f.zone]??f.zone,localPosition:[f.x,.15,f.z],loot:{},refrigerated:f.type==='refrigeration'};byId.set(f.id,entry);}p.containerId=entry.id;p.hostItem=itemFor(p);p.stockOrdinal=entry.loot[p.hostItem]??0;entry.loot[p.hostItem]=p.stockOrdinal+1;}
 // Shipping cartons remain physical containers after their inventory is emptied.
 for(const f of m.fixtures.filter(f=>f.type==='storage'))if(!byId.has(f.id)){const count=m.parts.filter(p=>p.fixture===f.id&&p.mat==='cardboard').length;if(count)byId.set(f.id,{id:'D01:stock:'+f.id,asset:'market-cartons',room:roomIds[f.zone],localPosition:[f.x,.15,f.z],loot:{beans:count,water:count,pasta:Math.max(1,Math.floor(count/2))},refrigerated:false});}
 m.products=m.products.filter(p=>p.containerId);m.stockContainers=[...byId.values()];m.loot=m.stockContainers.map(f=>({id:f.id,position:f.localPosition,category:'host stock',refrigerated:f.refrigerated,slots:Object.values(f.loot).reduce((a,b)=>a+b,0)}));m.cfg.merchandiseEnabled=false;m.stockOwner='host';
 m.walkSurfaces=[rect(-18,18,-12,12,.158),rect(-20,19,-14,-12,.15),rect(-19,19,12,13.6,.02),rect(-20,-18,-12,12,.04),rect(18,20,-12,12,.04),ramp(-14.8,-11.2,-15.8,-14,'z',-15.8,-14),ramp(-10.575,-9.425,12,13.7,'z',13.7,12),ramp(12.325,13.475,12,13.7,'z',13.7,12),ramp(18,19.7,7.275,10.325,'x',19.7,18)];
 return m;
}
const zero=new T.Matrix4().makeScale(0,0,0);
function fitSalesTile(group){
 // Keep the donor textures and the exact walkable slab. Only this host's
 // tiled sales floor gets a finish; other modules keep their library mat.
 const materialFor=group.mat.bind(group),source=materialFor('tile'),finish=source.clone();
 finish.name='D01 worn sales tile';
 finish.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 d01Floor;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   d01Floor=(modelMatrix*vec4(transformed,1.)).xyz;
  `);
  shader.fragmentShader='varying vec3 d01Floor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 pzTile=d01Floor.xz;
   float pzTraffic=smoothstep(.17,.86,.5+.29*sin(dot(pzTile,vec2(.56,1.07)))+.21*cos(dot(pzTile,vec2(1.91,-.67))));
   // Pale dust in the grout and a slightly more compacted path through
   // the cold tile. No puddle, extra decal, or inventory-dependent tint.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.319,.294,.260),.15+.24*pzTraffic);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.59,.22*pzTraffic);
  `);
 };
 group.localMats.salesTile=finish;
 group.mat=name=>name==='tile'?finish:materialFor(name);
 group.traverse(mesh=>{if(mesh.material===source)mesh.material=finish;});
}
export function registerHillviewMarket(factory,m){
 const retail=makeMarketRetail(m);
 const g=factory.register(m);fitSalesTile(g);g.name='D01';g.userData.fixtureSockets=m.fixtureSockets;g.userData.marketRevision=3;
 const getNav=g.getNavigation.bind(g);g.getNavigation=()=>({...getNav(),surfaces:m.walkSurfaces});
 const rawDoor=g.setDoorState.bind(g),rawWindow=g.setWindowState.bind(g),rawFixture=g.setFixtureState.bind(g);g.setDoorState=(id,state)=>{const c=g.getComponent(id);if(c&&['locked','barricaded'].includes(c.state)&&state==='open')return false;return rawDoor(id,state);};
 const stock=g.productMeshes.map(batch=>({batch,base:batch.mesh.instanceMatrix.array.slice(),mask:new Uint8Array(batch.ps.length).fill(255)}));let lastContents=null,lastSignature='';const matrix=new T.Matrix4();
 g.syncMarketStock=(contents=lastContents,force=false)=>{
  if(!contents)return;lastContents=contents;const signature=m.stockContainers.map(f=>JSON.stringify(contents[f.id]??f.loot)).join('|')+'|'+m.fixtures.map(f=>f.state).join('|');if(!force&&signature===lastSignature)return;lastSignature=signature;
  const fs=new Map(m.fixtures.map(f=>[f.id,f.state]));for(const b of stock){let changed=false;for(const [i,p] of b.batch.ps.entries()){const inv=contents[p.containerId],visible=!p.nativeReplacement&&fs.get(p.fixture)!=='overturned'&&(inv===undefined||p.stockOrdinal<(inv[p.hostItem]??0));const v=Number(visible);if(!force&&b.mask[i]===v)continue;b.mask[i]=v;matrix.fromArray(b.base,i*16);b.batch.mesh.setMatrixAt(i,visible?matrix:zero);changed=true;}if(changed)b.batch.mesh.instanceMatrix.needsUpdate=true;}
 };
 g.setFixtureState=(id,state)=>{const ok=rawFixture(id,state);if(ok)g.syncMarketStock(lastContents,true);return ok;};
 g.refrigerationStatus=()=>m.fixtures.filter(f=>f.type==='refrigeration').map(f=>({id:f.id,powered:['on','partial'].includes(g.power)&&!['damaged','overturned'].includes(f.state),doors:m.components.filter(c=>c.owner===f.id&&c.kind==='equipment').map(c=>({id:c.id,state:c.state}))}));
 g.marketStats=()=>({revision:3,sockets:m.fixtureSockets.length,checkoutSockets:m.fixtureSockets.filter(s=>s.type==='checkout').length,aisles:m.aislePlan.length,stockroom:m.rooms.find(r=>r.id==='BACKROOM').area,stockInstances:m.products.length,power:g.power,refrigerated:g.refrigerationStatus().filter(f=>f.powered).length,fixtureOwners:[...new Set(m.fixtureSockets.map(f=>f.owner))],stockContainers:m.stockContainers.length});
 g.restoreMarketState=save=>{if(save.power!=null)g.setPowerState(save.power);for(const row of save.components??[]){const c=g.getComponent(row.id);if(!c){if(save.marketRevision===3)throw Error('Unknown D01 component '+row.id);continue;}const fn=c.kind==='door'?rawDoor:c.kind==='window'?rawWindow:g.setEquipmentState.bind(g);if(!fn(row.id,row.state))throw Error('Invalid D01 component '+row.id);c.progress=c.target;g.sync(c);}for(const f of save.fixtures??[]){const current=g.getFixture(f.id);if(!current){if(save.marketRevision===3)throw Error('Unknown D01 fixture '+f.id);continue;}if(current.state!==f.state&&!g.setFixtureState(f.id,f.state))throw Error('Invalid D01 fixture '+f.id);}};
 return mountMarketRetail(g,retail);
}
