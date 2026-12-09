const $=s=>document.getElementById(s);
const read=async url=>{const r=await fetch(url);if(!r.ok)throw Error(`Cannot load ${url}: ${r.status}`);return r.json();};
const catalog=await read('../game/data/assets/registry.json');
const publicRegistry=await read('../game/data/public-native-registry.json');
const publicIds=new Set(publicRegistry.assets.map(x=>x.id));
const proceduralSites={'architecture.house.factory':'A01','architecture.apartment.factory':'B01','architecture.utility.factory':'F01','retail.market.factory':'D01'};
const options=(select,values)=>select.replaceChildren(...values.map(([value,label])=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;}));
options($('category'),[['','All'],...new Set(catalog.assets.map(a=>a.category))].map(x=>Array.isArray(x)?x:[x,x]));
let selected, current, sequence=0, scene, gl, camera, runtime, library, overlay, mixer, pivot, orbit=[.95,.38], last=0, init;
function initialize(){return init??=(async()=>{
 const T=await import('../game/src/vendor/three.mjs');
 const {createNativeLibrary}=await import('../game/src/assets/native/native-library.mjs');
 runtime=T;gl=new T.WebGLRenderer({antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.5));gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.ACESFilmicToneMapping;gl.domElement.setAttribute('aria-label','Asset model preview');$('viewport').append(gl.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x22322a);camera=new T.PerspectiveCamera(35,1,.02,1200);
 const sun=new T.DirectionalLight(0xfff0db,2.2);sun.position.set(4,7,3);scene.add(sun,new T.HemisphereLight(0xe6f4ff,0x637051,2.4));
 library=createNativeLibrary(publicRegistry,{baseURL:new URL('../public/assets/native/',location.href).href,cacheLimit:4});
 gl.domElement.addEventListener('pointerdown',e=>gl.domElement.setPointerCapture(e.pointerId));
 gl.domElement.addEventListener('pointermove',e=>{if(e.buttons===1){orbit[0]-=e.movementX*.011;orbit[1]=Math.max(-1.48,Math.min(1.48,orbit[1]+e.movementY*.011));render();}});
 new ResizeObserver(render).observe($('viewport'));
 return T;
 })().catch(e=>{init=null;throw e;});}
function disposeCurrent(){
 mixer?.stopAllAction();mixer=null;cancelAnimationFrame(last);last=0;
 if(overlay){overlay.removeFromParent();for(const m of overlay.children){m.geometry.dispose();m.material.dispose();}overlay=null;}
 current?.obj.traverse(x=>{if(x.isMesh)for(const m of [].concat(x.material))m.wireframe=false;});current?.dispose();current=null;
}
function render(){
 if(!current||!gl)return;const w=$('viewport').clientWidth,h=$('viewport').clientHeight;
 if(!w||!h)return;gl.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 const T=runtime,box=current.box,ctr=box.getCenter(new T.Vector3()),d=Math.max(box.getSize(new T.Vector3()).length(),.2)*1.35;
 camera.position.copy(ctr).add(new T.Vector3(Math.sin(orbit[0])*Math.cos(orbit[1]),Math.sin(orbit[1]),Math.cos(orbit[0])*Math.cos(orbit[1])).multiplyScalar(d));camera.lookAt(ctr);
 overlay.visible=$('bounds').checked;gl.render(scene,camera);
}
async function showModel(a,id){
 const run=++sequence;disposeCurrent();$('status').textContent='Loading model…';
 try {
  const T=await initialize(); let handle;
  if(id){const asset=await library.acquire(id);handle={obj:asset.root,clips:asset.clips??asset.animations??[],dispose:()=>{asset.root.removeFromParent();asset.dispose();}};}
  else {
   const {makeSiteLibrary}=await import('../game/src/world/native-sites.mjs');
   const sites=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});const site=sites.instantiate(proceduralSites[a.id]);
   handle={obj:site.group,clips:[],dispose:()=>{site.group.removeFromParent();sites.dispose();}};
  }
  if(run!==sequence){handle.dispose();return;}
  const obj=handle.obj;obj.updateMatrixWorld(true);handle.box=new T.Box3().setFromObject(obj,true);scene.add(obj);current=handle;
  pivot=obj.getWorldPosition(new T.Vector3());overlay=new T.Group();overlay.add(new T.Box3Helper(handle.box,0xc4f481),new T.AxesHelper(Math.max(.15,handle.box.getSize(new T.Vector3()).length()*.14)));overlay.children[1].position.copy(pivot);scene.add(overlay);
  options($('clip'),[['','None'],...handle.clips.map((c,i)=>[String(i),c.name])]);
  $('wire').checked=false;$('status').textContent=handle.box.getSize(new T.Vector3()).toArray().map(n=>n.toFixed(2)).join(' × ')+' m (X × Y × Z)';
  render();
 }catch(e){if(run===sequence)$('status').textContent=e.message;}
}
function select(a){
 selected=a;sequence++;disposeCurrent();$('name').textContent=a.name;
 $('details').textContent=`${a.id} · ${a.sourcePackage} · ${a.rightsStatus}`;
 const reps=(a.representations??[]).filter(r=>publicIds.has(r.id));
 const viewable=reps.length||proceduralSites[a.id];$('controls').hidden=!viewable;
 if(!viewable){$('status').textContent='Catalogued source; no standalone 3D inspector is configured for this factory.';return;}
 options($('variant'),reps.length?reps.map(r=>[r.id,r.id]):[['','Placed example']]);
 void showModel(a,$('variant').value);
}
function list(){
 const q=$('search').value.toLowerCase(), c=$('category').value;
 $('results').replaceChildren(...catalog.assets.filter(a=>(!c||a.category===c)&&[a.id,a.name,a.sourcePackage].some(x=>x.toLowerCase().includes(q))).map(a=>{
  const b=document.createElement('button');b.textContent=a.name;b.onclick=()=>{select(a);list();};b.setAttribute('aria-pressed',String(selected?.id===a.id));return b;
 }));
}
$('search').oninput=list;$('category').onchange=list;
$('variant').onchange=()=>showModel(selected,$('variant').value);
$('view').onchange=()=>{orbit=({Front:[0,0],Rear:[Math.PI,0],Side:[Math.PI/2,0],Top:[0,Math.PI/2-.01],'Three-quarter':[.95,.38]})[$('view').value];render();};
$('bounds').onchange=render;
$('wire').onchange=()=>{current?.obj.traverse(x=>{if(x.isMesh)for(const m of [].concat(x.material))m.wireframe=$('wire').checked;});render();};
$('clip').onchange=()=>{cancelAnimationFrame(last);mixer?.stopAllAction();mixer=null;if(!current||$('clip').value==='')return;
 mixer=new runtime.AnimationMixer(current.obj);mixer.clipAction(current.clips[Number($('clip').value)]).play();let then=performance.now();
 const frame=now=>{if(!mixer)return;mixer.update(Math.min((now-then)/1000,.15));then=now;render();last=requestAnimationFrame(frame);};last=requestAnimationFrame(frame);
};
list();
