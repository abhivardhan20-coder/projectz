import test from 'node:test';import assert from 'node:assert/strict';
import {createDiscIndex,vistaObstructs} from '../game/src/world/disc-index.mjs';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function reference(rows,p,{radius,height,from=null}){for(const b of rows){if(p[1]+height<=b.y||p[1]+.025>=b.y+b.height)continue;const d=Math.hypot(p[0]-b.x,p[2]-b.z);if(d>=radius+b.radius)continue;if(from&&d>Math.hypot(from[0]-b.x,from[2]-b.z)+1e-6)continue;return true;}return false;}
test('indexed placement agrees with exhaustive footprint checks across deterministic candidates',()=>{
 const rand=rng(718),rows=[],index=createDiscIndex({extent:'pad'});
 for(let i=0;i<800;i++){const row={x:rand()*300,z:rand()*300,pad:rand()*8+.2};rows.push(row);index.add(row);}
 for(let i=0;i<4000;i++){
  const x=rand()*320-10,z=rand()*320-10,pad=rand()*9,margin=i%2?.4:1;
  const overlaps=p=>Math.hypot(x-p.x,z-p.z)<pad+p.pad+margin;
  const nearby=[...index.candidates(x,z,pad+margin)];assert.equal(nearby.some(overlaps),rows.some(overlaps));
  assert.equal(new Set(nearby).size,nearby.length);
  if(i%50===0){const row={x,z,pad};rows.push(row);index.add(row);}
 }
 assert.equal(index.stats().count,rows.length);
});
test('indexed woodland collisions preserve height, exact contact and escape semantics',()=>{
 const rand=rng(919),rows=Array.from({length:700},()=>({x:rand()*300,z:rand()*300,y:rand()*8,radius:rand()*.7+.15,height:rand()*5+1})),index=createDiscIndex();for(const b of rows)index.add(b);
 for(let i=0;i<5000;i++){
  const b=rows[i%rows.length],p=i%2?[b.x+rand()*3-1.5,b.y+rand()*8-2,b.z+rand()*3-1.5]:[rand()*300,rand()*10,rand()*300],config={radius:.1+rand()*.5,height:.8+rand()*1.2,from:i%3?[p[0]+rand()*.3-.15,p[1],p[2]+rand()*.3-.15]:null};
  assert.equal(vistaObstructs(index,p,config),reference(rows,p,config));
 }
 const only=createDiscIndex();only.add({x:15,z:15,y:2,radius:.5,height:3});const config={radius:.25,height:1.68};
 assert.equal(vistaObstructs(only,[15.75,2,15],config),false);assert.equal(vistaObstructs(only,[15.749,2,15],config),true);
 assert.equal(vistaObstructs(only,[15.4,5,15],config),false);assert.equal(vistaObstructs(only,[15.4,2,15],{...config,from:[15.3,2,15]}),false);assert.equal(vistaObstructs(only,[15.3,2,15],{...config,from:[15.4,2,15]}),true);
});
test('spatial queries visit a small fraction of map-wide trees without losing neighboring cells',()=>{
 const index=createDiscIndex();for(let z=0;z<20;z++)for(let x=0;x<20;x++)index.add({x:x*15+7.5,z:z*15+7.5,radius:.8});
 const count=[...index.candidates(150,150,.23)].length;assert.equal(count,4);assert.equal(index.stats().count,400);
 assert.equal([...index.candidates(150,150,10000)].length,400);index.clear();assert.deepEqual(index.stats(),{count:0,bins:0,largest:0});assert.equal([...index.candidates(150,150,.23)].length,0);
});
