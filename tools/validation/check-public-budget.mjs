import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const baseline=JSON.parse(await fs.readFile('docs/qa/release-baseline.json','utf8')),report=JSON.parse(await fs.readFile(process.argv[2]??'qa-artifacts/build-manifest.json','utf8'));
assert.ok(Number.isSafeInteger(report.totalBytes)&&report.totalBytes>0&&report.totalBytes<=baseline.publicBuild.maxBytes,'Public bundle size budget exceeded; review baseline and release scope');
console.log('Public bytes',report.totalBytes,'baseline',baseline.publicBuild.bytes,'ceiling',baseline.publicBuild.maxBytes);
