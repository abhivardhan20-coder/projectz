import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {scale,size,sites,validateLayout} from '../game/src/world/layout.mjs';
import {weatherAt,worldTimeAt} from '../game/src/systems/environment/weather.mjs';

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

test('the weather tour separates dry overcast from retained moisture and active rain',async()=>{
 const {plans}=await import('../tools/qa/silent-tour.cjs');
 const read=name=>{const [,,,,h=16.25,profile='auto']=plans.find(p=>p[0]===name);const time=Math.round(h*3600);return {...weatherAt(time,profile),hour:worldTimeAt(time).hour};};
 const dry=read('overcast'),post=read('crossing'),rain=read('rain');
 assert.ok(dry.hour>=9&&dry.hour<=15&&dry.cloudCover>=.85&&dry.rain===0&&dry.wetness<=.15);
 assert.ok(post.rain===0&&post.wetness>=.2&&post.cloudCover<.65);
 assert.ok(rain.rain>=.45&&rain.wetness>=.75);
 assert.ok(dry.wetness<post.wetness&&post.wetness<rain.wetness);
});

test('the durable capture index links every visual reference without asserting parity',()=>{
 const rel='docs/qa/silent-capture-evidence.json',index=JSON.parse(readFileSync(rel));
 const manifest=JSON.parse(readFileSync('authoring/references/hillview/reference-manifest.json'));
 const hash=(s,n)=>assert.match(s,new RegExp('^[a-f0-9]{'+n+'}$'));
 hash(index.revision,40);
 assert.ok(index.runId>0&&index.artifactRetentionDays>0);
 assert.equal(index.approvalStatus,'pending');
 for(const [id,c] of Object.entries(index.captures)){
  assert.ok(Number.isSafeInteger(c.artifactId)&&c.artifactId>0&&c.bytes>0);
  for(const key of ['sha256','hostSHA256','tourSHA256','buildManifestSHA256'])hash(c[key],64);
  assert.equal(c.screenshot,'silent/'+id+'.png');assert.equal(c.metadata,'silent/'+id+'.json');
  assert.deepEqual(c.resolution,[1920,1080]);
  assert.ok(['gameplay-shoulder','gameplay-eye','diagnostic'].includes(c.cameraKind));
  assert.ok(c.renderer.calls>0&&c.renderer.triangles>0);
 }
 for(const row of [manifest.blueprint,...manifest.images]){
  const [e]=row.runtimeEvidence;assert.equal(e.indexPath,rel);assert.equal(e.revision,index.revision);
  assert.ok(e.captureIds.length||e.missingCaptureIds?.length,row.id);
  for(const id of e.captureIds)assert.ok(index.captures[id],row.id+': '+id);
 }
 const weather=['morning','noon','crossing','overcast','rain','night'].map(id=>index.captures[id]);
 for(const v of weather){for(const k of ['position','rotation','projection','horizontalFov'])assert.deepEqual(v[k],weather[0][k],k);}
 assert.equal(index.captures.hero.cameraKind,'gameplay-shoulder');
 assert.ok(Math.abs(index.captures.hero.horizontalFov-70)<1e-4);
});
