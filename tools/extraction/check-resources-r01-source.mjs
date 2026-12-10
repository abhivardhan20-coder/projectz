// Reproducible source extraction; never load donor HTML or its preview.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const name='Project_Z_Resource_Assets.html',sha=b=>createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(process.argv[2]??new URL('../../authoring/resources-r01/source/'+name,import.meta.url));assert.equal(raw.length,860362);
assert.equal(sha(raw),'f226903d65f13942ffa7e463f3cafacbd76ac238bcddfb9094d2dc5d6db641dd');
const s=raw.toString('utf8').match(/<script type="module">([\s\S]*?)<\/script>/)[1];assert.equal(sha(s),'9937040008a6142dee882b06fe7327e5aac714fea5a942c38f0b6ec6cf0c380b');
const native='/* Original supplied factory: '+name+'; rights review pending before public redistribution. */\n'+s.slice(s.indexOf('const GEOM='),s.indexOf('function offlineRenderer')).trimEnd()+'\n'+s.slice(s.indexOf('function createResourceAssetKit'),s.indexOf('function threeRenderer(')).trimEnd()+'\n\nexport {createResourceAssetKit,CAT,createRawInstance,createPreviewLedger};\n';
assert.equal(sha(native),'740dba71a803d74021e9c93cb7cd048103dd6a8565d085f83bacf1bd3563d578');assert.equal(native,fs.readFileSync(new URL('../../game/src/assets/equipment/resources.mjs',import.meta.url),'utf8'));
console.log('Exact source R01 native factory; no preview renderer imported');
