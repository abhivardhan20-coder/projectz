import { Box3, ExtrudeGeometry, Group, Path, Ray, Shape, Vector3, type Mesh } from 'three';
import type { AssetDefinition, BuildContext, Vec3, VisualBuild } from './types';
import { collider, socket } from './types';
import { add, box, cylinder, group, pillow, random, tube } from './geometry';

/** Everything here is authored in metres, +Y up, local front +Z. */
const version = '1.0.0';
const origin = 'ground-level footprint center';
const finishes = ['reference', 'sage', 'charcoal'];

function roundedLoop(width: number, height: number, radius: number, plane: 'xz'|'xy', offset = 0): Vec3[] {
  const points: Vec3[] = [];
  const centers = [[width/2-radius,height/2-radius],[-width/2+radius,height/2-radius],[-width/2+radius,-height/2+radius],[width/2-radius,-height/2+radius]];
  for (let c=0;c<4;c++) for(let s=0;s<5;s++) {
    const a = (c*90+s*22.5)*Math.PI/180;
    const u = centers[c][0]+Math.cos(a)*radius;
    const v = centers[c][1]+Math.sin(a)*radius;
    points.push(plane==='xz' ? [u,offset,v] : [u,v,offset]);
  }
  return points;
}

function fitTop(component: Group, targetY: number) {
  component.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(component, true);
  component.position.y += targetY-bounds.max.y;
}

/** Intersect the actual padded surface so fine piping neither floats nor vanishes inside it. */
function conformLoop(mesh: Mesh, points: Vec3[], plane: 'xz'|'xy'): Vec3[] {
  const positions=mesh.geometry.getAttribute('position'),index=mesh.geometry.index;
  const count=index?.count??positions.count;
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3();
  const vertex=(target:Vector3,i:number)=>target.fromBufferAttribute(positions,index?index.getX(i):i);
  return points.map(point=>{
    const p=new Vector3(...point).sub(mesh.position);
    const origin=plane==='xz'?new Vector3(0,p.y,0):new Vector3(0,0,p.z);
    const direction=p.clone().sub(origin).normalize();const ray=new Ray(origin,direction);
    let distance=Infinity;
    for(let i=0;i<count;i+=3) {
      if(ray.intersectTriangle(vertex(a,i),vertex(b,i+1),vertex(c,i+2),false,hit))
        distance=Math.min(distance,hit.distanceTo(origin));
    }
    if(Number.isFinite(distance))p.copy(origin).addScaledVector(direction,distance+.00035);
    return p.add(mesh.position).toArray() as Vec3;
  });
}

/** Seat and arm dimensions share one system; each nominal seat bay is 0.60 m. */
export function buildSeating(ctx: BuildContext, options: {seats: number; armWidth: number}): VisualBuild {
  const { seats, armWidth } = options;
  const width = seats*.60+armWidth*2;
  const root = new Group();
  root.name = seats===3 ? 'Sofa' : 'Armchair';
  const rng = random(ctx.seed+91);
  const base = group(root, 'upholstered_base', [0,0,0], [0,-.15,.08]);
  box(ctx,base,'load_bearing_frame',[width-.04,.205,.86],[0,.2125,.02],'fabric',.024);
  box(ctx,base,'underside_dust_cover',[width-.12,.009,.76],[0,.113,0],'fabricDark',.001);
  if(ctx.lod<2) box(ctx,base,'front_rolled_edge',[width-.05,.045,.028],[0,.286,.434],'fabric',.010);

  const back = group(root,'upholstered_back',[0,0,0],[0,.12,-.28]);
  box(ctx,back,'back_frame',[width-.045,.535,.14],[0,.5275,-.38],'fabric',.025);
  if(ctx.lod===0) {
    const seam = roundedLoop(width-.09,.47,.028,'xy',-.449);
    seam.forEach(p=>p[1]+=.535);
    tube(ctx,back,'rear_panel_seam',seam,.00075,'seam',true);
    box(ctx,back,'back_lower_welt',[width-.10,.009,.012],[0,.275,-.444],'fabricDark',.003);
  }

  for(const sign of [-1,1]) {
    const arm = group(root,sign<0?'arm_left':'arm_right',[sign*(width/2-armWidth/2),0,0],[sign*.28,.05,0]);
    box(ctx,arm,'arm_structure',[armWidth,.505,.90],[0,.3625,0],'fabric',Math.min(.037,armWidth*.23));
    if(ctx.lod===0) {
      const loop = roundedLoop(armWidth-.017,.864,.036,'xz',.602);
      tube(ctx,arm,'arm_top_piping',loop,.0011,'seam',true);
      box(ctx,arm,'arm_inner_connection',[.017,.08,.50],[-sign*(armWidth/2-.009),.286,.07],'fabricDark',.004);
    }
  }

  for(let i=0;i<seats;i++) {
    const x = (i-(seats-1)/2)*.60;
    const seat = group(root,`seat_cushion_${i}`,[x,.375,.10],[0,.25,.12]);
    const seatPad=pillow(ctx,seat,'seat_pad',[.586,.15,.64],[0,0,0],'fabric');
    if(ctx.lod===0) {
      tube(ctx,seat,'upper_piping',conformLoop(seatPad,roundedLoop(.568,.620,.045,'xz',.050),'xz'),.0012,'seam',true);
      tube(ctx,seat,'lower_piping',conformLoop(seatPad,roundedLoop(.565,.616,.044,'xz',-.052),'xz'),.0008,'seam',true);
    }

    const cushion = group(root,`back_cushion_${i}`,[x,.65,-.275],[0,.25,-.17]);
    const tilt = -.095+(rng()-.5)*.012;
    cushion.rotation.x = tilt;
    const backPad=pillow(ctx,cushion,'back_pad',[.584,.40,.195],[0,0,0],'fabric');
    if(ctx.lod===0) {
      tube(ctx,cushion,'back_piping',conformLoop(backPad,roundedLoop(.566,.378,.047,'xy',.075),'xy'),.0011,'seam',true);
    }
    // A tilted rounded cushion does not have the extrema of its cuboid envelope.
    // Fit actual vertices, keeping the complete upholstery height exactly 0.85 m.
    fitTop(cushion,.85);
  }

  const footXs = seats===3 ? [-width/2+.11,0,width/2-.11] : [-width/2+.10,width/2-.10];
  for(const x of footXs) for(const z of [-.342,.342]) {
    const foot = group(root,`foot_${x.toFixed(2)}_${z.toFixed(2)}`,[x,0,z],[0,-.16,0]);
    box(ctx,foot,'oak_foot',[.052,.112,.052],[0,.064,0],'oakDark',ctx.lod<2?.003:0);
    box(ctx,foot,'floor_pad',[.049,.008,.049],[0,.004,0],'black',ctx.lod===0?.001:0);
  }
  return {group:root};
}

/** Open metal frame with a supported lower shelf. */
export function buildTable(ctx: BuildContext, dimensions: {width:number;depth:number;height:number}): VisualBuild {
  const {width:w,depth:d,height:h}=dimensions;
  const root = new Group(); root.name=h===.40?'CoffeeTable':'SideTable';
  const topThickness=.032;
  const shelfTop=h===.40?.108:.128;
  const upper = group(root,'oak_top',[0,0,0],[0,.22,0]);
  box(ctx,upper,'top_board',[w,topThickness,d],[0,h-topThickness/2,0],'oak',.003);
  const frame = group(root,'welded_frame');
  const legX=w/2-.030,legZ=d/2-.030,legH=h-topThickness;
  for(const x of [-legX,legX]) for(const z of [-legZ,legZ]) {
    box(ctx,frame,`leg_${x}_${z}`,[.025,legH,.025],[x,legH/2,z],'metal',ctx.lod<2?.002:0);
    if(ctx.lod===0) box(ctx,frame,`pad_${x}_${z}`,[.023,.005,.023],[x,.0025,z],'black',.001);
  }
  if(ctx.lod<2) {
    for(const z of [-legZ,legZ]) {
      box(ctx,frame,`top_long_rail_${z}`,[w-.06,.025,.022],[0,h-topThickness-.0125,z],'metal',.0015);
      box(ctx,frame,`shelf_long_rail_${z}`,[w-.06,.022,.022],[0,shelfTop-.030,z],'metal',.0015);
    }
    for(const x of [-legX,legX]) {
      box(ctx,frame,`top_end_rail_${x}`,[.022,.025,d-.06],[x,h-topThickness-.0125,0],'metal',.0015);
      box(ctx,frame,`shelf_end_rail_${x}`,[.022,.022,d-.06],[x,shelfTop-.030,0],'metal',.0015);
    }
  }
  const shelf=group(root,'lower_shelf',[0,0,0],[0,-.06,.22]);
  box(ctx,shelf,'shelf_board',[w-.07,.020,d-.07],[0,shelfTop-.010,0],'oak',.002);
  if(ctx.lod===0) {
    // Recessed fasteners are beneath the board, preserving the tabletop surface.
    for(const x of [-legX+.018,legX-.018]) for(const z of [-legZ+.018,legZ-.018]) {
      cylinder(ctx,frame,`top_fastener_${x}_${z}`,.003,.003,.002,[x,h-topThickness-.001,z],'exposedMetal',8);
    }
  }
  return {group:root};
}

function cabinetBack(ctx: BuildContext, parent: Group) {
  const geometry=ctx.resources.get(`g:tv-back-cable-cutouts-lod${ctx.lod}`,()=>{
    const shape = new Shape();
    shape.moveTo(-.776,.094);shape.lineTo(.776,.094);shape.lineTo(.776,.476);shape.lineTo(-.776,.476);shape.closePath();
    for(const y of [.178,.376]) {
      const hole = new Path(); hole.absarc(0,y,.018,0,Math.PI*2,true); shape.holes.push(hole);
    }
    return new ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false,curveSegments:ctx.lod===0?12:ctx.lod===1?6:3});
  });
  add(ctx,parent,'rear_panel_with_cable_access',geometry,[0,0,-.20],'oakDark');
  if(ctx.lod===0) for(const y of [.178,.376]) {
    const points: Vec3[]=Array.from({length:20},(_,i)=>[Math.cos(i/20*Math.PI*2)*.019,y+Math.sin(i/20*Math.PI*2)*.019,-.186]);
    tube(ctx,parent,`cable_grommet_${y}`,points,.0013,'black',true);
  }
}

export function buildTVStand(ctx: BuildContext): VisualBuild {
  const root = new Group();root.name='TVStand';
  const carcass=group(root,'cabinet_carcass');
  box(ctx,carcass,'top_board',[1.60,.024,.40],[0,.488,0],'oak',.003);
  box(ctx,carcass,'bottom_board',[1.60,.024,.40],[0,.082,0],'oak',.0025);
  for(const sign of [-1,1]) {
    box(ctx,carcass,`side_panel_${sign}`,[.024,.382,.40],[sign*.788,.285,0],'oak',.002,1);
    box(ctx,carcass,`partition_${sign}`,[.022,.382,.368],[sign*.300,.285,-.004],'oak',.0015,1);
    box(ctx,carcass,`side_shelf_${sign}`,[.465,.018,.352],[sign*.543,.271,-.008],'oak',.001);
  }
  box(ctx,carcass,'center_shelf',[.578,.018,.362],[0,.271,-.003],'oak',.0015);
  cabinetBack(ctx,carcass);
  for(const x of [-.706,.706]) for(const z of [-.145,.145])
    box(ctx,root,`cabinet_foot_${x}_${z}`,[.040,.070,.040],[x,.035,z],'oakDark',.002);

  const left=group(root,'door_left_hinge',[-.775,.283,.188],[-.24,0,.16]);
  const right=group(root,'door_right_hinge',[.775,.283,.188],[.24,0,.16]);
  for(const [hinge,sign] of [[left,1],[right,-1]] as const) {
    box(ctx,hinge,'door_leaf',[.455,.370,.020],[sign*.2275,0,0],'oak',.002,1);
    if(ctx.lod<2) {
      const edge=.016;
      for(const localX of [edge,.455-edge])
        box(ctx,hinge,`door_stile_${localX}`,[.011,.342,.002],[sign*localX,0,.010],'oakDark',.0007);
      for(const y of [-.171,.171])
        box(ctx,hinge,`door_rail_${y}`,[.423,.011,.002],[sign*.2275,y,.010],'oakDark',.0007);
    }
    // A flush recessed pull keeps the total closed depth at exactly 0.40 m.
    box(ctx,hinge,'recessed_finger_pull',[.010,.064,.002],[sign*.423,.005,.011],'metal',.0015);
    if(ctx.lod===0) for(const y of [-.115,.115]) {
      cylinder(ctx,hinge,`hinge_pin_${y}`,.003,.003,.032,[0,y,-.011],'exposedMetal',8);
      box(ctx,hinge,`hinge_leaf_${y}`,[.022,.026,.003],[sign*.012,y,-.012],'exposedMetal',.0005);
    }
  }
  return {
    group:root,
    applyState(state) {
      const l=Math.max(0,Math.min(1,Number(state.doorLeft)||0));
      const r=Math.max(0,Math.min(1,Number(state.doorRight)||0));
      left.rotation.y=-l*Math.PI/2;
      right.rotation.y=r*Math.PI/2;
    }
  };
}

export function buildBookshelf(ctx: BuildContext): VisualBuild {
  const root=new Group();root.name='Bookshelf';
  const carcass=group(root,'shelf_carcass');
  box(ctx,carcass,'left_side',[.025,1.80,.30],[-.3875,.90,0],'oak',.0025);
  box(ctx,carcass,'right_side',[.025,1.80,.30],[.3875,.90,0],'oak',.0025);
  box(ctx,carcass,'top_cap',[.80,.025,.30],[0,1.7875,0],'oak',.0025);
  box(ctx,carcass,'backing',[.75,1.70,.012],[0,.925,-.144],'oakDark',.001);
  box(ctx,carcass,'stable_plinth',[.75,.075,.25],[0,.0375,0],'oakDark',.0015);
  box(ctx,carcass,'bottom_shelf',[.75,.025,.278],[0,.0875,.006],'oak',.002);
  const heights=[.43,.76,1.09,1.42];
  heights.forEach((top,index)=>{
    const insert=group(root,`adjustable_shelf_${index}`,[0,0,0],[0,(index+1)*.025,.25]);
    box(ctx,insert,'shelf_insert',[.746,.020,.268],[0,top-.010,.004],'oak',.002);
    if(ctx.lod===0) for(const sign of [-1,1]) for(const z of [-.092,.100]) {
      const pin=cylinder(ctx,carcass,`support_pin_${index}_${sign}_${z}`,.0025,.0025,.010,[sign*.370,top-.0225,z],'exposedMetal',8);
      pin.rotation.z=Math.PI/2;
      for(const dy of [-.040,.040]) {
        const hole=cylinder(ctx,carcass,`adjustment_hole_${index}_${sign}_${z}_${dy}`,.0016,.0016,.0005,[sign*.3746,top-.023+dy,z],'oakDark',6);
        hole.rotation.z=Math.PI/2;
      }
    }
  });
  return {group:root};
}

function seatingDefinition(seats:number,armWidth:number):AssetDefinition {
  const w=seats*.60+2*armWidth;
  return {
    id:seats===3?'LR_Sofa_3Seat':'LR_Armchair',name:seats===3?'Three-seat sofa':'Armchair',category:'Seating',version,
    dimensions:{width:w,depth:.90,height:.85},origin,materialSlots:['fabric','fabricDark','seam','oakDark'],variants:finishes,defaultState:{},
    sockets:Array.from({length:seats},(_,i)=>socket(`seat_${i}`,[(i-(seats-1)/2)*.60,.45,.10],'seat',{width:.586,depth:.64},['cushion','throw','character'])),
    colliders:[
      collider('seat_and_frame',[0,.26,.015],[w,.38,.87]),
      collider('back',[0,.65,-.375],[w,.40,.15]),
      collider('left_arm',[-(w-armWidth)/2,.36,0],[armWidth,.51,.90]),
      collider('right_arm',[(w-armWidth)/2,.36,0],[armWidth,.51,.90]),
      collider('navigation',[0,.425,0],[w,.85,.90],'navigation'),
      collider('pick',[0,.425,0],[w,.85,.90],'selection')
    ],
    build:ctx=>buildSeating(ctx,{seats,armWidth}),
    notes:['Seat crown maximum is 0.45 m. Back cushions fit the measured 0.85 m envelope after lean.','Separate detachable arm, back, seat and foot components. Standard seat bays are 0.60 m.']
  };
}

function tableDefinition(id:string,name:string,w:number,d:number,h:number):AssetDefinition {
  const shelfTop=h===.40?.108:.128;
  return {
    id,name,category:'Tables',version,dimensions:{width:w,depth:d,height:h},origin,
    materialSlots:['oak','metal','exposedMetal','black'],variants:['reference'],defaultState:{},
    sockets:[socket('top',[0,h,0],'tabletop',{width:w-.04,depth:d-.04}),socket('lower_shelf',[0,shelfTop,0],'shelf',{width:w-.10,depth:d-.10})],
    colliders:[
      collider('tabletop',[0,h-.016,0],[w,.032,d]),
      collider('lower_shelf',[0,shelfTop-.010,0],[w-.07,.020,d-.07]),
      collider('left_frame',[-w/2+.030,(h-.032)/2,0],[.025,h-.032,d-.035]),
      collider('right_frame',[w/2-.030,(h-.032)/2,0],[.025,h-.032,d-.035]),
      collider('navigation',[0,h/2,0],[w,h,d],'navigation'),
      collider('pick',[0,h/2,0],[w,h,d],'selection')
    ],
    build:ctx=>buildTable(ctx,{width:w,depth:d,height:h}),
    notes:['32 mm oak top; 20 mm oak shelf; 25 mm dark coated steel legs.','Full LOD2 silhouette remains open beneath the top.']
  };
}

const tvStand:AssetDefinition={
  id:'LR_TVStand',name:'Oak TV stand',category:'Storage',version,dimensions:{width:1.60,depth:.40,height:.50},origin,
  materialSlots:['oak','oakDark','metal','exposedMetal'],variants:['reference'],defaultState:{doorLeft:0,doorRight:0},
  sockets:[
    socket('top',[0,.50,0],'television surface',{width:1.55,depth:.36},['television','clutter']),
    socket('center_lower',[0,.094,.002],'shelf',{width:.55,depth:.34}),
    socket('center_upper',[0,.280,.002],'shelf',{width:.55,depth:.34}),
    socket('left_cabinet',[-.543,.094,0],'shelf',{width:.43,depth:.32}),
    socket('right_cabinet',[.543,.094,0],'shelf',{width:.43,depth:.32})
  ],
  colliders:[
    collider('top',[0,.488,0],[1.60,.024,.40]),
    collider('base',[0,.082,0],[1.60,.024,.40]),
    collider('left_side',[-.788,.285,0],[.024,.382,.40]),
    collider('right_side',[.788,.285,0],[.024,.382,.40]),
    collider('back',[0,.285,-.194],[1.55,.382,.012]),
    collider('center_shelf',[0,.271,0],[.578,.018,.362]),
    collider('door_left',[.2275,0,0],[.455,.370,.020],'physical','door_left_hinge'),
    collider('door_right',[-.2275,0,0],[.455,.370,.020],'physical','door_right_hinge'),
    collider('navigation',[0,.25,0],[1.60,.50,.40],'navigation'),
    collider('pick',[0,.25,0],[1.60,.50,.40],'selection')
  ],
  build:buildTVStand,
  notes:['Side doors open outward to 90° on edge-mounted pivots; open width is included in state-dependent bounds.','Two actual 36 mm rear cable apertures. Side shelves and the central shelf remain open interior geometry.','The corrected width is 1.60 m; handles are flush to preserve the 0.40 m closed depth.']
};

const bookshelf:AssetDefinition={
  id:'LR_Bookshelf',name:'Oak bookshelf',category:'Storage',version,dimensions:{width:.80,depth:.30,height:1.80},origin,
  materialSlots:['oak','oakDark','exposedMetal'],variants:['reference'],defaultState:{},
  sockets:[...[.10,.43,.76,1.09,1.42].map((y,i)=>socket(`bay_${i}`,[0,y,.006],'bookshelf bay',{width:.72,depth:.25},['book','book_stack','clutter'])),socket('top',[0,1.8,0],'bookshelf top',{width:.75,depth:.27},['plant','clutter'])],
  colliders:[
    collider('left_side',[-.3875,.90,0],[.025,1.80,.30]),collider('right_side',[.3875,.90,0],[.025,1.80,.30]),
    collider('back',[0,.925,-.144],[.75,1.70,.012]),collider('top',[0,1.7875,0],[.80,.025,.30]),
    collider('base',[0,.05,0],[.75,.10,.278]),
    ...[.43,.76,1.09,1.42].map((y,i)=>collider(`shelf_${i}`,[0,y-.01,.004],[.746,.020,.268])),
    collider('navigation',[0,.90,0],[.80,1.80,.30],'navigation'),
    collider('pick',[0,.90,0],[.80,1.80,.30],'selection')
  ],
  build:buildBookshelf,
  notes:['Corrected height 1.80 m, depth 0.30 m. Four independent adjustable inserts produce five open bays.','LOD0 includes shelf-support pins and alternate pin positions; LOD1 removes hardware; LOD2 retains all storage openings.']
};

export const furnitureDefinitions:AssetDefinition[]=[
  seatingDefinition(3,.20),
  seatingDefinition(1,.15),
  tableDefinition('LR_CoffeeTable','Coffee table',1.20,.60,.40),
  tvStand,
  bookshelf,
  tableDefinition('LR_SideTable','Side table',.50,.50,.50),
];
