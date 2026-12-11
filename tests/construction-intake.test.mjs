import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const tool=fileURLToPath(new URL('../tools/qa/construction-intake.mjs',import.meta.url));
const run=(...args)=>execFileSync(process.execPath,[tool,...args],{encoding:'utf8'});

test('construction intake joins all 14 sites to their existing survey and reproduces held road redlines',()=>{
 const result=JSON.parse(run());
 assert.equal(result.districts,9);
 assert.equal(result.sites.length,14);
 assert.equal(new Set(result.sites.map(x=>x.id)).size,14);
 assert.deepEqual(result.issues.filter(x=>x.mounted>0).map(x=>x.site),['B02','F01']);
 assert.equal(result.sites.find(x=>x.id==='B02').levels,4);
 assert.equal(result.sites.find(x=>x.id==='G01-HOUSE').siteOwner,'2:9');
 assert.equal(run('--csv'),readFileSync(new URL('../docs/qa/evidence/phase-05/parcel-and-envelope-redlines.csv',import.meta.url),'utf8'));
});
