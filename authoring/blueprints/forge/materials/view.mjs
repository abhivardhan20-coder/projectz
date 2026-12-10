import * as T from '../../../../game/src/vendor/three.mjs';
import {createForgeMaterialPool,forgeMaterialIds,forgeMaterialSpecs} from '../../../../game/src/assets/materials/forge-pbr.mjs';
const $=id=>document.getElementById(id),canvas=$('view');
const names=id=>id.replaceAll('_',' ');
for(const id of forgeMaterialIds){$('surface').add(new Option(names(id),id));const li=document.createElement('li');li.textContent=names(id);$('legend').append(li);}
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new T.Scene(),group=new T.Group();
scene.background=new T.Color('#202424');scene.add(group,new T.HemisphereLight(0xf0f6ff,0x9a8775,1.65));
const key=new T.DirectionalLight(0xffe6cd,2.35);key.position.set(-3,6,5);scene.add(key);
const fill=new T.DirectionalLight(0xb3dafa,.85);fill.position.set(4,-.4,3);scene.add(fill);
const glassBackdrop=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
const pool=createForgeMaterialPool(T,{size:128,idleLimit:24}),orth=new T.OrthographicCamera(-3,3,2,-2,.1,100),
 pers=new T.PerspectiveCamera(40,1,.1,100);let models=[],yaw=.12,pitch=.27,zoom=1,stats={};
function paint(){
 const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);
 const single=$('surface').value,cam=$('lens').value==='orthographic'?orth:pers;
 const vertical=single?.75:1.93,half=Math.max(vertical,(single?1.0:3.12)*h/w)/zoom;
 orth.top=half;orth.bottom=-half;orth.left=-half*w/h;orth.right=half*w/h;orth.updateProjectionMatrix();
 pers.aspect=w/h;pers.zoom=zoom;pers.updateProjectionMatrix();
 const d=single?3.0:5.5;
 cam.position.set(d*Math.sin(yaw)*Math.cos(pitch), d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch));
 cam.lookAt(0,0,0);renderer.render(scene,cam);
 stats={...pool.stats(),meshes:group.children.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  textureResources:renderer.info.memory.textures,drawingBuffer:[canvas.width,canvas.height],webgl:renderer.getContext() instanceof WebGL2RenderingContext};
 $('metrics').textContent=[stats.drawingBuffer.join('×')+' fixed buffer',stats.calls+' draw calls',stats.triangles.toLocaleString()+' submitted triangles',stats.textures+' pooled maps'].filter(Boolean).join(' · ');
}
function mesh(id,x,y,scale,kind){
 const opts={wetness:+$('wet').value,wear:+$('wear').value,detail:$('detail').value},q=pool.acquire(id,opts);
 const glass=id.endsWith('_glass'),geo=kind==='sphere'?new T.SphereGeometry(.33*scale,36,23):new T.BoxGeometry(.78*scale,.64*scale,glass?.06*scale:.18*scale,2,2,1);
 if(kind==='slab'){const uv=geo.attributes.uv,[mx,my]=forgeMaterialSpecs[id].tileMetres;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.78*scale/mx,uv.getY(i)*.64*scale/my);
 }
 const material=$('wire').checked?q.material.clone():q.material;if(material!==q.material)material.wireframe=true;
 const m=new T.Mesh(geo,material);m.position.set(x,y,0);m.rotation.set(kind==='slab'?(glass?-.10:-.22):0,kind==='slab'?(glass?.16:.30):0,.015);
 m.name=id;group.add(m);models.push({m,q,cloned:material!==q.material});
 if(glass){
  // Contrast target behind glass testing the opacity appearance, not refraction.
  const bg=new T.PlaneGeometry(.72*scale,.58*scale,6,6);
  const color=[],attr=bg.attributes.position,c=new T.Color();
  for(let i=0;i<attr.count;i++){c.set(Math.abs(Math.round(attr.getX(i)*12)+Math.round(attr.getY(i)*12))%2?0x374847:0xc1a277);color.push(c.r,c.g,c.b);}
  bg.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const backing=new T.Mesh(bg,glassBackdrop);backing.position.set(x,y,-.11*scale);group.add(backing);models.push({m:backing});
 }
}
function rebuild(){
 for(const {m,q,cloned} of models){m.removeFromParent();m.geometry.dispose();if(cloned)m.material.dispose();q?.release();}
 models=[];const active=$('surface').value;
 if(active){mesh(active,-.53,0,1.2,'slab');mesh(active,.55,0,1.12,active.endsWith('_glass')?'slab':'sphere');}
 else forgeMaterialIds.forEach((id,i)=>mesh(id,(i%6-2.5)*.98,(1.5-Math.floor(i/6))*.87,1,'slab'));
 $('legend').hidden=!!active;$('wetValue').value=$('wet').value;$('wearValue').value=$('wear').value;paint();
}
for(const id of ['surface','wet','wear','detail','wire'])$(id).oninput=rebuild;
$('lens').onchange=paint;
function reset(){yaw=.12;pitch=.27;zoom=1;paint();}
$('reset').onclick=reset;
$('save').onclick=()=>{const a=document.createElement('a');a.download='PZ-L66-materials.png';a.href=canvas.toDataURL();a.click();};
let held=null;
canvas.addEventListener('pointerdown',e=>{held=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointerup',()=>held=null);canvas.addEventListener('pointercancel',()=>held=null);
canvas.addEventListener('pointermove',e=>{if(!held)return;yaw+=(held[0]-e.clientX)*.009;pitch=Math.max(-.4,Math.min(1.1,pitch+(e.clientY-held[1])*.009));held=[e.clientX,e.clientY];paint();});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.45,Math.min(2.6,zoom*Math.exp(-e.deltaY*.0014)));paint();},{passive:false});
new ResizeObserver(paint).observe(canvas);rebuild();
window.forgeMaterialViewerStats=()=>({...stats});
