/* Canvas 2D accessibility renderer. Shares the live native world and simulation; never substitutes save or collision state. */
import {roads,scale,sites} from '../world/layout.mjs';
import {shorelineAt} from '../world/civil-mesh.mjs';
import {collisionShape} from '../player/navigation.mjs';
export function createCompatibilityRenderer(canvas){
 const c=canvas.getContext('2d',{alpha:false});if(!c)throw Error('Canvas 2D unavailable');
 let width=1,height=1,ratio=1,last=-Infinity,disposed=false;
 const rect=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x,z,w,d);};
 const poly=(points,color)=>{if(!points.length)return;c.beginPath();c.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))c.lineTo(p[0],p[1]);c.closePath();c.fillStyle=color;c.fill();};
 const draw=(world,state,now=performance.now())=>{
  if(disposed||!world||!state||now-last<33)return;last=now;
  const [x,y,z]=state.player.position,angle=state.player.yaw,zoom=Math.max(6,Math.min(15,Math.min(width,height)/38)),range=Math.hypot(width,height)/zoom/2+4;
  c.setTransform(ratio,0,0,ratio,0,0);rect(0,0,width,height,'#172721');c.save();c.translate(width/2,height/2);c.scale(zoom,zoom);c.rotate(angle);c.translate(-x,-z);
  rect(0,0,300,300,'#526746');rect(0,0,30,300,'#344c36');
  const shore=[];for(let j=0;j<=300;j+=3)shore.push([shorelineAt(j),j]);poly([...shore,[300,300],[300,0]],'#355c69');
  c.lineCap='butt';for(const r of roads){
   for(const [w,color] of [[r.total,'#a6a395'],[r.asphalt+2*r.verge,'#687555'],[r.asphalt,'#41484a']]){c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(r.from[0]*scale,r.from[1]*scale);c.lineTo(r.to[0]*scale,r.to[1]*scale);c.stroke();}
  }
  for(const s of sites){const [a,b,d,e]=s.bounds.map(n=>n*scale);rect(a,b,d-a,e-b,['C01','G01'].includes(s.id)?'#735c41':'#64755b');}
  for(const a of world.stream.activeBuildings()){
   const b=a.bounds;if(x+range<b.min.x||x-range>b.max.x||z+range<b.min.z||z-range>b.max.z)continue;
   const floor=a.worldToLocal([x,y,z])[1];
   rect(b.min.x,b.min.z,b.max.x-b.min.x,b.max.z-b.min.z,'#b4b3a1');
   for(const obj of a.collision()){
    if(obj.walkable||obj.blocksMovement===false)continue;
    const s=collisionShape(obj);if(!s)continue;
    const [cx,cy,cz]=s.center,[hx,hy,hz]=s.half;if(floor+.025>=cy+hy||floor+1.68<=cy-hy)continue;
    const co=Math.cos(s.yaw),si=Math.sin(s.yaw);
    const p=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([u,v])=>{const q=a.localToWorld([cx+co*u+si*v,cy,cz-si*u+co*v]);return [q[0],q[2]];});
    poly(p,obj.group?'#75624d':'#343d3a');
   }
   for(const f of a.furnishings??[]){if(!Object.values(state.world.containers[f.id]??f.loot??{}).some(n=>n>0))continue;const q=a.localToWorld(f.localPosition);if(Math.abs(q[1]-y)>1.5)continue;c.fillStyle='#efd27a';c.beginPath();c.arc(q[0],q[2],.23,0,Math.PI*2);c.fill();}
  }
  // The existing 2D accessibility fallback depicts the same live R05
  // footprints and saved lid targets, never a second container or simulation.
  for(const a of world.waste?.markers()??[]){const [wx,wy,wz]=a.position;if(Math.abs(wy-y)>1.5)continue;c.save();c.translate(wx,wz);c.rotate(-a.yaw);rect(-1.015,-.465,2.03,.93,'#243c30');rect(-.89,-.42,.87,.84,a.left>.25?'#142b25':'#60755e');rect(.02,-.42,.87,.84,a.right>.25?'#142b25':'#60755e');c.restore();}
  for(const a of world.infectedMarkers?.()??[]){c.fillStyle=a.health<=0?'#555c53':a.mode==='chase'||a.mode==='strike'?'#bb5b44':'#a18c68';c.beginPath();c.arc(a.x,a.z,a.health<=0?.35:.28,0,Math.PI*2);c.fill();}
  for(const a of world.wildlifeMarkers?.()??[]){c.save();c.translate(a.x,a.z);c.rotate(-a.heading);c.fillStyle=['alert','approach','bite'].includes(a.mode)?'#bc6646':'#53654a';c.strokeStyle='#243c30';c.lineWidth=.1;c.beginPath();c.ellipse(0,0,2.2,.43,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}
  c.restore();c.fillStyle='#f8e6a2';c.strokeStyle='#17221a';c.lineWidth=2;c.beginPath();c.moveTo(width/2,height/2-11);c.lineTo(width/2+7,height/2+8);c.lineTo(width/2,height/2+4);c.lineTo(width/2-7,height/2+8);c.closePath();c.fill();c.stroke();
 };
 const resize=()=>{canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));last=-Infinity;};
 return {domElement:canvas,mode:'compatibility-2d',shadowMap:{enabled:false},info:{memory:{geometries:0,textures:0},programs:[]},
  setPixelRatio(n){ratio=Math.min(1.5,Math.max(.01,n||1));resize();},setSize(w,h){width=Math.max(1,w);height=Math.max(1,h);resize();},setDrawingBufferSize(w,h,n){width=Math.max(1,w);height=Math.max(1,h);ratio=Math.min(1.5,Math.max(.01,n||1));resize();},renderWorld:draw,dispose(){disposed=true;}};
}
