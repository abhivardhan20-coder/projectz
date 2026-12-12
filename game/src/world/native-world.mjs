import {createWearableWorld} from './wearable-world.mjs';
import {createMedicalWorld} from './medical-world.mjs';
/* Native scene composition checkpoint. This is a world service, not a playable host. */
import * as T from '../vendor/three.mjs';
import {createCivilGeometry,MATERIALS,terrainSampleAt,heightAt} from './civil-mesh.mjs';
import {createFoundryGround,createFoundryGeometry} from './foundry-render.mjs';
import {createWorldStream} from './world-stream.mjs';
import {createTerrainDressing} from './hillview-terrain-dressing.mjs';
import {makeSiteLibrary,nativeSiteIds} from './native-sites.mjs';
import {createGroundMaterials,makeSurfaceTexture} from './surface-detail.mjs';
import {createBExterior} from './district-b-exterior.mjs';
import {buildFarGround} from './far-ground-tiles.mjs';
import {createTownDressing,yardPlan} from './town-dressing.mjs';
import {createClimbingWorld} from './climbing-world.mjs';
import {createShrubWorld} from './shrub-world.mjs';
import {createExtensionSite,extensionSiteIds} from './district-extensions.mjs';
import {createInteriorDetail} from './interior-detail.mjs';
import {createVista} from './native-vista.mjs';
import {updateSiteView} from './site-view.mjs';
import {createGroundShading} from './ground-shading.mjs';
import {createParking} from './parking.mjs';
import {siteFinish} from './site-finish.mjs';
import {createWindowLight} from './site-light.mjs';
import {treeLine} from './tree-line.mjs';
import {distantSites} from './distant-sites.mjs';
import {createSurfaceWeather} from './surface-weather.mjs';
import {buildRoads} from './modular-roads.mjs';
import {createServiceWaste} from './service-waste.mjs';
import {createWorkshopWorld} from './workshop-world.mjs';
const palette={grass:0x687c50,woodland:0x46563a,asphalt:0x42464a,verge:0x778557,sidewalk:0xb1aea5,shore:0x938367,'estuary-bed':0x53696b};
// Always run each disposer, even if an earlier owner throws. Preserve errors
// rather than silently treating a partially released world as healthy.
async function cleanupSteps(steps,label){const errors=[];for(const step of steps){try{await step();}catch(e){errors.push(e);}}if(errors.length)throw new AggregateError(errors,label);}
async function rollback(error,release,label){try{await release();}catch(e){throw new AggregateError([error,e],label);}throw error;}
function capture(id,a){
 const g=a.group,h=g.userData.houseModel;
 if(h)return {version:1,kind:'house',power:h.power,components:g.serialize().interactions,...(a.oakKitchen?{oakKitchen:a.oakKitchen.capture()}: {}),...((a.officeControls||a.officeState)?{office:a.officeControls?.capture()??a.officeState}:{}),...((a.bedroomControls||a.bedroomState)?{bedroom:a.bedroomControls?.capture()??a.bedroomState}:{})};
 if(g.model?.components)return {version:1,kind:'building',components:g.model.components.filter(c=>['door','window'].includes(c.kind)||g.marketStats&&c.kind==='equipment').map(({id,kind,state})=>({id,kind,state})),fixtures:g.model.fixtures?.map(({id,state})=>({id,state}))??[],power:g.power??null,...(g.captureApartmentState?{apartment:g.captureApartmentState()}: {}),...(g.marketStats?{marketRevision:g.marketStats().revision,retail:g.captureMarketRetail?.(),shelfDamage:g.captureMarketShelves?.()}: {})};
 if(g.serialize&&g.restoreState)return {version:1,kind:'utility',state:g.serialize()};
 return {version:1,kind:'static'};
}
function restore(id,a,save){
 if(save.version!==1)throw Error('Unsupported site state revision: '+id);
 const g=a.group,h=g.userData.houseModel;
 if(save.kind==='house'&&h){g.setPowerState(save.power);for(const c of save.components){const i=h.interactions.get(c.id);if(!i)throw Error('Unknown saved component '+id+':'+c.id);const fn=i.type.startsWith('W')?g.setWindowState:g.setDoorState;fn(c.id,{locked:false,barricaded:false,damage:c.state.damage,target:c.state.target});}g.update(5);for(const c of save.components){const i=h.interactions.get(c.id),fn=i.type.startsWith('W')?g.setWindowState:g.setDoorState;fn(c.id,{locked:c.state.locked,barricaded:c.state.barricaded});}a.oakKitchen?.restore(save.oakKitchen);if(a.officeControls)a.officeControls.restore(save.office);else if(save.office)a.officeState=structuredClone(save.office);if(a.bedroomControls)a.bedroomControls.restore(save.bedroom);else if(save.bedroom)a.bedroomState=structuredClone(save.bedroom);return;}
 if(save.kind==='building'&&g.restoreApartmentComponents){g.restoreApartmentComponents(save.components);if(save.apartment)g.restoreApartmentState(save.apartment);return;}
 if(save.kind==='building'&&g.restoreMarketState){g.restoreMarketState(save);return;}
 if(save.kind==='building'&&g.model?.components){for(const c of save.components){const fn=c.kind==='door'?g.setDoorState:g.setWindowState;if(!fn.call(g,c.id,c.state))throw Error('Invalid saved component '+id+':'+c.id);}for(const f of save.fixtures??[]){if(g.getFixture?.(f.id)?.state!==f.state&&!g.setFixtureState?.(f.id,f.state))throw Error('Invalid saved fixture '+f.id);}if(save.power!=null)g.setPowerState?.(save.power);g.animate?.(10);return;}
 if(save.kind==='utility'&&g.restoreState){g.restoreState(save.state);return;}
 if(save.kind!=='static')throw Error('Site state kind mismatch: '+id);
}
// Synchronous callers drain exactly the same deterministic construction steps.
export function createNativeWorld(...args){
 const jobs=buildNativeWorld(...args);
 let result;
 do{result=jobs.next();}while(!result.done);
 return result.value;
}
export function* buildNativeWorld({parent=null,civilMaterials=null,siteOptions={},streamOptions={},decorateSite=null,dressTerrain=false,interactiveVegetation=true,woodlandSeason='summer',richTown=false,districtExtensions=false,nativeAssetLibrary=null,richInteriors=false,workshopTools=false,medicalProps=false,wearableStorage=false,woodlandVista=false,adaptiveVisibility=false,groundShading=false,roadRenderer=null,terrainRenderer=null,onError=()=>{}}={}){
 const root=new T.Group();root.name='HillviewAlphaWorld';parent?.add(root);
 // Until the final value is handed off, cancellation can occur at any
 // yield, including inside the delegated terrain or road generator.
 const pending=[];
 function own(resource){
  if(resource)pending.push(resource);
  return resource;
 }
 let published=false;
 try{
 if(richTown)yield {message:'Preparing ground materials…'};
 const foundry=own(richTown&&terrainRenderer&&!civilMaterials?createFoundryGround({renderer:terrainRenderer}):null);
 const weather=own(foundry?createSurfaceWeather():null);
 if(weather)weather.coat(foundry.material,'terrain');
 const surface=own(richTown&&!civilMaterials&&!foundry?createGroundMaterials():null);
 const mats=civilMaterials??surface?.materials??MATERIALS.map(name=>own(new T.MeshStandardMaterial({name,color:palette[name],roughness:.94})));
 if(mats.length!==MATERIALS.length)throw Error('Civil materials must match the canonical material table');
 const far=own(richTown?(yield* buildFarGround(mats,{foundry})):null);if(far)root.add(far.group);
 if(richTown&&roadRenderer)yield {message:'Creating road materials…'};
 const modularRoads=own(richTown&&roadRenderer?(yield* buildRoads({parent:root,renderer:roadRenderer,weather})):null);
 yield {message:'Preparing buildings and interiors…'};
 const parking=own(richTown?createParking(root):null);
 const windows=own(richTown?createWindowLight(root):null);
 const skyline=own(woodlandVista?treeLine(root):null);
 const shells=own(richTown?distantSites(root):null);
 const bExterior=own(richTown?createBExterior(T,heightAt,makeSurfaceTexture('sidewalk',256)):null);if(bExterior)root.add(bExterior.group);
 const climbing=own(dressTerrain?createClimbingWorld({onError}):null),shrubs=own(dressTerrain||richTown?createShrubWorld({onError}):null);
 const town=own(richTown?createTownDressing({onError,climbing,shrubs,modularRoads:!!modularRoads,roadSurface:modularRoads?.heightAt,naturalClutter:dressTerrain,groundTrees:async()=>{if(vista){vista.tick();await vista.whenIdle();}return vista?.placements()??[];}}):null);
 const interiors=own(richInteriors?createInteriorDetail(nativeAssetLibrary,{onError}):null);
 const workshop=own(workshopTools?createWorkshopWorld({parent:root,onError}):null);
 const medical=own(medicalProps?createMedicalWorld({onError}):null);
 const wearables=own(wearableStorage?createWearableWorld({parent:root,onError,equipmentProvider:interiors?.equipmentKit}):null);
 const vista=own(woodlandVista?createVista({parent:root,onError}):null);
 const shading=own(groundShading?createGroundShading(root):null);
 const library=own(makeSiteLibrary({...siteOptions,serviceWaste:richTown}));const waste=own(richTown?createServiceWaste({parent:root,createEnclosure:library.createWasteEnclosure,onError}):null);const dressing=own(dressTerrain?createTerrainDressing({onError,interactive:interactiveVegetation,woodlandSeason,grassDensity:richTown?288:64,climbing,shrubs,naturalReservations:async id=>{if(vista){vista.tick();await vista.whenIdle();}return {reserved:await town?.naturalClutterReservations(id)??[],trees:vista?.placements()??[]};}}):null);
 const unloadTerrain=(id,v)=>cleanupSteps([()=>climbing?.remove('cell:'+id),()=>town?.removeTile(id),()=>dressing?.remove(id),()=>v.group.removeFromParent(),()=>v.group.geometry.dispose()],'Terrain disposal failed: '+id);
 const unloadSite=(id,v)=>cleanupSteps([()=>climbing?.remove('site:'+id),()=>wearables?.removeSite(id),()=>medical?.removeSite(id),()=>workshop?.removeSite(id),()=>interiors?.remove(id),()=>town?.removeSite(id),()=>waste?.removeSite(id),()=>v.releaseFinish?.(),()=>v.dispose(),()=>v.group.removeFromParent()],'Site disposal failed: '+id);
 // A streaming commit can arrive between ticks or while the game is
 // paused. Apply the current interior policy before the first visible draw.
 let viewCamera=null,viewQuality='auto';
 const stream=createWorldStream({...streamOptions,supportedSites:districtExtensions?[...nativeSiteIds,...extensionSiteIds]:nativeSiteIds,onError,
  loadTerrain:async(id)=>{const [i,j]=id.split(':').map(Number),mesh=new T.Mesh(foundry?createFoundryGeometry(T,i,j):createCivilGeometry(T,i,j),foundry?.material??mats);mesh.name='Civil:'+id;mesh.receiveShadow=true;mesh.visible=false;root.add(mesh);const tile={id,group:mesh};try{climbing?.registerTile(tile);dressing?.register(tile);town?.registerTile(tile);return tile;}catch(e){return rollback(e,()=>unloadTerrain(id,tile),'Terrain registration rollback failed: '+id);}},
  unloadTerrain,
  loadSite:async(id)=>{const a=extensionSiteIds.includes(id)&&districtExtensions?await createExtensionSite(id,nativeAssetLibrary):library.instantiate(id,{lod:1});try{if(decorateSite)await decorateSite(a);if(richTown)a.releaseFinish=siteFinish(a);if(!a.collision().length)throw Error('Native site has no collision shapes: '+id);a.group.visible=false;root.add(a.group);climbing?.registerSite(a,richTown?yardPlan(a).filter(p=>p.pad>0).map(p=>[p.x-p.pad,p.z-p.pad,p.x+p.pad,p.z+p.pad]):[]);waste?.registerSite(a);town?.registerSite(a);interiors?.register(a);workshop?.registerSite(a);medical?.registerSite(a);wearables?.registerSite(a);return a;}catch(e){return rollback(e,()=>unloadSite(id,a),'Site registration rollback failed: '+id);}},
  unloadSite,captureState:capture,restoreState:restore,setVisible:(v,visible)=>{
   if(visible&&adaptiveVisibility&&viewCamera&&v.bounds)updateSiteView(v,viewCamera,viewQuality);
   v.group.visible=visible;waste?.setVisible(v.id,visible);}
 });
 let closeJob,viewAt=0;
 // Before the first/restored GPU upload, apply view-only culling and
 // detail to existing native assets. No simulation, loot or save tick.
 function preparePresentation(camera,environment){
  viewCamera=camera;viewQuality=environment?.quality??'auto';
  weather?.update(environment);windows?.update(stream.activeBuildings(),camera,environment);parking?.update(stream.activeBuildings(),environment);modularRoads?.update(environment);foundry?.setDetail(environment?.quality);for(const a of stream.activeBuildings())if(camera){a.group.clinicPower?.(environment?.power);if(adaptiveVisibility)updateSiteView(a,camera,environment?.quality??'auto');else a.group.updateLOD?.(camera);}}
 published=true;pending.length=0;
 return {root,stream,preparePresentation,dressing,climbing,shrubs,town,waste,interiors,workshop,medical,wearables,vista,shading,farTerrain:far,modularRoads,terrain:foundry,bExterior,terrainTraversalAt:(x,z,water=null)=>terrainSampleAt(x,z,{water,roads:modularRoads}),obstructs:(p,config)=>(parking?.obstructs(p,config)??false)||(shrubs?.obstructs(p,config)??false)||(dressing?.obstructs(stream.activeTerrain(),p,config)??false)||(town?.obstructs(stream.activeTerrain(),stream.activeBuildings(),p,config)??false)||(vista?.obstructs(p,config)??false)||(waste?.obstructs(p,config)??false),update:async(x,z,progress)=>{const snapshot=await stream.update(x,z,progress);far?.setActiveCells(snapshot.terrain);shells?.sync(stream.activeBuildings());return snapshot;},tick(dt,camera,environment){
  viewCamera=camera;viewQuality=environment?.quality??'auto';
  weather?.update(environment);const activeBuildings=stream.activeBuildings(),activeTerrain=stream.activeTerrain();modularRoads?.update(environment);foundry?.setDetail(environment?.quality);dressing?.tick(activeTerrain,dt,camera?{...environment,camera}:environment);town?.tick(activeTerrain,activeBuildings,environment);climbing?.tick(activeTerrain,activeBuildings,dt,environment);shrubs?.tick(activeTerrain,activeBuildings,dt,environment);waste?.tick(dt,environment);interiors?.tick(activeBuildings,environment);workshop?.tick(dt,camera,environment,activeBuildings,this);medical?.tick(dt,camera,environment,activeBuildings,this);vista?.tick();library.tick(dt,camera);for(const a of activeBuildings)a.group.hens?.render(camera,environment?.viewportHeight??700,dt);viewAt-=dt;const refreshView=viewAt<=0;if(refreshView){windows?.update(activeBuildings,camera,environment);parking?.update(activeBuildings,environment);viewAt=.15;shading?.update(activeBuildings,[...(vista?.placements()??[]),...(dressing?.shadowCasters()??[]),...(town?.shadowCasters(activeTerrain,activeBuildings)??[])],environment?.daylight??1,camera?.position.toArray()??null,environment?.quality??'auto',Math.floor((environment?.worldTime??43200)/1800)/2);}for(const a of activeBuildings){const g=a.group;g.clinicPower?.(environment?.power);a.officeControls?.tick(environment?.power);a.bedroomControls?.tick(environment?.power);g.update?.(dt);if(g.utilityControls){if(environment?.power!==undefined)g.setPowerState(environment.power);if(refreshView){g.syncUtilityStock?.(environment?.containers);g.syncFarmResources?.(environment?.containers);}}if(g.marketStats){if(environment?.power!==undefined&&g.power!==(environment.power?'on':'off'))g.setPowerState(environment.power);const p=environment?.actorPosition? a.worldToLocal(environment.actorPosition):null;g.animate(dt,p?{x:p[0],y:p[1],z:p[2]}:null);if(refreshView)g.syncMarketStock(environment?.containers);}else g.animate?.(dt);if(camera&&refreshView){if(adaptiveVisibility)updateSiteView(a,camera,environment?.quality??'auto');else g.updateLOD?.(camera);}}wearables?.tick(dt,camera,environment,this);},
 close(){if(!closeJob)closeJob=cleanupSteps([()=>stream.close(),()=>climbing?.close(),()=>dressing?.close(),()=>town?.close(),()=>shrubs?.close(),()=>wearables?.close(),()=>interiors?.close(),()=>workshop?.close(),()=>medical?.close(),()=>vista?.close(),()=>parking?.dispose(),()=>windows?.dispose(),()=>skyline?.dispose(),()=>shells?.dispose(),()=>weather?.dispose(),()=>shading?.dispose(),()=>modularRoads?.dispose(),()=>far?.dispose(),()=>bExterior?.dispose(),()=>foundry?.dispose(),()=>waste?.close(),()=>library.dispose(),...(surface?[()=>surface.dispose()]:civilMaterials?[]:mats.map(m=>()=>m.dispose())),()=>root.removeFromParent(),()=>root.clear()],'Native world close failed');return closeJob;}};
 }finally{
  if(!published){
   root.removeFromParent();
   for(const owner of pending.reverse()){
    try{
     const released=owner.dispose?owner.dispose():owner.close();
     released?.catch?.(error=>onError('startup','release',error));
    }catch(error){onError('startup','release',error);}
   }
   root.clear();
  }
 }
}
