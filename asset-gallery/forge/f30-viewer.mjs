import * as T from '../../game/src/vendor/three.mjs';
import {createDeliveryVan, createUtilityTruck} from '../../game/src/assets/vehicles/commercial.mjs';
const $=s=>document.getElementById(s),canvas=$('view'),forms={van:createDeliveryVan,utility:createUtilityTruck};
let studio;
$('launch').onclick=()=>{
 $('status').textContent='Opening model…';
 try{
  studio??=start();
  studio.paint();
  if(!studio.diagnostics().render.triangles)throw Error('No native triangles');
  $('preview').hidden=true;$('photos').hidden=false;$('status').textContent='';studio.play();
 }catch(e){$('error').textContent=String(e.message??e);$('status').textContent='Interactive 3D could not start. The rendered views are still available.';}
};
$('photos').onclick=()=>{$('preview').hidden=false;$('photos').hidden=true;studio?.pause();};

function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;
 const scene=new T.Scene();scene.background=new T.Color(0xe2e6e4);
 const grid=new T.GridHelper(14,28,0x829691,0xc2ccca);grid.position.y=-.012;scene.add(grid);
 const fill=new T.HemisphereLight(0xf7fcfd,0x5c6761,2.15),key=new T.DirectionalLight(0xffeddc,3),rim=new T.DirectionalLight(0xc2dbfe,1.0);
 key.position.set(3,6,5);rim.position.set(-4,3,-3);scene.add(fill,key,rim);
 const photoShadow=document.createElement('canvas');photoShadow.width=photoShadow.height=128;
 const ctx=photoShadow.getContext('2d'),ramp=ctx.createRadialGradient(64,64,15,64,64,62);
 for(const [a,b] of [[0,'rgba(41,54,50,.44)'],[.58,'rgba(41,54,50,.24)'],[1,'rgba(41,54,50,0)']])ramp.addColorStop(a,b);
 ctx.fillStyle=ramp;ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(photoShadow),shadow=new T.Mesh(new T.PlaneGeometry(4.1,7.6),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.006;scene.add(shadow);
 const boxes=new T.Group();boxes.visible=false;scene.add(boxes);
 const center=new T.Vector3(0,.84,0),pCamera=new T.PerspectiveCamera(40,1,.04,80),oCamera=new T.OrthographicCamera(-3,3,2,-2,.04,80);
 const views={perspective:[.77,1.12],front:[0,Math.PI/2],rear:[Math.PI,Math.PI/2],cargo:[2.47,1.18],side:[Math.PI/2,Math.PI/2],top:[0,.002]},components=new Map();
 let which='perspective',vehicle='van',yaw=.77,polar=1.12,distance=8.6,camera=pCamera,drag,model,frame,playing=false,last=0,nextReport=0;
 function aim(){
  const aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight),half=distance*.277;
  pCamera.aspect=aspect;pCamera.updateProjectionMatrix();oCamera.left=-aspect*half;oCamera.right=aspect*half;oCamera.top=half;oCamera.bottom=-half;oCamera.updateProjectionMatrix();
  camera=['perspective','cargo'].includes(which)?pCamera:oCamera;camera.position.setFromSpherical(new T.Spherical(distance,polar,yaw)).add(center);camera.lookAt(center);
 }
 function select(name){which=name;[yaw,polar]=views[name];distance=vehicle==='van'?(name==='cargo'?9.7:8.5):(name==='cargo'?7.8:6.7);center.set(0,vehicle==='van'?1.16:.82,0);aim();draw();}
 function clearBoxes(){for(const o of boxes.children.slice()){boxes.remove(o);o.geometry.dispose();o.material.dispose();}}
 function labels(){
  $('isolation').length=1;components.clear();model.group.children.forEach((o,i)=>{if(o.name){components.set(String(i),o);$('isolation').add(new Option(o.name,String(i)));}});
 }
 const actuatorNames={slide:'Sliding door',rearLeft:'Left rear door',rearRight:'Right rear door',dropside:'Bed side gate',toolbox:'Toolbox lid',doorFL:'Cab left',doorFR:'Cab right',doorRL:'Rear left',doorRR:'Rear right',hood:'Hood',hatch:'Hatch',tailgate:'Tailgate',trunk:'Trunk',benchFold:'Fold rear bench',spareCover:'Spare cover'};
 function choose(k){
  const next=forms[k](T,{lod:+$('lod').value});if(model){scene.remove(model.group);model.dispose();}
  model=next;vehicle=k;scene.add(model.group);clearBoxes();
  for(const b of model.colliders){const solid=new T.BoxGeometry(...b.size),edges=new T.EdgesGeometry(solid);solid.dispose();const o=new T.LineSegments(edges,new T.LineBasicMaterial({color:0xe48622,depthTest:false}));o.position.fromArray(b.center);boxes.add(o);}
  $('doors').replaceChildren(Object.assign(document.createElement('legend'),{textContent:'Openings'}));
  for(const s of model.actuators){const button=document.createElement('button');button.dataset.actuator=s;button.textContent=actuatorNames[s]??s;button.setAttribute('aria-pressed','false');button.onclick=()=>{const open=button.getAttribute('aria-pressed')==='false';model.setActuator(s,+open);button.setAttribute('aria-pressed',String(open));};$('doors').append(button);}
  labels();select('perspective');setControl();draw();
 }
 const size=()=>{renderer.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false);aim();};
 function diagnostics(){
  let meshes=0;const geometries=new Set(),materials=new Set(),buffers=new Set();model.group.traverseVisible(o=>{if(!o.isMesh)return;meshes++;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
  for(const g of geometries)for(const a of [g.index,...Object.values(g.attributes)])if(a?.array)buffers.add(a.array);
  return {vehicle,state:model.serialize(),render:{...renderer.info.render},buffer:[canvas.width,canvas.height],modelMeshes:meshes,materials:materials.size,uniqueVertices:[...geometries].reduce((n,g)=>n+(g.attributes.position?.count??0),0),geometryBytes:[...buffers].reduce((n,a)=>n+a.byteLength,0)};
 }
 function draw(){if(!model)return;renderer.render(scene,camera);}
 function tick(now){const dt=last?Math.min(.08,(now-last)/1000):0;last=now;model.update(dt);draw();
  if(now>=nextReport){const d=diagnostics(),s=model.metadata.dimensions;$('measure').textContent=s.length+' × '+s.width+' × '+s.height+' m\n'+d.render.triangles.toLocaleString()+' tris · '+d.render.calls+' calls\n'+(d.geometryBytes/1024).toFixed(0)+' KiB model buffers';nextReport=now+250;}
  if(playing)frame=requestAnimationFrame(tick);
 }
 function setControl(){
  model.setSteering(+$('steer').value);model.setWheelSpeed(+$('speed').value);
  model.setWipers?.($('wipers').checked);model.setLights({headlights:$('lamps').checked,brake:$('brake').checked,indicator:$('signals').value});
  model.group.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.wireframe=$('wire').checked;});
 }
 for(const e of document.querySelectorAll('[data-camera]'))e.onclick=()=>select(e.dataset.camera);
 $('reset').onclick=()=>select('perspective');$('vehicle').onchange=()=>choose($('vehicle').value);
 $('lod').onchange=()=>{model.setLOD(+$('lod').value);labels();setControl();draw();};
 $('isolation').onchange=()=>{for(const [k,o] of components)o.visible=!$('isolation').value||k===$('isolation').value;};
 for(const k of ['steer','speed','lamps','brake','wipers','signals','wire'])$(k).oninput=setControl;
 $('grid').onchange=()=>{grid.visible=$('grid').checked;};$('collision').onchange=()=>{boxes.visible=$('collision').checked;};
 $('capture').onclick=()=>{draw();const a=document.createElement('a');a.download='PZ-F30-'+vehicle+'-'+which+'.png';a.href=canvas.toDataURL('image/png');a.click();};
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2};canvas.setPointerCapture(e.pointerId);};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(drag.pan){center.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),-x*.012);center.addScaledVector(new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),y*.012);}else{yaw-=x*.008;polar=T.MathUtils.clamp(polar-y*.008,.002,Math.PI-.002);}aim();};
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),2.5,18);aim();},{passive:false});
 const resize=new ResizeObserver(size);resize.observe(canvas);size();choose(vehicle);window.f30Diagnostics=diagnostics;
 return {diagnostics,paint:draw,play(){if(!playing){playing=true;frame=requestAnimationFrame(tick);}},pause(){playing=false;last=0;cancelAnimationFrame(frame);}};
}
