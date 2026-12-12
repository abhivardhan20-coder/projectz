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

test('three distinct native evidence collections retain camera, weather, build and sidecar identity',()=>{
 const latest=JSON.parse(readFileSync('docs/qa/silent-capture-evidence.json'));
 const audited=[...latest.previousCollections,latest];
 const reference=JSON.parse(readFileSync('authoring/references/hillview/reference-manifest.json'));
 const frames=audited.map(r=>Object.keys(r.captures).length);
 assert.deepEqual(frames,[58,80,83]);
 assert.equal(new Set(audited.map(r=>r.revision)).size,3);
 assert.equal(new Set(audited.map(r=>r.runId)).size,3);
 for(const record of audited){
  assert.match(record.revision,/^[0-9a-f]{40}$/);
  assert.match(record.buildManifestSHA256,/^[0-9a-f]{64}$/);
  assert.equal(record.approvalStatus,'pending');
  for(const [name,c] of Object.entries(record.captures)){
   const archive=record.archives[c.artifactId];
   assert.equal(archive.url,record.runUrl+'/artifacts/'+c.artifactId);
   assert.match(archive.digest,/^sha256:[a-f0-9]{64}$/);
   for(const key of ['sha256','metadataSHA256','hostSHA256','tourSHA256'])assert.match(c[key],/^[a-f0-9]{64}$/);
   assert.equal(c.hostSHA256,record.captures.hero.hostSHA256);
   assert.equal(c.tourSHA256,record.captures.hero.tourSHA256);
   assert.equal(c.buildManifestSHA256,record.buildManifestSHA256);
   assert.equal(c.quality,'high');
   assert.deepEqual(c.resolution,[1920,1080]);
   assert.equal(c.position.length,3);
   assert.equal(c.projection.length,16);
   assert.ok(Number.isFinite(c.weather.rain)&&Number.isFinite(c.weather.wetness));
   assert.ok(c.renderer.calls>0&&c.renderer.triangles>0);
   if(name.startsWith('motion-')){
    assert.equal(c.joints.length,19);
    assert.deepEqual(c.cameraMatrixWorld.slice(12,15),c.position);
    if(record===latest)assert.equal(c.weatherSource,undefined);
   }
  }
  for(const row of [reference.blueprint,...reference.images]){
   const link=row.runtimeEvidence.find(r=>r.revision===record.revision);
   assert.equal(link.runId,record.runId);
   assert.ok(link.captureIds.length>0&&link.captureIds.every(id=>record.captures[id]),row.id);
   assert.equal(row.ownerApproval,'pending');
   assert.ok(row.comparison.observed&&row.comparison.nextAction&&row.knownDeviations.length);
  }
 }
 const c=latest.captures;
 for(const {travel} of [c.stair,c['b02-stair']])assert.ok(travel.end[1]-travel.start[1]>.28);
 assert.ok(c.stair.travel.end[2]>c.stair.travel.start[2]&&c['b02-stair'].travel.end[2]<c['b02-stair'].travel.start[2]);
 assert.ok(c.wading.travel.states.dry&&c.wading.travel.states.wade);
 assert.equal(c.serving.subject.before-c.serving.subject.after,1);
 const pine=[0,1,2].map(i=>c['trees-'+i].subject);
 assert.deepEqual(pine.map(p=>p.distance),[6,15,27]);
 assert.ok(pine.every((p,i)=>!i||p.parts.every(([name,n],j)=>pine[i-1].parts[j][0]===name&&pine[i-1].parts[j][1]>n)));
});

test('context reviews identify the exact rows and owners while private originals remain provenance only',()=>{
 const inventory=JSON.parse(readFileSync('docs/qa/silent-fidelity-inventory.json'));
 const evidence=JSON.parse(readFileSync(inventory.executionReviews.evidence));
 assert.equal(inventory.reviewedRevision,evidence.revision);
 assert.equal(inventory.executionReviews.revision,evidence.revision);
 assert.equal(inventory.executionReviews.runId,evidence.runId);
 const ids=new Set();
 for(const review of inventory.executionReviews.reviews){
  assert.ok(review.remaining&&review.scope&&review.captureIds.length&&review.references.length);
  assert.ok(review.references.every(id=>inventory.referenceAudit.some(r=>r.id===id)));
  assert.ok(review.captureIds.every(id=>evidence.captures[id]));
  assert.ok([...review.productionOwners,...review.tests].every(f=>existsSync(f)));
  for(const id of review.ids){assert.ok(!ids.has(id),id);ids.add(id);}
 }
 const counts={};
 for(const [,id,,,status] of inventory.records){
  counts[status]=(counts[status]??0)+1;
  assert.equal(ids.has(id),status==='reviewed-in-context-with-deviations',id);
 }
 assert.equal(inventory.records.filter(r=>ids.has(r[1])).length,ids.size);
 assert.deepEqual(inventory.visualStatusCounts,counts);
 assert.equal(counts['historical-preserved'],152);
 assert.equal(counts['alternative-native-preserved-owner-digest-recorded'],72);
 const {sources:[bed,bath],activationChanged,rehashedInThisCheckout}=inventory.ownerSourceEvidence;
 assert.equal(activationChanged,false);
 assert.equal(rehashedInThisCheckout,false);
 const pack=JSON.parse(readFileSync(bed.catalog)).packs.find(p=>p.sourceFile===bed.file);
 const zip=JSON.parse(readFileSync(bath.catalog)).packages.find(p=>p.name===bath.file);
 assert.deepEqual([bed.bytes,bed.sha256],[pack.bytes,pack.sourceSha256]);
 assert.deepEqual([bath.bytes,bath.entries,bath.sha256],[zip.bytes,zip.nestedFiles,zip.sha256]);
});
