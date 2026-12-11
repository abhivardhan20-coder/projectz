# Phase 04 asset inventory baseline (P04-001)

Inspected Project Z main `6e289fcaf6206d3cc7844f56c7e423ccf62fc77f`, 2026-12-11 UTC; the intervening map-realignment changes do not alter asset files, rights or catalog IDs. Use the [canonical manifest](ASSET_PRODUCTION_MANIFEST.json), not this report, for per-record asset IDs, native references, dimensions/scale, pivots, materials, interaction, collision, LOD and approval evidence. Unknown values stay unknown. The [reproducible audit](../../tools/inventory/asset-production-audit.mjs) and [data](../qa/evidence/phase-04/inventory-evidence.json) are authoring-only.

| Count by type | Observed |
|---|---:|
| Unique production manifest rows (design rows, formats and version variants included) | 1,480 |
| Canonical public native converted representations | 87 |
| Older grouped catalog families / named forge deliverables | 53 / 45 |
| Tracked authored sources and artifacts / gallery files / public asset files | 233 / 14 / 217 |
| Runtime asset-tree files / distinct checked manifest runtime references | 101 / 189 |
| Distinct linked source files hashed / source labels not directly resolved to one tracked file | 93 / 158 |

The 101 asset-tree files span architecture **4**, interiors/retail **25**, infrastructure **7**, vegetation **12**, character/wildlife **4**, equipment/resources **6**, environmental/detail **13**, and shared/legacy adapters **30**. These are files, not unique production-ready models. The audit checks row shape, unique IDs, runtime path existence, 87 manifest-to-registry matches, exact native descriptor hashes, and registry file references. Source labels include zip members and older checkpoint IDs; they are not a count of missing models. There are no loose tracked GLB/GLTF files; that is not by itself a transitive runtime compliance test.

[Version register](ASSET_VERSION_REGISTER.md) differentiates exact artwork/donor evidence, retained historical versions, current mounts and missing validation. [Backlog](ASSET_PRODUCTION_BACKLOG.md) prioritizes demonstrable gaps over new authoring. Every source/runtime or integration status derived from the baseline is separate from owner approval, commercial rights clearance and physical hardware results. Named variants without fit, collision, animation or visual evidence remain unverified. No model was regenerated or claimed ready by the audit.
