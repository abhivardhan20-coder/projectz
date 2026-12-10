import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const name='Project_Z_HVR09_Medical_Props_R04.html',hash=x=>createHash('sha256').update(x).digest('hex');
const raw=fs.readFileSync(process.argv[2]??new URL('../../authoring/medical-r04/source/'+name,import.meta.url));
assert.equal(raw.length,2571653);assert.equal(hash(raw),'d2d12afec0ceccb611fcf67adb59aeb59f8a7b04532c7f696f8966cc97f087e5');
const script=raw.toString('utf8').match(/<script type="module">([\s\S]*?)<\/script>/)[1];
assert.equal(hash(script),'108b530b4c16f76c12c81933ddd3e7b127b47656472a63b52546a2534b351355');
const out='/* Original supplied factory: '+name+'; rights review pending before public redistribution. */\n'+script.slice(script.indexOf('const EMBEDDED_TEXTURES='),script.indexOf('window.ProjectZMedicalR04=')).trimEnd()+'\n\nexport { createMedicalAssetKit,createClinicPrefab,CATALOG,FAMILIES,buildModel,metadataFor };\n';
assert.equal(hash(out),'606e476e1997be24bd69f7f320e92827aeadfea103cc3fb2b62bf555a8161bd2');
assert.equal(out,fs.readFileSync(new URL('../../game/src/assets/equipment/medical.mjs',import.meta.url),'utf8'));console.log('Exact R04 native model factory and embedded textures.');
