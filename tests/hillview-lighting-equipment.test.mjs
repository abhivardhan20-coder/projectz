import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../game/src/vendor/three.mjs';
import {contactPlan,buildContactGeometry,createGroundShading,contactTexture} from '../game/src/world/ground-shading.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {daylightAt,createWorldLighting,lightingShaderProfile} from '../game/src/host/world-lighting.mjs';
import {createFlashlightView} from '../game/src/host/flashlight-view.mjs';
import {newGame,validateSave,toggleFlashlight,reloadFlashlight,tickFlashlight,registerContainer,transfer} from '../game/src/gameplay/survival-state.mjs';
import {makeSiteLibrary} from '../game/src/world/native-sites.mjs';
import {decorateWorkshop} from '../game/src/world/workshop-detail.mjs';
import {nearestDoor} from '../game/src/player/navigation.mjs';
import {installCanvasDouble} from './fixtures/canvas-double.mjs';
test('contact shading follows terrain, clips world edges and uses at most two draws',()=>{const b={id:'A01',bounds:new T.Box3(new T.Vector3(45,4,50),new T.Vector3(70,8,75))},trees=[{x:1,z:3,pad:4,radius:.3}];const plan=contactPlan([b],trees);assert.equal(plan.length,3);const g=buildContactGeometry(plan),p=g.attributes.position;for(let i=0;i<p.count;i++){assert.ok(p.getX(i)>=0&&p.getX(i)<=300&&p.getZ(i)>=0&&p.getZ(i)<=300);assert.ok(Math.abs(p.getY(i)-heightAt(p.getX(i),p.getZ(i))-.028)<.001);}assert.equal(g.attributes.color.itemSize,4);g.dispose();const tex=contactTexture('ellipse');assert.ok(tex.image.data[3]<10);assert.ok(tex.image.data[(32*64+32)*4+3]>245);tex.dispose();const root=new T.Group(),shade=createGroundShading(root);shade.update([b],trees,.8);assert.deepEqual(shade.stats(),{patches:3,draws:2});shade.dispose();assert.equal(root.children.length,0);});
test('night and rain lighting are bounded; real sun shadows are opt-in only',()=>{assert.ok(daylightAt(12).direct>daylightAt(0).direct*10);assert.ok(daylightAt(12,1).direct<daylightAt(12,0).direct);const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{}};const lighting=createWorldLighting(scene,renderer,sun,hemi);lighting.update(camera,12,{},'auto',0);assert.equal(sun.castShadow,false);lighting.update(camera,12,{},'high',1000);assert.equal(sun.castShadow,true);assert.equal(sun.shadow.mapSize.x,1024);assert.equal(renderer.shadowMap.needsUpdate,true);lighting.update(camera,0,{},'high',2000);assert.equal(sun.castShadow,false);lighting.dispose();assert.equal(renderer.shadowMap.enabled,false);});
test('flashlight respects possession, battery drain, reload and backward compatible saves',()=>{const s=newGame([64,6,75]);assert.deepEqual(validateSave(s),s);assert.equal(toggleFlashlight(s),false);registerContainer(s,'A01:light',{flashlight:1,battery:1});assert.equal(transfer(s,'A01:light','flashlight',1),true);assert.equal(transfer(s,'A01:light','battery',1),true);assert.equal(toggleFlashlight(s),true);tickFlashlight(s,10);assert.ok(s.player.flashlight.charge<100);assert.equal(reloadFlashlight(s),true);assert.equal(s.player.flashlight.charge,100);assert.equal(s.player.inventory.battery,undefined);assert.deepEqual(validateSave(s),s);tickFlashlight(s,1000);assert.equal(s.player.flashlight.on,false);assert.equal(toggleFlashlight(s),false);});
test('actual Alpha flashlight geometry is mounted only when powered and released with camera view',async()=>{const camera=new T.PerspectiveCamera(),errors=[],v=createFlashlightView(camera,{onError:(...e)=>errors.push(e)}),s=newGame([64,6,75]);try{v.update(s);assert.equal(v.stats().nativeModel,false);s.player.inventory.flashlight=1;toggleFlashlight(s);v.update(s);await v.whenIdle();assert.deepEqual(errors,[]);assert.deepEqual(v.stats(),{on:true,nativeModel:true});assert.ok(camera.children.some(o=>o.name==='PLAYER_FLASHLIGHT'));toggleFlashlight(s);v.update(s);assert.equal(v.stats().on,false);}finally{await v.close();}assert.equal(camera.children.length,0);});
test('workshop uses native controller and authored loot anchors, with native props on supported bench',async()=>{const reset=installCanvasDouble(),lib=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});let a,h;try{a=lib.instantiate('E01');assert.ok(a.entry);assert.ok(a.furnishings.some(f=>f.loot.flashlight));assert.ok(a.furnishings.some(f=>f.loot.wood));const door=a.group.userData.utility.doors.find(d=>d.id==='PERSONNEL_DOOR');const q=a.group.userData.utility.anchors[door.id].localPosition,w={stream:{activeBuildings:()=>[a]}},unsafe=nearestDoor(w,a.localToWorld([q[0],0,q[2]]));assert.equal(unsafe.id,door.id);assert.equal(unsafe.toggle(),false,'door sweep must not hit the actor');const pos=a.localToWorld([q[0]+.95,0,q[2]]),d=nearestDoor(w,pos);assert.equal(d.id,door.id);assert.equal(d.toggle(),true);assert.equal(a.group.userData.utility.doors.find(d=>d.id===door.id).target,1);h=await decorateWorkshop(a);assert.ok(h.count>=1);assert.ok(a.group.children.some(o=>o.name.startsWith('Workshop detail:')));}finally{h?.dispose();a?.dispose();lib.dispose();reset();}});

test('auto sunlight enables only after measured headroom and backs off on slow frames',()=>{const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{}};const lighting=createWorldLighting(scene,renderer,sun,hemi);try{lighting.update(camera,12,{},'auto',0,{averageFrameMs:16,ratio:1});assert.equal(sun.castShadow,false);lighting.update(camera,12,{},'auto',4500,{averageFrameMs:16,ratio:1});assert.equal(sun.castShadow,true);lighting.update(camera,12,{},'auto',4600,{averageFrameMs:42,ratio:.8});assert.equal(sun.castShadow,false);}finally{lighting.dispose();}});


test('ground contact cache follows same-count caster movement and avoids unrelated geometry rebuilds',()=>{
 const parent=new T.Group(),shade=createGroundShading(parent),root=parent.children[0],rect=root.children[0],ellipse=root.children[1];
 const building={id:'A01',bounds:new T.Box3(new T.Vector3(40,4,40),new T.Vector3(48,8,48))},a={x:45,z:50,pad:3,radius:.2},b={x:48,z:52,pad:3,radius:.2};
 try{
  shade.update([building],[a],1,[45,5,45],'low');assert.equal(shade.stats().patches,3);const oldRect=rect.geometry,oldEllipse=ellipse.geometry;let retired=0;oldEllipse.addEventListener('dispose',()=>retired++);
  shade.update([building],[a],.2,[45,5,45],'low');assert.equal(rect.geometry,oldRect);assert.equal(ellipse.geometry,oldEllipse);assert.ok(Math.abs(ellipse.material.opacity-(.32+.68*.2))<1e-9);
  shade.update([building],[b],.2,[45,5,45],'low');assert.equal(rect.geometry,oldRect);assert.notEqual(ellipse.geometry,oldEllipse);assert.equal(retired,1);assert.equal(shade.stats().patches,3);
  const moved=ellipse.geometry;shade.update([building],[b,{x:280,z:280,pad:4,radius:.4}],.2,[45,5,45],'low');assert.equal(rect.geometry,oldRect);assert.equal(ellipse.geometry,moved);
  shade.update([building],[b],.2,[57,5,45],'low');assert.equal(rect.geometry,oldRect);assert.equal(ellipse.geometry,moved);
  shade.update([],[],1,[45,5,45],'low');assert.equal(shade.stats().draws,0);assert.equal(shade.stats().patches,0);
 }finally{shade.dispose();}
 assert.equal(parent.children.length,0);
});

test('night readability lift is bounded to twilight and does not add shadow passes or alter daylight',()=>{
 const night=daylightAt(1),noon=daylightAt(12);assert.ok(night.ambient>=.59&&night.ambient<=.61);assert.ok(Math.abs(noon.ambient-1.32)<1e-9);assert.equal(night.direct,.07);assert.equal(night.day,0);assert.equal(noon.day,1);
});

test('woodland canopy shade follows the sun without shifting trunk contact',()=>{
 const trees=[{x:15,z:130,pad:4,radius:.28},{x:45,z:130,pad:4,radius:.28}];
 const morning=contactPlan([],trees,9),afternoon=contactPlan([],trees,15);
 assert.equal(morning.length,4);
 assert.ok(morning[0].x>15&&afternoon[0].x<15);
 assert.ok(morning[0].z>130&&morning[0].alpha>morning[2].alpha);
 assert.deepEqual(morning.slice(1),afternoon.slice(1));
 assert.equal(morning[1].x,15);
 assert.equal(morning[1].z,130);
});

test('D3D11 compatibility retains daylight but avoids unvalidated dynamic shadow variants',()=>{
 const make=backend=>({shadowMap:{},getContext:()=>({RENDERER:1,getExtension:()=>({UNMASKED_RENDERER_WEBGL:2}),getParameter:()=>backend})});
 const native=make('ANGLE (NVIDIA, NVIDIA GeForce, Direct3D11 vs_5_0 ps_5_0)');
 const other=make('ANGLE (Google, Vulkan, SwiftShader)');
 assert.equal(lightingShaderProfile(native).dynamicShadows,false);
 assert.equal(lightingShaderProfile(other).dynamicShadows,true);
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),camera=new T.PerspectiveCamera(),lighting=createWorldLighting(scene,native,sun,hemi);
 try{
  for(const quality of ['low','auto','high']){lighting.update(camera,12,{},quality,0,{averageFrameMs:16,ratio:1});lighting.update(camera,12,{},quality,6000,{averageFrameMs:16,ratio:1});assert.equal(sun.castShadow,false);assert.equal(lighting.stats().directionalShadows,false);assert.equal(lighting.stats().shaderProfile,'angle-d3d11-compatible');assert.equal(sun.intensity,daylightAt(12).direct);}
  lighting.rebind(other);lighting.update(camera,12,{},'high',7000);assert.equal(sun.castShadow,true);assert.equal(lighting.stats().shaderProfile,'standard');
  lighting.rebind(native);lighting.update(camera,12,{},'high',8000);assert.equal(sun.castShadow,false);assert.equal(native.shadowMap.enabled,false);
 }finally{lighting.dispose();}
});

test('Low late-afternoon sunlight warms without lifting dry overcast or altering noon intensity',()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),camera=new T.PerspectiveCamera(),renderer={shadowMap:{}};
 const lighting=createWorldLighting(scene,renderer,sun,hemi);
 try{
  lighting.update(camera,12,{cloudCover:0},'low');const noon=sun.color.clone();
  assert.equal(sun.intensity,daylightAt(12).direct);
  lighting.update(camera,16.25,{cloudCover:.43},'low');const late=sun.color.clone(),lateIntensity=sun.intensity;
  assert.ok(late.b/late.r<noon.b/noon.r);
  lighting.update(camera,16.25,{cloudCover:.95},'low');
  assert.ok(sun.intensity<lateIntensity*.55);
  assert.equal(lighting.stats().directionalShadows,false);
 }finally{lighting.dispose();}
});
