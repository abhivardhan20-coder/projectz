import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {assertBudgetCoverage,assertRenderWork} from './render-work-budget.mjs';
const budgets=JSON.parse(await fs.readFile('docs/qa/release-baseline.json','utf8'));
const r=JSON.parse(await fs.readFile(process.argv[2]??'qa-artifacts/profile.json','utf8'));
const scenes=['starting-residence','apartment-b01-floor-1','clinic','supermarket','workshop-night','utility-compound','farm','woodland','estuary-wildlife'];
assert.equal(r.schema,1);assert.equal(r.conditions.software,true);assert.equal(r.conditions.quality,'low');assert.equal(r.conditions.frames,12);assert.equal(r.conditions.warmup,8);assert.equal(r.conditions.width,960);assert.equal(r.conditions.height,540);
assert.equal(r.scenes.length,scenes.length);assert.equal(r.conditions.browser,budgets.renderWorkEvidence.browser);assert.equal(r.conditions.query,'');
assertBudgetCoverage(budgets.softwareProfileBudgets,scenes);
for(const scene of scenes){
 const s=r.scenes.find(x=>x.scene===scene);assert.ok(s&&!s.error,scene+': '+s?.error);
 assert.deepEqual(s.errors,[]);assert.deepEqual(s.failed,[]);assert.equal(s.inventoryInputVerified,true);
 for(const stat of [s.initial,s.afterWarmup]){assert.equal(stat.frames,12);assert.ok([stat.p50,stat.p95,stat.p99,stat.max,stat.mean].every(n=>Number.isFinite(n)&&n>0));assert.ok(stat.p50<=stat.p95&&stat.p95<=stat.p99&&stat.p99<=stat.max);}
 assert.ok(s.after.renderer.calls>0&&s.after.renderer.triangles>0&&s.after.mode==='webgl2');assert.deepEqual(s.after.framebuffer,{width:1920,height:1080,compliant:true});assert.ok(s.resources.requests>0&&s.resources.encodedBytes>0);
 assert.ok(Number.isFinite(s.initializedMs)&&s.initializedMs>0);
 assert.ok(Number.isFinite(s.sample.heapBefore)&&Number.isFinite(s.sample.heapAfter));
 assertRenderWork(s.after.renderer,budgets.softwareProfileBudgets[scene],scene);
 console.log(scene,'software p50/p95/p99',s.afterWarmup.p50,s.afterWarmup.p95,s.afterWarmup.p99,'draw calls',s.after.renderer.calls);
}
console.log('PASS: complete nine-district software profile and render-work ceilings; no physical-GPU timing certification');
