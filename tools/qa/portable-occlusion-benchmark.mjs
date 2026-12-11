import {performance} from 'node:perf_hooks';
import * as T from '../../game/src/vendor/three.mjs';
import {makeSiteLibrary} from '../../game/src/world/native-sites.mjs';
import {createHomeFurnisher} from '../../game/src/world/home-furnishings.mjs';
import {clipPortableRange} from '../../game/src/host/portable-lighting-view.mjs';
import {clipPortableRange as baseline} from '../../tests/fixtures/portable-range-reference.mjs';
import {installCanvasDouble} from '../../tests/fixtures/canvas-double.mjs';
const reset=installCanvasDouble(),sites=makeSiteLibrary({textureSize:64,utilityQuality:'mobile'}),f=createHomeFurnisher(null,{useConverted:false,useWave:false});
try{
 for(const id of ['A01','D01','E01','F01']){
  const a=sites.instantiate(id);
  try{
   if(a.group.userData.houseModel)await f.furnish(a);
   const world={stream:{activeBuildings:()=>[a]}};
   const positions=id==='A01'?[[0,1.3,-3.9],[-3,1.3,1.9]]:id==='D01'?[[-6.9,1.3,-6.25],[-6.9,1.3,3.6],[2,1.3,0]]:id==='E01'?[[8.4,1.3,-6],[-2,1.3,1]]:[[0,1.3,-12],[0,1.3,3]];
   const cases=positions.flatMap(p=>[...Array.from({length:16},(_,i)=>({p:new T.Vector3(...a.localToWorld(p)),f:new T.Vector3(Math.sin(i*Math.PI/8),.08,Math.cos(i*Math.PI/8)),r:14,angle:35})),{p:new T.Vector3(...a.localToWorld(p)),f:null,r:8,angle:360}]);
   for(const c of cases){const old=baseline(world,c.p,c.f,c.r,c.angle),now=clipPortableRange(world,c.p,c.f,c.r,c.angle);if(!Object.is(old,now))throw Error(id+' clipping changed '+old+' '+now);}
   const run=fn=>{let total=0;for(let j=0;j<25;j++)for(const c of cases)total+=fn(world,c.p,c.f,c.r,c.angle);return total;};
   const result=run(baseline);if(run(clipPortableRange)!==result)throw Error('changed result');
   const timings={before:[],after:[]},fns={before:baseline,after:clipPortableRange};
   for(let i=0;i<7;i++)for(const name of (i%2?['after','before']:['before','after'])){const start=performance.now(),total=run(fns[name]);if(total!==result)throw Error('changed result');timings[name].push(performance.now()-start);}
   const med=xs=>xs.slice().sort((a,b)=>a-b)[3];
   console.log(JSON.stringify({id,colliders:a.collision().length,queries:cases.length*25,before:med(timings.before),after:med(timings.after),checksum:result,samples:timings}));
  }finally{a.dispose();}
 }
}finally{await f.dispose();sites.dispose();reset();}
