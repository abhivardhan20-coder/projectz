import fs from 'node:fs';
import assert from 'node:assert/strict';
import {extractAdventurer,sourcePath} from '../conversion/extract-adventurer-r02.mjs';
const source=fs.readFileSync(sourcePath),data=extractAdventurer(source),html=source.toString('utf8');
const begin=html.indexOf('function upgrade(mat,part){'),end=html.indexOf('\nfunction findPart(',begin);
assert.ok(begin>=0&&end>begin);
const shader=fs.readFileSync('game/src/assets/characters/adventurer-r02/surface-detail.mjs','utf8');
const original=html.slice(begin,end);
assert.ok(shader.endsWith('export '+original.replace('`pz-r01-${type}`','`pz-adventurer-r02-${type}-${scale}`')+'\n'),'Surface source drift');
console.log('Adventurer R02 exact source and shader extraction verified',JSON.stringify(data.report));

// Keep the archived inventories tied to the exact deterministic conversion.
for(const [name,expected] of Object.entries({'rig-manifest.json':data.rig,'animation-manifest.json':{schema:1,animations:data.animations},'conversion-report.json':data.report})){
 assert.deepEqual(JSON.parse(fs.readFileSync('authoring/characters/adventurer-r02/'+name,'utf8')),expected,'Archived manifest drift: '+name);
}
