import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createMaterials, disposeGraph, seeded } from './materials';
import { createRoute, assertCompatible, type RouteFamily, type RouteInstance } from './connections';
import type { LaundryKit, AssetInstance } from './core';
import type { Vec3, LODLevel, SavedAsset } from './types';

export interface PrefabPlacement {assetId:string;instanceId:string;position:Vec3;yaw:number;}
export const ROOM_PREFAB={version:1,id:'LU_Room_Standard',units:'meters',cellSizeMeters:1,dimensions:[3,2.4,2.7] as Vec3,placements:[
  {assetId:'LU_Washer_FrontLoad',instanceId:'room_washer',position:[-.60,0,-.60],yaw:0},
  {assetId:'LU_Dryer_ElectricVented',instanceId:'room_dryer',position:[.08,0,-.60],yaw:0},
  {assetId:'LU_UtilitySink',instanceId:'room_sink',position:[.82,0,-.65],yaw:0},
  {assetId:'LU_UtilityShelf',instanceId:'room_shelf',position:[-1.235,0,-.25],yaw:Math.PI/2},
  {assetId:'LU_LaundryBasket',instanceId:'room_basket',position:[-1,0,.83],yaw:0},
] as PrefabPlacement[]};
export interface RoomPrefabInstance {root:THREE.Group;assets:AssetInstance[];routes:RouteInstance[];connections:{id:string;from:[string,string];to:[string,string];family:RouteFamily}[];walls:THREE.Group;architecture:THREE.Group;entryDoor:THREE.Group;doorOpen:number;setDoor(openness:number):void;setWalls(mode:'cutaway'|'hidden'|'full'):void;setLOD(lod:LODLevel|null):void;serialize():object;release():void;}

function architecture():{root:THREE.Group;walls:THREE.Group;right:THREE.Group}{
  const root=new THREE.Group();root.name='Room architecture';const walls=new THREE.Group();walls.name='Cutaway walls';root.add(walls);const right=new THREE.Group();right.name='Right wall and door';walls.add(right);
  const wallMat=new THREE.MeshStandardMaterial({name:'plaster',color:0xd8d6ca,roughness:.91});
  const edgeMat=new THREE.MeshStandardMaterial({name:'wall cut edge',color:0xf2eee2,roughness:.8});
  const grout=new THREE.MeshStandardMaterial({name:'tile grout',color:0xa6aaa0,roughness:.94});
  const trim=new THREE.MeshStandardMaterial({name:'painted trim',color:0x697b70,roughness:.61});
  const add=(parent:THREE.Group,size:Vec3,pos:Vec3,mat:THREE.Material,name:string)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.position.fromArray(pos);m.name=name;m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  add(root,[3.16,.11,2.56],[0,-.067,0],edgeMat,'Floor slab');add(root,[3,.014,2.4],[0,-.006,0],grout,'Tile bed');
  const tileGeo=new RoundedBoxGeometry(.296,.012,.296,1,.0025),tileMat=new THREE.MeshStandardMaterial({name:'porcelain tile',color:0xc3c4b8,roughness:.76});
  const tiles=new THREE.InstancedMesh(tileGeo,tileMat,80);tiles.name='Floor · 300 mm tile grid';tiles.receiveShadow=true;const matrix=new THREE.Matrix4(),random=seeded(17),color=new THREE.Color();
  for(let z=0;z<8;z++)for(let x=0;x<10;x++){matrix.makeTranslation(-1.35+x*.3,-.002,-1.05+z*.3);tiles.setMatrixAt(z*10+x,matrix);color.setRGB(.84+random()*.04,.85+random()*.04,.80+random()*.04);tiles.setColorAt(z*10+x,color);}root.add(tiles);
  // The rear wall is an extruded shape with actual openings for exhaust and drains.
  const shape=new THREE.Shape();shape.moveTo(-1.5,0);shape.lineTo(1.5,0);shape.lineTo(1.5,2.7);shape.lineTo(-1.5,2.7);shape.closePath();
  for(const [x,y,r]of [[.08,.20,.057],[.82,.47,.027],[-.175,.60,.023]]){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);shape.holes.push(p);}
  const back=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false,curveSegments:28}),wallMat);back.name='Rear wall with service passages';back.position.z=-1.28;back.receiveShadow=back.castShadow=true;walls.add(back);
  add(walls,[.08,2.7,2.48],[-1.54,1.35,-.04],wallMat,'Left wall');
  add(walls,[3.16,.045,.10],[0,2.7,-1.24],edgeMat,'Rear cut edge');add(walls,[.10,.045,2.48],[-1.54,2.7,-.04],edgeMat,'Left cut edge');
  add(walls,[3,.09,.023],[0,.045,-1.188],trim,'Rear skirting');add(walls,[.023,.09,2.4],[-1.488,.045,0],trim,'Left skirting');
  add(right,[.08,2.7,1.1575],[1.54,1.35,-.62125],wallMat,'Right rear wall');add(right,[.08,.6,1.005],[1.54,2.4,.46],wallMat,'Door header');add(right,[.08,2.7,.2375],[1.54,1.35,1.08125],wallMat,'Right front pier');
  for(const z of [-.025,.945])add(right,[.11,2.14,.035],[1.505,1.07,z],trim,'Door frame');add(right,[.11,.035,1.005],[1.505,2.13,.46],trim,'Door lintel');
  const door=new THREE.Group();door.name='Room door hinge';door.position.set(1.50,0,-.0075);right.add(door);add(door,[.035,2.08,.93],[0,1.04,.465],trim,'Room door');add(door,[.012,.025,.07],[-.025,1,.81],new THREE.MeshStandardMaterial({color:0xa6aca6,metalness:1,roughness:.3}),'Door lever');
  const lampMat=new THREE.MeshStandardMaterial({name:'opal light diffuser',color:0xfcf7e6,emissive:0xfff3dc,emissiveIntensity:.8,roughness:.4});
  add(walls,[1.12,.055,.13],[.1,2.43,-1.12],trim,'Light mount');add(walls,[1.05,.034,.14],[.1,2.412,-1.10],lampMat,'Utility light');
  return {root,walls,right};
}

export function createRoom(kit:LaundryKit,options:{seed?:number;clutter?:number;finish?:'reference'|'graphite'|'clay';wear?:number;cellSizeMeters?:number;doorOpen?:number}={}):RoomPrefabInstance{
  const root=new THREE.Group();root.name='LU_Room_Standard';const arch=architecture();root.add(arch.root);const assets:AssetInstance[]=[],routes:RouteInstance[]=[],connections:RoomPrefabInstance['connections']=[];const byId=new Map<string,AssetInstance>();
  const add=(assetId:string,instanceId:string,position:Vec3,yaw=0)=>{const i=kit.create(assetId,{instanceId,seed:options.seed??42,wear:options.wear??.12,finish:options.finish});i.root.position.fromArray(position);i.root.rotation.y=yaw;root.add(i.root);assets.push(i);byId.set(instanceId,i);return i;};
  for(const p of ROOM_PREFAB.placements)add(p.assetId,p.instanceId,p.position,p.yaw);
  const shelf=byId.get('room_shelf')!;shelf.root.updateMatrixWorld(true);
  const clutter=Math.max(0,Math.min(1,options.clutter??.85));
  if(clutter>0){const onShelf=(assetId:string,id:string,deck:number,x:number,z:number)=>{const surface=shelf.surfaces[deck];if(!surface)return;const p=new THREE.Vector3(x,surface.center[1],z).applyMatrix4(shelf.root.matrixWorld);return add(assetId,id,p.toArray() as Vec3,Math.PI/2);};
    onShelf('LU_TowelStack','shelf_towels_1',1,-.27,0);onShelf('LU_TowelStack','shelf_towels_2',1,.27,0);onShelf('LU_TowelStack','shelf_towels_3',2,-.27,0);
    onShelf('LU_DetergentBottle','shelf_detergent_1',4,-.34,0);onShelf('LU_DetergentBottle','shelf_detergent_2',4,-.13,0);onShelf('LU_RefillBottle','shelf_refill',4,.08,0);onShelf('LU_PumpDispenser','shelf_pump',4,.22,0);
    if(clutter>.5){onShelf('LU_FoldedTowel','shelf_towel_4',3,-.25,0);onShelf('LU_FoldedTowel','shelf_towel_5',3,.25,0);onShelf('LU_PumpDispenser','shelf_pump_2',2,.23,0);}
  }
  add('LU_WasherSupplyBox','wall_supply',[-.64,1.03,-1.195]);add('LU_DrainStandpipe','wall_standpipe',[-.23,.68,-1.195]);
  add('LU_PowerOutlet','wall_washer_power',[-.95,1.07,-1.195]);add('LU_PowerOutlet','wall_dryer_power',[.34,1.07,-1.195]);
  add('LU_ExhaustSleeve','wall_exhaust',[.08,.20,-1.195]);add('LU_SinkSupplyValves','wall_sink_supply',[.82,.70,-1.195]);add('LU_WallDrainConnector','wall_sink_drain',[.82,.47,-1.195]);
  root.updateMatrixWorld(true);const mats=createMaterials(options.finish,.12);
  // Sample smooth centerlines once. Short straight seats keep couplings aligned with sockets.
  const smoothSpan=(a:Vec3,b:Vec3,ad:Vec3,bd:Vec3,family:RouteFamily):Vec3[]=>{
    const lead=family==='exhaust'?.005:.01,handle=family==='exhaust'?.07:family==='rigid'?.08:family==='power'?.13:.12;
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),out=new THREE.Vector3(...ad),into=new THREE.Vector3(...bd);
    const p=start.clone().addScaledVector(out,lead),q=end.clone().addScaledVector(into,lead);
    const curve=new THREE.CubicBezierCurve3(p,p.clone().addScaledVector(out,handle),q.clone().addScaledVector(into,handle),q);
    return [start.toArray() as Vec3,start.clone().addScaledVector(out,lead*.5).toArray() as Vec3,...curve.getSpacedPoints(32).map(p=>p.toArray() as Vec3),end.clone().addScaledVector(into,lead*.5).toArray() as Vec3,end.toArray() as Vec3];
  };
  // Faucet stubs and wall valves both receive downward-travelling hose ends. Two broad
  // return bends supply service slack without a cramped kink beneath either coupling.
  const sinkSupplyLoop=(a:Vec3,b:Vec3):Vec3[]=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),horizontal=end.clone().sub(start).setY(0),radius=horizontal.length()/4;horizontal.normalize();
    const points=[start.clone()],lower=.65,upper=.80;
    const line=(target:THREE.Vector3)=>{const p=points[points.length-1],steps=Math.max(1,Math.ceil(p.distanceTo(target)/.012));for(let i=1;i<=steps;i++)points.push(p.clone().lerp(target,i/steps));};
    line(new THREE.Vector3(start.x,lower,start.z));
    for(let i=1;i<=32;i++){const t=i*Math.PI/32;points.push(new THREE.Vector3(start.x,lower,start.z).addScaledVector(horizontal,radius-radius*Math.cos(t)).add(new THREE.Vector3(0,-radius*Math.sin(t),0)));}
    line(new THREE.Vector3(start.x,upper,start.z).addScaledVector(horizontal,2*radius));
    for(let i=1;i<=32;i++){const t=i*Math.PI/32;points.push(new THREE.Vector3(start.x,upper,start.z).addScaledVector(horizontal,3*radius-radius*Math.cos(t)).add(new THREE.Vector3(0,radius*Math.sin(t),0)));}
    line(end);return points.map(p=>p.toArray() as Vec3);
  };
  const connect=(id:string,from:[string,string],to:[string,string],family:RouteFamily,middle:Vec3[]=[],insertion=0)=>{
    const a=byId.get(from[0])!.getConnection(from[1]),b=byId.get(to[0])!.getConnection(to[1]);assertCompatible(a,b,family);
    const endpoint=new THREE.Vector3(...b.position).addScaledVector(new THREE.Vector3(...b.direction),-insertion).toArray() as Vec3;
    const points=middle.length?[a.position,...middle,endpoint]:smoothSpan(a.position,endpoint,a.direction,b.direction,family);
    const r=createRoute({id,family,points,mats,lod:0});r.root.name=id;root.add(r.root);routes.push(r);connections.push({id,from,to,family});
  };
  connect('washer_hot',['room_washer','water-hot'],['wall_supply','hot'],'supply-hot');
  connect('washer_cold',['room_washer','water-cold'],['wall_supply','cold'],'supply-cold');
  const drainHook:Vec3[]=[[-.43,.56,-.98],[-.43,.56,-1.035]];
  for(let i=1;i<=16;i++){const t=i*Math.PI/32;drainHook.push([-.43,.635-.075*Math.cos(t),-1.035-.075*Math.sin(t)]);}
  drainHook.push([-.43,.80,-1.11],[-.43,.98,-1.11]);
  for(let i=1;i<=32;i++){const t=i*Math.PI/32;drainHook.push([-.3525-.0775*Math.cos(t),.98+.0775*Math.sin(t),-1.11]);}
  drainHook.push([-.275,.961,-1.11]);
  connect('washer_drain',['room_washer','drain'],['wall_standpipe','receiving'],'drain',drainHook,.018);
  connect('dryer_exhaust',['room_dryer','exhaust'],['wall_exhaust','exhaust'],'exhaust');
  connect('washer_power',['room_washer','power'],['wall_washer_power','lower'],'power',[[-.37,.755,-1.03],[-.43,.48,-1.07],[-.94,.48,-1.07],[-.95,1.035,-1.08]]);
  connect('dryer_power',['room_dryer','power'],['wall_dryer_power','lower'],'power');
  // Sink factories expose faucet supplies and their trap outlet. These routes stay behind the open frame.
  const sink=byId.get('room_sink')!;
  const hot=sink.sockets.find(s=>s.profile==='water'&&s.tags.includes('hot'));
  const cold=sink.sockets.find(s=>s.profile==='water'&&s.tags.includes('cold'));
  const drain=sink.sockets.find(s=>s.profile==='drain'&&s.direction[2]<0);
  if(!hot||!cold||!drain)throw new Error('The room sink must expose hot, cold, and rear-facing drain sockets.');
  for(const [s,temperature]of [[hot,'hot'],[cold,'cold']] as const){const a=sink.getConnection(s.id),b=byId.get('wall_sink_supply')!.getConnection(temperature);connect(`sink_${temperature}`,['room_sink',s.id],['wall_sink_supply',temperature],`supply-${temperature}`,sinkSupplyLoop(a.position,b.position).slice(1,-1));}
  connect('sink_waste',['room_sink',drain.id],['wall_sink_drain','drain'],'rigid');
  // Extend the three wall-facing sockets through the matching real wall openings.
  // These host-room passages end 5 mm outside the 80 mm wall; they are not extra appliances.
  for(const [id,instance,socketId,family,radius]of [
    ['exhaust_wall_passage','wall_exhaust','wallPassage','exhaust',.05],
    ['sink_wall_passage','wall_sink_drain','wallPassage','rigid',.019],
    ['standpipe_wall_passage','wall_standpipe','wallDrain','rigid',.023],
  ] as const){const s=byId.get(instance)!.getConnection(socketId),end:[number,number,number]=[s.position[0],s.position[1],-1.285];const r=createRoute({id,family,points:[s.position,end],radius,mats,lod:0});r.root.userData.roomServicePassage=true;root.add(r.root);routes.push(r);}
  let released=false;
  const result:RoomPrefabInstance={root,assets,routes,connections,walls:arch.walls,architecture:arch.root,entryDoor:arch.root.getObjectByName('Room door hinge') as THREE.Group,doorOpen:1,
    setDoor(openness){if(!Number.isFinite(openness))throw new Error('Door openness must be finite.');this.doorOpen=Math.max(0,Math.min(1,openness));this.entryDoor.rotation.y=this.doorOpen*Math.PI/2;},
    setWalls(mode){arch.walls.visible=mode!=='hidden';arch.right.visible=mode==='full';},
    setLOD(lod){for(const a of assets)a.setLOD(lod);for(const r of routes)r.rebuild(r.definition.points,lod??1);},
    serialize(){return {prefabId:ROOM_PREFAB.id,version:1,units:'meters',cellSizeMeters:options.cellSizeMeters??1,dimensions:ROOM_PREFAB.dimensions,seed:options.seed??42,clutter,placements:assets.map(a=>a.serialize()),connections,routes:routes.map(r=>r.definition),entryDoor:{openness:this.doorOpen,hinge:[1.50,0,-.0075],axis:'+Y',maxAngleRadians:Math.PI/2,clearWidth:.935,swing:'outward',collider:{type:'box',center:[0,1.04,.465],size:[.035,2.08,.93],role:'solid'}},unloadedCyclePolicy:'pause'};},
    release(){if(released)return;released=true;for(const r of routes)r.release();for(const a of assets)a.release();disposeGraph(arch.root,Object.values(mats));root.removeFromParent();}
  };result.setWalls('cutaway');result.setDoor(options.doorOpen??1);return result;
}

export function restoreRoomState(room:RoomPrefabInstance,records:SavedAsset[]){
  // Validate in fresh instances first is the caller's responsibility when restoring external documents.
  const map=new Map(room.assets.map(a=>[a.instanceId,a]));for(const record of records){const i=map.get(record.instanceId);if(i)i.restore(record);}
}
