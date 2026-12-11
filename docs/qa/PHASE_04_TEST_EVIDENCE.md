# Phase 04 test evidence

Linux workspace, Node 24.24.0/npm 11.21.3, Chromium 131.0.6778.0 with SwiftShader in the authoring gallery. Hosted repository Node 22 matrix and physical GPU certifications are not implied.

| Check | Results |
|---|---|
| Canonical manifest/provenance | 1,480 unique IDs, 87 native descriptors byte-verified; 28/28 source provenance checks |
| Family tests P04-003 through 010 | Respectively 17, 26, 16, 37, 25, 27, 31 and 116 tests passed. Two additional manifest negative/positive tests passed. Counts overlap; do not add to full-suite totals. |
| Owner intake format | Draft 2020-12 schema, a real converted faucet record passes; five malformed alternatives refused. |
| Browser authoring gallery | House, faucet and poultry actual native views, 3/3; select views, lights, grid, actual collider boxes where available and existing clips. [Raw](evidence/phase-04/gallery-inspection.jsonl) and [sheet](evidence/phase-04/native-gallery-samples.jpg). |
| Public build audit | 428 files, 31,275,780 bytes; exact manifest `95624f98cb8a7e2daab0dfbc3234b8f15bc8ddad34c4e9573e2b75bffe65333d` matches the verified post-map runtime. |
| Prior full runtime suite | 595/595 on the owner-map runtime; Phase 04 introduces two authoring manifest regression tests, passed in isolation. |

Use `node tools/inventory/asset-production-audit.mjs`, `npm run validate:assets`, `npm run validate:provenance`, `npm run build:public && npm run audit:public`, `npm test` and `PZ_CHROMIUM_PATH=… node tools/qa/asset-gallery-inspection.cjs`. Draw and triangle counts noted in the [benchmark](../performance/PHASE_04_PERFORMANCE_SUMMARY.md) are not physical frame rates. No intentional weakening of gates.
