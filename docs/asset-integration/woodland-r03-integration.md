# Woodland Collection R03 — individual-leaf integration and parity ledger

## Source preservation and identity

Repository: abhivardhan20-coder/projectz. Branch: integration/hillview-vegetation-parity, continued from bamboo HEAD 80829038bbd3ff7011aa072eab2c29e188cdc32e. No main or legacy repository changes.

Canonical original: `authoring/environment-labs/woodland/source/PZ_Woodland_Assets_R03_Individual_Leaves(3).html`.

- 61,929 exact bytes; SHA-256 `739a5eb73358d04c4ddc514059c0be1006c64492f615bb969006ee61ec6dc8db`; Git blob `c0f2fc464184c52317871a5c88b591b11a018e32`.
- Recovered (2) and (3) uploads independently hash to the same digest. The existing (1) manifest entry pins that same content. Record these as filename aliases, not new revisions.
- Historical interactive Woodland V1 remains unchanged (89,994 bytes, SHA-256 `551832c20ccce02587d7fd69f31d4875412cff89d40fdecf3c77773271243479`).
- The source has a 44,186-character native section. Eight pre-existing runtime source differences optimize the bark/cut texture generator and share cut textures. Explicit sequential source deltas account for those differences and the reviewed integration fixes; provenance validates the complete expected native section. Source extraction preserves both R03 and Bamboo R01 archive metadata and reviewed deltas.
- Use the existing `woodland-r03/index.mjs` and existing Three.js namespace, no viewer boot code, CDN dependency, new renderer or external model.

## Stable botanical catalog

| Family | Range | Count |
|---|---|---:|
| Oak | T1-01–T1-12 | 12 |
| Maple | T2-01–T2-12 | 12 |
| Birch | T3-01–T3-10 | 10 |
| Young | T4-01–T4-10 | 10 |
| Dead | T5-01–T5-08 | 8 |
| Stump | T6-01–T6-08 | 8 |
| Total | | 60 |

Canonical ordering, names, IDs, seeds, graph anatomy, individual leaf silhouettes, textures and all original APIs retained. The exact original source is the authoring reference; the native implementation keeps LOD0 individual folded leaves, LOD1 reduced individual leaves, LOD2 cluster cards and LOD3 reduced geometry. The source static batch is explicitly a LOD2/3 far-field fixture, not the default live owner.

## Verified defects and corrections

1. The original LOD1 filter omitted supporting twig geometry. Local graph audit of all variants identified 6,321 of 11,872 selected spray anchors whose support branch was omitted. The fix retains the entire selected support chain and its authored centerline. All leaf and cut buffers in the four LOD1 seasons remained exactly equal in the local before/after geometry comparison. The additional 391,359 wood triangles per complete LOD1 catalog are a deliberate attachment-fidelity cost, not an optimization claim.
2. A T1-01 stump cut at 0.5 m had an original rendered nominal radius of 0.668285279 m versus 0.782818042 m when the parent taper and root flare are evaluated at the original height. Derived stump metadata now retains the parent trunk's height and original radii; nominal cut taper uses the same exponent as the source trunk. Cut end Y is explicitly assigned to the requested plane. Original ID-derived stump identity, seed, bark, diameter, parent path and roots are retained. Exact triangulated mating of arbitrary animated or fractured cuts is not certified.
3. Identical canonical ID/seed/LOD/season recipes share immutable geometry while live. Custom graph or dimensions bypass the canonical pool; no mutable material or wind/contact uniforms are shared between separate handles. Existing texture leases retained. Final release disposes all geometry. Native sway bounds are conservative for the source shader; the bounding box is now padded as well as its sphere. The stronger host interaction shader still needs target-device animated bounds certification.
4. The terrain owner uses a lazy exact vertex union across all four seasons at its existing LOD3. The same placement bounds and trunk collision are used regardless of foliage season. Existing deterministic planner, terrain surface rules, coordinates and road/parcel reserves are unchanged. A tree outside that union fit is rejected rather than moved. Tests audit any difference from earlier summer-only acceptance. The optional `woodlandSeason` world construction setting defaults to summer and accepts spring/summer/autumn/winter. No parallel calendar or runtime seasonal forest rebuild.
5. Earlier Bamboo R01 full CI run 48801811460 passed 36 focused tests and the bamboo renderer, but failed a stale mandatory-verifier count assertion (503 passed, one failed). Retain all prior checks and assert the expanded 18 mandatory verifiers plus discovered extra check. No bamboo runtime or archive is changed by these commits.

## Local measured geometry audit

Node v22.16.0; exact recovered donor generator, 60 variants × 4 LOD × 4 seasons = 960 configurations passed finite positions and attributes, valid indices, triangle count and winter/dead/stump leaf-off checks. All deterministic graph parent attachments and foliage anchor positions were within 1.66e-15 m and 1.44e-15 m of their respective source centerline segments. These are structural distances, not pixel-level visual certification.

| LOD | Spring triangles | Summer triangles | Autumn triangles | Winter triangles |
|---|---:|---:|---:|---:|
| 0 | 13,003,553 | 17,703,441 | 15,287,113 | 4,277,313 |
| 1 original | 1,838,322 | 2,302,862 | 2,063,918 | 973,198 |
| 1 corrected | 2,229,681 | 2,694,221 | 2,455,277 | 1,364,557 |
| 2 | 97,933 | 110,149 | 103,853 | 74,493 |
| 3 | 19,070 | 24,042 | 21,434 | 9,738 |

Local baseline summer generation and complete validation: LOD0 19,916.13 ms; LOD1 3,317.48 ms; LOD2 115.98 ms; LOD3 33.66 ms. These are complete-catalog CPU totals, not per-frame performance. A separate local before/after LOD1 comparison validated all 240 corrected configurations against unchanged foliage and cut arrays (52 non-stump recipes also passed nominal stump radius and cut generation checks). LOD0/2/3 default recipe buffers are not changed by the support filter. Runtime leases and combined world integration require repository/renderer execution.

## Landscape, gameplay and ownership

Canonical Hillview remains the authored 100×100 logical grid at 3 m per unit (300×300 m). Existing T1-02, T2-03 and T4-01 anchors remain in the shared terrain dressing plan. Road/parcel exclusions and terrain heights remain authoritative. The source 100 m square stress fixture is benchmark-only. New woodland populations, garden/park trees, expanded birch and deadwood placement require an approved fit-checked layout against buildings, utility, access and resource approaches; no additional unapproved instances were added. Source static batch remains available for far-field inspection; the shipped terrain owner still uses individually interactive LOD3 woodland handles. Adaptive host LOD and static-batch adoption require a validated no-duplicate collision and interaction ownership design. The geometry pool reduces repeated allocations, not draw calls by itself.

Existing inventory, material stock and tool systems remain authoritative. The reviewed branch has no approved axe action, wood/branch yield contract for tree cutting, persistent tree damage/felling ledger, swept fall validation, atomic standing/stump/log collider transfer, or transactional reload-safe tree resource grant. A source-derived stump does not award materials. No unauthorized yield, new item, tree resurrection behavior, alternate inventory, calendar or gameplay save schema has been introduced. Harvesting, fallen timber and persistent regrowth remain unimplemented.

## CI and evidence

The branch-only existing bamboo parity workflow now also runs a woodland focused regression (all 960 configurations, seasonal fit, source provenance, textures, stump and geometry lifecycle), the complete repository suite, canonical world/asset/provenance validators, deterministic public build/audit and existing seven release browser gates. Dedicated woodland renderer QA captures species, four seasons of maple, stump and derived stump, 80-tree native source-style stress individual/batch submissions, and actual streamed Hillview summer/winter vegetation. The benchmark uses the same placement selection and per-cell LOD, identical camera/lights and matched culling. Records CPU allocation, renderer memory counters, triangle/draw counts, completed-render samples and valid GPU timer queries where available. Software-renderer numbers are not physical-GPU FPS or VRAM.

Local repository cloning was blocked by DNS/network restrictions. Branch CI must complete before claiming full repository or visual acceptance. The new renderer report and screenshots are not precomputed or fabricated. Remaining production blockers are completed CI, independent screenshot review, physical target GPU/animated bounds, approved ecological population expansion, adaptive live LOD/batching and authoritative harvesting/persistence.
