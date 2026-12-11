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
 assert.equal(digest(world),'96cedafb10dd31bab0d4ee5aa125c05829fb5722770c6027bf951a8090a8df48');
 assert.equal(world.districts.length,9);assert.equal(world.parcels.length,14);assert.equal(world.roads.length,17);
 const edited=structuredClone(world);edited.parcels[0].quarterTurns+=1;
 assert.notEqual(digest(edited),digest(world));
});
