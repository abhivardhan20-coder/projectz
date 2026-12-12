import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compareVisualSignature} from '../tools/qa/visual-signature-check.mjs';

const dir='docs/qa/presentation/silent-v1/';
const load=p=>JSON.parse(readFileSync(p));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
test('the versioned owner review is independent of the live nine-district gate',()=>{
 const v=load(dir+'candidate.json'),historical='docs/qa/hosted-visual-baseline.json',budgets='docs/qa/release-baseline.json';
 const baseline=load(historical),limits=load(budgets);
 assert.equal(v.releaseInput,false);
 assert.equal(v.approvalStatus,'pending');
 assert.equal(v.historicalSHA256,hash(historical));
 assert.equal(v.workBudgetSHA256,hash(budgets));
 assert.deepEqual(v.limits,baseline.limits);
 assert.deepEqual(v.limits,{maxMean:3,maxP90:8});
 assert.deepEqual(Object.keys(v.cases),[...'ABCDEFGHI']);
 assert.equal(v.runs[0].commit,'cdb8516b1ea9ad9741dac2976393991f041d5f7a');
 for(const [district,c] of Object.entries(v.cases)){
  assert.equal(hash(dir+c.file),c.sha256);
  assert.equal(c.historicalJPEG,baseline.cases[district].sha256);
  assert.ok(c.camera.length===3&&c.position.length===3&&Number.isFinite(c.yaw));
  assert.equal(c.seedWeather.profile,'clear');
  const sig={width:v.width,height:v.height,columns:v.columns,rows:v.rows,cells:[...Buffer.from(c.rgb8,'base64')]};
  const measured=compareVisualSignature(sig,baseline,district,c.scenario,{captureSize:[1920,1080]});
  assert.deepEqual(measured,c.historicalDelta);
  assert.deepEqual(c.limit,limits.viewpointBudgets[district]);
  assert.ok(c.renderer.calls<=c.limit.maxDrawCalls&&c.renderer.triangles<=c.limit.maxTriangles);
 }
});
