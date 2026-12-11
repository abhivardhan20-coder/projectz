import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const baseline=JSON.parse(await fs.readFile('docs/qa/presentation/capture-report.json','utf8')),budgets=JSON.parse(await fs.readFile('docs/qa/release-baseline.json','utf8')),current=JSON.parse(await fs.readFile(process.argv[2]??'qa-artifacts/presentation/report.json','utf8'));
assert.deepEqual(current.viewport,baseline.viewport);assert.equal(current.quality,baseline.quality);assert.equal(current.renderer,'webgl2');
assert.equal(current.cases.length,9);assert.equal(new Set(current.cases.map(r=>r.district)).size,9);
for(const expected of baseline.cases){
 const row=current.cases.find(c=>c.district===expected.district);assert.ok(row?.pass,'Missing/pending district '+expected.district);
 assert.equal(row.name,expected.scenario);assert.deepEqual(row.position,expected.position);assert.equal(row.yaw,expected.yaw);assert.equal(row.time,expected.worldTime);
 assert.ok(row.camera.every((v,i)=>Math.abs(v-expected.camera[i])<.001),'Camera changed '+row.district);
 assert.equal(row.renderMode,'webgl2');assert.deepEqual(row.errors,[]);assert.deepEqual(row.failed,[]);
 assert.ok(row.capture?.bytes>512&&row.capture.mean>2&&row.capture.deviation>.75,'Invalid screenshot '+row.district);
 const b=budgets.viewpointBudgets[row.district];
 if(b){assert.ok(row.renderer.calls<=b.maxDrawCalls,'Draw regression '+row.district);assert.ok(row.renderer.triangles<=b.maxTriangles,'Triangle regression '+row.district);}
 if(row.district==='E')assert.ok(row.capture.mean>=budgets.nightWorkshop.minMean&&row.capture.mean<=budgets.nightWorkshop.maxMean,'Workshop night readability regression');
}
console.log('PASS: nine canonical camera views, nonblank captures, B/D/I render-work ceilings and bounded night luminance');
