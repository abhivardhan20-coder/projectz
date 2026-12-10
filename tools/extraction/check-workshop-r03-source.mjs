// Verify the exact donor-to-native extraction without executing the HTML.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const filename='Project_Z_Workshop_Tools_R03.html',hash=b=>createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(process.argv[2]??new URL('../../authoring/workshop-r03/source/'+filename,import.meta.url));
assert.equal(raw.length,999158);assert.equal(hash(raw),'aee632462049c86fa5ce3b4cea19b76f679a3e7ebcbf52fc2ddd4551a4cf25db');
const script=raw.toString('utf8').match(/<script type="module">([\s\S]*?)<\/script>/)[1];
assert.equal(hash(script),'268271b950ca04f1b02088022044557c5a0da2da07adba19c9a37040b0ed7872');
const out='/* Original supplied factory: '+filename+'; rights review pending before public redistribution. */\n'+script.slice(script.indexOf('const GEOM='),script.indexOf('window.ProjectZWorkshop=')).trimEnd()+'\n\nexport {W,createWorkshopToolKit,createInstance};\n';
assert.equal(hash(out),'6b2e7788109934b5d5bd2ee541200dffdd3b2d39aae2c0d091ad795ce377a75e');
assert.equal(out,fs.readFileSync(new URL('../../game/src/assets/equipment/workshop.mjs',import.meta.url),'utf8'));
console.log('Exact R03 native model factory; no preview renderer or HTML runtime.');
