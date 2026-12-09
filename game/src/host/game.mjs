/* Local development host. No production certification or fallback substitute assets. */
import * as T from '../vendor/three.mjs';
import {createNativeWorld} from '../world/native-world.mjs';
import {sites,scale,roads,cellAt,districts} from '../world/layout.mjs';
import {heightAt} from '../world/civil-mesh.mjs';
import {createNativeLibrary} from '../assets/native/native-library.mjs';
import {createHomeFurnisher} from '../world/home-furnishings.mjs';
import {nearestDoor,canOccupy} from '../player/navigation.mjs';
import {newGame,registerContainer,transfer,consume,craft,items,recipes,tickSurvival,inventoryWeight} from '../gameplay/survival-state.mjs';
import {createSaveStore} from '../persistence/save-store.mjs';
import {createWaterLocomotion} from '../player/water-locomotion.mjs';
import {weatherAt} from '../systems/environment/weather.mjs';
import {selectGameRenderer} from './renderer-startup.mjs';
import {createCompatibilityRenderer} from './compatibility-renderer.mjs';
import {createAtmosphere} from './atmosphere.mjs';
import {createRenderBudget} from './render-budget.mjs';
const $=id=>document.getElementById(id), menu=$('menu'),hud=$('hud'),overlay=$('overlay'),status=$('status'),keys=new Set(),saveStore=createSaveStore();
let canvas=$('view'),renderer,renderMode='webgl2',scene,camera,sun,world,furnisher,library,state,frame=0,paused=true,loading=false,pitch=0,previous=0,acc=0,streamAt=0,streaming=null,action=null,hudAt=0,runId=0,quality='auto';
const params=new URLSearchParams(location.search);
const renderBudget=createRenderBudget(devicePixelRatio);let lastEnvironment=null;
const environmentEnabled=params.get('environment')!=='off';
let atmosphere=null,water=null,waterLoading=null,locomotion=createWaterLocomotion(),environmentWeather={wind:[0,0],rain:0};
function releaseEnvironment(){atmosphere?.dispose();atmosphere=null;water?.dispose();water=null;waterLoading=null;locomotion=createWaterLocomotion();}
function activateWater(x){
 if(!environmentEnabled||x<210||water||waterLoading)return;
 const id=runId,target=scene,snapshot=state.world.environment?.water??null;
 waterLoading=import('../systems/water/water-system.mjs').then(({createWaterSystem})=>{
  if(id!==runId||target!==scene||!state)return;
  water=createWaterSystem({parent:target,quality:quality==='auto'?'medium':quality,state:snapshot});
 }).catch(e=>{if(id===runId)console.error('Water initialization',e);});
}
if(params.get('envDiagnostics')==='1')window.hillviewEnvironmentDiagnostics=()=>({
 water:water?.diagnostics?.()??null,mode:locomotion.mode,position:state?.player.position.slice()??null,
 dressing:world?.dressing?.vegetationStats?.()??null,town:world?.town?.stats?.()??null,interiors:world?.interiors?.stats?.()??null,vista:world?.vista?.stats?.()??null,activeSites:world?.stream.activeBuildings().map(a=>({id:a.id,furnishings:a.furnishings?.length??0,wildlife:a.group.userData.wildlifeCount??0}))??[],
 renderMode,renderBudget:renderBudget.stats(),renderer:renderer?{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0,calls:renderer.info.render?.calls??0,triangles:renderer.info.render?.triangles??0}:null
});
const startingSite=sites.find(s=>s.id==='A01'),start=[startingSite.center[0]*scale,0,startingSite.center[1]*scale];
function fail(error){console.error(error);status.textContent=error.message||String(error);status.classList.add('danger');}
function installRenderer(selection){
 canvas.replaceWith(selection.canvas);canvas=selection.canvas;renderer=selection.renderer;renderMode=selection.mode;
 const label=$('render-mode');label.hidden=renderMode==='webgl2';label.textContent='2D compatibility mode · WebGL2 unavailable or disabled · same game and saves';
 canvas.addEventListener('click',()=>{if(!paused)canvas.requestPointerLock?.();});
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();if(renderMode!=='webgl2'||event.target!==canvas)return;
  try{
   const old=renderer,selection=selectGameRenderer(canvas,{forceCompatibility:true,makeCompatibility:createCompatibilityRenderer});
   old.dispose();installRenderer(selection);resize();if(state&&!loading){showPanel('pause');$('overlay-content').append(row('Graphics context lost. Continue in 2D compatibility mode; your current game is preserved.'));}
  }catch(error){paused=true;if(state)showPanel('pause');fail(error);if(state)$('overlay-content').append(row(error.message));}
 });
 if(selection.attempts.length)console.warn('Hillview graphics context retries',selection.attempts);
}
function setupRenderer(){
 if(!renderer){installRenderer(selectGameRenderer(canvas,{makeWebGL:options=>new T.WebGLRenderer(options),makeCompatibility:createCompatibilityRenderer,forceCompatibility:params.get('renderer')==='2d'}));}
 renderer.setPixelRatio(renderBudget.setQuality(quality));renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;scene=new T.Scene();scene.background=new T.Color(0xb5c4c9);scene.fog=new T.Fog(0xb5c4c9,90,230);camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.08,230);camera.rotation.order='YXZ';scene.add(new T.HemisphereLight(0xdbeaff,0x6f6b52,1.45));sun=new T.DirectionalLight(0xfff0ce,2.0);sun.position.set(-45,65,-28);scene.add(sun);if(renderMode==='webgl2'&&params.get('atmosphere')!=='off')atmosphere=createAtmosphere(scene);}
function resize(){if(!renderer||!camera)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(state&&!paused)showPanel('pause');}});
document.addEventListener('mousemove',e=>{if(paused||document.pointerLockElement!==canvas||!state)return;state.player.yaw-=e.movementX*.0023;pitch=T.MathUtils.clamp(pitch-e.movementY*.0023,-1.45,1.45);});
function captureContainers(){for(const a of world.stream.activeBuildings())for(const f of a.furnishings??[])if(Object.keys(f.loot).length)registerContainer(state,f.id,f.loot);}
async function loadAround(p,id){let tries=0;const cell=cellAt(p[0]/scale,p[2]/scale);do{if(id!==runId)throw Error('Startup superseded');const snapshot=await world.update(p[0],p[2]);status.textContent='Loading native world · '+snapshot.terrain.length+' terrain cells · '+snapshot.sites.length+' sites';if(world.stream.canEnterCell(cell))return;if(++tries>=20)throw Error('Starting cell could not be prepared: '+snapshot.unsupported.join(', '));await new Promise(requestAnimationFrame);}while(true);}
async function startGame(saved){if(loading)return;loading=true;paused=true;cancelAnimationFrame(frame);const id=++runId;menu.hidden=false;hud.hidden=true;overlay.hidden=true;$('new').disabled=$('continue').disabled=true;status.classList.remove('danger');status.textContent='Initializing native renderer…';try{if(streaming)await streaming.catch(()=>{});if(world){await world.close();furnisher?.dispose();await library?.close();}releaseEnvironment();setupRenderer();const res=await fetch('game/data/native-registry.json');if(!res.ok)throw Error('Native asset registry not found');const registry=await res.json();library=createNativeLibrary(registry,{baseURL:'./assets/native/',cacheLimit:10});furnisher=createHomeFurnisher(library,{useConverted:new URLSearchParams(location.search).get('nativeFurnishings')==='on',useWave:new URLSearchParams(location.search).get('dressing')!=='off'});world=createNativeWorld({parent:scene,districtExtensions:true,nativeAssetLibrary:library,richInteriors:renderMode==='webgl2'&&params.get('nativeFurnishings')!=='off'&&params.get('nativeFurnishings')!=='on',woodlandVista:renderMode==='webgl2'&&params.get('dressing')!=='off',adaptiveVisibility:renderMode==='webgl2',richTown:params.get('dressing')!=='off',dressTerrain:params.get('dressing')!=='off',interactiveVegetation:environmentEnabled,siteOptions:{textureSize:64,utilityQuality:'mobile'},streamOptions:{radius:1,maxNewTerrain:3,maxNewSites:1},decorateSite:a=>furnisher.furnish(a),onError:(kind,key,e)=>console.error(kind,key,e)});state=saved??newGame([start[0],heightAt(start[0],start[2]),start[2]]);world.stream.loadSnapshot(state.world.sites);await loadAround(state.player.position,id);if(!saved){const a=world.stream.activeBuildings().find(s=>s.id==='A01');if(!a)throw Error('A01 missing');state.player.position=a.localToWorld([0,.3,-3.9]);state.player.yaw=Math.atan2(-a.entry.direction[0],-a.entry.direction[2]);}if(!canOccupy(world,state.player.position))throw Error('Player spawn or save position is obstructed');captureContainers();activateWater(state.player.position[0]);pitch=0;menu.hidden=true;hud.hidden=false;paused=false;previous=performance.now();acc=0;streamAt=0;frame=requestAnimationFrame(loop);status.textContent=renderMode==='webgl2'?'Playable development scene initialized':'Playable compatibility scene initialized (2D)';}catch(e){fail(e);releaseEnvironment();if(world)await world.close().catch(console.error);furnisher?.dispose();await library?.close();world=null;state=null;}finally{loading=false;$('new').disabled=$('continue').disabled=false;}}
$('new').onclick=()=>startGame(null);$('continue').onclick=async()=>{try{const s=await saveStore.load();if(!s)status.textContent='No saved game exists';else await startGame(s);}catch(e){fail(e);}};
function nearbyLoot(p){let best;for(const a of world.stream.activeBuildings())for(const f of a.furnishings??[]){if(!Object.keys(f.loot).length)continue;const q=a.localToWorld(f.localPosition),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<1.8&&(!best||d<best.distance))best={id:f.id,distance:d,label:f.id.split(':').at(-1),type:'container'};}return best;}
function updateAction(){captureContainers();const p=state.player.position,door=nearestDoor(world,p),loot=nearbyLoot(p);action=loot&&(!door||loot.distance<door.distance)?loot:door?{...door,type:'door'}:null;$('prompt').textContent=action?.type==='door'?'E · '+(action.open?'Close':'Open')+' door':action?.type==='container'?'E · Search '+action.label:'';}
function interact(){if(!action||paused)return;if(action.type==='door')action.toggle();else showPanel('container',action.id);}
function simulate(dt){
 const p=state.player;if(p.health<=0){showPanel('death');return;}
 if(keys.has('ArrowLeft'))p.yaw+=dt*1.8;if(keys.has('ArrowRight'))p.yaw-=dt*1.8;
 const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
 const side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),len=Math.hypot(forward,side);
 const crouch=keys.has('KeyC')&&locomotion.mode!=='swim',sprint=keys.has('ShiftLeft')&&!crouch&&p.stamina>1&&locomotion.mode==='dry';
 const speed=crouch?1.3:sprint?4.8:2.6,sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
 const dx=len?(-sin*forward+cos*side)/len*speed*dt:0,dz=len?(-cos*forward-sin*side)/len*speed*dt:0;
 const old=p.position,move=locomotion.advance(world,water,old,dx,dz,dt,{crouch});
 p.position=move.position;
 const velocity=p.position.map((n,i)=>(n-old[i])/dt);
 const weather=environmentEnabled?weatherAt(state.world.time,params.get('weather')??'auto'):environmentWeather;
 activateWater(p.position[0]);water?.tick(dt,{position:p.position,velocity,weather,camera});
 lastEnvironment=environmentEnabled?{actorPosition:p.position,actorVelocity:velocity,wind:weather.wind,rain:weather.rain,camera,quality:quality==='auto'?'medium':quality,containers:state.world.containers}:undefined;
 tickSurvival(state,dt,{moving:len>0,sprinting:sprint,swimming:move.mode==='swim',resting:keys.has('KeyR')&&!len&&move.mode!=='swim'});
 const [x,y,z]=p.position;camera.position.set(x,y+(crouch?1.07:1.62),z);camera.rotation.set(pitch,p.yaw,0);
 // Presentation updates once per rendered frame, not once per fixed physics substep.
}
function loop(now){if(!world||!state)return;const elapsed=Math.min(.1,(now-previous)/1000);previous=now;if(!paused){acc+=elapsed;let steps=0;for(;acc>=1/60&&steps<6;steps++,acc-=1/60)simulate(1/60);if(steps){world.tick(steps/60,camera,lastEnvironment);const hour=state.world.time/3600%24,weather=lastEnvironment??environmentWeather;atmosphere?.update(camera,hour,weather);const day=Math.max(.07,Math.sin((hour-6)*Math.PI/12));sun.intensity=(.2+day*1.8)*(1-weather.rain*.34);}if(renderMode==='webgl2'){const ratio=renderBudget.sample(now);if(ratio!==null)renderer.setPixelRatio(ratio);}if(now>=streamAt&&!streaming){streamAt=now+250;const [x,,z]=state.player.position;streaming=world.update(x,z).then(captureContainers).catch(e=>console.error('Streaming',e)).finally(()=>streaming=null);}if(now>=hudAt){hudAt=now+150;const p=state.player;const loc=districts.find(d=>p.position[0]/scale>=d.bounds[0]&&p.position[0]/scale<=d.bounds[2]&&p.position[2]/scale>=d.bounds[1]&&p.position[2]/scale<=d.bounds[3]);$('stats').textContent='Health '+Math.round(p.health)+'\nHunger '+Math.round(p.hunger)+'\nThirst '+Math.round(p.thirst)+'\nStamina '+Math.round(p.stamina)+'\nFatigue '+Math.round(p.fatigue)+(locomotion.mode==='dry'?'':'\n'+(locomotion.mode==='swim'?'Swimming':'Wading'));$('place').textContent=(loc?.name??'Hillview')+' · '+String(Math.floor(state.world.time/3600)%24).padStart(2,'0')+':'+String(Math.floor(state.world.time/60)%60).padStart(2,'0');updateAction();}}if(renderMode==='webgl2')renderer.render(scene,camera);else renderer.renderWorld(world,state,now);frame=requestAnimationFrame(loop);}
const btn=(text,fn)=>{const b=document.createElement('button');b.className='inline';b.textContent=text;b.onclick=fn;return b;};
const row=(label,...buttons)=>{const r=document.createElement('div');r.className='row';const t=document.createElement('span');t.textContent=label;r.append(t,...buttons);return r;};
function mapView(){const c=document.createElement('canvas');c.className='map';c.width=c.height=600;const ctx=c.getContext('2d');ctx.fillStyle='#435640';ctx.fillRect(0,0,600,600);ctx.strokeStyle='#a7a397';ctx.lineWidth=13;for(const road of roads){ctx.beginPath();ctx.moveTo(road.from[0]*6,road.from[1]*6);ctx.lineTo(road.to[0]*6,road.to[1]*6);ctx.stroke();}for(const s of sites){const [x,z,x1,z1]=s.bounds;ctx.fillStyle='#b9b5a7';ctx.fillRect(x*6,z*6,(x1-x)*6,(z1-z)*6);ctx.fillStyle='#111';ctx.font='12px sans-serif';ctx.fillText(s.id,x*6+4,z*6+14);}ctx.fillStyle='#f5db70';ctx.beginPath();ctx.arc(state.player.position[0]*2,state.player.position[2]*2,5,0,Math.PI*2);ctx.fill();return c;}
async function saveGame(){try{state.world.sites=await world.stream.saveSnapshot();if(water)state.world.environment={version:1,water:water.serialize()};await saveStore.save(state);const msg=document.createElement('p');msg.textContent='Saved to IndexedDB';$('overlay-content').append(msg);}catch(e){fail(e);const msg=document.createElement('p');msg.textContent=e.message;$('overlay-content').append(msg);}}
function showPanel(type,id){if(!state)return;paused=true;renderBudget.reset();keys.clear();if(document.pointerLockElement)document.exitPointerLock();overlay.hidden=false;$('overlay-title').textContent=type==='container'?'Search container':type==='inventory'?'Inventory':type==='map'?'Hillview map':type==='death'?'You died':'Paused';const content=$('overlay-content');content.replaceChildren();$('close').hidden=type==='death';if(type==='map'){content.append(mapView());return;}if(type==='death'){content.append(btn('New game',()=>startGame(null)));return;}if(type==='inventory'||type==='container'){if(type==='container'){captureContainers();world.interiors?.syncStock(state.world.containers);const inv=state.world.containers[id]??{};for(const [k,n] of Object.entries(inv))content.append(row(items[k].name+' × '+n,btn('Take',()=>{transfer(state,id,k,1);showPanel(type,id);})));if(!Object.keys(inv).length)content.append(row('Empty'));}content.append(row('Carried · '+inventoryWeight(state.player.inventory).toFixed(1)+' / '+state.player.capacity+' kg'));for(const [k,n] of Object.entries(state.player.inventory)){const buttons=[];if(items[k].food||items[k].drink||items[k].heal)buttons.push(btn('Use',()=>{consume(state,k);showPanel(type,id);}));if(type==='container')buttons.push(btn('Store',()=>{transfer(state,id,k,1,'put');showPanel(type,id);}));content.append(row(items[k].name+' × '+n,...buttons));}if(type==='inventory')for(const [k,r] of Object.entries(recipes))content.append(row('Craft '+items[k].name+' ('+Object.entries(r.inputs).map(([a,n])=>items[a].name+' × '+n).join(', ')+')',btn('Craft',()=>{craft(state,k);showPanel(type,id);})));return;}content.append(btn('Save game',saveGame),btn('Inventory',()=>showPanel('inventory')),btn('Map',()=>showPanel('map')),row('Graphics quality '+quality,btn('Change',()=>{quality=quality==='auto'?'low':quality==='low'?'high':'auto';renderer.setPixelRatio(renderBudget.setQuality(quality));water?.setQuality?.(quality==='auto'?'medium':quality);showPanel('pause');})),btn('Return to main menu',()=>{paused=true;overlay.hidden=true;hud.hidden=true;menu.hidden=false;cancelAnimationFrame(frame);}));}
$('pause').onclick=()=>showPanel('pause');$('close').onclick=()=>{if(state?.player.health>0){paused=false;overlay.hidden=true;previous=performance.now();renderBudget.reset();}};document.addEventListener('keydown',e=>{if(!state||menu.hidden===false)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!e.repeat){if(e.code==='Escape'){if(paused)$('close').click();else showPanel('pause');return;}if(e.code==='KeyI'){showPanel('inventory');return;}if(e.code==='KeyM'){showPanel('map');return;}if(e.code==='KeyE'){interact();return;}}if(!paused)keys.add(e.code);});document.addEventListener('keyup',e=>keys.delete(e.code));
