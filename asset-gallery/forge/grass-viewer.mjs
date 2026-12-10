import * as T from '../../game/src/vendor/three.mjs';
import {createForgeGrassKit,forgeGrassPresets} from '../../game/src/assets/environment/vegetation/grassland/forge-clumps.mjs';

const $=id=>document.getElementById(id),canvas=$('view');
try{
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const scene=new T.Scene();scene.background=new T.Color(0xe7eadc);
 const key=new T.DirectionalLight(0xfff3dd,2.8);key.position.set(-1.2,2.2,1.5);
 scene.add(key,new T.HemisphereLight(0xf6fff6,0x73836a,2.1));
 const plate=new T.Mesh(new T.PlaneGeometry(.8,.8),new T.MeshStandardMaterial({color:0xa29b7d,roughness:.93}));
 plate.rotation.x=-Math.PI/2;plate.position.y=-.006;scene.add(plate);
 const grid=new T.GridHelper(1,10,0x64745a,0xb4bfaa);grid.position.y=-.004;scene.add(grid);
 const kit=createForgeGrassKit(T),pan=new T.Vector3(0,.18,0);
 const pCam=new T.PerspectiveCamera(38,1,.02,40),oCam=new T.OrthographicCamera(-1,1,1,-1,.02,40);
 const settings={front:[0,Math.PI/2],side:[Math.PI/2,Math.PI/2],rear:[Math.PI,Math.PI/2],top:[0,.003],perspective:[.72,1.12]};
 let yaw=.72,phi=1.12,distance=1.95,mode='perspective',camera=pCam,mesh=null,drag=null,last=performance.now(),nextStats=0,raf;
 function place(){
  const aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight);
  pCam.aspect=aspect;pCam.updateProjectionMatrix();const half=distance*.29;
  oCam.left=-half*aspect;oCam.right=half*aspect;oCam.top=half;oCam.bottom=-half;oCam.updateProjectionMatrix();
  camera=mode==='perspective'?pCam:oCam;
  camera.position.setFromSpherical(new T.Spherical(distance,phi,yaw)).add(pan);camera.lookAt(pan);
 }
 function look(m){mode=m;[yaw,phi]=settings[m];distance=1.95;pan.set(0,.18,0);place();}
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>look(b.dataset.view);
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointerup',()=>{drag=null;});canvas.addEventListener('pointercancel',()=>{drag=null;});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.008;phi=T.MathUtils.clamp(phi-(e.clientY-drag[1])*.008,.01,Math.PI-.01);drag=[e.clientX,e.clientY];place();});
 canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),.65,5);place();},{passive:false});
 const sizes=()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);place();};new ResizeObserver(sizes).observe(canvas);sizes();
 for(const p of forgeGrassPresets){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;$('specimen').append(o);}
 $('specimen').value='meadow';
 function rebuild(){mesh?.dispose();mesh=kit.create($('specimen').value,{lod:+$('lod').value});scene.add(mesh.group);}
 $('specimen').onchange=rebuild;$('lod').onchange=()=>mesh.setLOD(+$('lod').value);
 $('wire').onchange=()=>{for(const m of kit.library.materials)m.wireframe=$('wire').checked;};
 $('grid').onchange=()=>{grid.visible=$('grid').checked;};
 function strike(kind){kit.field.stamp({x:0,z:0,radius:kind==='trample'?.32:.29,strength:1,dx:1,dz:.4,kind,dt:.35});}
 $('trample').onclick=()=>strike('trample');$('cut').onclick=()=>strike('cut');$('reset').onclick=()=>kit.field.clear();
 $('capture').onclick=()=>{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='projectz-g33-'+mesh.metadata.id+'-'+mode+'.png';a.click();};
 rebuild();
 const intervals=[];
 function diagnostics(){let cutCells=0,compression=0;for(const v of kit.field.active.values()){if(v.cut<.97)cutCells++;compression=Math.max(compression,v.crush);}return {cutCells,compression,asset:mesh.metadata.id,lod:mesh.metadata.lod,field:kit.field.active.size,fieldAtlasBytes:kit.field.data.byteLength+kit.library.atlasCanvas.width*kit.library.atlasCanvas.height*4,patch:mesh.metadata.counts,submitted:{...renderer.info.render},buffer:[canvas.width,canvas.height],intervals:intervals.slice()};}
 function frame(now){
  if(now>last){intervals.push(now-last);if(intervals.length>120)intervals.shift();}
  kit.library.setWind(+$('wind').value,.4,.18);kit.library.update(Math.min(.1,(now-last)/1000));last=now;
  renderer.render(scene,camera);
  if(now>=nextStats){nextStats=now+240;const d=diagnostics();$('stats').textContent='LOD '+d.lod+' · '+d.patch.instances+' plants in '+d.patch.drawCalls+' instanced draws\n'+d.patch.triangles.toLocaleString()+' grass triangles · '+d.field+' active field cells\n'+Math.round(d.fieldAtlasBytes/1024)+' KiB shared field/atlas CPU texels';}
  canvas.dataset.ready='true';raf=requestAnimationFrame(frame);
 }
 window.forgeGrassDiagnostics=diagnostics;
 raf=requestAnimationFrame(frame);
 window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);kit.dispose();grid.geometry.dispose();grid.material.dispose();plate.geometry.dispose();plate.material.dispose();renderer.dispose();},{once:true});
}catch(error){$('message').textContent=error.message;console.error(error);}
