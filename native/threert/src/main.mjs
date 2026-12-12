// Runs only in the pinned ThreeRT native JavaScriptCore host.
import * as T from '../../../game/src/vendor/three.mjs';
import {ThreeRTRenderer} from '@threert/three';
import {createHillviewProbe} from './hillview-scene.mjs';
import {FULL_HD,wrapPathEngine} from './native-frame.mjs';

async function main(){
 const g=globalThis;
 if(!g.__threertGpuCanvas||!g.__native?.path?.info||!g.__engine)throw Error('Native ThreeRT path runtime required');
 const engine=wrapPathEngine(g.__engine,g.__native.path.info(),record=>{
  console.log('PZ_THREERT_FRAME '+JSON.stringify(record));
 });
 const renderer=new ThreeRTRenderer({canvas:g.__threertGpuCanvas,engine,preset:'cinematic'});
 renderer.setPixelRatio(1);
 renderer.setSize(FULL_HD.width,FULL_HD.height,false);
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1;
 await renderer.init();
 renderer.setRendering({quality:'native',reconstruction:'builtin',frameGeneration:'off'});
 const {scene,camera,site,meshCount,dataTextures}=createHillviewProbe();
 console.log('PZ_THREERT_SCENE '+JSON.stringify({site:site.id,revision:T.REVISION,meshCount,dataTextures}));
 renderer.setAnimationLoop(()=>renderer.render(scene,camera));
}
main().catch(error=>{console.error('PZ_THREERT_ERROR '+String(error));throw error;});
