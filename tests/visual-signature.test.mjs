import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {compareVisualSignature} from '../tools/qa/visual-signature-check.mjs';
import {assertBudgetCoverage} from '../tools/qa/render-work-budget.mjs';
const baseline=JSON.parse(await fs.readFile(new URL('../docs/qa/hosted-visual-baseline.json',import.meta.url),'utf8'));
const signature=district=>({width:baseline.width,height:baseline.height,columns:baseline.columns,rows:baseline.rows,cells:[...Buffer.from(baseline.cases[district].rgb8,'base64')]});
const compare=(s,district='A',b=baseline)=>compareVisualSignature(s,b,district,baseline.cases[district].scenario);
test('all nine canonical visual signatures and fixed bounds are present and self-match',()=>{
 assertBudgetCoverage(baseline.cases,[...'ABCDEFGHI']);assert.deepEqual(baseline.limits,{maxMean:3,maxP90:8});
 for(const d of 'ABCDEFGHI'){assert.deepEqual(compare(signature(d),d),{mean:0,p90:0,passed:true});assert.ok(baseline.cases[d].observedMaxMean<=baseline.limits.maxMean&&baseline.cases[d].observedMaxP90<=baseline.limits.maxP90);}
});
test('spatial reversal fails even though overall RGB histogram remains identical',()=>{
 const a=signature('D'),cells=a.cells.reduce((rows,v,i)=>{if(i%3===0)rows.push(a.cells.slice(i,i+3));return rows;},[]).reverse().flat();
 assert.deepEqual([...cells].sort((x,y)=>x-y),[...a.cells].sort((x,y)=>x-y));assert.equal(compare({...a,cells},'D').passed,false);
});
test('small color rounding variation passes; broad material shift and invalid signatures fail',()=>{
 const a=signature('A');assert.equal(compare({...a,cells:a.cells.map(v=>Math.min(255,v+1))}).passed,true);
 assert.equal(compare({...a,cells:a.cells.map(v=>Math.min(255,v+16))}).passed,false);
 assert.throws(()=>compare({...a,width:1}),/width/);assert.throws(()=>compare({...a,cells:a.cells.slice(1)}),/Malformed visual signature/);
 assert.throws(()=>compareVisualSignature(a,baseline,'A','wrong-camera'),/scenario/);
 assert.throws(()=>compare(a,'A',{...baseline,limits:{}}),/Missing visual limits/);
});

test('full-HD capture uses the same normalized spatial grid and unchanged color tolerances',()=>{
 const a=signature('A'),full={...a,width:1920,height:1080};
 const compareHD=(s,b=baseline,size=[1920,1080])=>compareVisualSignature(s,b,'A',baseline.cases.A.scenario,{captureSize:size});
 assert.deepEqual(compareHD(full),{mean:0,p90:0,passed:true});
 assert.equal(compareHD({...full,cells:full.cells.map(v=>Math.min(255,v+16))}).passed,false);
 assert.throws(()=>compareHD(a),/width differs/);
 assert.throws(()=>compareHD({...full,width:1919}),/width differs/);
 assert.throws(()=>compareHD({...full,height:1079}),/height differs/);
 assert.throws(()=>compareHD({...full,columns:15}),/columns differs/);
 assert.throws(()=>compareHD(full,{...baseline,height:350}),/aspect ratio/);
 assert.throws(()=>compareHD({...full,width:1280,height:800},baseline,[1280,800]),/aspect ratio/);
 // Legacy strict callers still reject a different capture size.
 assert.throws(()=>compare(full),/width differs/);
});
