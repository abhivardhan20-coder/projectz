const $=s=>document.getElementById(s);
const read=async url=>{const r=await fetch(url);if(!r.ok)throw Error(`Cannot load ${url}: ${r.status}`);return r.json();};
const catalog=await read('../game/data/assets/registry.json');
const publicRegistry=await read('../game/data/public-native-registry.json');
const publicIds=new Set(publicRegistry.assets.map(x=>x.id));
const proceduralSites={'architecture.house.factory':'A01','architecture.apartment.factory':'B01','architecture.utility.factory':'F01','retail.market.factory':'D01'};
const options=(select,values)=>select.replaceChildren(...values.map(([value,label])=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;}));
options($('category'),[['','All'],...new Set(catalog.assets.map(a=>a.category))].map(x=>Array.isArray(x)?x:[x,x]));
let selected, current, sequence=0, scene, gl, camera, ortho, grid, lights, runtime, library, overlay, colliderOverlay, mixer, pivot, orbit=[.95,.38], last=0, init;
function initialize(){return init??=(async()=>{
 const T=await import('../game/src/vendor/three.mjs');
 const {createNativeLibrary}=await import('../game/src/assets/native/native-library.mjs');
 runtime=T;gl=new T.WebGLRenderer({antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.5));gl.outputColorSpace=T.SRGBColorSpace;gl.toneMapping=T.ACESFilmicToneMapping;gl.domElement.setAttribute('aria-label','Asset model preview');$('viewport').append(gl.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x22322a);camera=new T.PerspectiveCamera(35,1,.02,1200);ortho=new T.OrthographicCamera(-1,1,1,-1,.02,1200);
 const sun=new T.DirectionalLight(0xfff0db,2.2);sun.position.set(4,7,3);const hemi=new T.HemisphereLight(0xe6f4ff,0x637051,2.4);lights={sun,hemi};grid=new T.GridHelper(100,100,0x689d9b,0x536e73);scene.add(sun,hemi,grid);
 library=createNativeLibrary(publicRegistry,{baseURL:new URL('../public/assets/native/',location.href).href,cacheLimit:4});
 gl.domElement.addEventListener('pointerdown',e=>gl.domElement.setPointerCapture(e.pointerId));
 gl.domElement.addEventListener('pointermove',e=>{if(e.buttons===1){$('view').value='Three-quarter';orbit[0]-=e.movementX*.011;orbit[1]=Math.max(-1.48,Math.min(1.48,orbit[1]+e.movementY*.011));render();}});
 new ResizeObserver(render).observe($('viewport'));
 return T;
 })().catch(e=>{init=null;throw e;});}
function disposeCurrent(){
 mixer?.stopAllAction();mixer=null;cancelAnimationFrame(last);last=0;
 if(colliderOverlay){colliderOverlay.removeFromParent();for(const m of colliderOverlay.children){m.geometry.dispose();m.material.dispose();}colliderOverlay=null;}
 $('measurements').textContent='';$('materials').textContent='';
 if(overlay){overlay.removeFromParent();for(const m of overlay.children){m.geometry.dispose();m.material.dispose();}overlay=null;}
 current?.obj.traverse(x=>{if(x.isMesh)for(const m of [].concat(x.material))m.wireframe=false;});current?.dispose();current=null;
}
function render(){
 if(!current||!gl)return;const w=$('viewport').clientWidth,h=$('viewport').clientHeight;
 if(!w||!h)return;gl.setSize(w,h,false);
 const T=runtime,box=current.box,ctr=box.getCenter(new T.Vector3()),span=Math.max(box.getSize(new T.Vector3()).length(),.2);
 const active=$('view').value==='Three-quarter'?camera:ortho;
 if(active===camera)camera.aspect=w/h;
 else{const half=.58*span,aspect=w/h;ortho.left=-half*Math.max(1,aspect);ortho.right=-ortho.left;ortho.bottom=-half*Math.max(1,1/aspect);ortho.top=-ortho.bottom;}
 active.updateProjectionMatrix();
 active.position.copy(ctr).add(new T.Vector3(Math.sin(orbit[0])*Math.cos(orbit[1]),Math.sin(orbit[1]),Math.cos(orbit[0])*Math.cos(orbit[1])).multiplyScalar(span*1.7));active.lookAt(ctr);
 const studio=$('lighting').value==='Studio';lights.sun.intensity=studio?2.2:.75;lights.hemi.intensity=studio?2.4:1.35;
 scene.background.set(studio?0x22322a:0x364753);grid.position.set(ctr.x,box.min.y-.01,ctr.z);
 // Measure the model without technical guides, then render the requested guides.
 grid.visible=false;overlay.visible=false;colliderOverlay.visible=false;
 gl.render(scene,active);
 const {calls,triangles}=gl.info.render;
 $('measurements').textContent=triangles.toLocaleString()+' visible triangles · '+calls+' draw calls · '+current.materials.length+' materials (gallery camera, before guides)';
 grid.visible=$('grid').checked;overlay.visible=$('bounds').checked;colliderOverlay.visible=$('collision').checked;
 if(grid.visible||overlay.visible||colliderOverlay.visible)gl.render(scene,active);
}
function buildColliderOverlay(T,handle){
 const overlay=new T.Group();
 // Only show real native shape descriptors; never present a render AABB as a collider.
 for(const c of (handle.collision??[]).slice(0,800)){
  const center=c.center,size=c.size??c.halfSize?.map(v=>2*v);
  if(!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite)||!Array.isArray(size)||size.length!==3||!size.every(v=>Number.isFinite(v)&&v>0))continue;
  const box=new T.BoxGeometry(...size),edges=new T.EdgesGeometry(box);box.dispose();
  const mesh=new T.LineSegments(edges,new T.LineBasicMaterial({color:0xfabe65}));
  mesh.position.fromArray(center);
  if(Array.isArray(c.quaternion)&&c.quaternion.length===4&&c.quaternion.every(Number.isFinite))mesh.quaternion.fromArray(c.quaternion);
  else if(Number.isFinite(c.yaw))mesh.rotation.y=c.yaw;
  overlay.add(mesh);
 }
 handle.obj.add(overlay);
 return overlay;
}

async function showModel(a,id){
 const run=++sequence;disposeCurrent();$('status').textContent='Loading model…';
 try {
  const T=await initialize(); let handle;
  if(id){const asset=await library.acquire(id);handle={obj:asset.root,clips:asset.clips??asset.animations??[],dispose:()=>{asset.root.removeFromParent();asset.dispose();}};}
  else {
   const {makeSiteLibrary}=await import('../game/src/world/native-sites.mjs');
   const sites=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'});let site;
   try{site=sites.instantiate(proceduralSites[a.id]);}catch(error){sites.dispose();throw error;}
   handle={obj:site.group,clips:[],collision:site.collision(),dispose:()=>{site.group.removeFromParent();sites.dispose();}};
  }
  if(run!==sequence){handle.dispose();return;}
  const obj=handle.obj;obj.updateMatrixWorld(true);handle.box=new T.Box3().setFromObject(obj,true);scene.add(obj);current=handle;
  pivot=obj.getWorldPosition(new T.Vector3());overlay=new T.Group();overlay.add(new T.Box3Helper(handle.box,0xc4f481),new T.AxesHelper(Math.max(.15,handle.box.getSize(new T.Vector3()).length()*.14)));overlay.children[1].position.copy(pivot);scene.add(overlay);
  colliderOverlay=buildColliderOverlay(T,handle);
  $('collision').disabled=!colliderOverlay.children.length;
  $('collision').title=$('collision').disabled?'No native collider descriptors available for this selector':'Native collision boxes';
  const names=new Set();obj.traverse(n=>{if(n.isMesh)for(const m of [].concat(n.material))if(m)names.add(m);});
  handle.materials=[...names].map(m=>m.name||m.type).sort();
  $('materials').textContent=handle.materials.length?'Materials: '+[...new Set(handle.materials)].join(', '):'No mesh material data.';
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
for(const id of ['bounds','lighting','grid','collision'])$(id).onchange=render;
$('wire').onchange=()=>{current?.obj.traverse(x=>{if(x.isMesh)for(const m of [].concat(x.material))m.wireframe=$('wire').checked;});render();};
$('clip').onchange=()=>{cancelAnimationFrame(last);mixer?.stopAllAction();mixer=null;if(!current||$('clip').value==='')return;
 mixer=new runtime.AnimationMixer(current.obj);mixer.clipAction(current.clips[Number($('clip').value)]).play();let then=performance.now();
 const frame=now=>{if(!mixer)return;mixer.update(Math.min((now-then)/1000,.15));then=now;render();last=requestAnimationFrame(frame);};last=requestAnimationFrame(frame);
};
list();
