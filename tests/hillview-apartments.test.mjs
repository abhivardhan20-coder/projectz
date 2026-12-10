import test from 'node:test';import assert from 'node:assert/strict';
import {makeSiteLibrary,prepareApartment} from '../game/src/world/native-sites.mjs';
import {Model} from '../game/src/assets/architecture/apartment.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {B_EXTERIOR,districtBSurfaceAt} from '../game/src/world/district-b-exterior.mjs';
import {movePlayer,canOccupy,nearestDoor} from '../game/src/player/navigation.mjs';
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
