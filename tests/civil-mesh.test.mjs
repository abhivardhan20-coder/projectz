import test from 'node:test';import assert from 'node:assert/strict';
import {makeCivilChunk,heightAt,surfaceAt,shorelineAt,MATERIALS} from '../game/src/world/civil-mesh.mjs';
import {sites,scale,grade,roads} from '../game/src/world/layout.mjs';
test('civil surfaces respect exact lane, verge and sidewalk cross sections',()=>{
 const x=51.3*scale,z=22*scale;for(const [d,expected] of [[0,'asphalt'],[3.24,'asphalt'],[3.26,'verge'],[4.24,'verge'],[4.26,'sidewalk'],[6.24,'sidewalk'],[6.26,'grass']]){assert.equal(surfaceAt(x+d,z),expected);assert.equal(surfaceAt(x-d,z),expected);}
 assert.equal(surfaceAt(51.3*scale,53*scale),'asphalt');assert.equal(surfaceAt(3,90),'woodland');assert.equal(surfaceAt(299,90),'estuary-bed');assert.equal(surfaceAt(shorelineAt(90)-1,90),'shore');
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
