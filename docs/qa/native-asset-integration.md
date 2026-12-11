# Native asset readiness — Oak integration candidate

Baseline: main a70df97857b4eb590ec81affd6a701e875936774. Owner explicitly confirmed authorship and rights to supplied assets on 2026-12-11. This attestation is not an independent legal determination and does not supersede third-party notices or gameplay release acceptance.

## Verified inventory

- 29 source packages; 53 canonical catalog entries (23 procedural factories, 30 converted families); 110 dependency entries; 87 converted native IDs and 23 module aliases; native conversion manifest reports zero failures.
- 210 public native payload files. The public build validates every allowlisted descriptor and geometry/image digest. All embedded-factory hashes, including Oak, are now verified by asset validation.
- All 95 runtime native asset modules passed Node syntax validation. Authoring has 147 files; asset gallery has 14 files. Neither is copied into gameplay.
- Existing forge tracker: 6 FUNCTIONAL_QA, 3 MODEL_IMPLEMENTED, 20 SPECIFIED, 16 QUEUED. These are recorded stages, not blanket acceptance. The existing catalog's 23 published-source and 30 published-resource-not-necessarily-placed entries are not proof of world placement or visual/performance acceptance.
- The Oak catalog is separate from converted payloads because it is procedural source. The registry links all 45 IDs with exact source hashes, five candidate host model roles, and 40 extracted-only IDs. No GLB/GLTF or raw source archive is packaged in either candidate.

## Current family audit / outstanding acceptance

| Family | Existing implementation and regression evidence | Open gate |
| --- | --- | --- |
| Terrain, roads, junctions, electrical/drainage infrastructure | terrain-foundry, modular roads, civil mesh, utility and traffic tests | exact map and sustained browser/GPU coverage |
| Houses, apartments, architectural modules | native-sites, apartments, district-tour, forge floor plans | every room and visual clearance |
| Bedroom, living, office, utility interiors | home furnishing, wave library and interior detail tests | family-wide visual and performance acceptance |
| Oak kitchens | new native host adapter, exact-source extraction and seven-house tests | public activation, full visual and hardware performance |
| Market, shelving, checkout, groceries | market, retail, shelving and food equipment tests | all stock presentation and hardware profiling |
| Medical | clinic and medical R04 tests | actual device performance and all district captures |
| Workshop, tools, resources | workshop R03 and resource R01 tests | sustained interaction/capacity verification |
| Portable lighting | portable-light R01 tests | historical software-rendering regression needs comparable rerun |
| Wearables, clothing | wearable R05 tests and clothing source | rig/animation and visual acceptance |
| Vehicles | F28-F31 forge tests and native vehicle factories | complete in-game placement/mechanics and reference GPU |
| Municipal furniture, dumpsters, clutter | native street/traffic/dumpster/clutter tests | whole-world placement and long-run visual QA |
| Vegetation (bamboo, grassland, woodland, conifers, shrubs, climbers) | interactive vegetation, atlas, woodland and ground-clutter tests | representative-hardware density/transition tuning |
| Chickens, crocodiles, infected | wildlife native audit, estuary and infected tests | full animation and gameplay scope acceptance |

P0: production activation remains blocked until representative hardware and visual gates pass. P1: Oak candidate integration, legacy position migration, full-room circulation and browser verification. P1: per-family visual and performance verification remains open. P2: reconcile tracker stages with evidence for every asset; never mark queued/only catalogued models released. P3: improve developer-facing audit presentation.

## Oak corrections

Four fixture groups in every authored house (A01–A06 and G01-HOUSE) use the recovered donor: sink, base-0.9 + top-0.9, fridge, cooker. The countertop uses the donor support socket. Each replacement keeps the existing furnishing/container ID and stock; no duplicate fixture or loot owner. The donor's five used catalog IDs share the same LOD2 context; leases retire on eviction.

A later dining table initially obstructed the refrigerator and range approaches. The placement planner now reserves previously accepted approaches and preserves connected reachability; all 28 fixture groups pass stand/operate/open/close tests. Articulated collision envelopes are recomputed only when a door pose changes. K operates nearby Oak doors, R uses the existing storage interaction. Saved fixture state is attached to the existing house snapshot; old saves without Oak state remain readable and depleted stock is retained. General legacy player-position migration is not certified.

Reproduce:
    node tools/extraction/extract-oak-kitchen.mjs --check
    npm run validate:assets
    node --test tests/{oak-kitchen-host,oak-kitchen-extraction,home-furnishing-lifecycle,hillview-home-extra,public-game}.test.mjs
    npm run build:public
    node tools/build/build-public.mjs --oak-qa
    node tools/qa/oak-kitchen-browser.cjs

Targeted result: 14/14 passed (12.63 s, Node 24 sandbox). Both build modes passed; ordinary dist excludes Oak, dist-oak-qa includes it only with matching HTML/registry markers and an isolated IndexedDB namespace. Vercel continues to deploy dist only, with Git deployment disabled. Do not deploy the QA candidate. Source geometry and all 45 donor IDs across three LODs remain byte-proven by extraction tests.

## Large module screening

Single-run Node 24 sandbox diagnostics (two vCPUs, concurrent tests; not browser network or hardware GPU measurements). Parse uses vm.SourceTextModule; import uses native ESM; construction uses one LOD1 sample. Gzip size estimates transport bytes, not actual HTTP timings.

| Module | Raw bytes | Gzip bytes | Parse ms | Import ms | Kit init ms | Sample construction ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| food-equipment.mjs | 1798075 | 1168487 | 12.20 | 13.16 | 0.35 | 23.23 (PRES_CannedBeans) |
| medical.mjs | 795930 | 537876 | 6.56 | 7.88 | 0.19 | 20.70 (MED_FirstAidCase) |

Both already have lazy-loading host paths. Do not rewrite donor modules or split embedded textures until browser network/parse/first-use traces show the cost and an exact extraction-preserving delivery change can be measured. Hardware GPU frame time, all-house visual sign-off, full save-position migration and long-run asset lifecycle certification remain open.

## Full regression and browser result

Full Node suite: 376 tests passed, zero failures or skips, 218.62 seconds. Public and isolated QA builds passed, with zero GLB/GLTF files or archived showcases. Chromium 141 with SwiftShader and manually installed sandbox dependencies provided WebGL2. The A01 candidate initialized with four Oak fixture groups and the refrigerator opened via K; the next R-search container-panel visibility assertion timed out. Browser storage/reload, visual capture and actual frame timings are therefore not certified. Keep normal public activation disabled. This is an observed failing browser gate, not evidence of a successful browser tour.
