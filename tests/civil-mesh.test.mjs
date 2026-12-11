import test from 'node:test';import assert from 'node:assert/strict';
import {makeCivilChunk,heightAt,surfaceAt,shorelineAt,MATERIALS} from '../game/src/world/civil-mesh.mjs';
import {sites,scale,grade,roads,roadNodes} from '../game/src/world/layout.mjs';
test('civil surfaces respect exact lane, verge and sidewalk cross sections',()=>{
 const x=roadNodes.MID[0]*scale,z=22*scale;for(const [d,expected] of [[0,'asphalt'],[3.24,'asphalt'],[3.26,'verge'],[4.24,'verge'],[4.26,'sidewalk'],[6.24,'sidewalk'],[6.26,'grass']]){assert.equal(surfaceAt(x+d,z),expected);assert.equal(surfaceAt(x-d,z),expected);}
 assert.equal(surfaceAt(roadNodes.MID[0]*scale,53*scale),'asphalt');assert.equal(surfaceAt(3,90),'woodland');assert.equal(surfaceAt(299,90),'estuary-bed');assert.equal(surfaceAt(shorelineAt(90)-1,90),'shore');
 for(const r of roads)assert.equal(surfaceAt((r.from[0]+r.to[0])*scale/2,(r.from[1]+r.to[1])*scale/2),'asphalt');
});
test('flat native foundations, continuous transition, and sloped estuary bed',()=>{
 for(const s of sites){const [x0,z0,x1,z1]=s.bounds.map(n=>n*scale),h=grade(...s.center);for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1],[s.center[0]*scale,s.center[1]*scale]])assert.ok(Math.abs(heightAt(x,z)-h)<1e-9);assert.ok(Math.abs(heightAt(x0-.001,(z0+z1)/2)-h)<.001);}
 assert.equal(heightAt(0,150),8);assert.ok(heightAt(299,150)<-2.7);
});
test('all 100 civil chunks cover exactly 90000 m2 with shared boundary vertices and normals',()=>{
 let area=0,triangles=0;const seen=new Map();for(let j=0;j<10;j++)for(let i=0;i<10;i++){
 const c=makeCivilChunk(i,j);assert.equal(c.groups.reduce((a,b)=>a+b.count,0),c.index.length);assert.ok(c.groups.every(g=>g.materialIndex>=0&&g.materialIndex<MATERIALS.length));assert.ok(c.position.every(Number.isFinite)&&c.normal.every(Number.isFinite));
 for(let n=0;n<c.position.length;n+=3){const key=`${c.position[n]}:${c.position[n+2]}`,v=[c.position[n+1],...c.normal.slice(n,n+3)];if(seen.has(key))assert.deepEqual(v,seen.get(key));else seen.set(key,v);assert.ok(Math.abs(Math.hypot(...v.slice(1))-1)<1e-6);}
 for(let k=0;k<c.index.length;k+=3){const a=c.index[k]*3,b=c.index[k+1]*3,d=c.index[k+2]*3,p=c.position,s=((p[b+2]-p[a+2])*(p[d]-p[a])-(p[b]-p[a])*(p[d+2]-p[a+2]))/2;assert.ok(s>0);area+=s;triangles++;}
 }assert.ok(Math.abs(area-90000)<.1);assert.ok(triangles<150000);console.log('Civil triangles:',triangles,'area:',area);assert.throws(()=>makeCivilChunk(10,0),/Invalid/);
});
test('indexed road classification matches the exhaustive classifier at all authored edges and across the world',()=>{
 const reference=(x,z)=>{
  let tier=Infinity;
  for(const r of roads){
   const vertical=r.from[0]===r.to[0],a=vertical?1:0,b=1-a,along=vertical?z:x;
   if(along<Math.min(r.from[a],r.to[a])*scale||along>Math.max(r.from[a],r.to[a])*scale)continue;
   const d=Math.abs((vertical?x:z)-r.from[b]*scale);
   tier=Math.min(tier,d<r.asphalt/2?2:d<r.asphalt/2+r.verge?3:d<r.total/2?4:Infinity);
  }
  const shore=shorelineAt(z);
  return MATERIALS[tier]??(x>=shore?'estuary-bed':x>=shore-3?'shore':x<10*scale?'woodland':'grass');
 };
 const compare=(x,z)=>assert.equal(surfaceAt(x,z),reference(x,z),`${x},${z}`);
 for(let z=-.25;z<=300.25;z+=.5)for(let x=-.25;x<=300.25;x+=.5)compare(x,z);
 for(const r of roads){
  const vertical=r.from[0]===r.to[0],a=vertical?1:0,b=1-a,start=r.from[a]*scale,end=r.to[a]*scale,cross=r.from[b]*scale;
  for(const t of [start,(start+end)/2,end])for(const width of [r.asphalt/2,r.asphalt/2+r.verge,r.total/2]){
   for(const sign of [-1,1])for(const epsilon of [-1e-8,0,1e-8])for(const along of [t-1e-8,t,t+1e-8]){
    const lateral=cross+sign*width+epsilon;
    if(vertical)compare(lateral,along);else compare(along,lateral);
   }
  }
 }
});
