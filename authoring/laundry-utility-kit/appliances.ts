import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BuildContext, BuiltAsset, ColliderDef, MaterialName, SocketDef, Vec3 } from './types';

/** Canonical closed appliance envelope: X ±.30, Z ±.325, Y 0.. .85.
 * Front +Z. All moving groups are direct children with invariant semantic pivots.
 * Fine drum holes are a reusable, exportable alpha mask on an open cylinder.
 */
const FRONT = .281;
const CY = .442;
type Parent = THREE.Object3D;
type M = THREE.Material;

function mesh(parent: Parent, name: string, geo: THREE.BufferGeometry, material: M, p: Vec3 = [0,0,0]) {
  const m = new THREE.Mesh(geo, material); m.name = name; m.position.set(...p);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function box(parent: Parent, name: string, size: Vec3, p: Vec3, mat: M, bevel = 0, lod = 0) {
  const geo = bevel && lod < 2
    ? new RoundedBoxGeometry(...size, 1, Math.min(bevel, ...size.map(v => v * .45)))
    : new THREE.BoxGeometry(...size);
  return mesh(parent,name,geo,mat,p);
}
function cylinder(parent: Parent, name: string, r: number, length: number, p: Vec3, mat: M, n: number, axis: 'y'|'z'='z') {
  const g = new THREE.CylinderGeometry(r,r,length,n);
  if(axis === 'z') g.rotateX(Math.PI / 2);
  return mesh(parent,name,g,mat,p);
}
function torus(parent: Parent, name: string, radius: number, tube: number, p: Vec3, mat: M, n: number) {
  return mesh(parent,name,new THREE.TorusGeometry(radius,tube,6,n),mat,p);
}
function latheZ(parent: Parent, name: string, profile: [number,number][], p: Vec3, mat: M, n: number) {
  const g = new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),n);
  g.rotateX(Math.PI/2); return mesh(parent,name,g,mat,p);
}
function tube(parent: Parent, name: string, outer: number, inner: number, back: number, front: number, p: Vec3, mat: M, n: number) {
  return latheZ(parent,name,[[outer,back],[outer,front],[inner,front],[inner,back],[outer,back]],p,mat,n);
}
function roundPath(shape: THREE.Shape|THREE.Path, x: number, y: number, w: number, h: number, r: number) {
  shape.moveTo(x+r,y); shape.lineTo(x+w-r,y); shape.quadraticCurveTo(x+w,y,x+w,y+r);
  shape.lineTo(x+w,y+h-r); shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  shape.lineTo(x+r,y+h); shape.quadraticCurveTo(x,y+h,x,y+h-r);
  shape.lineTo(x,y+r); shape.quadraticCurveTo(x,y,x+r,y);
}
function panel(parent: Parent,name: string,w: number,h: number,y: number,z: number,depth: number,mat:M,n:number,holes:{x:number;y:number;r?:number;w?:number;h?:number}[] = []) {
  const s = new THREE.Shape(); roundPath(s,-w/2,y-h/2,w,h,.006);
  for (const hole of holes) {
    const p = new THREE.Path();
    if(hole.r) {
      // Explicit circle tessellation decouples aperture quality from tiny corner curves.
      for(let i=0;i<=n;i++) {
        const a=-i/n*Math.PI*2,x=hole.x+Math.cos(a)*hole.r,y=hole.y+Math.sin(a)*hole.r;
        if(i===0)p.moveTo(x,y);else p.lineTo(x,y);
      }
    }
    else roundPath(p,hole.x-(hole.w??0)/2,hole.y-(hole.h??0)/2,hole.w??0,hole.h??0,.005);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:n>=40?4:n>=20?3:2});
  return mesh(parent,name,g,mat,[0,0,z]);
}
function outline(parent:Parent,name:string,w:number,h:number,p:Vec3,mat:M,t=.003) {
  box(parent,`${name}-top`,[w,t,t],[p[0],p[1]+h/2,p[2]],mat);
  box(parent,`${name}-bottom`,[w,t,t],[p[0],p[1]-h/2,p[2]],mat);
  box(parent,`${name}-left`,[t,h,t],[p[0]-w/2,p[1],p[2]],mat);
  box(parent,`${name}-right`,[t,h,t],[p[0]+w/2,p[1],p[2]],mat);
}
function screw(parent: Parent, name:string, p:Vec3, mat:M, n:number) {
  cylinder(parent,name,.0032,.002,p,mat,n);
}
function screwArray(parent: Parent,name: string,w:number,h:number,x:number,y:number,z:number,mat:M,n:number) {
  [-1,1].forEach(a=>[-1,1].forEach(b=>screw(parent,`${name}-${a}-${b}`,[x+a*w/2,y+b*h/2,z],mat,n)));
}
function digit(parent:Parent,name:string,x:number,y:number,z:number,value:number,mat:M,scale=.016) {
  const enabled = [[0,1,2,4,5,6],[2,5],[0,2,3,4,6],[0,2,3,5,6],[1,2,3,5],[0,1,3,5,6],[0,1,3,4,5,6],[0,2,5],[0,1,2,3,4,5,6],[0,1,2,3,5,6]][value];
  const segs = [[0,1,1,0],[-.5,.5,0,1],[.5,.5,0,1],[0,0,1,0],[-.5,-.5,0,1],[.5,-.5,0,1],[0,-1,1,0]];
  for(const i of enabled){const s=segs[i];box(parent,`${name}-${i}`,[s[2]?scale*.7:scale*.09,s[3]?scale*.72:scale*.09,.0006],[x+s[0]*scale,y+s[1]*scale,z],mat);}
}
function display(parent:Parent,ctx:BuildContext,dryer:boolean) {
  const {mats,lod}=ctx; const x=dryer?.105:.15;
  box(parent,'control-display-bezel',[.178,.059,.009],[x,.784,.278],mats.charcoal,.003,lod);
  box(parent,'control-display-glass',[.149,.039,.0015],[x,.787,.2835],mats.black,.002,lod);
  if(lod<2) {
    digit(parent,'cycle-time-0',x-.028,.788,.2845,0,mats.display,.012);
    digit(parent,'cycle-time-4',x+.006,.788,.2845,dryer?3:4,mats.display,.012);
    digit(parent,'cycle-time-2',x+.027,.788,.2845,dryer?0:2,mats.display,.012);
    cylinder(parent,'display-colon-a',.0011,.001,[x-.011,.792,.2848],mats.display,6);
    cylinder(parent,'display-colon-b',.0011,.001,[x-.011,.784,.2848],mats.display,6);
    for(let i=0;i<4;i++) box(parent,`program-key-${i}`,[.018,.005,.002],[x-.06+i*.04,.752,.282],mats.charcoal,.001,lod);
  }
}
function knob(parent:Parent,ctx:BuildContext,x:number) {
  const {mats,lod}=ctx,n=[48,24,16][lod];
  cylinder(parent,'selector-recess',.031,.002,[x,.786,.275],mats.rubber,n);
  cylinder(parent,'selector-metal-ring',.028,.012,[x,.786,.284],mats.brushed,n);
  cylinder(parent,'selector-face',.025,.004,[x,.786,.291],mats.enamel,n);
  box(parent,'selector-index',[.002,.009,.001],[x,.802,.2935],mats.charcoal);
  if(lod===0) for(let i=0;i<12;i++) {
    const a=(i/12)*Math.PI*2;
    const tick=box(parent,`selector-tick-${i}`,[.0014,.0045,.0005],[x+Math.sin(a)*.038,.786+Math.cos(a)*.038,.278],mats.charcoal);
    tick.rotation.z=-a;
  }
}
function cabinet(ctx:BuildContext,dryer:boolean) {
  const {mats,lod}=ctx; const n=[48,28,16][lod]; const root=new THREE.Group();root.name=dryer?'LU_Dryer_ElectricVented':'LU_Washer_FrontLoad';
  box(root,'cabinet-left-side',[.012,.79,.588],[-.294,.445,-.012],mats.enamel,.003,lod);
  box(root,'cabinet-right-side',[.012,.79,.588],[.294,.445,-.012],mats.enamel,.003,lod);
  box(root,'cabinet-top',[.6,.018,.59],[0,.841,-.01],mats.enamel,.003,lod);
  box(root,'cabinet-base',[.584,.018,.57],[0,.048,-.01],mats.charcoal,.003,lod);
  box(root,'cabinet-front-plinth',[.586,.029,.025],[0,.064,.261],mats.enamel,.003,lod);
  panel(root,'front-fascia-with-loading-aperture',.586,.66,.405,.260,.015,mats.enamel,n,[
    {x:0,y:CY,r:dryer?.200:.196}, ...(!dryer?[{x:.211,y:.118,w:.099,h:.089}]:[])
  ]);
  // A genuine rectangular drawer opening, bordered by four header pieces.
  if(dryer) box(root,'control-header',[.582,.093,.025],[0,.783,.26],mats.enamel,.003,lod);
  else {
    box(root,'header-right',[.377,.093,.025],[.1025,.783,.260],mats.enamel,.003,lod);
    box(root,'header-left-jamb',[.013,.093,.025],[-.285,.783,.260],mats.enamel,.002,lod);
    box(root,'header-upper-rail',[.197,.012,.025],[-.18,.8235,.260],mats.enamel,.002,lod);
    box(root,'header-lower-rail',[.197,.013,.025],[-.18,.743,.260],mats.enamel,.002,lod);
    box(root,'drawer-pocket-back',[.189,.061,.006],[-.182,.781,.102],mats.charcoal);
    box(root,'drawer-pocket-left',[.004,.06,.16],[-.279,.78,.183],mats.charcoal);
    box(root,'drawer-pocket-right',[.004,.06,.16],[-.085,.78,.183],mats.charcoal);
    box(root,'drawer-pocket-bottom',[.19,.004,.16],[-.182,.750,.183],mats.charcoal);
  }
  box(root,'header-separation-gap',[.585,.002,.003],[0,.734,.276],mats.rubber);
  panel(root,'rear-service-panel',.573,.761,.431,-.305,.009,mats.steel,n,dryer?[{x:0,y:.155,r:.052}]:[]);
  if(lod<2) {
    outline(root,'rear-stamped-perimeter',.516,.661,[0,.434,-.307],mats.brushed,.005);
    outline(root,'rear-lower-service-outline',.43,.251,[0,.271,-.309],mats.brushed,.003);
    box(root,'rear-upper-stamped-band',[.48,.006,.004],[0,.664,-.309],mats.brushed);
    for(const x of [-.182,-.09,.09,.182]) box(root,`rear-stamped-rib-${x}`,[.009,.18,.003],[x,.52,-.310],mats.brushed,.004,lod);
    if(lod===0) screwArray(root,'rear-perimeter-screw',.54,.714,0,.43,-.312,mats.chrome,8);
    // Side pressings remain inside the rigid envelope.
    for(const s of [-1,1])for(const z of [-.15,.012,.17]) {
      const rib=box(root,`side-pressing-${s}-${z}`,[.001,.57,.055],[s*.2996,.446,z],mats.enamel,.0004,lod);
      rib.userData.detail='stamped side-panel channel';
      if(lod===0)box(root,`side-pressing-shadow-${s}-${z}`,[.0005,.54,.0013],[s*.300,.45,z-.025],mats.steel);
    }
    box(root,'top-seam-left',[.002,.002,.56],[-.287,.831,-.01],mats.steel);
    box(root,'top-seam-right',[.002,.002,.56],[.287,.831,-.01],mats.steel);
  }
  for(const x of [-.247,.247])for(const z of [-.242,.24]) {
    cylinder(root,`leveling-foot-${x}-${z}`,.023,.016,[x,.008,z],mats.rubber,12,'y');
    cylinder(root,`leveling-stem-${x}-${z}`,.008,.031,[x,.0305,z],mats.steel,8,'y');
    if(lod===0)cylinder(root,`leveling-locknut-${x}-${z}`,.014,.005,[x,.037,z],mats.brushed,6,'y');
  }
  knob(root,ctx,dryer?-.174:-.030);display(root,ctx,dryer);
  if(dryer&&lod<2) {
    box(root,'lower-exhaust-grille-recess',[.136,.088,.006],[.199,.123,.278],mats.charcoal,.003,lod);
    for(let i=0;i<9;i++)box(root,`lower-exhaust-louver-${i}`,[.124,.004,.008],[.199,.086+i*.009,.283],mats.steel);
  }
  return root;
}
function perforatedMaterial(ctx:BuildContext):THREE.MeshStandardMaterial {
  const m=ctx.mats.brushed.clone();m.name=`drum-perforated-steel-LOD${ctx.lod}`;m.side=THREE.DoubleSide;
  if(ctx.lod<2) {
    const size=32, bytes=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
      const d=Math.hypot(x-15.5,y-15.5),v=d<4.8?0:255,i=(y*size+x)*4;
      bytes[i]=v;bytes[i+1]=v;bytes[i+2]=v;bytes[i+3]=255;
    }
    const tex=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
    tex.name='drum-hole-alpha-tile';tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(ctx.lod===0?38:26,ctx.lod===0?13:9);tex.needsUpdate=true;
    tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.colorSpace=THREE.NoColorSpace;
    m.alphaMap=tex;m.alphaTest=.45;
  }
  return m;
}
function loadingAssembly(root:THREE.Group,ctx:BuildContext,dryer:boolean) {
  const {mats,lod}=ctx,n=lod===0?(dryer?56:64):lod===1?32:16;const r=dryer?.189:.184;
  const drum=new THREE.Group();drum.name='drumPivot';drum.position.set(0,CY,0);root.add(drum);
  // The surrounding tub is stationary; the separately parented drum alone rotates.
  tube(root,'stationary-tub-shell',.215,.207,-.255,.225,[0,CY,0],mats.charcoal,n);
  const drumGeo=new THREE.CylinderGeometry(r,r,.425,n,1,true);drumGeo.rotateX(Math.PI/2);
  mesh(drum,'open-front-perforated-drum',drumGeo,perforatedMaterial(ctx),[0,0,-.023]);
  tube(drum,'drum-front-rolled-rim',r+.0015,r-.003,.185,.193,[0,0,0],mats.brushed,n);
  cylinder(drum,'drum-recessed-rear',r,.004,[0,0,-.238],mats.brushed,n);
  if(lod<2) {
    torus(drum,'drum-rear-pressed-ridge',r*.73,.003,[0,0,-.233],mats.steel,n);
    torus(drum,'drum-rear-hub-emboss',.049,.004,[0,0,-.23],mats.brushed,n);
    cylinder(drum,'drum-center-hub',.026,.011,[0,0,-.229],mats.steel,24);
  }
  for(let i=0;i<3;i++) {
    const angle=i*Math.PI*2/3;
    const lifter=box(drum,`drum-lifter-${i+1}`,[dryer?.032:.039,.024,dryer?.383:.343],[Math.sin(angle)*(r-.015),Math.cos(angle)*(r-.015),-.014],mats.brushed,.010,lod);
    lifter.rotation.z=-angle;
    if(lod===0) for(let j=0;j<5;j++) {
      const notch=box(drum,`lifter-crease-${i}-${j}`,[.017,.0015,.002],[Math.sin(angle)*(r-.028),Math.cos(angle)*(r-.028),-.15+j*.066],mats.steel);
      notch.rotation.z=-angle;
    }
  }
  if(dryer) {
    tube(root,'stationary-front-seal',.206,.190,.212,.270,[0,CY,0],mats.rubber,n);
    torus(root,'dryer-seal-lip',.197,.004,[0,CY,.271],mats.rubber,n);
  } else {
    latheZ(root,'stationary-folded-rubber-bellows',[
      [.208,.268],[.195,.272],[.188,.263],[.181,.249],[.183,.239],[.195,.231],
      [.197,.220],[.188,.210],[.181,.203],[.180,.191],[.186,.188],[.193,.205],
      [.203,.220],[.205,.239],[.208,.268]
    ],[0,CY,0],mats.rubber,n);
    torus(root,'bellows-clamping-wire',.205,.0018,[0,CY,.268],mats.steel,n);
  }
  const door=new THREE.Group();door.name='doorHinge';door.position.set(-.232,CY,FRONT);root.add(door);
  cylinder(root,'hinge-top-pin',.005,.035,[-.232,CY+.052,.285],mats.steel,12,'y');
  cylinder(root,'hinge-lower-pin',.005,.035,[-.232,CY-.052,.285],mats.steel,12,'y');
  box(root,'hinge-stationary-bracket',[.034,.144,.013],[-.234,CY,.277],mats.steel,.003,lod);
  const center:Vec3=[.232,0,.008];
  latheZ(door,'door-outer-enamel-ring',[
    [.185,-.009],[.204,-.012],[.216,-.006],[.222,.005],[.220,.014],[.210,.024],
    [.187,.025],[.179,.018],[.178,.005],[.185,-.009]
  ],center,mats.enamel,n);
  tube(door,'door-inner-dark-retaining-ring',.181,.171,-.001,.013,[.232,0,.014],mats.charcoal,n);
  torus(door,'door-brushed-trim',.209,.004,[.232,0,.031],mats.brushed,n);
  latheZ(door,'door-curved-glass-bowl',[
    [0,-.090],[.045,-.089],[.09,-.082],[.129,-.062],[.155,-.033],[.173,-.006],
    [.176,.002],[.174,.005],[.170,-.003],[.152,-.031],[.126,-.059],[.087,-.079],
    [.043,-.086],[0,-.087]
  ],[.232,0,.018],mats.glass,n);
  const handle=box(door,'door-handle',[.027,.107,.014],[.434,-.004,.037],mats.charcoal,.006,lod);
  handle.rotation.z=-.04;
  box(door,'door-latch-tongue',[.018,.021,.018],[.442,0,-.007],mats.steel,.002,lod);
  box(root,'door-latch-strike',[.016,.027,.005],[.228,CY,.273],mats.charcoal,.002,lod);
  if(lod===0) {
    screwArray(door,'inner-door-screw',.274,.274,.232,0,.025,mats.steel,8);
    box(door,'door-hinge-cover',[.024,.115,.018],[.009,0,.006],mats.enamel,.004,lod);
  }
  return {door,drum};
}
function washerDrawer(root:THREE.Group,ctx:BuildContext) {
  const {mats,lod}=ctx;const drawer=new THREE.Group();drawer.name='detergentDrawer';drawer.position.set(-.182,.781,.277);root.add(drawer);
  box(drawer,'detergent-drawer-front',[.184,.061,.011],[0,0,0],mats.enamel,.003,lod);
  box(drawer,'detergent-drawer-pull-recess',[.128,.008,.002],[0,-.023,.006],mats.charcoal,.002,lod);
  box(drawer,'drawer-tray-bottom',[.171,.004,.145],[0,-.024,-.077],mats.cream,.001,lod);
  for(const x of [-.084,.084])box(drawer,`drawer-tray-side-${x}`,[.003,.041,.145],[x,-.005,-.077],mats.cream);
  box(drawer,'drawer-tray-rear',[.171,.041,.003],[0,-.005,-.148],mats.cream);
  for(const x of [-.032,.028])box(drawer,`drawer-compartment-divider-${x}`,[.003,.033,.137],[x,-.009,-.077],mats.cream);
  box(drawer,'softener-compartment-siphon',[.037,.015,.037],[.055,-.011,-.111],mats.teal,.003,lod);
  if(lod<2)for(let i=0;i<3;i++)box(drawer,`drawer-front-legends-${i}`,[.017,.0012,.0003],[-.05+i*.034,.018,.0057],mats.steel);
  return drawer;
}
function washerHatch(root:THREE.Group,ctx:BuildContext) {
  const {mats,lod}=ctx,n=[32,20,12][lod];
  box(root,'service-access-pocket',[.105,.096,.035],[.21,.118,.236],mats.charcoal,.003,lod);
  cylinder(root,'pump-filter-access-body',.03,.027,[.212,.117,.253],mats.pvc,n);
  cylinder(root,'pump-filter-access-cap',.026,.005,[.212,.117,.269],mats.cream,n);
  box(root,'pump-filter-cap-grip',[.008,.041,.008],[.212,.117,.274],mats.cream,.003,lod);
  const hatch=new THREE.Group();hatch.name='serviceHatch';hatch.position.set(.155,.118,.277);root.add(hatch);
  box(hatch,'service-hatch-cover',[.105,.094,.009],[.055,0,.003],mats.enamel,.005,lod);
  box(hatch,'service-hatch-release',[.018,.002,.001],[.077,.036,.008],mats.charcoal);
  return hatch;
}
function rearWater(root:THREE.Group,ctx:BuildContext,x:number,hot:boolean) {
  const {mats,lod}=ctx,n=[24,16,10][lod];
  cylinder(root,`${hot?'hot':'cold'}-inlet-flange`,.022,.005,[x,.75,-.310],mats.charcoal,n);
  cylinder(root,`${hot?'hot':'cold'}-water-inlet-hex`,.017,.009,[x,.75,-.316],mats.brass,6);
  tube(root,`${hot?'hot':'cold'}-water-inlet-bore`,.012,.0085,-.325,-.313,[x,.75,0],mats.brass,n);
  torus(root,`${hot?'hot':'cold'}-inlet-marker`,.015,.002,[x,.75,-.322],hot?mats.hot:mats.cold,n);
  if(lod===0)for(let i=0;i<3;i++)torus(root,`${hot?'hot':'cold'}-inlet-thread-${i}`,.0124,.0007,[x,.75,-.319-i*.002],mats.brass,n);
}
function powerExit(root:THREE.Group,ctx:BuildContext,x:number) {
  cylinder(root,'power-lead-strain-relief',.010,.012,[x,.755,-.317],ctx.mats.rubber,[20,12,8][ctx.lod]);
  cylinder(root,'power-lead-exit',.006,.004,[x,.755,-.323],ctx.mats.black,12);
}
function colliders(dryer:boolean):ColliderDef[] {
  return [
    {id:'body',type:'box',center:[0,.425,-.012],size:[.6,.85,.59],role:'solid'},
    {id:'navigation',type:'box',center:[0,.425,0],size:[.6,.85,.65],role:'navigation'},
    {id:'door',type:'box',center:[.232,0,-.014],size:[.444,.444,.116],part:'door',role:'solid'},
    ...(!dryer?[{id:'drawer',type:'box' as const,center:[0,0,-.07] as Vec3,size:[.184,.061,.159] as Vec3,part:'drawer',role:'selection' as const}]:[])
  ];
}

export function buildWasher(ctx:BuildContext):BuiltAsset {
  const root=cabinet(ctx,false),parts={...loadingAssembly(root,ctx,false),drawer:washerDrawer(root,ctx),hatch:washerHatch(root,ctx)};
  rearWater(root,ctx,-.155,true);rearWater(root,ctx,-.065,false);powerExit(root,ctx,.23);
  cylinder(root,'washer-drain-flange',.023,.005,[.17,.56,-.309],ctx.mats.rubber,20);
  tube(root,'washer-drain-outlet',.015,.011,-.325,-.307,[.17,.56,0],ctx.mats.pvc,[24,16,10][ctx.lod]);
  const sockets:SocketDef[]=[
    {id:'water-hot',position:[-.155,.75,-.325],direction:[0,0,-1],profile:'water',diameter:.019,tags:['hot','washer','threaded']},
    {id:'water-cold',position:[-.065,.75,-.325],direction:[0,0,-1],profile:'water',diameter:.019,tags:['cold','washer','threaded']},
    {id:'drain',position:[.17,.56,-.325],direction:[0,0,-1],profile:'drain',diameter:.022,tags:['washer','hose-barb']},
    {id:'power',position:[.23,.755,-.325],direction:[0,0,-1],profile:'power',diameter:.012,tags:['appliance','lead-exit']}
  ];
  return {root,parts,sockets,colliders:colliders(false),notes:[
    'Left hinge: door opens toward +Z with negative local Y rotation; maximum recommended opening 115 degrees.',
    'Drawer travel .15 m along local +Z; service hatch opens with negative local Y rotation.',
    'Drum perforations use an exportable alpha mask at LOD0/1; the drum is an open cylinder at every LOD.',
    'Flexible connections and open-part bounds are excluded from the closed .60 × .65 × .85 m envelope.'
  ]};
}

export function buildDryer(ctx:BuildContext):BuiltAsset {
  const root=cabinet(ctx,true),parts:Record<string,THREE.Group>={...loadingAssembly(root,ctx,true)};
  const {mats,lod}=ctx,n=[48,28,16][lod];
  panel(root,'rear-exhaust-mounting-flange',.142,.142,.155,-.312,.005,mats.brushed,n,[{x:0,y:.155,r:.051}]);
  tube(root,'dryer-exhaust-collar',.050,.047,-.325,-.195,[0,.155,0],mats.steel,n);
  torus(root,'dryer-exhaust-collar-rolled-edge',.049,.0018,[0,.155,-.323],mats.brushed,n);
  if(lod<2)screwArray(root,'exhaust-flange-screw',.117,.117,0,.155,-.314,mats.chrome,8);
  powerExit(root,ctx,.205);
  const filter=new THREE.Group();filter.name='lintFilter';filter.position.set(0,.284,.215);root.add(filter);parts.filter=filter;
  box(root,'lint-filter-receiver-left',[.012,.043,.090],[-.101,.277,.174],mats.charcoal,.002,lod);
  box(root,'lint-filter-receiver-right',[.012,.043,.090],[.101,.277,.174],mats.charcoal,.002,lod);
  box(root,'lint-filter-receiver-bottom',[.205,.006,.09],[0,.256,.174],mats.charcoal,.002,lod);
  box(filter,'lint-filter-front-grip',[.186,.028,.012],[0,-.004,.005],mats.steel,.005,lod);
  box(filter,'lint-filter-screen-bed',[.174,.002,.075],[0,-.006,-.037],mats.charcoal);
  for(const x of [-.089,.089])box(filter,`lint-filter-side-${x}`,[.005,.022,.083],[x,0,-.033],mats.steel,.002,lod);
  box(filter,'lint-filter-rear',[.18,.022,.005],[0,0,-.073],mats.steel,.001,lod);
  if(lod<2)for(let i=0;i<13;i++)box(filter,`lint-filter-mesh-wire-${i}`,[.001,.001,.068],[-.078+i*.013,-.003,-.036],mats.brushed);
  const sockets:SocketDef[]=[
    {id:'exhaust',position:[0,.155,-.325],direction:[0,0,-1],profile:'exhaust',diameter:.10,tags:['dryer','vent','clamped']},
    {id:'power',position:[.205,.755,-.325],direction:[0,0,-1],profile:'power',diameter:.012,tags:['appliance','lead-exit']}
  ];
  return {root,parts,sockets,colliders:colliders(true),notes:[
    'Conventional electric vented dryer: exhaust and power only; no water, drain, gas, or detergent drawer.',
    'Left door hinge opens toward +Z with negative local Y rotation. Lint filter pulls .15 m along +Z.',
    'The simplified internal exhaust collar continues behind the front filter; hidden airflow engineering is intentionally omitted.',
    'Fine perforation alpha masks are reduced at LOD1 and omitted at LOD2; the loading opening stays real at every level.'
  ]};
}
