import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const m=JSON.parse(await read('game/data/assets/hillview-wave-02-sources.json')),rows=m.packs.filter(x=>x.key==='clothing-r01');
assert.equal(rows.length,1);const p=rows[0];assert.equal(p.sourcePath,'authoring/hillview-wave-02/clothing-r01/source/PZ_Civilian_Clothing_R01(2).html');
const raw=await readFile(new URL(p.sourcePath,root));assert.equal(raw.length,69679);assert.equal(raw.length,p.bytes);
const sha=createHash('sha256').update(raw).digest('hex');assert.equal(sha,'d1ab70816c6c8d6bfa1c230024e267a1a5a3d1461791fbae34947947323670ca');assert.equal(sha,p.sourceSha256);
const source=raw.toString('utf8'),native=await read(p.module);
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,'Missing '+a);return s.slice(i,j);};
for(const [a,b] of [['const JOINTS=','function createRig('],['// Tileable procedural textile','function createMaterialPool('],['// Preview pose driver','function restoreOutfit(']])assert.equal(section(native,a,b),section(source,a,b));
const restore=s=>{const i=s.indexOf('function restoreOutfit(');assert.ok(i>=0);return s.slice(i,s.indexOf('\n',i));};assert.equal(restore(native),restore(source));
// Only the runtime rig/material/skin adapter and inspection wrapper differ;
// the archived donor geometry, textile generator, pose driver and state codec remain exact.
const registry=JSON.parse(await read('game/data/assets/registry.json')),r=registry.hillviewWave2.collections.filter(x=>x.key===p.key);assert.equal(r.length,1);assert.equal(r[0].sourcePath,p.sourcePath);assert.equal(r[0].sourceSha256,p.sourceSha256);
const {models,FAMILIES,legacyRigContract}=await import(new URL(p.module,root));assert.equal(models.length,96);assert.equal(FAMILIES.length,16);assert.equal(new Set(models.map(x=>x.id)).size,96);assert.deepEqual(r[0].models.map(x=>x.id),models.map(x=>x.id));assert.equal(legacyRigContract().bones.length,19);
console.log('Clothing R01 exact source, preserved geometry/material/pose/state generators and all 96 registry IDs verified');
