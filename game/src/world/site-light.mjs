/* Aperture irradiance proxy for the nearest occupied room. One bounded,
 * unshadowed emitter for the entire world. No changes to the site's lamps. */
import * as T from '../vendor/three.mjs';
const openings=new WeakMap();
function collect(site){
 if(openings.has(site))return openings.get(site);
 const group=site.group,model=group.userData.houseModel,points=[];
 if(model){
  for(const a of group.userData.anchors??[]){
   if(!model.interactions.get(a.id)?.type.startsWith('W'))continue;
   const [x,y,z]=a.position,[nx,,nz]=a.direction;
   points.push([x-nx*.36,y+a.height*.56,z-nz*.36]);
  }
 }else if(site.id==='C01'){
  for(const x of [-6.4,5.9])points.push([x,1.82,-4.4]);
  for(const x of [-6.6,-2.2,2.2,6.6])points.push([x,1.86,4.4]);
 }else if(group.floorStats){
  for(const a of group.model.components)if(a.kind==='window'&&Number.isFinite(a.x+a.y+a.z))points.push([a.x*.97,a.y+.65,a.z*.96]);
 }else if(site.id==='D01'){
  for(const x of [-14,-9,-4,1])points.push([x,2.8,-11.3]);
 }else if(site.id==='E01')points.push([-8.85,1.68,-11.1],[-6,1.95,11.1]);
 const world=points.map(p=>new T.Vector3(...site.localToWorld(p)));
 openings.set(site,world);return world;
}
export function createWindowLight(parent){
 const source=new T.PointLight(0xffebcd,0,7.4,1.55);
 source.name='Daylight bounce';source.visible=false;parent.add(source);
 let last=null;
 function update(active,camera,env){
  if(!camera)return;
  const eye=camera.position,day=env?.daylight??0;
  let closest=null,dist=7.4,owner=null;
  if(day>.001)for(const site of active){
   if(!site.bounds.containsPoint(eye))continue;
   for(const p of collect(site)){
    const d=p.distanceTo(eye);
    if(Math.abs(eye.y-p.y)<1.65&&d<dist){dist=d;closest=p;owner=site;}
   }
  }
  source.visible=!!closest;
  if(closest){
   if(last!==owner)source.position.copy(closest);
   else source.position.lerp(closest,.36);
   source.color.setHex((env.rain??0)>.25?0xdde9ff:0xffeed5);
   source.intensity=7.5*Math.sqrt(day)*(1-.55*(env.rain??0))*Math.min(1,(7.4-dist)*.6);
  }
  last=owner;
 }
 return {update,dispose(){source.removeFromParent();source.dispose();}};
}
