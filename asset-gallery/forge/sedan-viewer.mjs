import * as T from '../../game/src/vendor/three.mjs';
import {createSedan} from '../../game/src/assets/vehicles/sedan.mjs';
const $=id=>document.getElementById(id),canvas=$('view'),stats=$('stats');
try{
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 const scene=new T.Scene();scene.background=new T.Color(0xe0e4e2);
 const model=createSedan(T);scene.add(model.group);
 const hemi=new T.HemisphereLight(0xf6fbff,0x5d6861,2),key=new T.DirectionalLight(0xfff4e6,3.3),fill=new T.DirectionalLight(0xc8ddff,1.0);key.position.set(3,5,4);fill.position.set(-4,4,-3);scene.add(hemi,key,fill);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const ctx=shadowCanvas.getContext('2d');const fade=ctx.createRadialGradient(64,64,18,64,64,62);
 fade.addColorStop(0,'rgba(24,37,33,.36)');fade.addColorStop(.64,'rgba(24,37,33,.19)');fade.addColorStop(1,'rgba(24,37,33,0)');
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const shadeTexture=new T.CanvasTexture(shadowCanvas),shade=new T.Mesh(new T.PlaneGeometry(3.9,6.5),new T.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.position.y=-.007;scene.add(shade);
 const grid=new T.GridHelper(12,24,0x617272,0xb5c0bb);grid.position.y=-.012;scene.add(grid);
 const boxes=new T.Group();boxes.visible=false;
 for(const c of model.colliders){const base=new T.BoxGeometry(...c.size),edges=new T.EdgesGeometry(base);base.dispose();const child=new T.LineSegments(edges,new T.LineBasicMaterial({color:0xd27017,depthTest:false}));child.position.fromArray(c.center);boxes.add(child);}scene.add(boxes);
 const ortho=new T.OrthographicCamera(-3,3,2,-2,.03,80),persp=new T.PerspectiveCamera(40,1,.03,80);
 const target=new T.Vector3(0,.66,0);const presets={perspective:[.72,1.15],front:[0,Math.PI/2],rear:[Math.PI,Math.PI/2],side:[Math.PI/2,Math.PI/2],top:[0,.001]};
 let yaw=.72,phi=1.15,mode='perspective',distance=8,cam=persp,last=performance.now(),nextStats=0,drag=null;
 function placeCamera(){
  const aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight);persp.aspect=aspect;persp.updateProjectionMatrix();
  const span=distance*.34;ortho.left=-span*aspect;ortho.right=span*aspect;ortho.top=span;ortho.bottom=-span;ortho.updateProjectionMatrix();
  cam=mode==='perspective'?persp:ortho;
  cam.position.setFromSpherical(new T.Spherical(distance,phi,yaw)).add(target);cam.lookAt(target);
 }
 function view(m){
  mode=m;[yaw,phi]=presets[m];distance=8;target.set(0,.66,0);
  document.querySelectorAll('[data-camera]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.camera===mode)));placeCamera();
 }
 document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>view(b.dataset.camera));$('reset').onclick=()=>view('perspective');view(mode);
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,()=>{drag=null;});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  if(drag.pan){target.addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),-dx*distance*.0017);target.addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1),dy*distance*.0017);}
  else{yaw-=dx*.008;phi=T.MathUtils.clamp(phi-dy*.008,.002,Math.PI-.002);}
  placeCamera();});
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),2,16);placeCamera();},{passive:false});
 const names={doorFL:'Front left',doorFR:'Front right',doorRL:'Rear left',doorRR:'Rear right',hood:'Hood',trunk:'Trunk'};
 for(const id of model.actuators){const b=document.createElement('button');b.textContent=names[id]??id;b.dataset.actuator=id;b.setAttribute('aria-pressed','false');b.onclick=()=>{const open=b.getAttribute('aria-pressed')!=='true';model.setActuator(id,+open);b.setAttribute('aria-pressed',String(open));};$('actuation').append(b);}
 const info=new Map(),indexComponents=()=>{info.clear();const c=$('component');c.length=1;model.group.children.filter(x=>x.name).forEach((x,i)=>{const k=String(i);info.set(k,x);c.add(new Option(x.name,k));});};
 indexComponents();$('component').onchange=()=>{for(const [k,x] of info)x.visible=!$('component').value||$('component').value===k;};
 $('wire').onchange=()=>model.group.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.wireframe=$('wire').checked;});
 $('collision').onchange=()=>{boxes.visible=$('collision').checked;};$('grid').onchange=()=>{grid.visible=$('grid').checked;};
 $('steer').oninput=()=>model.setSteering(+$('steer').value);$('speed').oninput=()=>model.setWheelSpeed(+$('speed').value);
 $('wipers').onchange=()=>model.setWipers($('wipers').checked);
 const lights=()=>model.setLights({headlights:$('headlights').checked,brake:$('brake').checked,indicator:$('signals').value});
 for(const id of ['headlights','brake','signals'])$(id).onchange=lights;
 $('lod').onchange=()=>{model.setLOD(+$('lod').value);indexComponents();$('wire').onchange();};$('condition').onchange=()=>model.setCondition($('condition').value);
 $('capture').onclick=()=>{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='projectz-f28-'+mode+'.png';a.click();};
 const measure=()=>{const geometries=new Set(),materials=new Set();let meshes=0;model.group.traverseVisible(o=>{if(o.isMesh){meshes++;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  const buffers=new Set();let vertices=0;for(const g of geometries){vertices+=g.attributes.position?.count??0;for(const a of [...Object.values(g.attributes),g.index])if(a?.array)buffers.add(a.array);}
  return {renderer:{...renderer.info.render},meshes,materialCount:materials.size,uniqueVertices:vertices,geometryBytes:[...buffers].reduce((n,a)=>n+a.byteLength,0),buffer:[canvas.width,canvas.height],state:model.serialize()};
 };
 const resize=()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);placeCamera();};
 new ResizeObserver(resize).observe(canvas);resize();
 const frames=[];window.forgeSedanDiagnostics=()=>({...measure(),frameMs:frames.slice()});
 let request;
 function frame(now){const dt=Math.min(.08,(now-last)/1000);if(now>last){frames.push(now-last);if(frames.length>180)frames.shift();}last=now;model.update(dt);renderer.render(scene,cam);
  if(now>=nextStats){nextStats=now+240;const a=measure(),d=model.metadata.dimensions;stats.textContent=d.length+' × '+d.width+' × '+d.height+' m (body)\n'+a.renderer.triangles.toLocaleString()+' triangles · '+a.renderer.calls+' draw calls\n'+a.uniqueVertices.toLocaleString()+' unique vertices · '+a.materialCount+' materials\n'+Math.round(a.geometryBytes/1024)+' KiB geometry buffers';}
  request=requestAnimationFrame(frame);
 }
 request=requestAnimationFrame(frame);window.addEventListener('pagehide',()=>{cancelAnimationFrame(request);model.dispose();shade.geometry.dispose();shade.material.dispose();shadeTexture.dispose();boxes.traverse(o=>{if(o.isLine){o.geometry.dispose();o.material.dispose();}});grid.geometry.dispose();grid.material.dispose();renderer.dispose();},{once:true});canvas.dataset.ready='true';
}catch(error){$('error').textContent='WebGL2 viewer unavailable: '+error.message;console.error(error);}
