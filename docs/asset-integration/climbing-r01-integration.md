# Climbing Vegetation R01 — preservation and revision reconciliation

## Provenance and scope
Original `authoring/hillview-wave-02/climbing-r01/source/PZ_Climbing_Vegetation_R01(2).html`, 56879 bytes; SHA-256 `e187046aa3783faff55190c078ae152df33eb01f579cfaa4fb7139eab32e0095`; Git blob `f5361f7284082bde2286e0c71aa0c624fd631b02`. Byte-identical to the uploaded source; 31842-character native generator section matches exactly. All 80 variant IDs and seven families remain registered under `wave2.climbing-r01.*`. The source viewer, demo hosts and CDN bootstraps are authoring-only. The gameplay runtime imports the existing native generator, not the HTML.

## Direct source and metric comparison
The 80 matching catalog IDs have identical names, family, index and seed. Both revisions use native host charts, sampled splines, rooted attachment, twining/tendril structures, merged buffers and GPU wind. R01 uses individual alpha-cutout leaves with lower tessellation and simpler shading. R02's increased chart sampling and leaf density, petiole/leaf orientation, sculpted lamina meshes and folded midrange blades produce substantially different foliage. R02 also uses higher-resolution leaf textures and bump shading. No donor geometry, leaf texture or material is overwritten by the other.

Local source audit tested both original generator sections, 80 models × four seasons × four LODs per revision = 1280 valid finite buffer configurations per revision (2560 combined), and 54 prunable default graphs in each revision. Summer totals (complete catalog, not simultaneous world population):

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

## Verified CI evidence — 2026-12-11

The original requested feature commit [`89807843`](https://github.com/abhivardhan20-coder/projectz/commit/898078436776c99602aaa96c269ebb555f7d40aa) is already in this branch. [Workflow run 48796550490](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490) tested `0c0aac16faf2f57a14778eb0bf2dfd7d01866618`: climbing-revisions job 150023102240 completed successfully. The subsequent inspected HEAD `ed13557d624f25da83f92222a559e911d3fbb872` differs only in the shrub integration documentation; its own CI run 48797860310 was still in progress at inspection. Earlier [run 48796211158](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796211158) completed successfully across all jobs.

- Exact R01 source archive, native generator and all 80 revision-qualified IDs passed the checksum/provenance verifier. No separate attachment was supplied with this follow-up; this verifies the repository archive against its pinned manifest and verifier, not an independently supplied copy.
- Focused regression: 47 passed, zero failed, 52.007 seconds. Includes historical raw-state restoration, eight non-default host/anchor/condition cases, pruning closure rejection, shared resource leases, R02-only world placement, neighboring vegetation, serialization and cleanup.
- All-ID paired audit: 1280 configurations per revision; 54 prunable default recipes per revision; 31 matching default support graphs, 18 matching leaf arrays, zero fully identical buffers across all LODs.
- Complete repository Node suite, asset catalog, source provenance, public build and audit passed at the tested commit. The paired public audit reported 420 exact public files, 30659662 bytes. No overall completion claim is made for workflows still in progress.
- Evidence artifacts: [47-test regression](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490/artifacts/16528485897), [all-ID native geometry and allocation comparison](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490/artifacts/16528056560), [paired renderer captures and measurements](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490/artifacts/16528278598). The artifacts were available and unexpired at inspection; their screenshots were not independently visually reviewed.

### Measured native allocation costs

All 80 matching default summer recipes at each LOD, donor textures held warm, revision order alternated. Times are cumulative CPU native allocation times for the catalog on CI, not frame times. Geometry bytes are cumulative typed-array payloads, not resident VRAM.

| LOD | R01 allocation ms | R02 allocation ms | R01 geometry bytes | R02 geometry bytes |
|---|---:|---:|---:|---:|
| 0 | 1296.83 | 3690.44 | 61245848 | 127774064 |
| 1 | 348.76 | 746.34 | 13570456 | 36547920 |
| 2 | 111.69 | 166.01 | 5095216 | 7590336 |
| 3 | 41.58 | 59.43 | 1839644 | 2717964 |

Cold texture warm-up was 6249.23 ms for R01 (14 texture keys) and 12387.71 ms for R02 (19 keys).

### Browser comparison and placement decision

The paired Chromium SwiftShader runner completed 36 comparisons (nine representative assets across all four LODs), with fewer R01 draw calls in 24 and equal calls in 12. Both timer-query values were available in 19 pairs; R01 measured lower in those 19. The other 17 pairs lack at least one timer result. These are software renderer observations, not target-device GPU speedups. Completed-render wall-clock samples were often at browser timer resolution, so they are not reliable FPS estimates.

No cross-revision graph or leaf replacement, R01 default placement, or automatic low-cost R01 fallback is justified solely by these results. Retain exact independent donor generators and the same-revision shared wave restoration API, keep R02 the sole default world population, and require visual review plus target-device profiling before changing that decision. Historical viewer archives are supported, but a placed-world R01 ledger and trustworthy host migration mapping were not established. No invented world-save migration or duplicate placement system was added.
