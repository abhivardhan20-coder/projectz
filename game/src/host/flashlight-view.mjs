/* Uses the supplied Alpha flashlight factory, not a replacement mesh.
 * The authoritative charge and on/off state belong to survival-state.mjs. */
import * as T from '../vendor/three.mjs';
export function createFlashlightView(camera,{onError=()=>{}}={}){
 const beam=new T.SpotLight(0xffecd3,180,24,.35,.5,2);beam.name='Player flashlight';beam.position.set(.22,-.21,-.35);beam.target.position.set(0,-.04,-20);beam.visible=false;beam.castShadow=false;camera.add(beam,beam.target);
 let kit,asset,pending=null,closed=false,last='',desired=null;
 function sync(){
  if(!asset||!desired)return;const {on,charge}=desired,key=on+':'+Math.round(charge*10);
  asset.root.visible=on;if(last!==key){last=key;asset.syncHost({definitionId:'PZ-ELEC-002',instanceId:'PLAYER_FLASHLIGHT',equipped:on,light:on,charge,condition:80});}
 }
 async function mount(){
  const {ADAPTER}=await import('../assets/equipment/portable-lighting.mjs');if(closed)return;
  kit=ADAPTER.createPortableLightingKit({THREE:T,mode:'host'});
  asset=kit.create('LIGHT_HandheldFlashlight',{instanceId:'PLAYER_FLASHLIGHT',lod:1,condition:'used'});
  asset.root.position.set(.22,-.23,-.43);asset.root.rotation.y=Math.PI;asset.root.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;}});camera.add(asset.root);sync();
 }
 function update(state){
  const has=(state?.player?.inventory?.flashlight??0)>0,charge=state?.player?.flashlight?.charge??100,on=has&&state.player.flashlight?.on===true&&charge>0;
  desired={on,charge};beam.visible=on;beam.intensity=180*(.45+.55*Math.min(1,charge/12));
  if(on&&!pending&&!asset&&!closed)pending=mount().catch(e=>onError('flashlight','player',e));
  sync();
 }
 return {update,whenIdle:()=>pending??Promise.resolve(),stats:()=>({on:beam.visible,nativeModel:!!asset}),async close(){closed=true;beam.removeFromParent();beam.target.removeFromParent();await pending;kit?.dispose();beam.dispose();}};
}
