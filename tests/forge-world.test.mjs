import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {collectWorld,validateReferenceDimensions,validateRegistryDimensions,verifyCoordinateRoundTrip} from '../tools/validation/forge-world-source.mjs';
import {verifySourceRaster} from '../tools/validation/forge-world.mjs';
import {heightAt} from '../game/src/world/civil-mesh.mjs';
import {sites,cellAt,scale} from '../game/src/world/layout.mjs';
const blueprint=new URL('../authoring/blueprints/forge/world/',import.meta.url);
const read=async filename=>JSON.parse(await readFile(new URL(filename,blueprint),'utf8'));
test('M68 preserves the native 300 metre transform, boundaries and plotted height sample',async()=>{
 const data=await read('M68-hillview-world.json'),live=collectWorld();
 const {sourceSHA256,...summary}=data;
 assert.ok(Object.values(sourceSHA256).length>=9&&Object.values(sourceSHA256).every(s=>/^[a-f0-9]{64}$/.test(s)));
 assert.deepEqual(summary,live);
 verifyCoordinateRoundTrip();
 assert.deepEqual(data.coordinateSystem.logicalSize,[100,100]);
 assert.deepEqual(data.coordinateSystem.physicalSizeM,[300,300]);
 assert.deepEqual(data.roadSectionM,{asphalt:6.5,verge:1,sidewalk:2,total:12.5});
 assert.equal(data.parcels.length,14);assert.equal(data.roads.length,17);
 const mid=data.roadNodes.find(x=>x.id==='MID');
 assert.deepEqual(mid.world.filter((_,j)=>j!==1),[148.8,159]);
 for(const p of data.parcels){
  assert.deepEqual(p.boundsM,p.boundsLogical.map(v=>v*scale));
  assert.equal(cellAt(...p.centerLogical),p.ownerChunk);
  assert.ok(p.overlappingChunks.includes(p.ownerChunk));
 }
 const {x,z,rows}=data.elevationSamplesM;
 assert.ok(rows.flatMap((row,i)=>row.map((value,j)=>Math.abs(value-heightAt(x[j],z[i])))).every(e=>e<.000501));
 assert.equal(data.shorelineM[0][1],0);assert.equal(data.shorelineM.at(-1)[1],300);
 await assert.rejects(verifySourceRaster(new URL('M68-hillview-world.svg',blueprint)),/Not a PNG/);
});
test('M69 plans cover canonical sites and authored deck levels without claiming accessibility or a roof lock',async()=>{
 const records=(await Promise.all(['houses','apartments','civic'].map(f=>read(`M69-${f}.json`)))).flatMap(f=>f.sites);
 assert.deepEqual(records.map(s=>s.id).sort(),sites.map(s=>s.id).sort());
 assert.equal(records.reduce((n,s)=>n+s.floorLevelsLocalM.length,0),20);
 for(const item of records){
  const p=sites.find(s=>s.id===item.id);
  assert.equal(item.configuredStoreys,p.storeys);
  assert.deepEqual(item.floorLevelsLocalM.toSorted((a,b)=>a-b),item.floorLevelsLocalM);
  assert.equal(new Set(item.floorLevelsLocalM).size,p.storeys);
  assert.ok(item.spatial.asMountedSizeM.every(n=>Number.isFinite(n)&&n>0));
  const b=item.spatial.worldBoundsM,parcel=p.bounds.map(n=>n*scale);
  assert.ok(b.min[0]>=parcel[0]-.011&&b.min[2]>=parcel[1]-.011&&b.max[0]<=parcel[2]+.011&&b.max[2]<=parcel[3]+.011);
  assert.ok(item.openings.length>0);
  for(const row of item.walls.entries)assert.ok(row.length===8&&row.every(Number.isFinite));
 }
 const b01=records.find(s=>s.id==='B01'),b02=records.find(s=>s.id==='B02'),market=records.find(s=>s.id==='D01');
 assert.deepEqual([b01.entryDirection,b02.entryDirection],['E','W']);
 assert.equal(b01.apartmentUnits.length,12);assert.equal(b02.apartmentUnits.length,16);
 assert.deepEqual(b01.floorLevelsLocalM,[.3,3.3,6.3]);assert.deepEqual(b02.floorLevelsLocalM,[.3,3.3,6.3,9.3]);
 assert.ok(records.find(s=>s.id==='A05').surfaceSections.some(s=>s.ramp));
 assert.ok(market.openings.find(x=>x.id==='MAIN_ENTRY')?.w>=3.5);
 const clinicDoors=records.find(s=>s.id==='C01').openings.filter(o=>o.kind==='door');
 assert.deepEqual(clinicDoors.map(o=>o.id).sort(),['MAIN_ENTRY','ROOM_1','ROOM_2','ROOM_3','ROOM_4','STAFF_ENTRY']);
 assert.equal(clinicDoors.find(o=>o.id==='STAFF_ENTRY').w,.88);
});
test('M70 verifies the registry and rejects invalid and deliberately shifted estimates',async()=>{
 const scaleReference=await read('M70-scale-reference.json');
 const reg=JSON.parse(await readFile(new URL('../game/data/public-native-registry.json',import.meta.url),'utf8'));
 assert.equal(scaleReference.registryAssetCount,reg.assets.length);
 assert.deepEqual(validateRegistryDimensions(reg),[]);
 assert.deepEqual(validateReferenceDimensions(scaleReference.samples),[]);
 assert.equal(scaleReference.units,'metres');
 assert.equal(scaleReference.samples.length,20);
 assert.ok(scaleReference.unverified.includes('Sedan'));
 assert.equal(validateReferenceDimensions([{id:'broken',sizeM:[.4,0,.4]}]).length,1);
 assert.equal(validateReferenceDimensions([{id:'overscaled',sizeM:[.46,5.04,.46],expectedSizeM:[.46,1.68,.46]}]).length,1);
 assert.equal(validateRegistryDimensions({...reg,assets:[{...reg.assets[0],dimensions:[1,2,3]}]}).length,1);
});
test('all technical sheets publish accessible text and list what they cannot certify',async()=>{
 for(const f of ['M68-hillview-world','M69-houses','M69-apartments','M69-civic','M70-scale-reference']){
  const sheet=await readFile(new URL(f+'.svg',blueprint),'utf8');
  assert.match(sheet,/<svg[^>]+role="img"/);assert.match(sheet,/<title /);assert.match(sheet,/<desc /);
  assert.match(sheet,/(Not a fresh artwork approval|not inferred|not approved silhouette)/);
  assert.doesNotMatch(sheet,/NaN|Infinity/);
 }
});
