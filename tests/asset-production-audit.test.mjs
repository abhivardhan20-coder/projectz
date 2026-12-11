import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {auditProductionAssetCatalog} from '../tools/inventory/asset-production-audit.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const manifest=()=>load('docs/assets/ASSET_PRODUCTION_MANIFEST.json');

test('the unique catalog records link to their actual public descriptor bodies',()=>{
 const r=auditProductionAssetCatalog();
 assert.equal(r.manifestIds,1480);
 assert.equal(r.publicConverted,87);
 assert.equal(r.looseGltfFiles,0);
});
test('asset inventory rejects duplicate IDs, broken runtime paths and altered descriptor hash',()=>{
 const a=manifest(),g=a.groups[0],runtime=g.columns.indexOf('runtime');
 g.rows[1][0]=g.rows[0][0];
 assert.throws(()=>auditProductionAssetCatalog({manifest:a}),/duplicate ID/);
 const b=manifest();b.groups[0].rows[0][runtime]='public/assets/native/never-present.json';
 assert.throws(()=>auditProductionAssetCatalog({manifest:b}),/Missing tracked reference/);
 const registry=load('game/data/public-native-registry.json');
 registry.assets[0].descriptorSHA256='0'.repeat(64);
 assert.throws(()=>auditProductionAssetCatalog({registry}),/live descriptor digest/);
});
