import assert from 'node:assert/strict';
export function assertBudgetCoverage(budgets,expected){
 assert.ok(budgets&&typeof budgets==='object'&&!Array.isArray(budgets),'Missing render-work budgets');
 assert.deepEqual(Object.keys(budgets).sort(),[...expected].sort(),'Incomplete render-work budget coverage');
}
export function assertRenderWork(renderer,budget,label){
 const valid=n=>Number.isSafeInteger(n)&&n>0;
 assert.ok(valid(budget?.maxDrawCalls)&&valid(budget?.maxTriangles),'Missing or invalid render-work budget '+label);
 assert.ok(valid(renderer?.calls)&&renderer.calls<=budget.maxDrawCalls,'Draw regression '+label+': '+renderer?.calls+' > '+budget.maxDrawCalls);
 assert.ok(valid(renderer?.triangles)&&renderer.triangles<=budget.maxTriangles,'Triangle regression '+label+': '+renderer?.triangles+' > '+budget.maxTriangles);
}
