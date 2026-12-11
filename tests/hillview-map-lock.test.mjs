import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collectWorld} from '../tools/validation/forge-world-source.mjs';
// Reviewed technical snapshot, independent expected digest; does not certify
// the unresolved interpretation of raster artwork vs printed road bands.
const fields=['blueprintSource','coordinateSystem','districts','parcels','roadSectionM','roadNodes','roads','terrainRegions','apartmentExterior','shorelineM','waterBodies','elevationSamplesM'];
const digest=world=>createHash('sha256').update(JSON.stringify(fields.map(key=>world[key]))).digest('hex');
test('Hillview geography and source reference remain equal to the reviewed technical pin',()=>{
 const world=collectWorld();
 assert.equal(world.blueprintSource.imageSHA256,'608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea');
 assert.equal(digest(world),'63316f28ff89a5ff4bd88c29bf7711c6a304923ddcf9d21fe6d5fd53590f5c8b');
 assert.equal(world.districts.length,9);assert.equal(world.parcels.length,14);assert.equal(world.roads.length,17);
 const edited=structuredClone(world);edited.parcels[0].quarterTurns+=1;
 assert.notEqual(digest(edited),digest(world));
});

test('registered north and arterial axes follow source controls instead of old overlay lines',()=>{
 const {roadNodes}=collectWorld(), index=Object.fromEntries(roadNodes.map(n=>[n.id,n.world]));
 const sourceX=px=>(px-74)*300/822, sourceZ=py=>(py-91)*300/746;
 for(const [id,px] of [['NT',482.36],['MID',481.01],['ST',482.36]]){
  assert.ok(Math.abs(index[id][0]-sourceX(px))<.5,id+' arterial axis');
 }
 assert.ok(Math.abs(index.NT[2]-sourceZ(149.56))<.1);
 assert.equal(index.NW[2],index.NE[2]);
 assert.equal(index.NR[0],index.SR[0]);
});
