import test from 'node:test';import assert from 'node:assert/strict';
import {suites,selectSuite} from '../tools/qa/district-tour-suites.cjs';
test('district shards retain the 17 mandatory distinct scenes and fail missing or duplicated rows',()=>{
 const expected='utility-workshop utility-compound utility-shed residential-street apartment-courtyard apartment-b01-floor-1 apartment-b02-floor-3 clinic residential-kitchen supermarket market-exterior market-loading farm woodland workshop-night estuary-wildlife infected-road'.split(' ');
 const rows=expected.map(name=>({name})),chosen=Object.keys(suites).flatMap(k=>selectSuite(rows,k).map(r=>r.name));
 assert.equal(chosen.length,17);assert.deepEqual([...new Set(chosen)].sort(),expected.sort());
 assert.throws(()=>selectSuite(rows.slice(1),'utility'),/coverage/);
 assert.throws(()=>selectSuite([...rows,rows.find(r=>r.name==='clinic')],'built'),/coverage/);
 assert.throws(()=>selectSuite(rows,'unknown'),/Unknown/);
});
