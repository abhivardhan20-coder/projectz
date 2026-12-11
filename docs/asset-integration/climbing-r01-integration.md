# Climbing Vegetation R01 — preservation and revision reconciliation

## Provenance and scope
Original `authoring/hillview-wave-02/climbing-r01/source/PZ_Climbing_Vegetation_R01(2).html`, 56879 bytes; SHA-256 `e187046aa3783faff55190c078ae152df33eb01f579cfaa4fb7139eab32e0095`; Git blob `f5361f7284082bde2286e0c71aa0c624fd631b02`. Byte-identical to the uploaded source; 31842-character native generator section matches exactly. All 80 variant IDs and seven families remain registered under `wave2.climbing-r01.*`. The source viewer, demo hosts and CDN bootstraps are authoring-only. The gameplay runtime imports the existing native generator, not the HTML.

## Direct source and metric comparison
The 80 matching catalog IDs have identical names, family, index and seed. Both revisions use native host charts, sampled splines, rooted attachment, twining/tendril structures, merged buffers and GPU wind. R01 uses individual alpha-cutout leaves with lower tessellation and simpler shading. R02's increased chart sampling and leaf density, petiole/leaf orientation, sculpted lamina meshes and folded midrange blades produce substantially different foliage. R02 also uses higher-resolution leaf textures and bump shading. No donor geometry, leaf texture or material is overwritten by the other.

Local source audit tested both original generator sections, each 80 models × four seasons × four LODs = 2560 valid finite buffer configurations, and 54 prunable default graphs in each revision. Summer totals (complete catalog, not simultaneous world population):

| LOD | R01 triangles | R02 triangles | R01 mesh submissions | R02 mesh submissions | R01 lower-triangle IDs |
|---|---:|---:|---:|---:|---:|
| 0 | 965280 | 2024296 | 153 | 204 | 61 |
| 1 | 190468 | 545656 | 153 | 204 | 62 |
| 2 | 73448 | 104288 | 153 | 198 | 44 |
| 3 | 21274 | 29058 | 153 | 192 | 40 |

At default seed/host/stage, 31/80 support graphs match exactly (CV-02-11, all CV-05, CV-06 and CV-07); 18/80 leaf arrays match. No default ID has identical complete buffers at all four LODs. Matching node numbering in selected default examples does not establish compatibility for different host, anchor, seed, coverage, stage or pruning history. R01 even has *more* triangles for 1 LOD0, 5 LOD2 and 9 LOD3 configurations. There is no blanket low-cost substitution.

| Family | Configurations | Support graph matches | Decision |
|---|---:|---:|---|
| Wild vines | 12 | 0 | Keep R01 historical; prefer R02 branching/leaf anatomy. |
| English ivy | 14 | 1 | Keep legacy wall/corner/tree chart recipes; R02 live facade. |
| Creeping groundcover | 12 | 0 | Keep legacy surface state; R02 already fit-checked on real terrain. |
| Hanging vines | 12 | 0 | Keep legacy trailing graphs; R02 approved support edges. |
| Tendrils | 8 | 8 | Same triangle totals; no measured benefit from replacing R02. |
| Structural stems | 10 | 10 | Same triangle totals; no measured benefit from replacing R02. |
| Leaf clusters | 12 | 12 | R01 lower complexity in near LODs; R02 foliage remains preferred. |

All per-ID LOD metrics, support equivalence, actual native geometry allocations and decisions are emitted by `node tools/qa/climbing-revision-comparison.mjs` as comparison.json and comparison.csv. Native allocation times measure real geometry/material construction with donor texture leases held warm, alternating the revision order. Cold texture warm-up is recorded separately. Buffer bytes are actual typed-array payloads, not process memory or VRAM.

## Historical state import
The original viewer serializes version 1 with variantId, seed, host, stage, state, coverage, anchor and removed node IDs. R02's original viewer serialization is version 2. The authoritative Hillview world separately stores `world.climbingR02` with support signatures and side-stem cuts; no historical R01 world ledger or chart-to-Hillview ownership mapping was established in the current branch. Do not create one or reinterpret the donor's removed node IDs as R02 stem IDs.

`normalizeClimbingArchive` wraps legacy raw viewer JSON in a versioned archive with its revision-qualified registry ID and source plant recipe ID. The original host/anchor/seed/state/removal history remains intact; the source state can be exported unchanged. `createWaveLibrary().restoreClimbing(rawOrArchive, {lod, season})` lazily selects the correct native donor and uses the existing wave handle lifecycle. Unknown host/variant, malformed recipe, revision mismatch, main-stem cuts, or partial/unknown removal closure are rejected. The archive recipe ID is not a unique placed-world host ID. This is a safe same-revision migration of historical viewer records, not R01-to-R02 gameplay migration. R02 remains the only default world climbing implementation, with the existing G shears action and host collision/projection gates intact.

## Visual and performance acceptance
The paired browser runner uses public runtime modules, one Three namespace, same default seed/host, identical camera fitted to both LOD0 meshes, season, frozen wind, light, viewport and culling. It measures all four LODs for nine representative assets covering every family and the relevant wall/fence/tree/ground/hanging techniques; it saves paired PNGs and JSON. The all-ID audit separately measures all 80 IDs. Browser timing is Chromium SwiftShader completed-render time; any non-disjoint WebGL timer queries are software renderer timings, not target hardware GPU results. No unverified lower-cost R01 fallback or additional world placement is enabled. Full suite and visual review must pass before release approval.

The branch-only workflow runs source/provenance, relevant vegetation/serialization/cleanup regressions, all-ID native comparison, public build/audit and paired captures; the existing full repository job retains its original gates.
