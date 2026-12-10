import * as T from '../../game/src/vendor/three.mjs';
import {createAbandonedSUV,VEHICLE_CONDITION_PRESETS} from '../../game/src/assets/vehicles/abandoned-vehicle.mjs';

const $=id=>document.getElementById(id),canvas=$('view');
let studio;
$('launch').onclick=()=>{
 try{
  studio??=start();studio.paint();
  if(!studio.diagnostics().render.triangles)throw Error('Native vehicle mesh did not draw');
  $('preview').hidden=true;$('photos').hidden=false;$('status').textContent='';studio.play();
 }catch(e){$('status').textContent='Interactive 3D could not start. The rendered views are still available.';console.warn(e);}
};
$('photos').onclick=()=>{studio?.pause();$('preview').hidden=false;$('photos').hidden=true;};

function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 const scene=new T.Scene();scene.background=new T.Color(0xced7d2);
 const grid=new T.GridHelper(14,28,0x8e9d96,0xafb9b0);grid.position.y=-.014;scene.add(grid);
 const hemi=new T.HemisphereLight(0xf3fafb,0x4d5444,2),sun=new T.DirectionalLight(0xffe8ce,3.6),rim=new T.DirectionalLight(0xd7edfe,1.1);
 sun.position.set(-3,6,5);rim.position.set(4,3,-3);scene.add(hemi,sun,rim);
 const groundShape=document.createElement('canvas');groundShape.width=groundShape.height=128;
 const ctx=groundShape.getContext('2d'),ramp=ctx.createRadialGradient(64,64,8,64,64,62);
 for(const [at,shade] of [[0,'rgba(40,48,35,.46)'],[.54,'rgba(36,45,37,.25)'],[1,'rgba(36,45,37,0)']])ramp.addColorStop(at,shade);
 ctx.fillStyle=ramp;ctx.fillRect(0,0,128,128);
 const ground=new T.Mesh(new T.PlaneGeometry(4.38,6.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(groundShape),transparent:true,depthWrite:false}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.008;scene.add(ground);
 const v=createAbandonedSUV(T),center=new T.Vector3(),camera=new T.PerspectiveCamera(39,1,.04,70);scene.add(v.group);
 const cameraViews={front:[-.84,1.20,8.9,0,.81,.24],side:[-Math.PI/2,Math.PI/2,9.1,0,.83,0],
  rear:[-2.37,1.23,8.25,0,.79,-.07],hub:[-1.96,1.31,3.55,-.58,.57,-1.33],glass:[-.51,1.07,4.05,0,1.21,.53]};
 let yaw,polar,dist,frame,playing=false,drag,nextReport=0,last=0;
 function aim(){camera.position.setFromSpherical(new T.Spherical(dist,polar,yaw)).add(center);camera.lookAt(center);}
 function snap(key){const [a,b,c,x,y,z]=cameraViews[key];yaw=a;polar=b;dist=c;center.set(x,y,z);aim();paint();}
 function sync(){
  const s=v.serialize().condition;
  for(const k of ['weather','glazing','tireFL','tireRL'])$(k).value=s[k];
  $('fender').checked=s.fender==='dented';$('bumper').checked=s.bumper==='detached';$('door').checked=s.driverDoor==='ajar';
 }
 function read(){
  v.setCondition({...v.serialize().condition,
   weather:$('weather').value,glazing:$('glazing').value,tireFL:$('tireFL').value,tireRL:$('tireRL').value,
   fender:$('fender').checked?'dented':'intact',bumper:$('bumper').checked?'detached':'attached',driverDoor:$('door').checked?'ajar':'closed'});
 }
 function paint(){renderer.render(scene,camera);}
 function diagnostics(){return {state:v.serialize(),components:v.inspect(),render:{...renderer.info.render},buffer:[canvas.width,canvas.height],camera:{yaw,polar,distance:dist}};}
 function animate(time){
  v.update(last?Math.min(.08,(time-last)/1000):0);last=time;paint();
  if(time>=nextReport){const d=diagnostics();$('measure').textContent=d.render.triangles.toLocaleString()+' triangles\n'+d.render.calls+' draw calls · '+d.buffer.join(' × ');nextReport=time+350;}
  if(playing)frame=requestAnimationFrame(animate);
 }
 for(const id of ['weather','glazing','tireFL','tireRL','fender','bumper','door'])$(id).onchange=()=>{read();paint();};
 $('lod').onchange=()=>{v.setLOD(+$('lod').value);paint();};$('grid').onchange=()=>{grid.visible=$('grid').checked;paint();};
 for(const o of document.querySelectorAll('[data-preset]'))o.onclick=()=>{v.setCondition(VEHICLE_CONDITION_PRESETS[o.dataset.preset]);sync();paint();};
 for(const o of document.querySelectorAll('[data-camera]'))o.onclick=()=>snap(o.dataset.camera);
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};canvas.onpointermove=e=>{
  if(!drag)return;const x=e.clientX-drag[0],y=e.clientY-drag[1];drag=[e.clientX,e.clientY];
  yaw-=x*.008;polar=T.MathUtils.clamp(polar-y*.008,.09,Math.PI/2-.006);aim();
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();dist=T.MathUtils.clamp(dist*Math.exp(e.deltaY*.001),2.8,16);aim();},{passive:false});
 function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(canvas);resize();sync();snap('front');window.f31Diagnostics=diagnostics;
 return {diagnostics,paint,play(){if(!playing){playing=true;frame=requestAnimationFrame(animate);}},pause(){playing=false;last=0;cancelAnimationFrame(frame);}};
}
