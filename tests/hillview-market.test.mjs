import test from 'node:test';import assert from 'node:assert/strict';
import {prepareMarket,makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {MARKET_AISLES} from '../game/src/world/market-hillview.mjs';
import {sites,scale} from '../game/src/world/layout.mjs';
import {items,newGame,registerContainer,transfer,validateSave} from '../game/src/gameplay/survival-state.mjs';
import {groundAt,canOccupy,movePlayer,nearestDoor} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
const seed=48291+sites.findIndex(s=>s.id==='D01')*7919;
test('one D01 shell, three exclusive checkout sockets, seven rows and native service placement',()=>{
 assert.deepEqual(sites.filter(s=>s.family==='market').map(s=>s.id),['D01']);const m=prepareMarket(seed);assert.equal(m.cfg.checkoutCount,3);assert.equal(m.cfg.loadingPosition,'side');assert.equal(m.rooms.find(r=>r.id==='BACKROOM').area,30);assert.equal(m.aislePlan.length,7);assert.ok(m.rooms.every(r=>r.reachable));assert.deepEqual(m.placementAudit().issues,[]);assert.equal(m.fixtures.filter(f=>f.type==='checkout').length,3);assert.equal(new Set(m.fixtureSockets.map(f=>f.id)).size,m.fixtures.length);assert.equal(m.fixtureSockets.filter(f=>f.replacementOwner==='04-retail-interior'&&f.type==='checkout').length,3);assert.ok(m.fixtureSockets.every(f=>f.owner==='03-market-v5'));assert.equal(m.products.length,2802);assert.ok(m.products.every(p=>p.containerId&&items[p.hostItem]));assert.ok(m.stockContainers.every(f=>Object.keys(f.loot).every(k=>items[k])));assert.equal(m.cfg.merchandiseEnabled,false);assert.ok(!m.parts.some(p=>p.zone==='Site'&&['asphalt','ground'].includes(p.mat)));assert.equal(m.components.find(c=>c.id==='MAIN_ENTRY').x,-13);assert.equal(m.components.find(c=>c.id==='LOADING_DOOR').x,17.87);
});
test('host movement continuously reaches seven aisle rows, service rooms, checkout, produce and both exits',()=>{
 const restore=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});try{const a=lib.instantiate('D01'),g=a.group,m=g.model;for(const c of m.components.filter(c=>c.kind==='door'))g.setDoorState(c.id,'open');for(const c of g.retail.controls.filter(c=>['LEFT_DOOR','RIGHT_DOOR','LEFT_LID','FLAPS'].includes(c.key)))c.write(true);g.animate(10);const full=a.collision(),nav=a.navigation(),site={...a,collision:()=>full,navigation:()=>nav},world={stream:{activeBuildings:()=>[site],canEnterCell:()=>true}};
 const step=.20,minX=-19.9,minZ=-15.9,nx=199,nz=149,point=k=>[minX+(k%nx+.5)*step,minZ+(Math.floor(k/nx)+.5)*step],positions=[],mask=new Uint8Array(nx*nz),parent=new Int32Array(nx*nz).fill(-2);let start=-1,sd=Infinity;
 for(let k=0;k<mask.length;k++){const [x,z]=point(k),p=a.localToWorld([x,.15,z]);p[1]=groundAt(world,p[0],p[2],p[1]);positions[k]=p;if(!canOccupy(world,p))continue;mask[k]=1;const d=(x+13)**2+(z+15.1)**2;if(d<sd){start=k;sd=d;}}
 assert.ok(start>=0);const queue=[start];parent[start]=-1;for(let i=0;i<queue.length;i++){const k=queue[i],x=k%nx,z=Math.floor(k/nx);for(const n of [x>0?k-1:-1,x<nx-1?k+1:-1,z>0?k-nx:-1,z<nz-1?k+nx:-1])if(n>=0&&mask[n]&&parent[n]===-2&&Math.abs(positions[n][1]-positions[k][1])<=.32){parent[n]=k;queue.push(n);}}
 const targets=[['entry',-13,-10],['rear-exit',-10,12.9],['loading',19.4,8.8],['stockroom',14.7,9.2],['receiving',14.3,4.4],['staff',13,-.7],['office',13,-5.5],['restroom',13,-9.4],['produce',-4.3,-9.5],['checkout',-14.6,-5.55],['refrigeration',-4,8.5],...MARKET_AISLES.map((x,i)=>['aisle '+(i+1),x-1.5,0])];
 for(const [label,x,z] of targets){let best=-1,d=.8**2;for(const k of queue){const [X,Z]=point(k),dd=(X-x)**2+(Z-z)**2;if(dd<d){best=k;d=dd;}}assert.ok(best>=0,'Unreachable '+label);const path=[];for(let k=best;k>=0;k=parent[k])path.push(k);let p=positions[start];for(const k of path.reverse().slice(1)){const q=positions[k];p=movePlayer(world,p,q[0]-p[0],q[2]-p[2]);assert.ok(Math.hypot(p[0]-q[0],p[2]-q[2])<.045,label+' obstructed '+a.worldToLocal(p));}}
 assert.equal(targets.length,18);let accessible=0;for(const r of g.retail.assets.filter(r=>r.container)){const found=queue.some(k=>{const [x,z]=point(k);return Math.hypot(x-r.approach[0],z-r.approach[2])<1.25&&g.retail.canLoot(r.container.id,a.worldToLocal(positions[k]));});assert.ok(found,'No reachable source loot approach '+r.asset.instanceId);accessible++;}assert.equal(accessible,59);console.log('Canonical D01 reachable source fixtures',accessible);assert.ok(a.entry.position[0]>a.group.position.x);assert.ok(a.localToWorld([17.87,.15,8.8])[0]<a.group.position.x);console.log('D01 continuous host routes',targets.length,'reachable samples',queue.length);
 a.dispose();}finally{lib.dispose();restore();}
});
test('D01 native dynamic equipment, global-power hooks, roof visibility and host-owned inventory removal',()=>{
 const restore=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64});try{const a=lib.instantiate('D01'),g=a.group,m=g.model;
 assert.equal(g.refrigerationStatus().length,8);g.setPowerState(false);assert.ok(g.refrigerationStatus().every(f=>!f.powered));assert.equal(g.localMats.lamp.emissiveIntensity,0);g.setPowerState(true);assert.ok(g.refrigerationStatus().every(f=>f.powered));
 const c=g.retail.controls.find(c=>c.owner==='REF_01'&&c.key==='LEFT_DOOR');assert.ok(c.record.asset.motion.has('LEFT_DOOR'));assert.ok(c.write(true));g.animate(2);assert.ok(Math.abs(c.record.asset.motion.get('LEFT_DOOR').value)>1);assert.ok(g.getCollision().some(v=>v.id===c.id));c.write(false);g.animate(2);assert.ok(Math.abs(c.record.asset.motion.get('LEFT_DOOR').value)<.001);
 assert.ok(g.setDoorState('MAIN_ENTRY','locked'));assert.equal(g.setDoorState('MAIN_ENTRY','open'),false);g.setDoorState('MAIN_ENTRY','closed');g.animate(.2,{x:-13,y:.15,z:-12.5});assert.equal(g.getComponent('MAIN_ENTRY').state,'open');
 g.setRoofVisible(false);assert.equal(g.zoneLayers.get('RoofAssembly').visible,false);g.setRoofVisible(true);assert.equal(g.zoneLayers.get('RoofAssembly').visible,true);
 const state=newGame(a.localToWorld([0,.158,-6]));for(const f of a.furnishings)registerContainer(state,f.id,f.loot);const slot=g.retail.rows.find(r=>r.record.shelving&&r.record.zone==='Aisles'),f=a.furnishings.find(f=>f.id===slot.cid),item=slot.item,n=f.loot[item];state.player.capacity=100;assert.ok(transfer(state,f.id,item,1));g.syncMarketStock(state.world.containers);
 assert.equal(m.products.length,0);const same=g.retail.rows.filter(r=>r.cid===f.id&&r.item===item);assert.equal(same.filter(r=>!r.slot.occupied).length,1);assert.equal(same.filter(r=>r.slot.occupied).length,n-1);
 // Depletion compacts the submitted prefix without swapping labels.
 const inspect=()=>{
  for(const r of g.retail.rows){
   const {mesh,index,slot}=r;if(!mesh)continue;
   assert.equal(index<mesh.count,slot.occupied&&(!r.nativeReplacement||r.record.asset.currentLOD===2));
   assert.equal(mesh.userData.slotRefs[index].id,slot.id);
   const atlas=mesh.geometry.attributes.atlasTile;
   if(atlas)assert.deepEqual([atlas.getX(index),atlas.getY(index)],[slot.tile%8,3-Math.floor(slot.tile/8)]);
  }
 };
 inspect();const r=g.retail.rows.find(r=>r.mesh&&r.slot.occupied&&r.record.asset.currentLOD!==2);
 const count=r.mesh.count;r.nativeReplacement=true;g.retail.repackStock([r]);
 assert.equal(r.mesh.count,count-1);inspect();delete r.nativeReplacement;g.retail.repackStock([r]);
 assert.equal(r.mesh.count,count);inspect();
 const saved=validateSave(state);registerContainer(saved,f.id,f.loot);assert.equal(saved.world.containers[f.id][item]??0,n-1);g.restoreMarketState({marketRevision:4,components:[{id:'MAIN_ENTRY',state:'closed'}],fixtures:[],power:'off',retail:[{id:c.id,open:true}]});assert.ok(c.read());assert.ok(g.refrigerationStatus().every(v=>!v.powered));a.dispose();}finally{lib.dispose();restore();}
});
