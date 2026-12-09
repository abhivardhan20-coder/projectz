import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BuildContext, BuiltAsset, ColliderDef, MaterialName, SurfaceDef, Vec3 } from './types';

// All dimensions are metres. The reference dimensions are outer envelopes.
// Construction details below are declared art defaults, not installation specifications.
type P = [number, number, number];
type Material = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;

function mesh(root: THREE.Object3D, name: string, geometry: THREE.BufferGeometry, material: Material, position: P = [0,0,0]) {
  const m = new THREE.Mesh(geometry, material); m.name = name; m.position.set(...position);
  m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
}
function box(root: THREE.Object3D, name: string, size: P, position: P, mat: Material, ctx: BuildContext, radius=0.003) {
  const geometry = ctx.lod === 2 || radius <= 0 ? new THREE.BoxGeometry(...size) :
    new RoundedBoxGeometry(...size, ctx.lod === 0 && radius >= .006 ? 2 : 1, Math.min(radius, ...size.map(n=>n*.45)));
  return mesh(root,name,geometry,mat,position);
}
function cylinder(root: THREE.Object3D, name: string, r: number, h: number, pos: P, mat: Material, ctx: BuildContext, topRadius=r) {
  return mesh(root,name,new THREE.CylinderGeometry(topRadius,r,h,[24,12,8][ctx.lod]),mat,pos);
}
function hollowCylinder(root:THREE.Object3D,name:string,r:number,inner:number,h:number,pos:P,mat:Material,ctx:BuildContext){
  const group=new THREE.Group();group.name=name;group.position.set(...pos);root.add(group);const segments=[24,12,8][ctx.lod];
  mesh(group,`${name}.outer`,new THREE.CylinderGeometry(r,r,h,segments,1,true),mat);
  mesh(group,`${name}.inner`,reverse(new THREE.CylinderGeometry(inner,inner,h,segments,1,true)),mat);
  for(const sign of [-1,1]){const end=mesh(group,`${name}.rim.${sign}`,new THREE.RingGeometry(inner,r,segments),mat,[0,sign*h/2,0]);end.rotation.x=sign<0?Math.PI/2:-Math.PI/2;}
  return group;
}
function lineBox(root: THREE.Object3D, name: string, a:P,b:P,width:number,depth:number,mat:Material) {
  const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b), delta=q.clone().sub(p);
  const m=mesh(root,name,new THREE.BoxGeometry(width,delta.length(),depth),mat,p.add(q).multiplyScalar(.5).toArray() as P);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()); return m;
}
function rr(w:number,d:number,r:number,steps:number,cy=0): THREE.Vector2[] {
  const pts:THREE.Vector2[]=[];
  const corners=[[w/2-r,d/2-r],[-w/2+r,d/2-r],[-w/2+r,-d/2+r],[w/2-r,-d/2+r]];
  corners.forEach(([x,z],j)=>{ for(let k=0;k<=steps;k++){ const a=(j*90+k*90/steps)*Math.PI/180; pts.push(new THREE.Vector2(x+r*Math.cos(a),z+r*Math.sin(a)+cy)); }});
  return pts;
}
function shapeFromPoints(points:THREE.Vector2[]) { const shape=new THREE.Shape(); shape.moveTo(points[0].x,points[0].y); for(const p of points.slice(1))shape.lineTo(p.x,p.y); shape.closePath(); return shape; }
function rrShape(w:number,h:number,r:number,steps=5,x=0,y=0) {return shapeFromPoints(rr(w,h,r,steps).map(p=>p.add(new THREE.Vector2(x,y))));}
function ringGeometry(outer:THREE.Vector2[], inner:THREE.Vector2[], y:number, thickness:number) {
  const shape=shapeFromPoints(outer); const hole=new THREE.Path(); hole.setFromPoints([...inner].reverse()); hole.closePath(); shape.holes.push(hole);
  const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1});
  g.rotateX(Math.PI/2); g.translate(0,y,0); return g;
}
function skin(a:THREE.Vector2[],ay:number,b:THREE.Vector2[],by:number,flip=false) {
  const positions:number[]=[], indices:number[]=[];
  for(let i=0;i<a.length;i++){positions.push(a[i].x,ay,a[i].y,b[i].x,by,b[i].y);}
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length, ai=i*2,bi=ai+1,aj=j*2,bj=aj+1;
    if(flip)indices.push(ai,bj,bi,ai,aj,bj);else indices.push(ai,bi,bj,ai,bj,aj);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); g.setIndex(indices);
  const uv:number[]=[]; for(let i=0;i<a.length;i++)uv.push(i/a.length,0,i/a.length,1); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function reverse(g:THREE.BufferGeometry) { const index=g.getIndex(); if(index) for(let i=0;i<index.count;i+=3){const b=index.getX(i+1); index.setX(i+1,index.getX(i+2)); index.setX(i+2,b);}g.computeVertexNormals();return g; }
function curvePipe(root:THREE.Object3D,name:string,points:P[],radius:number,mat:Material,ctx:BuildContext,hollow=false,resolution?:{segments:number;radial:number}) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  const axis=new THREE.Line3(new THREE.Vector3(...points[0]),new THREE.Vector3(...points.at(-1)!));const q=new THREE.Vector3();
  const straight=points.every(p=>axis.closestPointToPoint(new THREE.Vector3(...p),false,q).distanceTo(new THREE.Vector3(...p))<1e-6);
  const segments=resolution?.segments??(straight?2:[48,24,12][ctx.lod]), radial=resolution?.radial??[12,8,6][ctx.lod];
  mesh(root,name,new THREE.TubeGeometry(curve,segments,radius,radial,false),mat);
  if(hollow){mesh(root,`${name}.inner`,reverse(new THREE.TubeGeometry(curve,segments,radius*.78,radial,false)),mat);
    for(const t of [0,1]){const g=new THREE.RingGeometry(radius*.78,radius,radial);const m=mesh(root,`${name}.open-rim-${t}`,g,mat,curve.getPoint(t).toArray() as P); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),curve.getTangent(t));}}
  return curve;
}
function mergeGroup(group:THREE.Group,name:string,mat:Material) {
  group.updateMatrixWorld(true);const geometries:THREE.BufferGeometry[]=[];
  group.traverse(obj=>{if(obj instanceof THREE.Mesh){const g=obj.geometry.clone().applyMatrix4(obj.matrixWorld);geometries.push(g.toNonIndexed());}});
  const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());
  const out=new THREE.Group();out.name=name;if(merged)mesh(out,name,merged,mat); return out;
}
function batchStatic(root:THREE.Group,name:string,test:(m:THREE.Mesh)=>boolean,mat:Material){
  root.updateMatrixWorld(true);const selected:THREE.Mesh[]=[];root.traverse(o=>{if(o instanceof THREE.Mesh && test(o))selected.push(o);});
  if(selected.length<2)return;
  const inverse=root.matrixWorld.clone().invert();const geos=selected.map(o=>{const g=o.geometry.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));return g.index?g.toNonIndexed():g;});
  const combined=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());if(!combined)return;
  const componentNames=selected.map(o=>o.name);selected.forEach(o=>o.removeFromParent());
  const batched=mesh(root,name,combined,mat);batched.userData.components=componentNames;
}
const selection=(w:number,d:number,h:number):ColliderDef[]=>[{id:'selection',type:'box',center:[0,h/2,0],size:[w,h,d],role:'selection'}];

export function buildSink(ctx:BuildContext):BuiltAsset {
  const root=new THREE.Group();root.name='LU_UtilitySink';const {mats}=ctx;
  const s=[10,5,2][ctx.lod], bowlZ=.025;
  const outerTop=rr(.606,.456,.047,s,bowlZ), outerBottom=rr(.478,.326,.068,s,bowlZ);
  const innerTop=rr(.590,.440,.041,s,bowlZ), innerBottom=rr(.460,.308,.063,s,bowlZ);
  // Drawn stainless basin: independent outer skin, inner skin, bottom and rolled deck.
  mesh(root,'basin.outer-walls',skin(outerBottom,.641,outerTop,.894),mats.brushed);
  mesh(root,'basin.inner-walls',skin(innerBottom,.655,innerTop,.892,true),mats.brushed);
  const drainCenter=new THREE.Vector2(0,.035);
  const drainRing=innerBottom.map(p=>p.clone().sub(drainCenter).normalize().multiplyScalar(.023).add(drainCenter));
  mesh(root,'basin.floor-with-drain-opening',skin(innerBottom,.655,drainRing,.649),mats.brushed);
  const drainOuter=outerBottom.map(p=>p.clone().sub(drainCenter).normalize().multiplyScalar(.023).add(drainCenter));
  mesh(root,'basin.underside-with-drain-opening',skin(outerBottom,.641,drainOuter,.641,true),mats.steel);
  mesh(root,'rim.rolled-deck',ringGeometry(rr(.65,.55,.025,s),innerTop,.9,.009),mats.brushed);
  // The rear deck is part of the rolled rim; a restrained splash return stays below the specified rim.
  box(root,'rim.rear-return',[.602,.018,.012],[0,.883,-.265],mats.steel,ctx,.002);
  const drainRim=mesh(root,'drain.stainless-flange',new THREE.RingGeometry(.021,.032,[32,16,8][ctx.lod]),mats.chrome,[0,.650,.035]);drainRim.rotation.x=-Math.PI/2;
  curvePipe(root,'drain.tailpiece',[[0,.65,.035],[0,.59,.035],[0,.49,.035]],.021,mats.pvc,ctx,true);
  hollowCylinder(root,'drain.upper-coupling',.026,.021,.023,[0,.624,.035],mats.pvc,ctx);
  // The J bend is open at both ends and continues to the rear wall socket.
  curvePipe(root,'drain.trap',[[0,.49,.035],[0,.395,.035],[0,.361,-.025],[0,.395,-.103],[0,.490,-.103],[0,.500,-.155],[0,.500,-.265]],.018,mats.pvc,ctx,true);
  hollowCylinder(root,'drain.trap-union',.024,.018,.029,[0,.485,.035],mats.pvc,ctx);
  const union=hollowCylinder(root,'drain.wall-union',.023,.018,.032,[0,.5,-.242],mats.pvc,ctx);union.rotation.x=Math.PI/2;
  for(const x of [-.288,.288])for(const z of [-.226,.226]){
    box(root,`frame.leg.${x}.${z}`,[.026,.862,.026],[x,.445,z],mats.steel,ctx,.003);
    cylinder(root,`frame.foot.${x}.${z}`,.017,.027,[x,.0135,z],mats.rubber,ctx);
  }
  for(const z of [-.226,.226])box(root,`frame.lower-crossbar.${z}`,[.576,.022,.023],[0,.215,z],mats.steel,ctx,.002);
  for(const x of [-.288,.288]){
    box(root,`frame.side-crossbar.${x}`,[.022,.022,.452],[x,.215,0],mats.steel,ctx,.002);
    box(root,`frame.basin-support.${x}`,[.022,.028,.452],[x,.837,0],mats.steel,ctx,.002);
  }
  // Faucet reaches exactly Y=1.18: arc centre 1.095 + radius .077 + tube radius .008.
  const arc:P[]=[[.12,.911,-.225],[.12,1.04,-.225],[.12,1.095,-.225]];
  for(let j=1;j<=12;j++){const a=Math.PI-j*Math.PI/12;arc.push([.12,1.095+.077*Math.sin(a),-.148+.077*Math.cos(a)]);}
  arc.push([.12,1.053,-.071]);
  cylinder(root,'faucet.mount',.024,.013,[.12,.9065,-.225],mats.chrome,ctx);
  cylinder(root,'faucet.body',.015,.052,[.12,.932,-.225],mats.chrome,ctx);
  curvePipe(root,'faucet.spout',arc,.008,mats.chrome,ctx,true);
  hollowCylinder(root,'faucet.aerator',.010,.006,.018,[.12,1.056,-.071],mats.chrome,ctx);
  const aerator=mesh(root,'faucet.aerator-recess',new THREE.RingGeometry(.006,.0095,[18,12,8][ctx.lod]),mats.charcoal,[.12,1.047,-.071]);aerator.rotation.x=Math.PI/2;
  const handle=cylinder(root,'faucet.lever-hub',.012,.024,[.155,.932,-.225],mats.chrome,ctx);handle.rotation.z=Math.PI/2;
  lineBox(root,'faucet.lever',[.165,.935,-.225],[.195,.97,-.225],.007,.008,mats.chrome);
  for(const [id,x,material] of [['hot',.095,mats.hot],['cold',.145,mats.cold]] as const){
    cylinder(root,`faucet.${id}-supply-stub`,.009,.082,[x,.855,-.225],mats.brass,ctx);
    cylinder(root,`faucet.${id}-marker`,.010,.009,[x,.823,-.225],material,ctx);
  }
  batchStatic(root,'drain.tailpiece-trap-and-unions',o=>o.name.startsWith('drain.')&&o.material===mats.pvc,mats.pvc);
  batchStatic(root,'frame.steel-structure',o=>o.name.startsWith('frame.')&&o.material===mats.steel,mats.steel);
  batchStatic(root,'frame.adjustable-feet',o=>o.name.startsWith('frame.')&&o.material===mats.rubber,mats.rubber);
  batchStatic(root,'faucet.chrome-assembly',o=>o.name.startsWith('faucet.')&&o.material===mats.chrome,mats.chrome);
  batchStatic(root,'faucet.supply-stubs',o=>o.name.startsWith('faucet.')&&o.material===mats.brass,mats.brass);
  return {root,sockets:[
    {id:'hot',position:[.095,.814,-.225],direction:[0,-1,0],profile:'water',diameter:.018,tags:['hot','inlet','sink']},
    {id:'cold',position:[.145,.814,-.225],direction:[0,-1,0],profile:'water',diameter:.018,tags:['cold','inlet','sink']},
    {id:'drain',position:[0,.5,-.265],direction:[0,0,-1],profile:'drain',diameter:.036,tags:['outlet','sink','rigid']}
  ],colliders:[{id:'basin',type:'box',center:[0,.77,0],size:[.65,.26,.55],role:'solid'},...[-.288,.288].flatMap(x=>[-.226,.226].map(z=>({id:`leg-${x}-${z}`,type:'box' as const,center:[x,.43,z] as Vec3,size:[.026,.86,.026] as Vec3,role:'solid' as const})))],notes:['Rim Y=0.900 m; faucet top Y=1.180 m. Drain is genuinely open and joined to the tailpiece. Small plumbing dimensions are artistic defaults.']};
}

function uprightGeometry(ctx:BuildContext) {
  const shape=rrShape(.027,1.772,.0015,2,0,.886);
  if(ctx.lod<2)for(let y=.09;y<1.71;y+=(ctx.lod===0?.085:.17)){
    const hole=rrShape(.007,.020,.002,1,0,y);const p=new THREE.Path();p.setFromPoints(hole.getPoints().reverse());p.closePath();shape.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false,steps:1});
}
export function buildShelf(ctx:BuildContext):BuiltAsset {
  const root=new THREE.Group();root.name='LU_UtilityShelf';const {mats}=ctx;
  const count=Math.max(2,Math.min(7,Math.round(ctx.shelfCount??5))), surfaces:SurfaceDef[]=[];
  for(const x of [-.585,.585])for(const z of [-.16,.16]){
    const post=mesh(root,`upright.slotted.${x}.${z}`,uprightGeometry(ctx),mats.shelf,[x,.028,z-.002]);
    box(root,`upright.return.${x}.${z}`,[.004,1.772,.027],[x+(x<0?-.0115:.0115),.914,z+(z<0?.0115:-.0115)],mats.shelf,ctx,0);
    cylinder(root,`foot.${x}.${z}`,.015,.028,[x,.014,z],mats.rubber,ctx);
    if(ctx.lod===0){for(const y of [.16,.54,.94,1.34,1.72]){const screw=cylinder(root,`upright.fastener.${x}.${z}.${y}`,.0035,.002,[x,y,z+.003],mats.steel,{...ctx,lod:2});screw.rotation.x=Math.PI/2;}}
    post.userData.component='Slotted steel upright';
  }
  for(let i=0;i<count;i++){
    const y=.12+i*(1.60/(count-1));
    box(root,`deck.${i+1}.surface`,[1.155,.007,.310],[0,y-.0035,0],mats.shelf,ctx,.0015);
    for(const z of [-.151,.151])box(root,`deck.${i+1}.formed-lip.${z}`,[1.155,.027,.008],[0,y-.0135,z],mats.shelf,ctx,0);
    for(const x of [-.574,.574])box(root,`deck.${i+1}.side-support.${x}`,[.009,.027,.310],[x,y-.0135,0],mats.shelf,ctx,0);
    if(ctx.lod===0)for(const x of [-.3,.3])box(root,`deck.${i+1}.underside-stiffener.${x}`,[.014,.012,.292],[x,y-.013,0],mats.shelf,ctx,0);
    surfaces.push({id:`deck-${i+1}`,center:[0,y,0],size:[1.13,.29]});
  }
  lineBox(root,'brace.rear-diagonal-a',[-.57,.07,-.169],[.57,1.76,-.169],.012,.004,mats.shelf);
  lineBox(root,'brace.rear-diagonal-b',[.57,.07,-.169],[-.57,1.76,-.169],.012,.004,mats.shelf);
  const rearRivet=cylinder(root,'brace.crossing-rivet',.006,.006,[0,.915,-.171],mats.steel,ctx);rearRivet.rotation.x=Math.PI/2;
  for(let i=0;i<count;i++)batchStatic(root,`deck.${i+1}.formed-assembly`,o=>o.name.startsWith(`deck.${i+1}.`),mats.shelf);
  batchStatic(root,'uprights.slotted-angle-sections',o=>o.name.startsWith('upright.')&&o.material===mats.shelf,mats.shelf);
  batchStatic(root,'feet.rubber-pads',o=>o.name.startsWith('foot.'),mats.rubber);
  batchStatic(root,'brace.rear-cross',o=>o.name.startsWith('brace.rear-'),mats.shelf);
  batchStatic(root,'hardware.fasteners',o=>o.material===mats.steel,mats.steel);
  return {root,surfaces,sockets:surfaces.map(s=>({id:s.id,position:s.center,direction:[0,1,0],profile:'surface',diameter:0,tags:['shelf','support']})),colliders:[...surfaces.map(s=>({id:s.id,type:'box' as const,center:[0,s.center[1]-.014,0] as Vec3,size:[1.16,.028,.31] as Vec3,role:'solid' as const})),...[-.585,.585].flatMap(x=>[-.16,.16].map(z=>({id:`post-${x}-${z}`,type:'box' as const,center:[x,.9,z] as Vec3,size:[.027,1.8,.027] as Vec3,role:'solid' as const})))],notes:[`${count} shelf decks; each surface publishes clear usable bounds. Rear bracing is at local -Z.`]};
}

function cap(root:THREE.Object3D,name:string,x:number,y:number,z:number,r:number,h:number,mat:Material,ctx:BuildContext){
  cylinder(root,name,r,h,[x,y+h/2,z],mat,ctx);
  if(ctx.lod===0){const group=new THREE.Group();for(let i=0;i<24;i++){const a=i/24*Math.PI*2;box(group,`${name}.rib`,[.0014,h*.75,.0014],[x+(r-.0001)*Math.sin(a),y+h*.5,z+(r-.0001)*Math.cos(a)],mat,ctx,0);}root.add(mergeGroup(group,`${name}.grip-ribs`,mat));}
}
export function buildBottle(ctx:BuildContext):BuiltAsset {
  const root=new THREE.Group();root.name='LU_DetergentBottle';const {mats}=ctx;
  const body=new THREE.Shape();body.moveTo(-.058,.002);body.quadraticCurveTo(-.068,.002,-.068,.019);body.lineTo(-.068,.183);
  body.quadraticCurveTo(-.068,.220,-.047,.228);body.quadraticCurveTo(-.035,.233,-.035,.241);body.lineTo(-.005,.241);
  body.quadraticCurveTo(.012,.231,.037,.225);body.quadraticCurveTo(.068,.217,.068,.186);body.lineTo(.068,.020);body.quadraticCurveTo(.068,.002,.056,.002);body.closePath();
  const handle=rrShape(.024,.105,.011,[7,4,2][ctx.lod],.041,.145);const opening=new THREE.Path();opening.setFromPoints(handle.getPoints().reverse());opening.closePath();body.holes.push(opening);
  const recessShape=rrShape(.060,.104,.008,[5,3,2][ctx.lod],-.023,.126);const recessHole=new THREE.Path();recessHole.setFromPoints(recessShape.getPoints().reverse());recessHole.closePath();body.holes.push(recessHole);
  const geometry=new THREE.ExtrudeGeometry(body,{depth:.086,bevelEnabled:ctx.lod!==2,bevelThickness:ctx.lod===2?0:.002,bevelSize:ctx.lod===2?0:.002,bevelSegments:ctx.lod===0?3:1,curveSegments:[12,6,3][ctx.lod],steps:1});geometry.translate(0,0,-.043);
  mesh(root,'bottle.molded-body-with-open-handle',geometry,mats.teal);
  if(ctx.lod===2){geometry.scale(.14/.136,1, .09/.086);geometry.translate(0,-.002,0);}
  const recessFill=new THREE.ExtrudeGeometry(recessShape,{depth:.0875,bevelEnabled:false,steps:1});recessFill.translate(0,0,-.04375);mesh(root,'bottle.recessed-label-panel',recessFill,mats.teal);
  cylinder(root,'bottle.neck',.016,.017,[-.020,.2475,0],mats.teal,ctx);
  cap(root,'bottle.dosing-cap',-.020,.256,0,.022,.024,mats.cream,ctx);
  const label=rrShape(.0575,.1015,.007,[5,3,2][ctx.lod]);const labelGeo=new THREE.ShapeGeometry(label);mesh(root,'bottle.front-label',labelGeo,mats.label,[-.023,.126,.04385]);
  const rearLabel=mesh(root,'bottle.back-label',new THREE.ShapeGeometry(label),mats.label,[-.023,.126,-.04385]);rearLabel.rotation.y=Math.PI;
  if(ctx.lod===0){const band=rrShape(.048,.002,.001,2);mesh(root,'bottle.label-rule',new THREE.ShapeGeometry(band),mats.teal,[-.023,.100,.04395]);}
  return {root,colliders:selection(.14,.09,.28),notes:['Through-handle is a true extruded opening. Cap is a separate named component.']};
}

function simpleBottle(ctx:BuildContext,pump:boolean):BuiltAsset{
  const root=new THREE.Group();root.name=pump?'LU_PumpDispenser':'LU_RefillBottle';const m=ctx.mats;
  box(root,'bottle.rounded-body',[.075,.161,.065],[0,.0805,0],m.teal,ctx,.018);
  // Shoulders taper continuously into the neck; elliptical cross-section stays within the body envelope.
  const profile=[new THREE.Vector2(.032,.145),new THREE.Vector2(.032,.157),new THREE.Vector2(.028,.168),new THREE.Vector2(.014,.178),new THREE.Vector2(.012,.183)];
  const shoulders=mesh(root,'bottle.shoulders',new THREE.LatheGeometry(profile,[32,16,8][ctx.lod]),m.teal);shoulders.scale.set(1.13,1,.98);
  cylinder(root,'bottle.neck',.012,.014,[0,.184,0],m.teal,ctx);
  if(pump){
    cap(root,'pump.collar',0,.183,0,.018,.012,m.cream,ctx);
    cylinder(root,'pump.stem',.005,.016,[0,.202,0],m.chrome,ctx);
    box(root,'pump.head',[.020,.013,.028],[0,.2185,0],m.cream,ctx,.004);
    box(root,'pump.nozzle',[.011,.010,.040],[0,.218,.0125],m.cream,ctx,.003);
    const outlet=mesh(root,'pump.outlet',new THREE.RingGeometry(.0018,.0038,[12,8,6][ctx.lod]),m.cream,[0,.213,.0285]);outlet.rotation.x=Math.PI/2;
  }else{cap(root,'bottle.cap',0,.185,0,.017,.020,m.cream,ctx);}
  const label=rrShape(.043,.070,.006,3);mesh(root,'bottle.front-label',new THREE.ShapeGeometry(label),m.label,[0,.084,.0326]);
  return {root,colliders:selection(.075,.065,pump?.225:.205),notes:[`Chosen accessory default: 0.075 × 0.065 × ${pump?'0.225':'0.205'} m.`]};
}
export const buildRefillBottle=(ctx:BuildContext)=>simpleBottle(ctx,false);
export const buildPumpBottle=(ctx:BuildContext)=>simpleBottle(ctx,true);

export function buildBasket(ctx:BuildContext):BuiltAsset{
  const root=new THREE.Group();root.name='LU_LaundryBasket';const m=ctx.mats.cream;
  const steps=[7,4,2][ctx.lod];
  box(root,'basket.base',[.486,.014,.286],[0,.007,0],m,ctx,.010);
  const dims=(y:number):[number,number]=>[.480+.094*(y/.282),.280+.094*(y/.282)];
  // Real lattice walls: negative space remains visible through either side at every LOD.
  const bands=ctx.lod===0?[.027,.080,.133,.186,.239,.278]:ctx.lod===1?[.027,.099,.171,.239,.278]:[.027,.133,.239,.278];
  bands.forEach((y,i)=>{
    const [w,d]=dims(y);const thickness=i===bands.length-1?.012:.008;
    mesh(root,`basket.horizontal-band.${i}`,ringGeometry(rr(w+.008,d+.008,.022,steps),rr(w-.008,d-.008,.014,steps),y+thickness/2,thickness),m);
  });
  const walls=new THREE.Group();walls.name='basket.vertical-struts';
  for(const front of [-1,1]){
    const columns=[15,11,7][ctx.lod];
    for(let i=0;i<=columns;i++){
      const fraction=-1+2*i/columns;
      const a:P=[fraction*.235,.014,front*.142];
      const b:P=[fraction*.282,.282,front*.188];
      // Leave broad moulded handles between the upper band and the lip.
      if(Math.abs(fraction)<.27){const t=(.239-.014)/(.282-.014);lineBox(walls,'lattice.front-rib',a,[THREE.MathUtils.lerp(a[0],b[0],t),.239,THREE.MathUtils.lerp(a[2],b[2],t)],.007,.009,m);}
      else lineBox(walls,'lattice.front-rib',a,b,.007,.009,m);
    }
  }
  for(const side of [-1,1]){
    const columns=[9,7,4][ctx.lod];for(let i=0;i<=columns;i++){
      const fraction=-1+2*i/columns;
      lineBox(walls,'lattice.side-rib',[side*.242,.014,fraction*.135],[side*.288,.282,fraction*.180],.009,.007,m);
    }
  }
  root.add(mergeGroup(walls,'basket.connected-perforated-walls',m));
  mesh(root,'basket.continuous-rolled-rim',ringGeometry(rr(.60,.40,.033,steps),rr(.568,.368,.017,steps),.30,.022),m);
  // Broad handles are open spaces bounded by the same unbroken top lip and tapered wall.
  for(const z of [-.186,.186])box(root,`basket.handle-lower-grip.${z}`,[.154,.012,.013],[0,.240,z*.965],m,ctx,.004);
  return {root,colliders:selection(.60,.40,.30),notes:['Open top and connected lattice create true perforations. Basket taper is 94 mm over its 282 mm wall rise.']};
}
export function buildNestedBaskets(ctx:BuildContext):BuiltAsset{
  const source=buildBasket(ctx), root=new THREE.Group();root.name='LU_NestedBaskets';
  for(let i=0;i<3;i++){const basket=i===0?source.root:source.root.clone(true);basket.name=`basket.nested-${i+1}`;basket.position.y=.09*i;root.add(basket);}
  return {root,colliders:selection(.60,.40,.48),notes:['Three identical, unscaled baskets separated by 0.09 m. Triangle cross-sections verify at least 2.4 mm clearance through lower rims; straight wall clearance exceeds 6 mm. Nesting has no contact physics.']};
}

export function buildTowel(ctx:BuildContext):BuiltAsset{
  const root=new THREE.Group();root.name='LU_FoldedTowel';const m=ctx.seed%3===0?ctx.mats.towelTeal:ctx.mats.towel;
  box(root,'towel.lower-fold',[.420,.033,.270],[0,.0165,0],m,ctx,.011);
  box(root,'towel.upper-fold',[.416,.032,.266],[0,.049,0],m,ctx,.011);
  if(ctx.lod<2){
    for(const y of [.014,.035,.055]){curvePipe(root,`towel.fold-edge.${y}`,[[-.197,y,.123],[-.100,y-.0006,.132],[.100,y+.0006,.132],[.197,y,.123]],.0008,m,ctx,false,{segments:ctx.lod===0?12:6,radial:ctx.lod===0?6:4});}
    for(const x of [-.192,.192])box(root,`towel.woven-border.${x}`,[.007,.0008,.240],[x,.0645,0],m,ctx,.0003);
  }
  return {root,colliders:selection(.42,.27,.065),notes:['Folded volume; no cloth simulation. Fabric texture comes from the shared material.']};
}
export function buildTowelStack(ctx:BuildContext):BuiltAsset{
  const count=ctx.towelCount===undefined?3:ctx.towelCount;
  if(!Number.isInteger(count)||count<1||count>5)throw new Error('towelCount must be an integer from 1 to 5.');
  const root=new THREE.Group();root.name='LU_TowelStack';
  for(let i=0;i<count;i++){
    const towel=buildTowel({...ctx,seed:ctx.seed+i}).root;towel.name=`towel.folded-${i+1}`;
    const layerSeed=ctx.seed+(i-1)*97;
    const dx=count===1?0:i===0?-.010:i===count-1?.010:(((layerSeed*1664525+1013904223)>>>0)%1000/1000-.5)*.008;
    const dz=count===1?0:i===0?-.010:i===count-1?.010:0;towel.position.set(dx,i*.065,dz);root.add(towel);
  }
  const width=count===1?.42:.44,depth=count===1?.27:.29,height=count*.065;
  return {root,colliders:selection(width,depth,height),notes:[`${count} reusable towel${count===1?'':'s'}. Envelope ${width.toFixed(2)} × ${depth.toFixed(2)} × ${height.toFixed(3)} m; inner-layer offsets are bounded and seed-derived. towelCount accepts integers 1–5, default 3.`]};
}
