import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {assertBudgetCoverage,assertRenderWork} from './render-work-budget.mjs';
import {compareVisualSignature} from './visual-signature-check.mjs';
const baseline=JSON.parse(await fs.readFile('docs/qa/presentation/capture-report.json','utf8')),budgets=JSON.parse(await fs.readFile('docs/qa/release-baseline.json','utf8')),current=JSON.parse(await fs.readFile(process.argv[2]??'qa-artifacts/presentation/report.json','utf8'));
const visual=JSON.parse(await fs.readFile('docs/qa/hosted-visual-baseline.json','utf8'));
assert.equal(current.browser,visual.browser,'Visual baseline browser differs');assertBudgetCoverage(visual.cases,[...'ABCDEFGHI']);
assert.deepEqual(current.viewport,baseline.viewport);assert.equal(current.quality,baseline.quality);assert.equal(current.renderer,'webgl2');
assert.equal(current.browser,budgets.renderWorkEvidence.browser);assertBudgetCoverage(budgets.viewpointBudgets,[...'ABCDEFGHI']);
assert.equal(current.cases.length,9);assert.equal(new Set(current.cases.map(r=>r.district)).size,9);
const visualFailures=[];
for(const expected of baseline.cases){
 const row=current.cases.find(c=>c.district===expected.district);assert.ok(row?.pass,'Missing/pending district '+expected.district);
 assert.equal(row.name,expected.scenario);assert.deepEqual(row.position,expected.position);assert.equal(row.yaw,expected.yaw);assert.equal(row.time,expected.worldTime);
 assert.ok(row.camera.every((v,i)=>Math.abs(v-expected.camera[i])<.001),'Camera changed '+row.district);
 assert.equal(row.renderMode,'webgl2');assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);
 assert.ok(row.capture?.bytes>512&&row.capture.mean>2&&row.capture.deviation>.75,'Invalid screenshot '+row.district);
 assertRenderWork(row.renderer,budgets.viewpointBudgets[row.district],row.district);
 // Preserve the exact full-HD capture requirement independently of the
 // historical signature's lower-resolution source dimensions.
 assert.equal(row.capture.width,1920,'Full-HD eye capture width '+row.district);
 assert.equal(row.capture.height,1080,'Full-HD eye capture height '+row.district);
 const comparison=compareVisualSignature(row.capture.signature,visual,row.district,row.name,{captureSize:[1920,1080]});
 console.log(row.district,'visual delta',comparison.mean.toFixed(3),comparison.p90.toFixed(3));
 if(row.visualProbe){
  assert.equal(row.visualProbe.restored,true);
  for(const v of row.visualProbe.layers){
   if(!v.signature)continue;
   const diagnostic=compareVisualSignature(v.signature,visual,row.district,row.name,{captureSize:[1920,1080]});
   console.log('DIAGNOSTIC ONLY',row.district,v.layer,'objects',v.count,'mean',diagnostic.mean.toFixed(3),'p90',diagnostic.p90.toFixed(3),'normal mean',comparison.mean.toFixed(3));
  }
 }
 if(!comparison.passed)visualFailures.push({district:row.district,mean:comparison.mean,p90:comparison.p90});
 if(row.district==='E')assert.ok(row.capture.mean>=budgets.nightWorkshop.minMean&&row.capture.mean<=budgets.nightWorkshop.maxMean,'Workshop night readability regression');
}
assert.equal(visualFailures.length,0,'Spatial color regressions: '+JSON.stringify(visualFailures));
console.log('PASS: nine canonical camera views, nonblank captures, all nine render-work ceilings, spatial color comparisons and bounded night luminance');
