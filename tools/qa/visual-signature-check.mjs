import assert from 'node:assert/strict';
export function compareVisualSignature(actual,baseline,district,scenario){
 const expected=baseline?.cases?.[district],limits=baseline?.limits;
 assert.equal(baseline?.schema,1,'Visual baseline schema');assert.equal(expected?.scenario,scenario,'Visual baseline scenario '+district);
 for(const k of ['width','height','columns','rows'])assert.equal(actual?.[k],baseline[k],'Visual signature '+k+' differs '+district);
 assert.equal(baseline.columns,16);assert.equal(baseline.rows,9);
 const n=baseline.columns*baseline.rows*3;
 assert.ok(typeof expected.rgb8==='string'&&expected.rgb8.length===n/3*4,'Malformed reference signature '+district);
 const rgb=Buffer.from(expected.rgb8,'base64');assert.equal(rgb.length,n,'Reference signature length '+district);assert.equal(rgb.toString('base64'),expected.rgb8,'Malformed reference encoding '+district);
 assert.ok(Array.isArray(actual.cells)&&actual.cells.length===n&&actual.cells.every(v=>Number.isInteger(v)&&v>=0&&v<=255),'Malformed visual signature '+district);
 const delta=[];
 for(let i=0;i<n;i+=3)delta.push((Math.abs(actual.cells[i]-rgb[i])+Math.abs(actual.cells[i+1]-rgb[i+1])+Math.abs(actual.cells[i+2]-rgb[i+2]))/3);
 delta.sort((a,b)=>a-b);
 const mean=delta.reduce((a,b)=>a+b,0)/delta.length,p90=delta[Math.ceil(.9*delta.length)-1];
 assert.ok(Number.isFinite(limits?.maxMean)&&limits.maxMean>0&&limits.maxMean<=255&&Number.isFinite(limits?.maxP90)&&limits.maxP90>0&&limits.maxP90<=255,'Missing visual limits');
 return {mean,p90,passed:mean<=limits.maxMean&&p90<=limits.maxP90};
}
