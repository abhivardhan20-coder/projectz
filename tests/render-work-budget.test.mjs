import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {assertBudgetCoverage,assertRenderWork} from '../tools/qa/render-work-budget.mjs';
const b=JSON.parse(await fs.readFile(new URL('../docs/qa/release-baseline.json',import.meta.url),'utf8'));
const scenes=['starting-residence','apartment-b01-floor-1','clinic','supermarket','workshop-night','utility-compound','farm','woodland','estuary-wildlife'];
test('all nine presentation and profile budgets are mandatory',()=>{
 assertBudgetCoverage(b.viewpointBudgets,[...'ABCDEFGHI']);assertBudgetCoverage(b.softwareProfileBudgets,scenes);
 const copy={...b.viewpointBudgets};delete copy.A;assert.throws(()=>assertBudgetCoverage(copy,[...'ABCDEFGHI']),/Incomplete/);
 assert.throws(()=>assertBudgetCoverage({...copy,X:b.viewpointBudgets.A},[...'ABCDEFGHI']),/Incomplete/);
});
test('every recorded workload and boundary passes; one extra call or triangle fails',()=>{
 for(const [name,limit] of Object.entries({...b.viewpointBudgets,...b.softwareProfileBudgets})){
  assertRenderWork({calls:limit.baselineDrawCalls,triangles:limit.baselineTriangles},limit,name);
  const edge={calls:limit.maxDrawCalls,triangles:limit.maxTriangles};assertRenderWork(edge,limit,name);
  assert.throws(()=>assertRenderWork({...edge,calls:edge.calls+1},limit,name),/Draw regression/);
  assert.throws(()=>assertRenderWork({...edge,triangles:edge.triangles+1},limit,name),/Triangle regression/);
 }
});
test('missing limits and malformed or empty renderer counters fail closed',()=>{
 const limit=b.viewpointBudgets.A;
 for(const calls of [0,-1,NaN,Infinity,1.5,'10',undefined])assert.throws(()=>assertRenderWork({calls,triangles:1},limit,'A'),/Draw regression/);
 assert.throws(()=>assertRenderWork({calls:1,triangles:1},undefined,'A'),/Missing or invalid/);
});
