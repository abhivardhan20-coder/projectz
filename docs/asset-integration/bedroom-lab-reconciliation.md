# Historical Bedroom Asset Lab reconciliation

Branch: integration/hillview-asset-expansion. Historical registry retained, all 72 IDs; exact source archived at the requested authoring path. No donor geometry rewritten.

## Verified source and descriptor findings
All eight embedded modules match the extracted runtime after import normalization and the catalog alias. Local CPU evaluation of both uploaded source geometry modules verified finite vertices, normals, UVs and valid indices for each of 72 IDs at every LOD. All 72 pairs have identical nominal dimensions, motion definitions, collider descriptors, sockets and storage descriptors. All eight authored Lab and R2 template checks report valid. None of the Lab's named parts are absent from R2.

| LOD | Lab triangles | Realistic R2 triangles | Lab material/component batches | R2 batches |
|---|---:|---:|---:|---:|
| 0 | 183032 | 293352 | 300 | 309 |
| 1 | 63232 | 109308 | 300 | 309 |
| 2 | 35998 | 56528 | 300 | 309 |

60/72 Lab variants are cheaper at each LOD. This is geometry accounting, not frame-time or GPU draw-call benchmarking. Lab's 128x128 procedural textures are smaller than R2's 512 wood / 256 other textures; R2 adds richer directional grain, fabric detail, curved hardware, edge lips, seams, and tapered legs. Smaller textures and geometry are potential low-end candidates, not proof of acceptable visual quality. No unique live Lab variant was approved; all remain historically available. Reject automatic replacement of newer assets and independent room population.

## Save and placement policy
Historical and R2 IDs share semantic suffixes but retain their separate revision-qualified registry IDs. All matching Lab/R2 descriptors support their own version-one logical state format. Foundry uses a different snapshot schema; no implicit conversion. The existing live bedroom decoration is visual-only; persisted containers are host furnishing IDs, not visual pack IDs. No migration or loot re-seeding is necessary. The third historical selection slot now uses the R2 candidate through the existing fit gate. Foundry A01 and other existing Foundry assignments are retained. If the candidate cannot fit the existing collider, keep the original fixture. No new room, map placement or interaction owner.

## Reproducible all-variant comparison
Run `node tools/qa/bedroom-revision-comparison.mjs` against the pinned runtime. The branch CI uploads comparison.json and comparison.md for 72 rows, including all 3 LODs, bounds, material properties, structure, storage, collision and mechanism descriptors. A matching ID is not evidence of compatible Foundry saved state. Actual browser visual quality, GPU draw calls and comparable frame times are unverified. Do not activate any low-cost Lab variant without those checks.

Direct local Git checkout failed due to DNS; branch CI is the pinned-runtime validation path. See Actions for completed results.
