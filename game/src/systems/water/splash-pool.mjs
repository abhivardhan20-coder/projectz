import * as T from '../../vendor/three.mjs';

/** V100-style bounded ballistic spray, shared in one Points draw call. */
export function createSplashPool(parent){
 const max=48,xyz=new Float32Array(max*3),velocity=new Float32Array(xyz.length);
 const lifetime=new Float32Array(max),surface=new Float32Array(max);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
 const mat=new T.PointsMaterial({color:0xbbd4cf,size:.062,transparent:true,opacity:.64,depthWrite:false});
 const particles=new T.Points(geo,mat);particles.name='Estuary splash pool';particles.frustumCulled=false;particles.visible=false;
 parent.add(particles);
 let next=0,seed=0x5ad35b;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function emit(x,y,z,strength,flow){
  const count=Math.max(2,Math.min(8,Math.round(strength*14)));
  for(let n=0;n<count;n++){
   const p=next++%max,k=p*3,a=rand()*Math.PI*2,r=.25+rand()*strength*2.1;
   xyz[k]=x;xyz[k+1]=y+.035;xyz[k+2]=z;
   velocity[k]=Math.cos(a)*r+flow[0];
   velocity[k+1]=.55+rand()*(1+strength*2.7);
   velocity[k+2]=Math.sin(a)*r+flow[1];
   lifetime[p]=.46+rand()*.44;surface[p]=y;
  }
  particles.visible=true;
 }
 return {emit,step(dt){
  if(!particles.visible)return;
  let active=false;
  for(let i=0;i<max;i++){
   const k=i*3;
   if(lifetime[i]<=0){xyz[k+1]=-1000;continue;}
   velocity[k+1]-=9.81*dt;
   xyz[k]+=velocity[k]*dt;xyz[k+1]+=velocity[k+1]*dt;xyz[k+2]+=velocity[k+2]*dt;
   lifetime[i]-=dt;
   if(lifetime[i]<=0||xyz[k+1]<surface[i]-.015){lifetime[i]=0;xyz[k+1]=-1000;}
   else active=true;
  }
  particles.visible=active;geo.attributes.position.needsUpdate=true;
 },dispose(){particles.removeFromParent();geo.dispose();mat.dispose();}};
}
