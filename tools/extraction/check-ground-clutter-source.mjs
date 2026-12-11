import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const manifest=JSON.parse(await read('game/data/assets/hillview-wave-02-sources.json')),rows=manifest.packs.filter(p=>p.key==='ground-clutter');
assert.equal(rows.length,1);const p=rows[0];assert.equal(p.sourcePath,'authoring/hillview-wave-02/ground-clutter/source/PZ_Ground_Clutter_Showcase(2).html');
const raw=await readFile(new URL(p.sourcePath,root));assert.equal(raw.length,741451);assert.equal(raw.length,p.bytes);const hash=createHash('sha256').update(raw).digest('hex');assert.equal(hash,'ce7139553b42044a5ba4283f2184ae414ae830f457e07c1fcbb7d22fd55aa65f');assert.equal(hash,p.sourceSha256);
const source=raw.toString('utf8'),native=await read(p.module),maths=await read('game/src/assets/native/showcase-maths.mjs');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,'Missing '+a);return s.slice(i,j);};
assert.equal(section(native,'const Mesh=','const Textures='),section(source,'const Mesh=','const Textures='));
assert.equal(section(native,'const Impostor=','export {Maths'),section(source,'const Impostor=','const GrassBotany='));
assert.equal(maths.slice(0,maths.indexOf('export {Maths};')),section(source,'const Maths=','const Mesh='));
// Original texture bytes are verified by the separate golden RGBA test;
// the prior CPU texture/atlas optimization is not treated as donor geometry.
const {models,Textures}=await import(new URL(p.module,root));assert.equal(models.length,144);assert.equal(new Set(models.map(x=>x.id)).size,144);
const registry=JSON.parse(await read('game/data/assets/registry.json')),r=registry.hillviewWave2.collections.filter(c=>c.key===p.key);assert.equal(r.length,1);assert.equal(r[0].sourcePath,p.sourcePath);assert.equal(r[0].sourceSha256,p.sourceSha256);assert.deepEqual(r[0].models.map(x=>x.id),models.map(x=>x.id));
const digest=createHash('sha256');for(const key of Textures.MATERIAL_KEYS){const maps=Textures.materialPixels(key);for(const kind of ['albedo','normal','roughness']){digest.update(key+':'+kind);digest.update(createHash('sha256').update(maps[kind].data).digest());}}assert.equal(digest.digest('hex'),'61ead81b9fab873489f452d0bae79a9c8357d2831bde14c0096de7b19c5648eb');
console.log('Natural ground clutter exact source, native generator, 144 IDs and 22 original material maps verified');
