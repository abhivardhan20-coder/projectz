import test from 'node:test';import assert from 'node:assert/strict';
import {makeSiteLibrary,prepareApartment} from '../game/src/world/native-sites.mjs';
import {Model} from '../game/src/assets/architecture/apartment.mjs';
import * as T from '../game/src/vendor/three.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from '../game/src/world/district-b-exterior.mjs';
import {movePlayer,canOccupy,nearestDoor,groundAt} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const apartmentSpecs=sites.filter(s=>s.family==='apartment');
test('two blueprint blocks, 28 furnished units, four balconies each floor, one common central core',()=>{
 assert.deepEqual(apartmentSpecs.map(s=>[s.id,s.storeys,s.entry]),[['B01',3,'E'],['B02',4,'W']]);
 for(const s of apartmentSpecs){const m=prepareApartment(s,48291+sites.indexOf(s)*7919),v=m.validate();assert.deepEqual(v.errors,[]);assert.equal(m.units.length,4*s.storeys);assert.equal(m.stairs.length,s.storeys-1);
  for(let f=0;f<s.storeys;f++){assert.equal(m.units.filter(u=>u.floor===f&&u.balcony).length,4);assert.equal(m.floors[f].holes.length,f?1:0);assert.deepEqual(new Set(m.units.filter(u=>u.floor===f).map(u=>u.condition)),new Set(['occupied','abandoned','looted','barricaded']));}
  for(const u of m.units){const it=m.furnitureItems.filter(f=>f.room.startsWith(u.id+'_'));for(const kind of ['sink','range','fridge','toilet'])assert.ok(it.some(f=>f.kind===kind),s.id+':'+u.id+':'+kind);assert.ok(it.some(f=>f.kind==='bed'||f.kind==='singleBed'));assert.ok(it.some(f=>['sofa','loveseat','chair'].includes(f.kind)));}
  assert.ok(!m.parts.some(p=>['ground','landscape'].includes(p.zone)));assert.ok(!m.surfaces.some(p=>['grade','curb','wheelStop'].includes(p.kind)));
 }
 assert.equal(B_EXTERIOR.id,'B:shared-exterior');assert.equal(districtBSurfaceAt(...B_EXTERIOR.center)?.type,'sidewalk');assert.equal(districtBSurfaceAt(B_EXTERIOR.center[0],B_EXTERIOR.parking[1]+2)?.type,'parking');
});
test('actual host movement ascends and descends each central stair, without detached preview navigation',()=>{
 const reset=installCanvasDouble(),l=makeSiteLibrary({textureSize:64});try{for(const spec of apartmentSpecs){const a=l.instantiate(spec.id),g=a.group,m=g.model;for(const c of m.components.filter(c=>c.kind==='door')){g.setDoorState(c.id,'closed');g.setDoorState(c.id,'open');}g.animate(2);
  const world={stream:{activeBuildings:()=>[a],canEnterCell:()=>true}};let p=a.localToWorld([0,0,-10.2]);
  function walk(x,z,expected,label){const q=a.localToWorld([x,0,z]);for(let k=0;k<2000;k++){const dx=q[0]-p[0],dz=q[2]-p[2],d=Math.hypot(dx,dz);if(d<.045)break;const step=Math.min(.08,d),next=movePlayer(world,p,dx/d*step,dz/d*step);assert.ok(Math.hypot(next[0]-p[0],next[2]-p[2])>1e-7,spec.id+' '+label+' '+a.worldToLocal(p));p=next;}const local=a.worldToLocal(p);assert.ok(Math.hypot(local[0]-x,local[2]-z)<.06&&Math.abs(local[1]-expected)<.10,spec.id+' '+label+' '+local);}
  walk(0,-8.5,.3,'entry pad');walk(0,-6,.3,'entrance');walk(0,0,.3,'corridor');walk(-2.72,0,.3,'approach');walk(-2.72,2.825,.3,'stair');
  for(let f=0;f<spec.storeys-1;f++){const y=.3+f*3;walk(.7,2.825,y+1.5,'lower flight');walk(1.2,2.825,y+1.5,'landing');walk(1.2,4.475,y+1.5,'turn');walk(-2.72,4.475,y+3,'upper flight');walk(-2.72,2.825,y+3,'next floor');}
  for(let f=spec.storeys-2;f>=0;f--){const y=.3+f*3;walk(-2.72,4.475,y+3,'upper approach');walk(1.2,4.475,y+1.5,'descend upper');walk(1.2,2.825,y+1.5,'landing');walk(-2.72,2.825,y,'descend lower');}
  a.dispose();
 }}finally{l.dispose();reset();}
});
test('floor furniture is lazy, independent component state and fixture motion survive eviction',()=>{
 const reset=installCanvasDouble(),l=makeSiteLibrary({textureSize:64});try{const a=l.instantiate('B01'),b=l.instantiate('B02'),g=a.group;assert.deepEqual(g.floorStats().resident,[]);assert.deepEqual(b.group.floorStats().resident,[]);g.interior=true;g.furniture=true;g.setFloorView(0,true,1);assert.deepEqual(g.floorStats().resident,[0]);g.animate(.01);assert.deepEqual(g.floorStats().resident,[0,1]);assert.ok(g.children.some(c=>c.name==='B01:floor:0:furniture'));g.setFloorView(2,true);assert.deepEqual(g.floorStats().resident,[2]);assert.ok(!g.children.some(c=>c.name==='B01:floor:0:furniture'));
 const unit=g.model.units.find(u=>u.condition==='barricaded'),door=g.getComponent(unit.entry);assert.equal(door.state,'barricaded');assert.equal(g.setDoorState(door.id,'open'),false);assert.equal(g.setDoorState(door.id,'closed'),true);assert.equal(g.setDoorState(door.id,'open'),true);g.animate(.5);assert.notEqual(b.group.getComponent(door.id).state,'open');
 const it=g.model.furnitureItems.find(f=>f.floor===2&&Object.keys(f.motions).length),key=Object.keys(it.motions)[0];it.motions[key].value=.25;it.motions[key].target=.5;const saved=g.captureApartmentState();g.setFloorView(0,false);assert.deepEqual(g.floorStats().resident,[]);it.motions[key].value=0;it.motions[key].target=0;g.restoreApartmentState(saved);assert.equal(it.motions[key].value,.25);assert.equal(it.motions[key].target,.5);
 g.setFloorView(2,true);assert.deepEqual(g.floorStats().resident,[2]);assert.ok(g.getCollision().length>100);assert.ok(g.collisionNear(.3).length<g.getCollision().length);g.setRoofVisible(false);assert.ok([...g.layersByKey.values()].filter(l=>l.userData.floor===3).every(l=>!l.visible));
 a.dispose();b.dispose();
 }finally{l.dispose();reset();}
});

test('host collision flood reaches every room and balcony of all 28 apartments',()=>{
 const reset=installCanvasDouble(),library=makeSiteLibrary({textureSize:64});let targets=0,walks=0;try{
 for(const spec of apartmentSpecs){
  const a=library.instantiate(spec.id),m=a.group.model,g=a.group;for(const c of m.components.filter(c=>c.kind==='door')){g.setDoorState(c.id,'closed');g.setDoorState(c.id,'open');}g.animate(2);
  const full=a.collision();let current=full;const site={...a,group:{model:m,floorStats:g.floorStats},collision:()=>current};const world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
  const step=.18,minX=-16.02,minZ=-9.72,nx=Math.ceil(32.04/step),nz=Math.ceil(19.44/step),point=k=>[minX+(k%nx+.5)*step,minZ+(Math.floor(k/nx)+.5)*step];
  for(let f=0;f<spec.storeys;f++){
   const y=.3+3*f;current=full.filter(c=>c.y+c.h/2>y+.025&&c.y-c.h/2<y+1.68);
   const mask=new Uint8Array(nx*nz),parent=new Int32Array(nx*nz).fill(-2);let start=-1,sd=Infinity;
   for(let k=0;k<mask.length;k++){const [x,z]=point(k),p=a.localToWorld([x,y,z]),h=groundAt(world,p[0],p[2],p[1]);if(Math.abs(h-p[1])>.04||!canOccupy(world,p))continue;mask[k]=1;const d=x*x+z*z;if(d<sd){start=k;sd=d;}}
   assert.ok(start>=0);const q=[start];parent[start]=-1;for(let j=0;j<q.length;j++){const k=q[j],x=k%nx,z=Math.floor(k/nx);for(const n of [x>0?k-1:-1,x<nx-1?k+1:-1,z>0?k-nx:-1,z<nz-1?k+nx:-1])if(n>=0&&mask[n]&&parent[n]===-2){parent[n]=k;q.push(n);}}
   for(const n of m.nodes.filter(n=>Math.abs(n.y-y)<1e-7&&n.id.includes('_AP'))){
    let best=-1,d=.45**2;for(const k of q){const [x,z]=point(k),dd=(x-n.x)**2+(z-n.z)**2;if(dd<d){best=k;d=dd;}}
    assert.ok(best>=0,spec.id+' inaccessible '+n.id);targets++;
    if(n.id.endsWith('_LIVING')||n.kind==='balcony'){
     const path=[];for(let k=best;k>=0;k=parent[k])path.push(k);path.reverse();let [x,z]=point(path[0]),p=a.localToWorld([x,y,z]);for(const k of path.slice(1)){const [X,Z]=point(k),dest=a.localToWorld([X,y,Z]);p=movePlayer(world,p,dest[0]-p[0],dest[2]-p[2]);assert.ok(Math.hypot(p[0]-dest[0],p[2]-dest[2])<.04,spec.id+' blocked route '+n.id);}
     walks++;
     if(n.kind==='balcony'){const sign=Math.sign(n.z);for(let j=0;j<30;j++){const [X,Y,Z]=a.worldToLocal(p),dest=a.localToWorld([X,Y,Z+sign*.10]);p=movePlayer(world,p,dest[0]-p[0],dest[2]-p[2]);}assert.ok(Math.abs(a.worldToLocal(p)[2])<9.65,spec.id+' balcony boundary '+n.id);}
    }
   }
  }
  a.dispose();
 }
 assert.equal(targets,196);assert.equal(walks,56);console.log('Physical apartment room/portal nodes',targets,'continuous dwelling and balcony routes',walks);
 }finally{library.dispose();reset();}
});
test('legacy rear window and retired roof component migration do not discard the remaining building states',()=>{
 const reset=installCanvasDouble(),l=makeSiteLibrary({textureSize:64});try{const a=l.instantiate('B01'),g=a.group;g.restoreApartmentComponents([{id:'ROOF_ACCESS',kind:'door',state:'closed'},{id:'F00_AP03_WIN01',kind:'window',state:'boarded'},{id:'MAIN_ENTRY',kind:'door',state:'open'}]);assert.equal(g.getComponent('F00_AP03_BALCONY').state,'barricaded');assert.equal(g.getComponent('MAIN_ENTRY').state,'open');a.dispose();}finally{l.dispose();reset();}
});

test('apartment exterior frame, trim and rail geometry has clean coplanar joins',()=>{
 const faceGroups=new Map(),duplicateKeys=new Set();
 for(const spec of apartmentSpecs){
  const model=prepareApartment(spec,48291+sites.indexOf(spec)*7919);faceGroups.clear();duplicateKeys.clear();
  for(const p of model.parts){
   if(!['front','rear','left','right','balcony','roof','entry','base','slab','service'].includes(p.zone)||p.shape!=='box'||p.lightId||p.furnitureId)continue;
   const key=[p.floor,p.zone,p.mat,...['x','y','z','w','h','d','rx','ry','rz'].map(k=>Math.round((p[k]??0)*1e6)),p.order??'XYZ'].join('|');
   assert.ok(!duplicateKeys.has(key),'Duplicate exterior part '+key);duplicateKeys.add(key);
   const side={front:[2,-1],rear:[2,1],left:[0,-1],right:[0,1]}[p.zone];if(!side||Math.abs(p.rz||0)>1e-7||Math.abs(p.rx||0)>1e-7)continue;
   const k=Math.round(p.ry/(Math.PI/2));if(Math.abs(p.ry-k*Math.PI/2)>1e-7)continue;
   const center=[p.x,p.y,p.z],half=[(k%2?p.d:p.w)/2,p.h/2,(k%2?p.w:p.d)/2],[axis,sign]=side,other=2-axis;
   const plane=[p.zone,Math.round((center[axis]+sign*half[axis])*1e6)].join(':');
   const f={p,lo:center[other]-half[other],hi:center[other]+half[other],bottom:p.y-half[1],top:p.y+half[1]};
   if(!faceGroups.has(plane))faceGroups.set(plane,[]);faceGroups.get(plane).push(f);
  }
  for(const [plane,list] of faceGroups)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j],w=Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo),h=Math.min(a.top,b.top)-Math.max(a.bottom,b.bottom);
   assert.ok(w<=1e-6||h<=1e-6,spec.id+' outward coplanar overlap '+plane+' '+a.p.mat+' / '+b.p.mat);
  }
  assert.deepEqual(model.validate().errors,[]);
 }
});

test('moving glazed leaf frame keeps butt joints through actual native component synchronization',()=>{
 const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});let a;
 try{
  a=lib.instantiate('B01');const g=a.group,c=g.model.components.find(c=>c.kind==='window'&&c.style==='standard');
  assert.ok(c);const m=new T.Matrix4(),width=s=>{s.mesh.getMatrixAt(s.index,m);return Math.hypot(m.elements[0],m.elements[1],m.elements[2]);};
  for(const angle of [0,.4,1]){
   c.state='closed';c.angle=angle;g.syncComponent(c);
   const top=c._slots.find(s=>s.spec.style==='borderT'),bottom=c._slots.find(s=>s.spec.style==='borderB'),pane=c._slots.find(s=>s.spec.style==='pane');
   assert.ok(Math.abs(width(top)-(width(pane)-.03))<1e-5);assert.ok(Math.abs(width(bottom)-width(top))<1e-5);
  }
  c.state='broken';g.syncComponent(c);assert.ok(width(c._slots.find(s=>s.spec.style==='borderT'))<.00001);
 }finally{a?.dispose();lib.dispose();reset();}
});

test('shared panel templates survive a second owner and retire once when its final lease ends',async()=>{
 const {ownApartmentTemplates}=await import('../game/src/world/apartment-hillview.mjs');
 const geometry=new T.BoxGeometry();let freed=0,closed=0;
 geometry.addEventListener('dispose',()=>freed++);
 const make=()=>ownApartmentTemplates({dynamic:[{mesh:{geometry}},{mesh:{geometry}}],dispose(){closed++;}});
 const first=make(),second=make();
 first.dispose();first.dispose();assert.equal(freed,0);assert.equal(closed,1);
 second.dispose();second.dispose();assert.equal(freed,1);assert.equal(closed,2);
 make().dispose();assert.equal(freed,2);
});

test('hosted dynamic batches invalidate their frustum bounds after panel or furniture pose changes',async()=>{
 const {ownApartmentTemplates}=await import('../game/src/world/apartment-hillview.mjs');
 const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
 m.frustumCulled=false;
 const instance=ownApartmentTemplates({dynamic:[{mesh:m}],dispose(){m.dispose();}});
 try{
  assert.equal(m.frustumCulled,true);
  m.computeBoundingSphere();m.computeBoundingBox();
  m.setMatrixAt(0,new T.Matrix4().makeTranslation(4,2,1));
  assert.equal(m.boundingSphere,null);assert.equal(m.boundingBox,null);
  m.computeBoundingSphere();assert.equal(m.boundingSphere.center.x,4);
 }finally{instance.dispose();m.material.dispose();}
});
