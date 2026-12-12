import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {scale,size,sites,validateLayout} from '../game/src/world/layout.mjs';

test('Every Hillview art target is real, hashed, authoring only and linked to runtime owners',()=>{
 const base='authoring/references/hillview/',manifest=JSON.parse(readFileSync(base+'reference-manifest.json'));
 const entries=[manifest.blueprint,...manifest.images];
 assert.equal(new Set(entries.map(r=>r.id)).size,27);
 assert.deepEqual(manifest.logicalWorldSize,[size,size]);
 assert.equal(manifest.metresPerLogicalUnit,scale);
 assert.ok(validateLayout().ok);
 assert.equal(manifest.runtimeBundled,false);
 assert.deepEqual(readdirSync(base,{recursive:true}).filter(p=>/\.(png|jpe?g|webp)$/i.test(p)).sort(),entries.map(e=>e.path).sort());
 const tour=readFileSync('tools/qa/silent-tour.cjs','utf8');
 for(const r of entries){
  assert.equal(r.repositoryPath,base+r.path);
  const data=readFileSync(r.repositoryPath);
  assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(data.length,r.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),r.sha256);
  assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[r.width,r.height]);
  assert.ok(r.camera.orientation&&r.subject&&r.category&&r.requiredVisualCharacteristics&&r.implementationStatus&&r.visualVerificationStatus);
  for(const key of ['implementationFiles','gameplaySystems','checkpoints'])assert.ok(r[key].length>0);
  for(const id of r.siteIds)assert.ok(sites.find(s=>s.id===id),id);
  for(const f of r.implementationFiles)assert.ok(existsSync(f),f);
  for(const c of r.checkpoints)assert.ok(tour.includes("['"+c+"',"),c);
  if(r.visualVerificationStatus.startsWith('reviewed'))assert.ok(r.runtimeEvidence.length&&r.knownDeviations.length);
 }
});

test('tour covers every named view once in CI and registers a single weather camera',async()=>{
 const {plans}=await import('../tools/qa/silent-tour.cjs');
 const ci=readFileSync('.github/workflows/silent-evidence.yml','utf8');
 const names=[...ci.matchAll(/shots: '([^']+)'/g)].flatMap(m=>m[1].split(' '));
 assert.deepEqual(names.sort(),plans.map(p=>p[0]).sort());
 assert.equal(new Set(names).size,names.length);
 for(const name of ['morning','noon','overcast','rain','night']){
  assert.deepEqual(plans.find(p=>p[0]===name).slice(1,4),plans[0].slice(1,4));
 }
 assert.ok(!readFileSync('game/src/host/game.mjs','utf8').includes('reviewScene'));
});
