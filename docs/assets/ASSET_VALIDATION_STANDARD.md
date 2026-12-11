# Asset validation standard

| Gate | Evidence |
|---|---|
| Intake | Existing ID or reviewed addition, exact original path and hash, licence record, dimensions and reference version. Validate [schema](asset-production.schema.json), then audit registry resolution; JSON validity is not owner approval. |
| Geometry | Finite attributes and transforms, valid indices and winding, UVs/materials where applicable, measured bounds and pivot, compatible LOD references. |
| Animation/interaction | Native clips or procedural owner with real rig/sockets, no hidden simulation, collision/clearance at moving states. Mark non-applicability explicitly. |
| Representative scene | Same native scene/setting with independent test; check model and silhouette across LOD, actual anchors, object lifetime and preservation across stream/restart. |
| Performance | Compare representative matched camera/seed/quality at native 1080p. Record triangle/draw/material/texture/prepare/cleanup data. Gallery counts aren't measured game workloads; software tests aren't physical GPU certification. |
| Release | Use existing catalog, provenance, exact build and gameplay suites; confirm original and derivatives' rights and owner approval independently. Keep blocked predicates visible. |

Run `node tools/inventory/asset-production-audit.mjs`, `npm run validate:assets`, `npm run validate:provenance`, scoped model tests, `npm test` and the public build audit. Use protected disposable saves for mutation/restore evidence. See [import guide](ASSET_IMPORT_GUIDE.md).

P04-002 gallery check: [logged inspections](../qa/evidence/phase-04/gallery-inspection.jsonl) reproduce with `node tools/qa/asset-gallery-inspection.cjs` against this checkout, using optional `PZ_CHROMIUM_PATH` for the supported installed browser. Three examples covered procedural house, converted faucet and converted poultry, orthographic cameras, metric grid, lighting, material inventory, variant selection and applicable clips. The house collider box control was exercised. Chromium 131 / SwiftShader gallery results are not gameplay GPU benchmarks. Draft 2020-12 validation accepted a real faucet record and rejected GLTF format, zero dimension, traversal in a module path, verified rights without checksum and no native model reference.
