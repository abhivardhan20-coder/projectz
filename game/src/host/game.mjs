import {acceleration} from '../wasm/runtime.mjs';
import {createPlayerInput,isTextInput} from '../player/player-input.mjs';
import {createFixedTimestep} from '../core/fixed-timestep.mjs';
import {markMenuReady,titleActivity,dismissReadyTitle} from './title-intro.mjs';
import {createLoadingPresentation,yieldLoadingPaint,submitInitialFrame} from './loading-presentation.mjs';
import {craftRejection,saveFailureMessage,mapPixels,fieldLocation,destinationLabel,requestSavedSession,playableSaveMessage,itemStackWeight,bindTransferSelection} from './field-presentation.mjs';
import {createNewGameConfirmation,requestNewSession} from './new-game-confirmation.mjs';
import {createMenuSaveProbe,installMenuArtwork} from './menu-presentation.mjs';
import {seedWorkshopStock} from '../gameplay/resource-stock.mjs';
import {migrateWorkshopStock,isWorkshopItem,hasRepairTool,controlsFor,workshopChannels,TOOL_ITEMS,validToolContainer} from '../gameplay/workshop-state.mjs';
/* Local development host. No production certification or fallback substitute assets. */
import * as T from '../vendor/three.mjs';
import {buildNativeWorld} from '../world/native-world.mjs';
import {sites,scale,roads,cellAt,districts} from '../world/layout.mjs';
import {heightAt,terrainTypeAt} from '../world/civil-mesh.mjs';
import {terrainTypeDefinitions} from '../world/terrain-regions.mjs';
import {createNativeLibrary} from '../assets/native/native-library.mjs';
import {nativeLimits,readBoundedJSON} from '../assets/native/native-security.mjs';
import {gameParameters} from './release-parameters.mjs';
import {createHomeFurnisher} from '../world/home-furnishings.mjs';
import {nearestOakControl} from '../world/oak-kitchen-placement.mjs';
import {nearestOfficeControl} from '../world/office-site-controls.mjs';
import {nearestDoor,canOccupy,isPlayerPositionSupported,playerCrouch} from '../player/navigation.mjs';
import {nearestFurnishingLoot,chooseInteraction,dispatchInteraction} from '../player/loot-interaction.mjs';
import {newGame,registerContainer,transfer,canTransfer,consume,consumptionAvailability,craft,craftAvailability,items,recipes,tickSurvival,carriedWeight,toggleFlashlight,reloadFlashlight,tickFlashlight} from '../gameplay/survival-state.mjs';
import {VITAL_TUNING} from '../gameplay/player-vitals.mjs';
import {createSaveStore} from '../persistence/save-store.mjs';
import {createSessionActivation} from './session-activation.mjs';
import {isHeldGameplayControl,readPreferences,persistPreferences,normalizePreferences,movementCode,keyLabel} from './presentation-settings.mjs';
import {contextualPrompt,renderSettings,createPanelNavigation,createVitals,createFieldLocation,sectionTitle} from './presentation-ui.mjs';
import {createWaterLocomotion} from '../player/water-locomotion.mjs';
import {weatherAt,worldTimeAt} from '../systems/environment/weather.mjs';
import {selectGameRenderer,watchWebGLRecovery,createGraphicsRecoveryPolicy} from './renderer-startup.mjs';
import {createAtmosphere} from './atmosphere.mjs';
import {createRenderBudget,preferLowMemoryGraphics,allocateFullHD,assertFullHD,isNativeFrameSize,playableFrameAvailable} from './render-budget.mjs';
import {createCameraPresentation,createSamplingPolicy} from './smooth-presentation.mjs';
import {createFramePolicy,worldFrameEnvironment,createGpuSubmissionGate} from './frame-policy.mjs';
import {createWorldLighting,daylightAt} from './world-lighting.mjs';
import {createPortableLightingView} from './portable-lighting-view.mjs';
import {portableHudText} from '../gameplay/portable-light-state.mjs';
import {createMeleeIntent,infectedMovementNoise,tickMelee} from '../gameplay/infected-state.mjs';
const oakQA=document.documentElement.dataset.pzQaBuild==='oak-kitchen';
const $=id=>document.getElementById(id), menu=$('menu'),hud=$('hud'),overlay=$('overlay'),status=$('status'),keys=createPlayerInput(),saveStore=createSaveStore(oakQA?{name:'projectz-hillview-oak-qa-v1'}:{});
let canvas=$('view'),renderer,renderMode='webgl2',scene,camera,sun,world,furnisher,library,state,frame=0,paused=true,loading=false,pitch=0,streamAt=0,streaming=null,hudAt=0,runId=0,quality='auto';
let saveJob=null,readingSave=false,crouched=false,autoSaveArmed=false,autoSaveAt=Infinity,saveNotice='',inputNotice='';
const AUTOSAVE_WORLD_SECONDS=120*VITAL_TUNING.gameSecondsPerSecond,CONTEXT_LOSS_MENU='Graphics context lost. Waiting for 3D recovery; saved games are unchanged.';
let graphicsContextLost=false,graphicsPausePending=false,unwatchGraphics=null,graphicsWasPaused=true;
const graphicsRecovery=createGraphicsRecoveryPolicy();let gpuGate=null;
const graphicsDialog=$('graphics-recovery-dialog'),graphicsMessage=$('graphics-recovery-status'),graphicsRetry=$('graphics-retry');
graphicsDialog.addEventListener('cancel',event=>event.preventDefault());
graphicsRetry.onclick=()=>void retryGraphics();$('graphics-return').onclick=()=>void returnToMenu();
const retryMenuButton=document.createElement('button');retryMenuButton.type='button';retryMenuButton.textContent='Retry 3D graphics';retryMenuButton.hidden=true;$('settings').after(retryMenuButton);
retryMenuButton.onclick=()=>void retryGraphics();
installMenuArtwork(document);
const menuSaveProbe=createMenuSaveProbe({
 inspect:async()=>{const probe=createSaveStore(oakQA?{name:'projectz-hillview-oak-qa-v1'}:{});try{return await probe.inspect();}finally{await probe.close();}},
 apply:({state,message})=>{menu.dataset.saveState=state;$('save-availability').textContent=message;},
 isActive:()=>!menu.hidden&&!loading&&!readingSave&&!saveJob
});
const params=gameParameters(location);
// Explicitly isolated development build and loopback origin. Public builds
// remove the loader expression, and never carry the Adventurer payload.
const adventurerQA=document.documentElement.dataset.pzQaBuild==='adventurer-r02'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&params.get('adventurer')==='on';
let adventurer=null;
let preferenceStorage;try{preferenceStorage=localStorage;}catch{}
const motionPreference=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
titleActivity('Reading local preferences…');
let preferences=readPreferences(preferenceStorage,motionPreference()),settingsOrigin=null,preferenceNotice='';
quality=['high','low','auto'].includes(params.get('quality'))?params.get('quality'):preferences.quality;
titleActivity('Initializing interface…');
const panelNavigation=createPanelNavigation({overlay,menu,hud,heading:$('overlay-title'),content:$('overlay-content')});
const newGameConfirmation=createNewGameConfirmation(document);
const recoveryConfirmation=createNewGameConfirmation(document,{dialogId:'save-recovery-confirmation',yesId:'confirm-save-recovery',noId:'cancel-save-recovery',brandId:null,fallbackId:null});
let sequence=0;
const loadingPresentation=createLoadingPresentation(document,params.get('envDiagnostics')==='1'
 ?event=>window.dispatchEvent(new CustomEvent('hillview-loading',{detail:event})):undefined);
const nextGeneration=()=>sequence=Math.max(sequence,runId)+1;
function checkStartup(id){
 if(id!==runId||!loadingPresentation.current(id))throw Error('Startup superseded');
 if(graphicsContextLost||loadingPresentation.latest.status==='failed')throw Error('Graphics interrupted during startup. Retry 3D graphics from the menu. Your save is unchanged.');
}
const updateVitals=createVitals($('stats')),updatePlace=createFieldLocation($('place'));
function applyPresentationPreferences(){document.documentElement.dataset.reducedMotion=String(preferences.reducedMotion);$('control-summary').textContent=Object.values(preferences.bindings).map(keyLabel).join(' / ')+' move · Shift sprint · C crouch · E interact · R search / rest · I inventory · M map · Esc pause';}
applyPresentationPreferences();
const renderBudget=createRenderBudget(devicePixelRatio),presentation=createCameraPresentation(),framePolicy=createFramePolicy();let lastEnvironment=null,initialDaylight=null,sampling=null,samplingAt=0,streamKey=null,streamReady=false;const simulationClock=createFixedTimestep(),FIXED=simulationClock.step;
const environmentEnabled=params.get('environment')!=='off';
const meleeIntent=createMeleeIntent();
let atmosphere=null,lighting=null,flashlightView=null,water=null,waterLoading=null,wildlife=null,wildlifeLoading=null,infected=null,infectedLoading=null,locomotion=createWaterLocomotion(),environmentWeather={wind:[0,0],rain:0};
async function releaseSession(){
 gpuGate?.reset();
 acceleration.dispose();
 // Detach the old ownership graph before disposal, and invalidate pending
 // imports through the existing runId/state checks. Always attempt every
 // cleanup, even when a particular subsystem fails.
 const old={infected,wildlife,atmosphere,lighting,flashlightView,water,world,furnisher,library,scene,adventurer};adventurer=null;
 infected=wildlife=atmosphere=lighting=flashlightView=water=null;infectedLoading=wildlifeLoading=waterLoading=null;
 world=furnisher=library=state=scene=camera=sun=null;graphicsPausePending=false;graphicsRecovery.clear();lastEnvironment=null;initialDaylight=null;clearPlayerInput();locomotion=createWaterLocomotion();crouched=false;autoSaveArmed=false;autoSaveAt=Infinity;saveNotice='';inputNotice='';
 const errors=[];for(const dispose of [()=>old.adventurer?.dispose(),()=>old.infected?.close(),()=>old.wildlife?.close(),()=>old.flashlightView?.close(),()=>old.atmosphere?.dispose(),()=>old.lighting?.dispose(),()=>old.water?.dispose(),()=>old.world?.close(),()=>old.furnisher?.dispose(),()=>old.library?.close(),()=>old.scene?.clear(),()=>renderer?.renderLists?.dispose()]){try{await dispose();}catch(error){errors.push(error);}}
 if(errors.length)throw new AggregateError(errors,'Game session cleanup failed');
}
function sessionActivation(label,load,activate){
 const id=runId,target=scene,owner=state;
 return createSessionActivation({load,activate,isCurrent:()=>id===runId&&target===scene&&owner===state,onError:(error,attempt)=>{console.error(label+' initialization (attempt '+attempt+')',error);saveNotice=label+' unavailable; retrying. Existing save unchanged.';}});
}
function activateWater(x){
 if(!environmentEnabled||x<210&&!state.world.environment?.water||water)return Promise.resolve(water);
 waterLoading??=sessionActivation('Water',()=>import('../systems/water/water-system.mjs'),({createWaterSystem})=>{
  water=createWaterSystem({parent:scene,quality:quality==='auto'?'medium':quality,state:state.world.environment?.water??null});return water;
 });
 return waterLoading.request();
}
function activateWildlife(x){
 if(!environmentEnabled||x<218||wildlife||!water)return;
 wildlifeLoading??=sessionActivation('Wildlife',()=>import('../world/estuary-wildlife-view.mjs'),({createEstuaryWildlife})=>{
  wildlife=createEstuaryWildlife({parent:scene,onError:(...e)=>console.error(...e)});world.wildlifeMarkers=wildlife.markers;return wildlife;
 });void wildlifeLoading.request();
}
function activateInfected(){
 if(infected||params.get('infected')==='off')return;
 infectedLoading??=sessionActivation('Infected',()=>import('../world/infected-view.mjs'),({createInfectedSystem})=>{
  infected=createInfectedSystem({parent:scene,onError:(...e)=>console.error(...e)});world.infectedMarkers=infected.markers;return infected;
 });void infectedLoading.request();
}
if(params.get('envDiagnostics')==='1')window.hillviewEnvironmentDiagnostics=()=>({
 acceleration:acceleration.stats(),water:water?.diagnostics?.()??null,wildlife:wildlife?.stats()??null,infected:infected?.stats()??null,health:state?.player.health??null,sessionActive:!!world,adventurer:adventurerQA?adventurer?.stats()??null:null,survivor:!adventurerQA?adventurer?.stats()??null:null,nativeLibrary:library?.stats()??null,presentation:{quality,sensitivity:preferences.sensitivity,reducedMotion:preferences.reducedMotion,bindings:{...preferences.bindings}},persistence:{saving:!!saveJob,autosave: autoSaveArmed,notice:saveNotice},player:state?{stamina:state.player.stamina,fatigue:state.player.fatigue,bleeding:state.player.bleeding,hunger:state.player.hunger,thirst:state.player.thirst,crouched}:null,mode:locomotion.mode,position:state?.player.position.slice()??null,
 dressing:world?.dressing?.vegetationStats?.()??null,naturalClutter:world?.dressing?.naturalStats?.()??null,climbing:world?.climbing?.stats?.()??null,shrubs:world?.shrubs?.stats?.()??null,town:world?.town?.stats?.()??null,waste:world?.waste?.stats?.()??null,interiors:world?.interiors?.stats?.()??null,vista:world?.vista?.stats?.()??null,activeSites:world?.stream.activeBuildings().map(a=>({id:a.id,furnishings:a.furnishings?.length??0,oakKitchen:a.oakKitchen?.stats()??null,extraFurnishings:a.furnishings?.filter(f=>f.extra).map(f=>({id:f.id,asset:f.asset,approach:a.localToWorld(f.approach)}))??[],wildlife:a.group.userData.wildlifeCount??0,hens:a.group.hens?.stats()??null,apartment:a.group.floorStats?.()??null,market:a.group.marketStats?.()??null,utility:a.group.utilityStats?.()??null}))??[],
 initialDaylight,renderMode,graphicsContextLost,graphicsRecovery:graphicsRecovery.stats(),gpuQueue:gpuGate?.stats()??null,framebuffer:renderer?{width:renderer.getContext().drawingBufferWidth,height:renderer.getContext().drawingBufferHeight,compliant:!graphicsContextLost&&isNativeFrameSize(renderer.getContext().drawingBufferWidth,renderer.getContext().drawingBufferHeight)}:null,bExterior:world?.bExterior?.stats()??null,terrain:world?.terrain?.stats()??null,terrainSample:state&&world?world.terrainTraversalAt(state.player.position[0],state.player.position[2],water):null,sampling:sampling?.stats()??null,cameraPosition:camera?.position.toArray()??null,cameraProjection:camera?{fov:camera.fov,aspect:camera.aspect,world:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()}:null,farTerrain:world?.farTerrain?.stats()??null,modularRoads:world?.modularRoads?.stats()??null,lighting:lighting?.stats()??null,shading:world?.shading?.stats()??null,flashlight:flashlightView?.stats()??null,workshop:world?.workshop?.stats()??null,medical:world?.medical?.stats()??null,wearables:world?.wearables?.stats()??null,renderBudget:renderBudget.stats(),renderActivity:framePolicy.stats(),renderer:renderer?{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0,calls:renderer.info.render?.calls??0,triangles:renderer.info.render?.triangles??0}:null
});
// QA-only camera capture: actual playable scene and the native roof/floor/plan
// visibility controls, never a separate showcase or gameplay teleport.
if(params.get('envDiagnostics')==='1')window.hillviewApartmentCapture=(id=null,floor=0)=>{
 if(renderMode!=='webgl2'||!world)return null;const a=id?world.stream.activeBuildings().find(s=>s.id===id):null;if(id&&!a?.group.floorStats)return null;
 const g=a?.group,old=g?{floor:g.activeFloor,roof:g.roofVisible,interior:g.interior,furniture:g.furniture,isolate:g.isolate,plan:g.planWalls,lod:g.lod,explore:g.explore,exploreFloor:g.exploreFloor,stream:g.floorStats()}:null;
 const aspect=canvas.width/canvas.height,h=id?20:68,w=h*aspect,ortho=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,400);
 try{
  let center=[211.5,0,76];if(g){center=a.localToWorld([0,0,0]);g.interior=true;g.furniture=true;g.isolate=true;g.planWalls=true;g.lod=0;g.explore=true;g.exploreFloor=floor;g.setActiveFloor(floor);g.setRoofVisible(false);g.refreshVisibility();const up=a.localToWorld([0,0,-1]);ortho.up.set(up[0]-center[0],0,up[2]-center[2]);}else ortho.up.set(0,0,-1);
  ortho.position.set(center[0],100,center[2]);ortho.lookAt(center[0],0,center[2]);renderer.render(scene,ortho);return canvas.toDataURL('image/png');
 }finally{if(g){g.interior=old.interior;g.furniture=old.furniture;g.isolate=old.isolate;g.planWalls=old.plan;g.lod=old.lod;g.explore=old.explore;g.exploreFloor=old.exploreFloor;g.setActiveFloor(old.floor);g.setRoofVisible(old.roof);g.setFloorView(Math.max(0,old.stream.floor),old.stream.floor>=0,old.stream.resident.find(f=>f!==old.stream.floor));g.refreshVisibility();}renderer.render(scene,camera);}
};
if(params.get('envDiagnostics')==='1')window.hillviewMarketCapture=(roof=true)=>{
 if(renderMode!=='webgl2'||!world)return null;const a=world.stream.activeBuildings().find(s=>s.id==='D01');if(!a?.group.marketStats)return null;const g=a.group,old={roof:g.roofVisible,interior:g.interior,explore:g.explore,lod:g.lod};
 const center=a.localToWorld([0,0,0]),h=roof?64:30,w=h*canvas.width/canvas.height,ortho=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,400),x=center[0]+(roof?12:0);ortho.up.set(0,0,-1);ortho.position.set(x,100,center[2]);ortho.lookAt(x,0,center[2]);
 try{g.interior=!roof;g.explore=!roof;g.lod=roof?1:0;g.setRoofVisible(roof);g.refreshVisibility();renderer.render(scene,ortho);return canvas.toDataURL('image/png');}finally{g.interior=old.interior;g.explore=old.explore;g.lod=old.lod;g.setRoofVisible(old.roof);g.refreshVisibility();renderer.render(scene,camera);}
};
if(params.get('envDiagnostics')==='1')window.hillviewUtilityCapture=(id,roof=true)=>{
 if(renderMode!=='webgl2'||!world)return null;const a=world.stream.activeBuildings().find(s=>s.id===id),g=a?.group;if(!g?.utilityRecords)return null;const parts=g.utilityRecords.filter(r=>r.asset._display),old=parts.map(r=>({a:r.asset,roof:r.asset._display.roof,interior:r.asset._display.interior})),props=(g.utilityProps??[]).map(p=>({p:p.object,visible:p.object.visible})),b=a.bounds.getSize(new T.Vector3()),c=a.bounds.getCenter(new T.Vector3()),aspect=canvas.width/canvas.height,h=Math.max(b.z,b.x/aspect)+6,cam=new T.OrthographicCamera(-h*aspect/2,h*aspect/2,h/2,-h/2,.1,350);cam.up.set(0,0,-1);cam.position.set(c.x,120,c.z);cam.lookAt(c.x,0,c.z);
 try{for(const r of old){r.a.setRoofVisible(roof);r.a.setInteriorVisible(true);}for(const p of props)p.p.visible=true;renderer.render(scene,cam);return canvas.toDataURL('image/png');}finally{for(const r of old){r.a.setRoofVisible(r.roof);r.a.setInteriorVisible(r.interior);}for(const p of props)p.p.visible=p.visible;renderer.render(scene,camera);}
};
// QA-only capture of the live playable scene, north up, same shell and equipment.
if(params.get('envDiagnostics')==='1')window.hillviewClinicCapture=(roof=true)=>{
 if(renderMode!=='webgl2'||!world)return null;const a=world.stream.activeBuildings().find(s=>s.id==='C01');if(!a?.group.medical)return null;
 const g=a.group,m=g.medical;m.mountAll();world.medical?.sync();
 const saved=g.children.map(o=>[o,o.visible]),center=g.position,aspect=canvas.width/canvas.height,h=Math.max(10.6,19/aspect),cam=new T.OrthographicCamera(-h*aspect/2,h*aspect/2,h/2,-h/2,.1,300);cam.up.set(0,0,-1);cam.position.set(center.x,100,center.z);cam.lookAt(center.x,center.y,center.z);
 try{for(const o of g.children)if(/roof slab|roof parapet|Suspended clinic ceiling|Fluorescent housing|Fluorescent diffuser/.test(o.name))o.visible=roof;for(const r of m.records)r.root.visible=r.stockVisible!==false;renderer.render(scene,cam);return canvas.toDataURL('image/png');}
 finally{for(const [o,v] of saved)o.visible=v;renderer.render(scene,camera);}
};
// QA-only north-up live capture of the two existing wildlife habitats.
if(params.get('envDiagnostics')==='1')window.hillviewWildlifeCapture=(id)=>{
 if(renderMode!=='webgl2'||!world||!state)return null;
 if(id==='eye'){renderer.render(scene,camera);return canvas.toDataURL('image/jpeg',.76);}
 const farm=world.stream.activeBuildings().find(a=>a.id==='G01'),isFarm=id==='G01';
 if(isFarm&&!farm?.group.hens)return null;
 const c=isFarm?farm.bounds.getCenter(new T.Vector3()):new T.Vector3(280,0,state.player.position[2]);
 const h=isFarm?36:42,aspect=canvas.width/canvas.height,cam=new T.OrthographicCamera(-h*aspect/2,h*aspect/2,h/2,-h/2,.1,350);
 cam.up.set(0,0,-1);cam.position.set(c.x,100,c.z);cam.lookAt(c.x,0,c.z);
 try{renderer.render(scene,cam);return canvas.toDataURL('image/jpeg',.72);}finally{renderer.render(scene,camera);}
};
// Restricted loopback QA. Supplemental ablations never replace acceptance
// captures; the simulation and camera stay frozen and visibility is restored.
if(params.get('envDiagnostics')==='1')window.hillviewPresentationProbe=()=>{
 if(!paused||loading||graphicsContextLost||!world||!state||renderMode!=='webgl2')throw Error('A paused, valid native session is required');
 const selectors={
  'contact-shading':o=>o.name==='Ground contact shading',
  'vista':o=>o.name==='Native woodland skyline',
  'town-detail':o=>o.name.startsWith('Town detail:'),
  'local-vegetation':o=>o.name==='Hillview shrubs R02 chunk'||o.name.startsWith('Hillview grass ')||['woodland-r03','conifer-r02','bamboo-r01','grassland','shrubs-r02'].includes(o.userData.hillviewAsset?.key)
 };
 const take=()=>{renderer.render(scene,camera);assertFullHD(renderer);return canvas.toDataURL('image/jpeg',.76);};
 const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 const before=take(),rows=[];
 try{
  for(const [layer,match] of Object.entries(selectors)){
   const selected=[];world.root.traverse(o=>{if(match(o)&&visible(o))selected.push(o);});
   if(!selected.length){rows.push({layer,count:0,image:null});continue;}
   try{for(const o of selected)o.visible=false;rows.push({layer,count:selected.length,image:take()});}
   finally{for(const o of selected)o.visible=true;}
  }
 }finally{framePolicy.invalidate();}
 return {rows,before,restored:take()};
};
const startingSite=sites.find(s=>s.id==='A01'),start=[startingSite.center[0]*scale,0,startingSite.center[1]*scale];
function fail(error){console.error(error);status.textContent=error.message||String(error);status.classList.add('danger');}
function installRenderer(selection,{recovering=false}={}){
 canvas.replaceWith(selection.canvas);canvas=selection.canvas;renderer=selection.renderer;renderMode=selection.mode;hud.dataset.renderer=renderMode;sampling=createSamplingPolicy(renderer,{rebind:recovering});samplingAt=0;gpuGate=createGpuSubmissionGate(renderer.getContext());
 if(!recovering){graphicsRecovery.clear();graphicsContextLost=false;retryMenuButton.hidden=true;if(graphicsDialog.open)graphicsDialog.close();}
 canvas.addEventListener('click',()=>{if(!paused){const id=runId,target=canvas,unavailable=()=>{if(id===runId&&target===canvas&&!paused)inputNotice='Mouse capture unavailable. Use Left / Right arrow keys to turn.';};try{if(!target.requestPointerLock){unavailable();return;}const lock=target.requestPointerLock();lock?.catch?.(unavailable);}catch{unavailable();}}});
 const installedCanvas=canvas;
 unwatchGraphics=watchWebGLRecovery(installedCanvas,{isCurrent:()=>canvas===installedCanvas&&renderer===selection.renderer,onLost:reason=>suspendGraphics(null,reason),onRestored:restoreGraphics});
 if(selection.attempts.length)console.warn('Hillview graphics context retries',selection.attempts);
}
function showGraphicsRecovery(message='Waiting for WebGL2 recovery. Gameplay is paused and your current game is preserved. Native 1080p WebGL2 is required.'){
 if(!state||!menu.hidden||loading)return;
 if(graphicsMessage.textContent!==message)graphicsMessage.textContent=message;
 graphicsRetry.disabled=state.player.health<=0;
 if(!graphicsDialog.open)graphicsDialog.showModal();
}
function pauseForGraphics(message){
 if(!state||!menu.hidden||loading)return;
 if(overlay.hidden){graphicsPausePending=true;if(!readingSave&&!saveJob){showPanel('pause');graphicsPausePending=false;}}
 showGraphicsRecovery(message);
}
function suspendGraphics(error=null,reason=''){
 if(graphicsContextLost)return;
 const lost=renderer?.getContext()?.isContextLost()??true;
 graphicsWasPaused=paused;graphicsRecovery.begin(lost?'context-lost':error?'render-or-framebuffer-fault':'context-interrupted',lost,error?.message??reason);
 gpuGate?.reset();
 graphicsContextLost=true;paused=true;clearPlayerInput();simulationClock.reset();framePolicy.invalidate();
 if(error)console.warn('Hillview graphics interruption:',error.message??String(error));
 if(document.pointerLockElement)document.exitPointerLock();
 if(loading){loadingPresentation.settle(runId,'failed','Graphics interrupted');return;}
 if(!menu.hidden){status.textContent=lost?CONTEXT_LOSS_MENU:'3D framebuffer interrupted. Retry 3D graphics; saved games are unchanged.';retryMenuButton.hidden=false;return;}
 // A live context has no restoration event. Try a validated repair before
 // opening a modal. Real losses remain visibly paused.
 if(lost)pauseForGraphics();
}
function restoreGraphics(){
 if(!graphicsContextLost||loading||readingSave||saveJob||document.hidden)return;
 const lost=renderer?.getContext()?.isContextLost()??true;
 if(lost&&!state)return;
 const action=graphicsRecovery.take({lost});
 if(!action){
  if(graphicsRecovery.exhausted(lost))pauseForGraphics('Automatic 3D recovery could not restore a valid frame. '+graphicsRecovery.failureMessage()+' Your current game is retained. Save and retry 3D graphics.');
  else if(graphicsRecovery.cooldownRemaining()>0&&!graphicsRecovery.waiting(lost))pauseForGraphics('Graphics recovery is cooling down to avoid repeated GPU resets. Your current game is retained.');
  return;
 }
 const interrupted=graphicsRecovery.wasLost;
 try{
  if(action==='replace'){
   if(!state||!scene||!camera||!menu.hidden)return;
   pauseForGraphics('Recreating native WebGL2 graphics. Your current game is retained.');
   // Retire the old context before allocating another. Three.js rebuilds
   // GPU resources from the existing CPU-side scene, not a save or reset.
   retireRenderer();const selection=selectRenderer(true);installRenderer(selection,{recovering:true});
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
  }
  renderer.setRenderTarget(null);
  const plan=allocateFullHD(renderer,Math.max(1,innerWidth),Math.max(1,innerHeight),quality);
  renderBudget.setPlan(plan);renderBudget.recover();if(camera){camera.aspect=plan.width/plan.height;camera.updateProjectionMatrix();}
  if(action==='replace'||interrupted){lighting?.rebind(renderer);sampling=createSamplingPolicy(renderer,{rebind:true});}
  samplingAt=0;framePolicy.invalidate();gpuGate?.reset();gpuGate=createGpuSubmissionGate(renderer.getContext());
  if(state&&scene&&camera&&menu.hidden){
   const budget=renderBudget.stats(),{weather,day}=projectEnvironment(performance.now(),budget);
   world?.preparePresentation(camera,worldFrameEnvironment(weather,state,camera,budget.detail,renderer.domElement.height,day));sampling?.tune(scene);
   renderer.render(scene,camera);assertFullHD(renderer);gpuGate.submitted(performance.now());
   if(renderer.info.render.calls<=0||renderer.info.render.triangles<=0)throw Error('Recovered 3D frame unavailable');
  }
  graphicsContextLost=false;graphicsRecovery.complete(action);simulationClock.reset(performance.now());
  retryMenuButton.hidden=true;if(graphicsDialog.open)graphicsDialog.close();
  if(!interrupted&&!graphicsWasPaused&&overlay.hidden&&!document.hidden&&state?.player.health>0){paused=false;graphicsPausePending=false;presentation.reset(state.player.position,crouched?1.07:1.62);}
  if(!menu.hidden){status.classList.remove('danger');status.textContent='3D graphics restored. Continue or start a game.';}
 }catch(error){
  graphicsContextLost=true;graphicsRecovery.recordFailure(action,error);console.warn('Hillview 3D recovery:',error.message??String(error));
  if(!menu.hidden)retryMenuButton.hidden=false;
  else pauseForGraphics(action==='replace'?'Automatic 3D recovery could not restore a valid frame. '+graphicsRecovery.failureMessage()+' Your current game is retained. Save and retry 3D graphics.':'Repairing native 3D graphics. '+graphicsRecovery.failureMessage()+' Your current game is retained.');
 }
}
function selectRenderer(lowMemory=false){try{return selectGameRenderer(canvas,{makeWebGL:options=>new T.WebGLRenderer(options),validate:r=>allocateFullHD(r,Math.max(1,innerWidth),Math.max(1,innerHeight),quality),lowMemory});}catch(error){graphicsContextLost=true;retryMenuButton.hidden=false;throw error;}}
function sizeRenderer(){
 if(!renderer||graphicsContextLost)return;
 try{const plan=allocateFullHD(renderer,Math.max(1,innerWidth),Math.max(1,innerHeight),quality);renderBudget.setPlan(plan);if(camera){camera.aspect=plan.width/plan.height;camera.updateProjectionMatrix();}}
 catch(error){suspendGraphics(error);throw error;}
}
function retireRenderer(){
 const old=renderer;gpuGate?.reset();gpuGate=null;renderer=null;unwatchGraphics?.();unwatchGraphics=null;
 try{old?.dispose();}finally{old?.forceContextLoss();}
}
function setupRenderer({retryGraphics=false}={}){
 framePolicy.reset();gpuGate?.reset();
 if(!renderer||graphicsContextLost||retryGraphics){
  retireRenderer();const selection=selectRenderer(graphicsContextLost||retryGraphics||preferLowMemoryGraphics(quality));installRenderer(selection);
 }
 // Determine the viewport cap before setting a new quality or allocating.
 loadingPresentation.stage(runId,'Configuring rendering resolution…');
 renderBudget.setQuality(quality);sizeRenderer();
 loadingPresentation.stage(runId,'Creating scene and camera…');
 renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;scene=new T.Scene();
 // This runs after camera matrices are updated, before render-list uploads,
 // including each orthographic inspection and the first recovered frame.
 scene.onBeforeRender=(_renderer,_scene,view)=>{world?.vista?.prepareCamera(view);world?.dressing?.prepareCamera(view);world?.modularRoads?.prepareCamera(view);};
 scene.background=new T.Color(0xb5c4c9);scene.fog=new T.Fog(0xb5c4c9,90,230);camera=new T.PerspectiveCamera(66,canvas.width/canvas.height,.15,230);camera.rotation.order='YXZ';const hemi=new T.HemisphereLight(0xdbeaff,0x6f6b52,1.45);scene.add(hemi,camera);sun=new T.DirectionalLight(0xfff0ce,2.0);sun.position.set(-45,65,-28);scene.add(sun);lighting=createWorldLighting(scene,renderer,sun,hemi);if(params.get('atmosphere')!=='off')atmosphere=createAtmosphere(scene);}
function resize(){if(!renderer||!camera)return;try{sizeRenderer();framePolicy.invalidate();}catch(error){if(!graphicsContextLost)fail(error);}}
function clearPlayerInput(){keys.clear();meleeIntent.clear();}
addEventListener('resize',resize);addEventListener('blur',()=>clearPlayerInput());document.addEventListener('visibilitychange',()=>{framePolicy.invalidate();if(document.hidden){clearPlayerInput();if(state&&!paused)showPanel('pause');}else if(graphicsContextLost)restoreGraphics();});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas)inputNotice='';else clearPlayerInput();});document.addEventListener('pointerlockerror',()=>{if(state&&!paused)inputNotice='Mouse capture unavailable. Use Left / Right arrow keys to turn.';});
document.addEventListener('mousemove',e=>{if(paused||document.pointerLockElement!==canvas||!state)return;state.player.yaw-=e.movementX*.0023*preferences.sensitivity;pitch=T.MathUtils.clamp(pitch-e.movementY*.0023*preferences.sensitivity,-1.45,1.45);});
function captureContainers(){for(const a of world.stream.activeBuildings())for(const f of a.furnishings??[]){if(f.legacyPrefix&&!Object.hasOwn(state.world.containers,f.id)){const old=Object.keys(state.world.containers).filter(k=>k.startsWith(f.legacyPrefix)&&/^\d+$/.test(k.slice(f.legacyPrefix.length)));if(old.length===1)f.id=old[0];}if(Object.keys(f.loot).length){registerContainer(state,f.id,f.loot);seedWorkshopStock(state,f.id,f.loot);migrateWorkshopStock(state,f.id);}}flashlightView?.capture();}
async function loadAround(p,id){
 const cell=cellAt(p[0]/scale,p[2]/scale);
 if(!cell)throw Error('Starting position outside Hillview. Saved game unchanged.');
 for(let attempt=0;attempt<20;attempt++){
  checkStartup(id);
  const batch=(operation,message,label)=>(completed,total,resource)=>{
   loadingPresentation.stage(id,message,{completed,total,label},{phase:'spawn',operation,resource});
  };
  const snapshot=await world.update(p[0],p[2],{
   terrain:batch('terrain','Preparing terrain…','Terrain cells in batch'),
   beforeSites:async()=>{await yieldLoadingPaint(document);checkStartup(id);},
   sites:batch('sites','Preparing buildings and furnishings…','Sites in batch')
  });
  checkStartup(id);
  if(world.stream.canEnterCell(cell))return;
  if(snapshot.unsupported.length)throw Error('Starting area unavailable. Saved game unchanged.');
  loadingPresentation.stage(id,'Waiting for starting area…');
  await yieldLoadingPaint(document);
 }
 throw Error('Starting area could not be prepared. Retry from the menu. Saved game unchanged.');
}
async function startGame(saved,graphicsOptions={},continuation=null){
 if(loading)return;
 dismissReadyTitle();
 const id=continuation??nextGeneration();
 if(continuation!==null&&!loadingPresentation.current(id))return;
 runId=id;loading=true;paused=true;cancelAnimationFrame(frame);
 menu.hidden=false;hud.hidden=true;panelNavigation.end({restore:false});
 $('settings').disabled=$('new').disabled=$('continue').disabled=true;clearPlayerInput();
 try{
  if(continuation!==null){loadingPresentation.reclaim(id);loadingPresentation.screen(id,'initial','Preparing session…');}
  else if(!loadingPresentation.begin(id,{message:'Preparing session…'}))throw Error('Another initialization is active');
  if(saveJob){loadingPresentation.stage(id,'Waiting for pending save…');await saveJob;}
  if(streaming){loadingPresentation.stage(id,'Finishing previous stream…');await streaming.catch(()=>{});}
  if(world||scene||library)loadingPresentation.stage(id,'Releasing previous session…');
  await releaseSession();
  if(id!==runId)throw Error('Startup superseded');
  loadingPresentation.stage(id,'Initializing native renderer…');
  await yieldLoadingPaint(document);
  if(id!==runId)throw Error('Startup superseded');
  setupRenderer(graphicsOptions);
  checkStartup(id);
 // Experimental backends are QA-only via the existing local parameter filter.
 const kernels=params.get('kernels');
 if(kernels){
  // Finish the bounded opt-in load before synchronous geometry construction
  // can starve the module fetch. The default path never enters this block.
  loadingPresentation.stage(id,'Checking acceleration support…');
  await acceleration.start(kernels.split(','));
  if(id!==runId)throw Error('Startup superseded');
 }
 loadingPresentation.screen(id,'native-assets','Checking native asset registry…');
 const res=await fetch('game/data/native-registry.json');
 checkStartup(id);
 if(!res.ok)throw Error('Native asset registry not found');
 loadingPresentation.stage(id,'Reading native asset metadata…');
 const registry=await readBoundedJSON(res,nativeLimits.registryBytes);
 checkStartup(id);
 loadingPresentation.stage(id,'Validating native asset metadata…');
 library=createNativeLibrary(registry,{baseURL:'./assets/native/',cacheLimit:10,onValidated(completed,total,resource){
  // Coalesce the small synchronous validation loop, never defer the final count.
  if(completed%32===0||completed===total)loadingPresentation.stage(id,'Validating native asset metadata…',
   {completed,total,label:'Registry records'},{resource});
 }});
 if(!library.entries.size)throw Error('Invalid native registry');
 if((registry.oakKitchenQA===true)!==oakQA)throw Error('Oak QA build marker mismatch');
 loadingPresentation.stage(id,'Preparing required world resources…');
 await yieldLoadingPaint(document);checkStartup(id);
 const oakLibrary=oakQA?(await import('../assets/interiors/oak-kitchen/index.mjs')).createOakKitchenLibrary(T):null;
 furnisher=createHomeFurnisher(library,{oakLibrary,useConverted:params.get('nativeFurnishings')==='on',useWave:params.get('dressing')!=='off'});
 const construction=buildNativeWorld({parent:scene,districtExtensions:true,workshopTools:true,medicalProps:true,wearableStorage:true,nativeAssetLibrary:library,richInteriors:params.get('nativeFurnishings')!=='off'&&params.get('nativeFurnishings')!=='on',woodlandVista:params.get('dressing')!=='off',adaptiveVisibility:true,groundShading:params.get('shadows')!=='off',richTown:params.get('dressing')!=='off',roadRenderer:params.get('modularRoads')!=='off'?renderer:null,terrainRenderer:params.get('terrainFoundry')!=='off'?renderer:null,dressTerrain:params.get('dressing')!=='off',interactiveVegetation:environmentEnabled,siteOptions:{textureSize:128,utilityQuality:'mobile'},streamOptions:{radius:1,maxNewTerrain:3,maxNewSites:1},decorateSite:a=>furnisher.furnish(a),onError:(kind,key,e)=>console.error(kind,key,e)});
 // Coalesce cheap adjacent steps. Never use elapsed time as a work count.
 let checkpoint=performance.now(),lastMessage='';
 try{for(;;){
  const job=construction.next();
  if(job.done){world=job.value;break;}
  const {message,measurement=null}=job.value;
  const overBudget=performance.now()-checkpoint>=14;
  if(overBudget||lastMessage!==message||measurement?.completed===measurement?.total){
   loadingPresentation.stage(id,message,measurement);lastMessage=message;
  }
  if(overBudget){
   await yieldLoadingPaint(document);
   checkStartup(id);
   checkpoint=performance.now();
  }
 }}finally{construction.return();}
 checkStartup(id);
 if(world.town){
  loadingPresentation.stage(id,'Preparing traffic display artwork…');
  await world.town.prepareTrafficDisplays(async measurement=>{
   checkStartup(id);loadingPresentation.stage(id,'Preparing traffic display artwork…',measurement);
   await yieldLoadingPaint(document);checkStartup(id);
  });
 }
 if(saved)loadingPresentation.screen(id,'continue','Restoring saved world state…');
 else loadingPresentation.stage(id,'Creating survival session…');
 state=saved??newGame([start[0],heightAt(start[0],start[2]),start[2]]);if(saved&&(state.world.sites?.D01?.marketRevision??0)<4){for(const id of Object.keys(state.world.containers)){const suffix=/^D01:stock:REF_0[1-5]$/.test(id)?':freezer2':/^D01:stock:PRODUCE_[0-3]$/.test(id)?':stand2':null;if(suffix&&!Object.hasOwn(state.world.containers,id+suffix))state.world.containers[id+suffix]={};}}world.climbing?.bindState(state);world.shrubs?.bindState(state);world.waste?.bindState(state);world.town?.clutter.bindState(state);world.town?.resources.bindState(state);world.workshop?.bindState(state);world.medical?.bindState(state);world.wearables?.bindState(state);flashlightView=createPortableLightingView(camera,{scene,world,render:true,onError:(...e)=>console.error(...e)});flashlightView.bindState(state);world.stream.loadSnapshot(state.world.sites);
 loadingPresentation.screen(id,'world-streaming','Preparing starting area…');
 loadingPresentation.location(id,destinationLabel(state.player.position));
 await yieldLoadingPaint(document);checkStartup(id);
 await loadAround(state.player.position,id);
 loadingPresentation.stage(id,saved?'Checking saved location…':'Locating starting house…');
 if(!saved){const a=world.stream.activeBuildings().find(s=>s.id==='A01');if(!a)throw Error('A01 missing');state.player.position=a.localToWorld([0,.3,-3.9]);state.player.yaw=Math.atan2(-a.entry.direction[0],-a.entry.direction[2]);}if(saved&&(state.world.sites?.D01?.marketRevision??0)<5&&!canOccupy(world,state.player.position)){const a=world.stream.activeBuildings().find(s=>s.id==='D01'),p=state.player.position;if(a&&p[0]>=a.bounds.min.x&&p[0]<=a.bounds.max.x&&p[2]>=a.bounds.min.z&&p[2]<=a.bounds.max.z){const candidates=a.navigation().nodes.map(n=>a.localToWorld([n.x,.158,n.z])).filter(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<=5).sort((q,r)=>Math.hypot(q[0]-p[0],q[2]-p[2])-Math.hypot(r[0]-p[0],r[2]-p[2]));const safe=candidates.find(q=>canOccupy(world,q));if(safe)state.player.position=safe;}}
 if(saved&&world.vista?.nearbyRoadsideRoot(state.player.position)){
  const corrected=await world.vista.restoreRoadsidePosition(state.player.position,state.player.yaw,p=>isPlayerPositionSupported(world,p));
  checkStartup(id);if(corrected)state.player.position=corrected;
 }
 if(environmentEnabled&&(state.player.position[0]>=210||state.world.environment?.water))loadingPresentation.stage(id,'Preparing environmental systems…');await activateWater(state.player.position[0]);if(id!==runId)throw Error('Startup superseded');if(environmentEnabled&&(state.player.position[0]>=210||state.world.environment?.water)&&!water)throw Error('Water simulation unavailable; saved game unchanged');loadingPresentation.location(id,destinationLabel(state.player.position));loadingPresentation.stage(id,'Validating player position…');locomotion.reset(water?.sample(state.player.position[0],state.player.position[2]));crouched=!canOccupy(world,state.player.position)&&locomotion.mode!=='swim'&&canOccupy(world,state.player.position,{height:1.1});if(!isPlayerPositionSupported(world,state.player.position,{water,height:crouched?1.1:1.68}))throw Error('Player spawn or save position is obstructed or unsupported; saved game unchanged');captureContainers();autoSaveArmed=!!saved&&!saveStore.recovered;autoSaveAt=state.world.time+AUTOSAVE_WORLD_SECONDS;if(saved&&saveStore.recovered)saveNotice='Recovered previous valid save. Manual save required to confirm recovery.';pitch=0;const eye=crouched?1.07:1.62;presentation.reset(state.player.position,eye);camera.position.fromArray(presentation.sample(state.player.position,eye,1,0));camera.rotation.set(pitch,state.player.yaw,0);sampling?.tune(scene);samplingAt=0;streamKey=null;streamReady=false;
 checkStartup(id);
 if(!scene?.isScene||!camera?.isPerspectiveCamera||!world.stream.canEnterCell(cellAt(state.player.position[0]/scale,state.player.position[2]/scale)))throw Error('Starting area unavailable. Saved game unchanged.');
 const createAdventurer=adventurerQA?(await import('../assets/characters/adventurer-r02/index.mjs')).createPlayableAdventurer:null;
  if(createAdventurer){
   loadingPresentation.stage(id,'Preparing native survivor presentation…');
   await yieldLoadingPaint(document);checkStartup(id);
   const candidate=await createAdventurer({firstPerson:true});
   try{checkStartup(id);}catch(error){candidate.dispose();throw error;}
   adventurer=candidate;scene.add(candidate.root);
   candidate.step(state.player,{crouched,swimming:locomotion.mode==='swim',dt:0});
   candidate.place(camera.position,state.player.yaw,crouched?1.07:1.62);
  }else{
   const {createSurvivor}=await import('./shoulder.mjs');checkStartup(id);
   adventurer=createSurvivor(world,state);scene.add(adventurer.root);
   adventurer.step(state.player,{crouched,swimming:locomotion.mode==='swim'});
   adventurer.place(camera.position,state.player.yaw,eye);
   adventurer.project(camera,pitch,state.player.yaw);
   sampling?.tune(adventurer.root);
  }
  loadingPresentation.stage(id,'Submitting first native 3D frame…');
 await submitInitialFrame({isCurrent:()=>id===runId&&loadingPresentation.current(id),paint:()=>yieldLoadingPaint(document),render:()=>{
  const now=performance.now();framePolicy.shouldRender(now,false,false);
   checkStartup(id);
   const gl=renderer.getContext();
   if(!(gl instanceof WebGL2RenderingContext)||renderMode!=='webgl2')throw Error('WebGL2 required');
   if(gl.isContextLost()){suspendGraphics();throw Error('Graphics context lost during startup; retry 3D graphics from the menu. Your saved game is unchanged.');}
   const budget=renderBudget.stats(),initial=projectEnvironment(now,budget);initialDaylight={seconds:initial.seconds,hour:initial.hour,day:initial.day};
   world.preparePresentation(camera,worldFrameEnvironment(initial.weather,state,camera,budget.detail,renderer.domElement.height,initial.day));
   renderer.render(scene,camera);if(gl.isContextLost())suspendGraphics();assertFullHD(renderer);if(graphicsContextLost||renderer.info.render.calls<=0||renderer.info.render.triangles<=0)throw Error('Initial 3D frame unavailable; retry from the menu.');gpuGate?.submitted(now);
 }});
 checkStartup(id);
 loadingPresentation.settle(id);
 updateVitals(state.player,saveNotice);updatePlace(state.player.position,state.world.time);$('prompt').textContent='';menu.hidden=true;hud.hidden=false;paused=false;simulationClock.reset(performance.now());streamAt=0;frame=requestAnimationFrame(loop);status.textContent='Playable development scene initialized';
 }catch(e){if(id!==runId)return;loadingPresentation.settle(id,'failed','Session initialization failed');paused=true;fail(e);await releaseSession().catch(error=>console.error('Startup cleanup',error));}
 finally{if(id===runId){loading=false;loadingPresentation.finish(id);if(graphicsContextLost){retryMenuButton.hidden=false;if(graphicsDialog.open)graphicsDialog.close();}$('settings').disabled=$('new').disabled=$('continue').disabled=false;if(!menu.hidden)(saved?$('continue'):$('new')).focus({preventScroll:true});}}}
async function startNew(event){
 if(loading||readingSave||saveJob)return;
 dismissReadyTitle();
 const origin=event?.currentTarget??document.activeElement,id=runId;
 let started=false,acceptedHold=false;
 menuSaveProbe.invalidate();readingSave=true;$('settings').disabled=$('new').disabled=$('continue').disabled=true;
 // The death panel stays exactly as it was while a native HTML modal owns
 // focus. No save write, clear, world teardown or auto-save arm before consent.
 try{
  started=await requestNewSession({inspect:()=>saveStore.inspect(),confirm:async()=>{acceptedHold=await newGameConfirmation.ask({retainAccepted:true});return acceptedHold;},verify:()=>saveStore.assertUnchanged(),isCurrent:()=>runId===id&&!loading&&!saveJob&&!document.hidden&&(!acceptedHold||newGameConfirmation.acceptedPending),start:()=>{newGameConfirmation.releaseAccepted();return startGame(null);}});
 }catch(error){fail(error);if(state&&!overlay.hidden)$('overlay-content').append(row(error.message));}
 finally{
  newGameConfirmation.releaseAccepted();readingSave=false;if(!loading)$('settings').disabled=$('new').disabled=$('continue').disabled=false;
  if(!started&&origin?.isConnected&&!origin.closest('[hidden]'))origin.focus({preventScroll:true});
  if(!menu.hidden)void menuSaveProbe.refresh();
 }
}
$('new').onclick=startNew;$('continue').onclick=continueSaved;
async function continueSaved(event){
 if(loading||readingSave||saveJob)return;
 dismissReadyTitle();
 const origin=event?.currentTarget??document.activeElement,owner=runId,generation=nextGeneration(),oldInert=overlay.inert;
 let started=false,opened=false,acceptedRecovery=false;
 menuSaveProbe.invalidate();readingSave=true;overlay.inert=true;$('settings').disabled=$('new').disabled=$('continue').disabled=true;clearPlayerInput();
 try{
  opened=loadingPresentation.begin(generation,{screen:'continue',message:'Restoring saved game…'});if(!opened)throw Error('Another initialization is active');
  const result=await requestSavedSession({inspect:()=>saveStore.inspect(message=>loadingPresentation.stage(generation,message)),confirm:async()=>{
   loadingPresentation.stage(generation,'Awaiting recovery confirmation…',null,{pending:true});
   acceptedRecovery=await recoveryConfirmation.ask({retainAccepted:true});return acceptedRecovery;},verify:()=>{
   loadingPresentation.stage(generation,'Checking save revision…');return saveStore.assertUnchanged();
  },isCurrent:()=>owner===runId&&readingSave&&!loading&&loadingPresentation.current(generation)&&(!acceptedRecovery||recoveryConfirmation.acceptedPending),start:async saved=>{
   recoveryConfirmation.releaseAccepted();opened=false;overlay.inert=oldInert;started=true;await startGame(saved,{},generation);
  }});
  if(!result.started&&result.reason==='cancelled')status.textContent='Recovery cancelled. Existing saved records preserved.';
  if(!result.started&&result.reason!=='cancelled'&&result.reason!=='stale'){
   loadingPresentation.settle(generation,'failed',result.reason);
   const message=result.reason==='empty'?'No saved game exists':'No playable saved game or recovery snapshot; existing records preserved';status.textContent=message;menuSaveProbe.set({state:result.reason==='empty'?'empty':'unavailable',message});if(!overlay.hidden)$('overlay-content').append(row(message));
  }
 }catch(e){loadingPresentation.settle(generation,'failed','Save inspection failed');fail(e);menuSaveProbe.set({state:'unavailable',message:'Save could not be opened. Existing records preserved.'});if(!overlay.hidden)$('overlay-content').append(row('Save could not be opened. Existing records preserved.'));}
 finally{recoveryConfirmation.releaseAccepted();if(opened)loadingPresentation.finish(generation);overlay.inert=oldInert;readingSave=false;if(!loading)$('settings').disabled=$('new').disabled=$('continue').disabled=false;if(!started&&origin?.isConnected&&!origin.closest('[hidden]'))origin.focus({preventScroll:true});}
}
function nearbyLoot(p){const buildings=world.stream.activeBuildings();let best=nearestFurnishingLoot(world,state,p,buildings);for(const a of buildings)best=a.group.hens?.nearbyEgg(p,best)??best;best=world.waste?.nearbyLoot(p,best)??best;best=world.town?.clutter.nearbyLoot(p,best)??best;best=world.town?.resources.nearbyLoot(p,best)??best;return world.workshop?.nearestDrop(p,best,world)??best;}
function utilityPowerAccess(){return world?.stream.activeBuildings().some(a=>a.group.utilityPowerAccess?.(a.worldToLocal(state.player.position)));}
function currentInteraction(){const p=state.player.position,buildingDoor=nearestDoor(world,p,2.1,{tool:hasRepairTool(state.player.inventory)}),wasteDoor=world.waste?.nearest(p),door=wasteDoor&&(!buildingDoor||wasteDoor.distance<buildingDoor.distance)?wasteDoor:buildingDoor,loot=nearbyLoot(p);return {door,loot,action:chooseInteraction(door,loot)};}
function furnishingControl(p){const oak=nearestOakControl(world,p),office=nearestOfficeControl(world,p,camera?{origin:[p[0],p[1]+(crouched?1.07:1.62),p[2]],direction:camera.getWorldDirection(new T.Vector3()).toArray()}:null);return office&&(!oak||office.distance<oak.distance)?office:oak;}
// Gameplay reach is measured from the player even with the boom extended.
function gardenTarget(){
 const p=state.player.position;
 const aim={position:new T.Vector3(...p),getWorldDirection:v=>camera.getWorldDirection(v)};
 aim.position.y+=crouched?1.07:1.62;
 const vine=world.climbing?.target(world,aim),plant=world.shrubs?.target(world,aim);
 return plant&&(!vine||plant.distance<vine.distance)
  ?{label:plant.label,run:()=>world.shrubs.maintain(world,aim)}
  :vine?{label:'Trim vine',run:()=>world.climbing.prune(world,aim)}:null;
}
function updateAction(){captureContainers();const p=state.player.position,{door,loot,action}=currentInteraction();let prompt=action?.type==='door'?(action.prompt??('E · '+(action.open?'Close':'Open')+' door'))+(loot&&(door.waste||door.site==='D01'||world.stream.activeBuildings().some(a=>a.id===door.site&&a.group.utilityControls))?' · R: search '+loot.label:''):action?.type==='container'?'E · Search '+action.label:'';if(utilityPowerAccess())prompt+=(prompt?' · ':'')+'P: town power '+(state.world.power?'off':'on');const fixture=furnishingControl(p);if(fixture)prompt+=(prompt?' · ':'')+'K: '+(fixture.label??((fixture.open?'Close ':'Open ')+fixture.id.split(':').at(-1)));if(state.player.equippedTool||world.workshop?.nearFixture('E01:toolbox',world))prompt+=(prompt?' · ':'')+'T: tool mechanics';const garden=gardenTarget();if(garden)prompt+=(prompt?' · ':'')+'G: '+garden.label+' (garden shears)';if(world.medical?.nearby(p,world).length)prompt+=(prompt?' · ':'')+'H: medical equipment';if(flashlightView&&(flashlightView.nearby().length||flashlightView.rows().length))prompt=contextualPrompt([prompt,'L: portable lighting']);if(world.wearables&&(world.wearables.nearby(p,world).length||world.wearables.rows().length))prompt=contextualPrompt([prompt,'B: wearable storage']);if($('prompt').textContent!==prompt)$('prompt').textContent=prompt;}
function interact(){if(paused||!state||!world)return;captureContainers();dispatchInteraction(()=>currentInteraction().action,id=>showPanel('container',id));}
function simulate(dt){
 const p=state.player;if(p.health<=0){showPanel('death');return;}presentation.beforeStep(p.position);
 if(keys.has('ArrowLeft'))p.yaw+=dt*1.8;if(keys.has('ArrowRight'))p.yaw-=dt*1.8;
 const {forward,side,length:len}=keys.axes();
 const crouch=crouched=playerCrouch(world,p.position,{requested:keys.has('KeyC'),previous:crouched,swimming:locomotion.mode==='swim'}),sprint=len>0&&keys.has('ShiftLeft')&&!crouch&&p.stamina>VITAL_TUNING.sprintMinimum&&locomotion.mode==='dry';
 const speed=crouch?1.3:sprint?4.8:2.6,sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
 const dx=len?(-sin*forward+cos*side)/len*speed*dt:0,dz=len?(-cos*forward-sin*side)/len*speed*dt:0;
 // Until the required water module is ready, never enter its simulated
 // region using dry locomotion. Retry from the current session only.
 if(environmentEnabled&&p.position[0]>=210&&!water){void activateWater(p.position[0]);if(waterLoading?.exhausted){showPanel('pause');$('overlay-content').append(row('Water initialization failed. Return to the menu and continue the last saved game to retry.'));}return;}
 const old=p.position,move=locomotion.advance(world,water,old,dx,dz,dt,{crouch});
 p.position=move.position;if(move.mode==='swim')crouched=false;
 const velocity=p.position.map((n,i)=>(n-old[i])/dt);
 const weather=environmentEnabled?weatherAt(state.world.time,params.get('weather')??'auto'):environmentWeather;
 activateWater(p.position[0]);water?.tick(dt,{position:p.position,velocity,weather:{...weather,daylight:Math.max(0,Math.sin((worldTimeAt(state.world.time).hour-6)*Math.PI/12))},camera});activateWildlife(p.position[0]);wildlife?.step(dt,state,water,sprint?1.2:len?.6:0);activateInfected();if(infectedLoading?.exhausted||wildlifeLoading?.exhausted){showPanel('pause');$('overlay-content').append(row('Required actor initialization failed. Save your progress or return to the menu and continue to retry.'));return;}infected?.tick(state,world,dt,infectedMovementNoise(old,p.position,{crouched,sprinting:sprint}));tickMelee(state,dt);const beforeMelee=p.meleeCooldown??0;if(meleeIntent.take())infected?.attack(state,world);const performedMelee=(p.meleeCooldown??0)>beforeMelee;
 lastEnvironment=environmentEnabled?{actorVelocity:velocity}:undefined;
 for(const a of world.stream.activeBuildings())a.group.hens?.step(state,dt);flashlightView?.tick(dt);tickSurvival(state,dt,{moving:len>0,sprinting:sprint,swimming:move.mode==='swim',resting:keys.has('KeyR')&&!len&&move.mode!=='swim'});adventurer?.step(p,{velocity,sprinting:sprint,crouched,swimming:move.mode==='swim',melee:performedMelee,dt});if(p.health<=0)showPanel('death');
 // Camera presentation is interpolated independently on every display frame.
}
function projectEnvironment(now,budget){
 const {seconds,hour}=worldTimeAt(state.world.time);
 const weather=environmentEnabled?{...weatherAt(seconds,params.get('weather')??'auto'),...lastEnvironment}:environmentWeather;
 atmosphere?.update(camera,hour,weather,seconds/VITAL_TUNING.gameSecondsPerSecond,world?.stream.activeBuildings()??[]);
 const light=lighting?.update(camera,hour,weather,quality,now,budget)??daylightAt(hour,weather.rain);
 return {seconds,hour,weather,day:light.day};
}
function loop(now){if(!world||!state)return;if(!graphicsContextLost)try{if(!playableFrameAvailable(renderer))suspendGraphics();}catch(error){suspendGraphics(error);}if(graphicsContextLost){restoreGraphics();simulationClock.reset(now);frame=requestAnimationFrame(loop);return;}if(graphicsPausePending&&!saveJob&&!readingSave){graphicsPausePending=false;if(paused&&overlay.hidden)showPanel('pause');}if(!paused&&!document.hidden&&!saveJob){const {elapsed,steps}=simulationClock.advance(now,simulate,()=>!paused);const acc=simulationClock.remainder,p=state.player,eyeHeight=crouched?1.07:1.62;camera.position.fromArray(presentation.sample(p.position,eyeHeight,acc/FIXED,elapsed,preferences.reducedMotion));camera.rotation.set(pitch,p.yaw,0);adventurer?.place(camera.position,p.yaw,eyeHeight);adventurer?.project?.(camera,pitch,p.yaw,elapsed);if(steps){const budget=renderBudget.stats(),viewportHeight=renderer.domElement?.height??innerHeight,{weather,day}=projectEnvironment(now,budget);
const environment=worldFrameEnvironment(weather,state,camera,budget.detail,viewportHeight,day);world.interiors?.tickConsumed(steps*FIXED);world.tick(steps*FIXED,camera,environment);flashlightView?.update(state,steps*FIXED);wildlife?.render(state,water,camera,steps*FIXED,{quality:budget.detail,viewportHeight});}infected?.render(acc);if(now>=samplingAt&&sampling){samplingAt=now+500;sampling.tune(scene);}const [x,,z]=state.player.position,key=cellAt(x/scale,z/scale);if(now>=streamAt&&!streaming&&(!streamReady||key!==streamKey)){streamAt=now+250;streaming=world.update(x,z).then(snapshot=>{streamKey=key;streamReady=snapshot.requested.length===snapshot.ready.length;captureContainers();}).catch(e=>{streamReady=false;console.error('Streaming',e);}).finally(()=>streaming=null);}if(now>=hudAt){hudAt=now+150;const p=state.player;updateVitals(p,(infected?.warning()?infected.warning()+'\n':'')+(wildlife?.warning()?wildlife.warning()+'\n':'')+portableHudText(state)+(locomotion.mode==='dry'?'':'\n'+(locomotion.mode==='swim'?'Swimming':'Wading'))+(saveNotice?'\n'+saveNotice:'')+(inputNotice?'\n'+inputNotice:''));updatePlace(state.player.position,state.world.time);updateAction();}if(autoSaveArmed&&!paused&&state.player.health>0&&state.world.time>=autoSaveAt)void saveGame({automatic:true});}else simulationClock.reset(now);if(document.hidden){framePolicy.shouldRender(now,paused,true);}else if(gpuGate&&!gpuGate.ready(now)){if(gpuGate.consecutiveBlocked>=4&&!paused)renderBudget.gpuPressure(now);}else if(framePolicy.shouldRender(now,paused,false)){try{renderer.render(scene,camera);if(renderer.getContext().isContextLost())suspendGraphics();else{gpuGate?.submitted(now);if(!paused)renderBudget.sample(now);}}catch(error){suspendGraphics(error);}}frame=requestAnimationFrame(loop);}
const btn=(text,fn)=>{const b=document.createElement('button');b.className='inline';b.type='button';b.textContent=text;b.onclick=fn;return b;};
const row=(label,...buttons)=>{const r=document.createElement('div');r.className='row';const t=document.createElement('span');t.textContent=label;r.append(t);if(buttons.length){const actions=document.createElement('div');actions.className='row-actions';actions.append(...buttons);r.append(actions);}return r;};
function capacityMeter(){const meter=document.createElement('progress');meter.className='capacity';meter.max=state.player.capacity;meter.value=Math.min(meter.max,carriedWeight(state));meter.setAttribute('aria-label','Carried inventory weight');return meter;}
function updatePreferences(value){preferences=normalizePreferences(value,motionPreference());quality=preferences.quality;renderBudget.setQuality(quality);try{sizeRenderer();}catch(error){if(!graphicsContextLost)fail(error);}water?.setQuality?.(quality==='auto'?'medium':quality);clearPlayerInput();framePolicy.invalidate();applyPresentationPreferences();preferenceNotice=persistPreferences(preferenceStorage,preferences)?'Preferences saved on this browser.':'Preferences applied for this page; browser storage unavailable.';}
function showSettings(origin){
 if(loading||readingSave||saveJob)return;
 if(origin==='menu')dismissReadyTitle();
 settingsOrigin=origin;panelNavigation.begin('settings:'+origin);$('overlay-title').textContent='Settings & controls';$('close').hidden=false;$('close').textContent=origin==='menu'?'Back to menu':'Back to pause';
 const content=$('overlay-content');content.replaceChildren();renderSettings(content,{...preferences,quality},{update:value=>{updatePreferences(value);showSettings(origin);},reset:()=>{updatePreferences(normalizePreferences(null,motionPreference()));showSettings(origin);}});
 const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent=preferenceNotice;content.append(row('O · Switch shoulder and eye-level views'),notice);
}
$('settings').onclick=()=>showSettings('menu');
let staticMapArt;
function renderStaticMap(){const c=document.createElement('canvas');c.width=c.height=600;const ctx=c.getContext('2d');ctx.fillStyle='#435640';ctx.fillRect(0,0,600,600);const colors=Object.fromEntries(terrainTypeDefinitions.map(t=>[t.type,t.color]));for(let z=0;z<100;z++)for(let x=0;x<100;x++){ctx.fillStyle=colors[terrainTypeAt((x+.5)*scale,(z+.5)*scale)]??'#435640';ctx.fillRect(x*6,z*6,6,6);}ctx.strokeStyle='#a7a397';ctx.lineWidth=13;for(const road of roads){ctx.beginPath();ctx.moveTo(road.from[0]*6,road.from[1]*6);ctx.lineTo(road.to[0]*6,road.to[1]*6);ctx.stroke();}for(const s of sites){const [x,z,x1,z1]=s.bounds;ctx.fillStyle='#b9b5a7';ctx.fillRect(x*6,z*6,(x1-x)*6,(z1-z)*6);ctx.fillStyle='#111';ctx.font='12px sans-serif';ctx.fillText(s.id,x*6+4,z*6+14);}return c;}
function mapView(){
 staticMapArt??=renderStaticMap();
 const c=document.createElement('canvas');c.className='map';c.width=c.height=600;
 const ctx=c.getContext('2d');ctx.drawImage(staticMapArt,0,0);
 const marker=mapPixels(state.player.position,c.width);
 if(marker){const [x,z]=marker;ctx.fillStyle='#f5db70';ctx.beginPath();ctx.arc(x,z,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f5db70';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x-14*Math.sin(state.player.yaw),z-14*Math.cos(state.player.yaw));ctx.stroke();}
 c.setAttribute('role','img');c.setAttribute('aria-label','North-up Hillview map with site IDs, roads and current player heading');return c;}
function saveGame({automatic=false,onCommitted=null}={}){
 if(saveJob||loading||!world||!state||state.player.health<=0||!automatic&&!paused)return saveJob??Promise.resolve(false);
 const session=world,sessionState=state,id=runId,saveFocus=document.activeElement;
 overlay.inert=true;clearPlayerInput();
 const msg=automatic?null:document.createElement('p');if(msg){msg.setAttribute('role','status');msg.className='save-feedback';msg.textContent='Saving game…';$('overlay-content').querySelector('.save-feedback')?.remove();$('overlay-content').prepend(msg);$('overlay-content').scrollTop=0;}saveNotice=automatic?'Autosaving…':'Saving game…';
 saveJob=(async()=>{
  try{
   if(streaming)await streaming;
   if(waterLoading?.pending)await waterLoading.pending;
   if(environmentEnabled&&sessionState.player.position[0]>=210&&!water)throw Error('Water simulation not ready; existing save preserved');
   captureContainers();
   const sites=await session.stream.saveSnapshot(),snapshot=structuredClone(sessionState);
   snapshot.world.sites=sites;if(water)snapshot.world.environment={version:1,water:water.serialize()};
   await saveStore.save(snapshot);
   if(state===sessionState&&id===runId){sessionState.world.sites=sites;if(snapshot.world.environment)sessionState.world.environment=snapshot.world.environment;autoSaveArmed=true;autoSaveAt=sessionState.world.time+AUTOSAVE_WORLD_SECONDS;saveNotice=automatic?'Autosaved':'Saved to IndexedDB';onCommitted?.(snapshot);}
   if(msg){msg.classList.add('save-success');msg.textContent='Saved to IndexedDB';}return true;
  }catch(e){autoSaveArmed=false;saveNotice=saveFailureMessage(e);fail(e);if(msg){msg.textContent=saveNotice;msg.classList.add('danger','save-failed');}return false;}
 })().finally(()=>{overlay.inert=false;saveJob=null;if(!automatic&&!overlay.hidden&&saveFocus?.isConnected)saveFocus.focus({preventScroll:true});simulationClock.reset(performance.now());if(document.hidden&&state&&!paused)showPanel('pause');});return saveJob;
}
async function retryGraphics(){
 if(loading||readingSave||!graphicsContextLost)return;
 if(saveJob){await saveJob;if(!graphicsContextLost||loading||readingSave)return;}
 retryMenuButton.disabled=graphicsRetry.disabled=true;
 readingSave=true;
 try{
  if(state){
   if(!paused||state.player.health<=0)return;
   graphicsMessage.textContent='Saving your current game before retrying 3D…';
   let saved;
   if(!await saveGame({onCommitted:snapshot=>{saved=snapshot;}})){graphicsMessage.textContent='Save failed. Your current game is retained; retry the save or wait for 3D recovery.';return;}
   if(!graphicsContextLost)return;
   if(!saved)throw Error('Committed snapshot unavailable; current game retained');
   await saveStore.assertUnchanged();
   if(!graphicsContextLost)return;
   // Only tear down after a successful explicit save. A denied replacement
   // returns to the menu with that save intact, never into a 2D session.
   if(graphicsDialog.open)graphicsDialog.close();await startGame(saved,{retryGraphics:true});
  }else{
   retireRenderer();const selection=selectRenderer(true);installRenderer(selection);
   renderBudget.setQuality(quality);sizeRenderer();status.classList.remove('danger');status.textContent='3D graphics ready. Continue or start a game.';
  }
 }catch(error){fail(error);if(graphicsDialog.open)graphicsMessage.textContent=error.message;}
 finally{readingSave=false;retryMenuButton.disabled=false;graphicsRetry.disabled=state?.player.health<=0;if(graphicsContextLost&&!menu.hidden)retryMenuButton.hidden=false;}
}
async function returnToMenu({save=false}={}){
 if(loading||readingSave||saveJob||!state)return;
 if(save){if(!await saveGame())return;}
 else if(state.player.health>0&&!window.confirm('Return to main menu? Progress since the last successful save will be discarded.'))return;
 loading=true;paused=true;overlay.inert=true;cancelAnimationFrame(frame);++runId;clearPlayerInput();$('new').disabled=$('continue').disabled=true;
 try{if(streaming)await streaming;await releaseSession();status.textContent=graphicsContextLost?CONTEXT_LOSS_MENU:'Ready to initialize';status.classList.remove('danger');}
 catch(error){fail(error);}
 finally{if(graphicsDialog.open)graphicsDialog.close();graphicsPausePending=false;overlay.inert=false;hud.hidden=true;menu.hidden=false;retryMenuButton.hidden=!graphicsContextLost;panelNavigation.end({restore:false});loading=false;$('settings').disabled=$('new').disabled=$('continue').disabled=false;(menu.dataset.saveState==='available'?$('continue'):$('new')).focus();void menuSaveProbe.refresh();}
}
function renderWorkshopPanel(content,key){
 const service=world.workshop,channels=workshopChannels(key),s=controlsFor(state,key),message=document.createElement('p');message.setAttribute('role','status');
 if(!s||(!isWorkshopItem(key)&&!service.nearFixture(key,world))||(isWorkshopItem(key)&&state.player.equippedTool!==key)){content.append(row('Equip the tool or move to its workbench.'));return;}
 content.append(row(TOOL_ITEMS[key]?.name??'Workbench toolbox'),row('Native mechanical controls. No separate repair or component inventory is simulated.'));
 const apply=(k,v)=>{const result=service.control(key,k,v,world);if(result.ok)showPanel('workshop',key);else message.textContent=result.reason??'Action unavailable';};
 for(const [k,c] of Object.entries(channels)){
  const v=s[k];if(k==='stock'||key==='tool_drill'&&k==='battery')continue;
  if(k==='charge'){content.append(row(c.label+': '+Math.round(v)+'%'));continue;}
  if(c.type==='toggle'){content.append(row(c.label+': '+(v?'On':'Off'),btn(v?'Turn off':'Turn on',()=>apply(k,v?0:1))));continue;}
  if(c.type==='select'){const opts=c.options,i=opts.indexOf(v);content.append(row(c.label+': '+v,btn('Previous',()=>apply(k,opts[(i+opts.length-1)%opts.length])),btn('Next',()=>apply(k,opts[(i+1)%opts.length]))));continue;}
  const step=Math.max(c.step??1,Math.round((c.max-c.min)/10));content.append(row(c.label+': '+Number(v.toFixed(1)),btn('−',()=>apply(k,Math.max(c.min,v-step))),btn('+',()=>apply(k,Math.min(c.max,v+step)))));
 }
 if(service.nearFixture('charger',world)&&state.player.inventory.tool_drill){
  content.append(row(state.world.power?'Workshop charger powered':'Workshop charger unpowered',btn(state.world.workshopCharging?'Stop charging':'Charge drill',()=>{if(state.world.workshopCharging)service.stopCharge();else if(!service.beginCharge(world)){message.textContent='Charge unavailable';return;}showPanel('workshop',key);})));
  if(state.world.workshopCharging)content.append(row('Close panel to charge. Leaving the bench or losing power stops charging.'));
 }
 content.append(message,btn('Inventory',()=>showPanel('inventory')));
}
function renderMedicalPanel(content,id){
 const service=world.medical,near=service?.nearby(state.player.position,world)??[],data=service?.inspect(id,world),message=document.createElement('p');message.setAttribute('role','status');
 if(!data){content.append(row('Move closer to medical equipment.'));return;}
 content.append(row(data.label),row('Equipment controls only. Health and stock remain owned by the survival game.'));
 for(const n of near)if(n.id!==id)content.append(row(n.label,btn('Inspect',()=>showPanel('medical',n.id))));
 const apply=(k,v)=>{const result=service.control(id,k,v,world);if(result.ok)showPanel('medical',id);else message.textContent=result.reason;};
 for(const [k,c] of Object.entries(data.controls)){
  const v=data.channels[k],label=k.replaceAll('_',' ');
  if(c.integer){content.append(row(label+': '+(v?'On':'Off'),btn(v?'Off':'On',()=>apply(k,v?0:1))));continue;}
  content.append(row(label+': '+Number(v.toFixed(2)),btn('−',()=>apply(k,Math.max(c.min,v-c.step))),btn('+',()=>apply(k,Math.min(c.max,v+c.step)))));
 }
 if(data.hasStock){if(data.canSearch)content.append(btn('Search supplies',()=>showPanel('container',data.ledger)));else content.append(row('Open the case, flap or drawer to search supplies.'));}
 content.append(message);
}
function renderWearablePanel(content){
 const service=world.wearables,message=document.createElement('p');message.setAttribute('role','status');
 if(!service){content.append(row('This equipment is unavailable in the current rendering mode.'));return;}
 content.append(row('Carried weight: '+carriedWeight(state).toFixed(2)+' / '+state.player.capacity+' kg'),row('Empty wearable shells; compartments are visual only. No added capacity.'));
 const apply=fn=>{if(fn())showPanel('wearable');else message.textContent='Unavailable: check reach, weight, hands, or clear ground.';};
 for(const n of service.nearby(state.player.position,world))content.append(row(n.name,btn('Take',()=>apply(()=>service.take(n.id,world)))));
 for(const r of service.rows()){
  content.append(row(r.name+' · '+r.mass.toFixed(2)+' kg · '+r.mount,btn('Drop',()=>apply(()=>service.drop(r.id,world)))));
  for(const m of ['stored',...r.definition.mounts])if(m!==r.mount)content.append(btn('Mount '+m,()=>apply(()=>service.equip(r.id,m))));
  for(const [k,v] of Object.entries(r.visual.compartments))if(!/^(bottle|side)/.test(k))content.append(row(k+' · '+Math.round(v*100)+'%',btn(v>0?'Close':'Open',()=>apply(()=>service.adjust(r.id,{type:v>0?'closeCompartment':'openCompartment',compartmentId:k})))));
  content.append(row('Compression '+Math.round(r.visual.compression*100)+'%',btn('Adjust',()=>apply(()=>service.adjust(r.id,{type:'setCompression',value:r.visual.compression>=.9?0:Math.min(1,r.visual.compression+.25)})))));
  for(const [slot,p] of Object.entries(r.visual.pouches))content.append(row(p.type+' pouch · '+slot,btn('Detach',()=>apply(()=>service.adjust(r.id,{type:'detachPouch',slot})))));
  for(const [slot,p] of Object.entries(r.detached))content.append(row(p.type+' pouch · detached',btn('Reattach',()=>apply(()=>service.adjust(r.id,{type:'attachPouch',slot})))));
  if(['hiking','expedition'].includes(r.definition.family))content.append(btn(r.visual.equipment.front?'Detach rope':'Attach rope',()=>apply(()=>service.rope(r.id,!r.visual.equipment.front))));
 }
 content.append(message,btn('Inventory',()=>showPanel('inventory')));
}
function renderPortablePanel(content){
 const service=flashlightView,message=document.createElement('p');message.setAttribute('role','status');
 if(!service){content.append(row('This equipment is unavailable in the current rendering mode.'));return;}
 content.append(row('Carried weight: '+carriedWeight(state).toFixed(2)+' / '+state.player.capacity+' kg'),row('F toggles the equipped light. Cells are finite; installed charge stays with each lamp.'));
 const apply=fn=>{if(fn()){service.update(state,0);framePolicy.invalidate();showPanel('portable-lighting');}else message.textContent='Unavailable: check reach, weight, power, hands or battery compartment.';};
 for(const n of service.nearby()){
  const r=n.record,v=r.visual;const buttons=[btn('Take lamp',()=>apply(()=>service.take(n.id)))];
  if(r.location!=='stock')buttons.push(btn(v.mode==='off'?'Switch on here':'Switch off here',()=>apply(()=>service.placed(n.id,v.mode==='off'?'high':'off'))));
  content.append(row(n.definition.title+' · '+Math.round(v.charge)+'% · '+v.mode,...buttons));
 }
 for(const r of service.spares())content.append(row(items[r.item].name+' × '+r.count,btn('Take spare',()=>apply(()=>service.takeSpare(r.id,r.item)))));
 const lights=service.rows(),selected=lights.find(r=>r.record.mount!=='stored')??lights[0];
 if(selected){const v=selected.record.visual;const summary=document.createElement('section');summary.className='light-summary';summary.append(sectionTitle('Selected light'),row(selected.definition.title),row('Power state · '+v.mode),row('Battery type · '+selected.definition.battery),row('Remaining charge · '+Math.round(v.charge)+'%'));const meter=document.createElement('progress');meter.className='charge-meter';meter.max=100;meter.value=v.charge;meter.setAttribute('aria-label','Remaining charge');summary.append(meter);content.prepend(summary);}else content.prepend(row('No carried portable light.'));
 content.append(sectionTitle('Equipment actions'));
 for(const {id,record:r,definition:d,mass} of lights){
  const v=r.visual;
  content.append(row(d.title+' · '+mass.toFixed(2)+' kg · '+r.mount+' · '+Math.round(v.charge)+'%',btn('Drop lamp',()=>apply(()=>locomotion.mode!=='swim'&&service.drop(id)))));
  for(const m of ['stored','hand',...(d.id==='LIGHT_Headlamp'?['head']:[])])if(m!==r.mount)content.append(btn('Mount '+m,()=>apply(()=>service.mount(id,m))));
  if(r.mount!=='stored')for(const mode of ['off','low','high'])if(mode!==v.mode)content.append(btn('Power '+mode,()=>apply(()=>service.control(id,{type:'setMode',mode}))));
  content.append(row(d.battery+' × '+d.count,btn(v.door?'Close battery':'Open battery',()=>apply(()=>service.control(id,{type:v.door?'closeBatteryCompartment':'openBatteryCompartment'})))));
  if(v.door&&d.battery!=='Pack')content.append(btn('Replace cells',()=>apply(()=>service.replace(id))));
  if(d.battery==='Pack'){
   if(v.charging)content.append(btn('Stop charging',()=>apply(()=>service.stopCharge(id))));
   else if(service.canCharge()&&r.mount==='stored'&&!v.door)content.append(btn('Charge at powered bench',()=>apply(()=>service.charge(id))));
   else content.append(row('Charging requires the powered E01 repair bench; store the lamp and close the battery compartment.'));
  }
  const controls=d.mechanical==='tilt'?[['Optical tilt','setHeadlampTilt','tilt',-60,60,15],['Strap mm','setStrap','strap',520,680,20]]:d.mechanical==='stand'?[['Stand angle','setStandAngle','stand',0,120,20],['Port flap','setPortFlap','flap',0,1,1]]:d.mechanical==='handle'?[['Handle','setHandleAngle','handle',0,1,.5]]:d.mechanical==='hook'?[['Hook','setHookRotation','hook',-180,180,45]]:[];
  for(const [label,type,key,min,max,step] of controls)content.append(row(label+' · '+Math.round(v[key]*100)/100,btn('Adjust '+label,()=>apply(()=>service.control(id,{type,value:v[key]+step>max?min:v[key]+step})))));
  if(d.id==='LIGHT_PocketTorch')content.append(btn(v.clip?'Remove clip':'Install clip',()=>apply(()=>service.control(id,{type:'setClip',value:!v.clip}))));
 }
 content.append(message,btn('Inventory',()=>showPanel('inventory')));
}
let transferSelection={owner:null,take:null,put:null};
function fieldGroup(title,cls){const group=document.createElement('section');group.className=cls;group.append(sectionTitle(title));return group;}
function inventoryRow(key,count,buttons,{direction=null,weight=true,label=null,containerId=null}={}){
 const item=items[key],entry=row(label??item.name+' × '+count,...buttons);entry.classList.add('inventory-row');entry.dataset.itemKey=key;
 if(weight&&item){const kg=document.createElement('span');kg.className='stack-weight';kg.textContent=itemStackWeight(item,count);entry.insertBefore(kg,entry.querySelector('.row-actions'));}
 for(const button of buttons)button.dataset.focusKey=(direction??'inventory')+':'+key+':'+button.textContent;
 if(direction){const action=buttons.find(b=>b.textContent===(direction==='take'?'Take':'Store')||b.textContent===(direction==='take'?'Take lamp':'Store lamp'));
  if(action){entry.dataset.transferKey=key;action.dataset.transferAction='true';if(item&&containerId){
    const custom=isWorkshopItem(key)||containerId.startsWith('resource:');
    const unavailable=custom?direction==='take'&&carriedWeight(state)+item.weight>state.player.capacity+1e-8:!canTransfer(state,containerId,key,1,direction);
    if(unavailable)action.dataset.transferUnavailable='true';
   }const marker=btn('Select '+(label??item.name),()=>{});marker.className='transfer-select';marker.setAttribute('aria-pressed','false');marker.setAttribute('data-transfer-select','true');marker.dataset.focusKey=direction+':'+key;entry.prepend(marker);}
 }
 return entry;
}
function inventoryFeedback(type,id,ok,message){showPanel(type,id);if(!ok){const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='panel-feedback';notice.textContent=message;$('overlay-content').prepend(notice);}}
function showPanel(type,id){if(loading||readingSave||saveJob||!state)return;if(state.player.health<=0){if(type!=='death'&&!overlay.hidden&&$('overlay-title').textContent==='You died')return;type='death';id=undefined;}if(type==='container'&&world.waste?.owns(id)&&!world.waste.search(id,state.player.position))return;if(type==='container'&&id?.startsWith('clutter:')&&!world.town?.clutter.canSearch(id,state.player.position))return;if(type==='container'&&id?.startsWith('resource:')&&!world.town?.resources.canSearch(id,state.player.position))return;if(type==='container'&&world.medical?.owns(id)&&!world.medical.canSearch(id,state.player.position,world))return;if(type==='container'&&world.stream.activeBuildings().some(a=>a.officeControls?.hasStorage(id)&&!a.officeControls.canSearch(id,state.player.position,world)))return;if(type==='container'&&id?.startsWith('workshop:drop:')&&!world.workshop?.canSearch(id,state.player.position,world))return;if(type==='workshop'&&(!world.workshop||!id))return;paused=true;renderBudget.reset();framePolicy.invalidate();clearPlayerInput();if(document.pointerLockElement)document.exitPointerLock();settingsOrigin=null;panelNavigation.begin(type+':'+(id??''));$('close').textContent='Return to game';$('overlay-title').textContent=type==='container'?'Search container':type==='inventory'?'Inventory':type==='workshop'?'Tool mechanics':type==='medical'?'Medical equipment':type==='wearable'?'Wearable storage':type==='portable-lighting'?'Portable lighting':type==='map'?'Hillview map':type==='death'?'You died':'Paused';const content=$('overlay-content');content.replaceChildren();$('close').hidden=type==='death';if(type==='map'){content.append(row('North ↑ · 300 × 300 metres · Gold marker: you'),mapView(),row('A Residential · B Apartments · C Clinic · D Supermarket · E Workshop · F Utilities · G Rural · H Woodland · I Estuary'));return;}if(type==='death'){
  const deathOwner=runId,deathState=state,message=row('Checking saved game…'),continueButton=btn('Continue',continueSaved);continueButton.disabled=true;
  const actions=document.createElement('div');actions.className='death-actions';actions.append(continueButton,btn('Return to main menu',returnToMenu));content.append(message,actions,btn('New game',startNew));
  const probe=createSaveStore(oakQA?{name:'projectz-hillview-oak-qa-v1'}:{});void (async()=>{try{const result=await probe.inspect();if(runId!==deathOwner||state!==deathState||!continueButton.isConnected)return;message.firstChild.textContent=playableSaveMessage(result);continueButton.disabled=!(result.state?.player?.health>0);}catch{if(continueButton.isConnected)message.firstChild.textContent='Save storage unavailable. Existing records preserved.';}finally{await probe.close();}})();return;}
if(type==='workshop'){renderWorkshopPanel(content,id);return;}if(type==='medical'){renderMedicalPanel(content,id);return;}if(type==='wearable'){renderWearablePanel(content);return;}if(type==='portable-lighting'){renderPortablePanel(content);return;}if(type==='inventory'||type==='container'){const grid=document.createElement('div');grid.className='field-inventory-grid '+(type==='container'?'field-transfer-grid':'');const available=fieldGroup('Container','field-inventory-pane'),carried=fieldGroup(type==='container'?'Carried':'Carried weight','field-inventory-pane'),crafting=fieldGroup('Crafting','field-inventory-pane');const transferActions=document.createElement('div');transferActions.className='field-transfer-actions';if(type==='container'){const current=nearbyLoot(state.player.position);const label=current?.id===id?current.label:id;const location=fieldLocation(state.player.position);available.append(row((location.id?location.id+' / ':'')+location.name+' · '+label));captureContainers();for(const a of world.stream.activeBuildings())a.group.syncMarketStock?.(state.world.containers);world.interiors?.syncStock(state.world.containers);world.town?.clutter.syncInventory();world.town?.resources.syncInventory();world.workshop?.sync();world.medical?.sync();for(const a of world.stream.activeBuildings()){a.group.syncUtilityStock?.(state.world.containers);a.group.syncFarmResources?.(state.world.containers);}const inv=state.world.containers[id]??{};for(const [k,n] of Object.entries(inv))available.append(inventoryRow(k,n,[btn('Take',()=>{const ok=isWorkshopItem(k)?world.workshop?.transact(id,k,'take',world):id?.startsWith('resource:')?world.town?.resources.transact(id,k,1,'take'):transfer(state,id,k,1);inventoryFeedback(type,id,ok,'Cannot take item: unavailable, inaccessible or carrying limit reached.');})],{direction:'take',weight:false,containerId:id}));const lamps=flashlightView?.stock(id)??[];for(const r of lamps)available.append(inventoryRow(r.id,1,[btn('Take lamp',()=>{inventoryFeedback(type,id,flashlightView.takeStock(r.id,id),'Cannot take lamp: unavailable or carrying limit reached.');})],{direction:'take',weight:false,label:r.definition.title+' · '+Math.round(r.record.visual.charge)+'%'}));if(!Object.keys(inv).length&&!lamps.length)available.append(row('Empty'));}if(type==='inventory')carried.firstChild.setAttribute('aria-hidden','true');carried.append(row('Carried · '+carriedWeight(state).toFixed(2)+' / '+state.player.capacity+' kg'),capacityMeter());if(world.wearables)carried.append(btn('Wearable storage',()=>showPanel('wearable')));if(flashlightView)carried.append(btn('Portable lighting',()=>showPanel('portable-lighting')));if(!Object.keys(state.player.inventory).length)carried.append(row('No carried items'));for(const [k,n] of Object.entries(state.player.inventory)){const buttons=[];if(items[k].food||items[k].drink||items[k].heal){
 const use=btn('Use',()=>{const ok=consume(state,k);if(ok)void world.interiors?.showConsumed(k,camera).catch(e=>console.error('Native food feedback',e));inventoryFeedback(type,id,ok,'Cannot use item: no valid serving is available.');});
 use.disabled=!consumptionAvailability(state,k).ok;buttons.push(use);
}if(k==='flashlight')buttons.push(btn('Replace battery',()=>{reloadFlashlight(state);showPanel(type,id);}));if(isWorkshopItem(k)){buttons.push(btn(state.player.equippedTool===k?'Unequip':'Equip',()=>{world.workshop?.equip(state.player.equippedTool===k?null:k);showPanel(type,id);}));if(state.player.equippedTool===k)buttons.push(btn('Mechanics',()=>showPanel('workshop',k)));buttons.push(btn('Drop',()=>{if(locomotion.mode==='swim'||!world.workshop?.drop(k,world)){content.append(row('No clear dry ground for this tool.'));return;}showPanel(type,id);}));}if(type==='container'&&!/^G01:hen-\d+:egg:\d+$/.test(id)&&!id?.startsWith('workshop:drop:')&&!world.town?.clutter.isCollectible(id)&&(!id?.startsWith('resource:')||world.town?.resources.canStore(id,k))&&(!isWorkshopItem(k)||validToolContainer(k,id)))buttons.push(btn('Store',()=>{const ok=isWorkshopItem(k)?world.workshop?.transact(id,k,'put',world):id?.startsWith('resource:')?world.town?.resources.transact(id,k,1,'put'):transfer(state,id,k,1,'put');inventoryFeedback(type,id,ok,'Cannot store item in this container.');}));carried.append(inventoryRow(k,n,buttons,{direction:type==='container'?'put':null,containerId:id}));}if(type==='container'&&flashlightView&&!/^(resource:|clutter:|workshop:drop:|waste:)/.test(id)&&world.stream.activeBuildings().some(a=>(a.furnishings??[]).some(f=>f.id===id)))for(const r of flashlightView.rows())carried.append(inventoryRow(r.id,1,[btn('Store lamp',()=>{inventoryFeedback(type,id,flashlightView.store(r.id,id),'Cannot store lamp in this container.');})],{direction:'put',weight:false,label:r.definition.title+' · '+Math.round(r.record.visual.charge)+'%'}));if(type==='inventory'){for(const [k,r] of Object.entries(recipes)){const available=craftAvailability(state,k);const ingredients=Object.entries(r.inputs).map(([item,n])=>items[item].name+' × '+n+' (have '+(state.player.inventory[item]??0)+')').join(', ');const outputs=Object.entries(r.outputs).map(([item,n])=>items[item].name+' × '+n).join(', ');const recipeRow=row('Craft '+items[k].name+' · '+ingredients+' · Makes '+outputs,btn('Craft',()=>{const latest=craftAvailability(state,k);inventoryFeedback(type,id,latest.ok&&craft(state,k),craftRejection(latest,items));}));recipeRow.dataset.available=String(available.ok);crafting.append(recipeRow);}grid.append(carried,crafting);}else{const take=btn('Take selected',()=>{}),put=btn('Put selected',()=>{});transferActions.append(take,put);grid.append(available,transferActions,carried);const owner=runId+':'+id;if(transferSelection.owner!==owner)transferSelection={owner,take:null,put:null};content.append(grid);bindTransferSelection({container:available,carried,take,put,selection:{take:transferSelection.take,put:transferSelection.put},remember:value=>{transferSelection={owner,...value};}});return;}content.append(grid);return;}const primary=document.createElement('nav');primary.className='pause-primary';primary.setAttribute('aria-label','Pause actions');primary.append(btn('Save game',saveGame),btn('Settings & controls',()=>showSettings('pause')),btn('Return to main menu',returnToMenu));const secondary=fieldGroup('Session controls','pause-secondary');secondary.append(row(autoSaveArmed?'Autosave enabled · every 2 minutes of active play':'Autosave disabled until a successful manual save'),btn('Inventory',()=>showPanel('inventory')),btn('Map',()=>showPanel('map')),row('Graphics quality '+quality,btn('Change',()=>{updatePreferences({...preferences,quality:quality==='auto'?'low':quality==='low'?'high':'auto'});showPanel('pause');})),btn('Save and return to main menu',()=>returnToMenu({save:true})));if(saveNotice)secondary.append(row(saveNotice));content.append(primary,secondary);}
$('pause').onclick=()=>showPanel('pause');$('close').onclick=()=>{if(settingsOrigin){const origin=settingsOrigin;settingsOrigin=null;if(origin==='menu')panelNavigation.end();else showPanel('pause');return;}if(!graphicsContextLost&&!saveJob&&state?.player.health>0){paused=false;framePolicy.invalidate();panelNavigation.end();simulationClock.reset(performance.now());presentation.reset(state.player.position,crouched?1.07:1.62);renderBudget.reset();}};document.addEventListener('keydown',e=>{if(e.defaultPrevented||graphicsDialog.open)return;if(settingsOrigin){if(e.code==='Escape'&&!e.repeat){e.preventDefault();$('close').click();}return;}if(graphicsContextLost||loading||readingSave||saveJob||!state||menu.hidden===false||state.player.health<=0)return;if(isTextInput(e.target)&&e.code!=='Escape'){clearPlayerInput();return;}if(!paused&&e.code==='Space'&&e.target?.closest?.('button'))return;if(!paused&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!e.repeat){if(e.code==='Escape'){e.preventDefault();if(paused)$('close').click();else showPanel('pause');return;}if(paused){if(e.code==='KeyI')showPanel('inventory');else if(e.code==='KeyM')showPanel('map');return;}if(e.code==='KeyO'&&!paused){adventurer?.switchView?.();return;}if(e.code==='KeyB'&&!paused&&world.wearables){showPanel('wearable');return;}if(e.code==='KeyI'){showPanel('inventory');return;}if(e.code==='KeyH'&&!paused){const a=world.medical?.nearby(state.player.position,world);if(a?.length)showPanel('medical',a[0].id);return;}if(e.code==='KeyT'&&!paused){const k=world.workshop?.inspectKey(world);if(k)showPanel('workshop',k);return;}if(e.code==='KeyM'){showPanel('map');return;}if(e.code==='KeyE'){interact();return;}if(e.code==='KeyK'&&!paused){furnishingControl(state.player.position)?.toggle(world);return;}if(e.code==='KeyR'&&!paused){const loot=nearbyLoot(state.player.position);if(loot){showPanel('container',loot.id);return;}}if(e.code==='KeyP'&&!paused&&utilityPowerAccess()){state.world.power=!state.world.power;return;}if(e.code==='KeyF'&&!paused){flashlightView?.switch();return;}if(e.code==='KeyL'&&!paused&&flashlightView){showPanel('portable-lighting');return;}if(e.code==='KeyG'&&!paused&&gardenTarget()?.run()){return;}if(e.code==='KeyQ'&&!paused){if(infected)meleeIntent.request();return;}}if(!paused){const code=movementCode(e.code,preferences.bindings);if(isHeldGameplayControl(code))keys.press(e.code,code);}});document.addEventListener('keyup',e=>keys.release(e.code));

// The menu's original session handlers are now installed; retire the intro.
void menuSaveProbe.refresh();
markMenuReady();
