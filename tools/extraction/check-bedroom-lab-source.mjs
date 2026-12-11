import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');
const manifest=JSON.parse(await read('game/data/assets/hillview-wave-02-sources.json')),rows=manifest.packs.filter(p=>p.key==='bedroom-lab');
assert.equal(rows.length,1);const p=rows[0];assert.equal(p.revisionStatus,'historical');assert.equal(p.sourcePath,'authoring/hillview-wave-02/bedroom-lab/source/PZ-Bedroom-Asset-Lab(2).html');
const raw=await readFile(new URL(p.sourcePath,root));assert.equal(raw.length,74171);assert.equal(raw.length,p.bytes);const hash=createHash('sha256').update(raw).digest('hex');assert.equal(hash,'fa7af2e0f2cead8ac925fb67369bf61679981be5d9da133925a4d31a461a6745');assert.equal(hash,p.sourceSha256);
const imports=JSON.parse(raw.toString('utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const names=['assemblies','catalog','geometry','index','materials','rooms','state','three-adapter'];assert.deepEqual(Object.keys(imports).sort(),names.map(n=>'pz-bedroom/'+n+'.mjs').sort());
for(const n of names){const key='pz-bedroom/'+n+'.mjs',url=imports[key];assert.ok(url.startsWith('data:text/javascript;base64,'));const expected=Buffer.from(url.split(',')[1],'base64').toString('utf8').replaceAll('pz-bedroom/','./')+(n==='index'?"\nexport {catalog as models} from './catalog.mjs';\n":"");const actual=await read('game/src/assets/interiors/bedroom/bedroom-lab/'+n+'.mjs');assert.equal(actual,expected,n+' diverged from original');}
const registry=JSON.parse(await read('game/data/assets/registry.json'));const entries=registry.hillviewWave2.collections.filter(c=>c.key===p.key);assert.equal(entries.length,1);assert.equal(entries[0].sourcePath,p.sourcePath);assert.equal(entries[0].sourceSha256,p.sourceSha256);assert.equal(entries[0].status,'historical');const {models}=await import(new URL(p.module,root));assert.equal(models.length,72);assert.equal(new Set(models.map(m=>m.id)).size,72);assert.deepEqual(entries[0].models.map(m=>m.id),models.map(m=>m.id));
console.log('Historical Bedroom Lab: exact source, eight extracted modules and 72 registry IDs verified');
