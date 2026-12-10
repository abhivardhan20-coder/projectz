# Hillview environmental clutter R01 — pack 11 integration checkpoint

## Source identity and scope

- Supplied upload: `Project_Z_Environmental_Clutter_Kit(1).html` (817,454 bytes), SHA-256 `37a7f991e49b00c4720789e4b1e4cdc46dc1257f9e82aff4faa594363bd8605f`.
- Embedded asset-source SHA-256 `9bf30a49fc92ed94f28342b7917d7c8a3d4220b9d4b19d6eb5c4a2110b9d1291`.
- Existing canonical native module `game/src/assets/environment/clutter.mjs` is an exact extraction with provenance header, SHA-256 `b7eef8141f1cb7bf6fda9e9dd45600ee9c11d36c7c109159a4af5312e190294a`, git blob `c62721b9c7e21624d869e48602ce13d44aced42b`. No native factory or donor geometry replaced. All 59 source definitions retained.
- The separate supplied street-source, preview renderer/UI and embedded reference are not imported. Existing street, road, R05 waste and native resource owners remain canonical.
- Original HTML and exact extracted module are retained in the separately delivered `ProjectZ_Environmental_Clutter_R01_Source_Archive.zip`, under `authoring/clutter-r01/source/` and `game/src/assets/environment/`. The raw upload is not committed or added to public runtime payloads; source rights review remains pending.
- Blueprint raster inspected, SHA-256 `608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea`. Existing 100×100 logical / 300×300 metre world and approved parcels, roads, entrances, water and service sockets retained. No new map geometry or coordinate calibration.

## Runtime integration

`clutter-layout.mjs` uses source populateZone/createCluster/SpatialHash and all ten scatter profiles. Actual source footprint samples and host collision, road/drain, entry, parking, path, service and terrain exclusions govern placement. Native modular road grate locations derive from the road module transform. R05 waste positions govern edge clusters; separate spill debris does not duplicate R05 embedded contents. Upper-shore placement requires land height >= 0.13 m, above the configured maximum mean estuary level (0.12 m); no deep-water trash. Organic H placements exclude dirt paths. G includes the actual farm and rural house. D stockroom packaging uses native floor and collision descriptors. One existing D01 window FRONT_5.8_03 is authored broken at new-game initialization; saved window state takes precedence and glass visibility follows the actual state.

`clutter-world.mjs` owns one source kit for town clutter; stable zone/owner IDs, original geometric variants and poses, deterministic placement, native instancing and material-group merges, LOD hysteresis, bounded cache targets and rain-bucket refreshes. Source placement does not regenerate per frame. Interactive bags use existing host container ledger, wood offcuts use existing wood item ID. Depleted wood is hidden, and ground pickup cannot store items. Depleted bags remain searchable empty containers. No new glass/bottle/cloth resource IDs, preview loot ledger or unsupported physics/hazard damage. No visual substitution. Existing legacy single clutter scatter removed. Source inventory/collision adapter arguments are declarations, not implemented gameplay behavior; host owns actual access and inventory.

## Deterministic audit

| District | Accepted instances |
|---|---:|
| A | 100 |
| B | 21 |
| C | 5 |
| D | 44 |
| E | 38 |
| F | 5 |
| G | 23 |
| H | 153 |
| I | 27 |
| Roadside / drainage | 238 |
| Total | 654 |

Family counts: tied bags 4, torn bags 2, cans 93, PET 80, boxes 16, newspapers 55, branches 29, leaf patches 324, glass patches 3, clothing 5, rubble 1, bricks 21, wood 21. These are planned accepted states over the whole map, not simultaneously mounted render objects. All 13 primary families and 10 source profiles represented. Source 46 independent component definitions and four cluster recipes preserved and tested. Test covers 100 terrain cells, 14 actual sites, stable IDs, cross-owner source footprint separation, five-sample contact height (max spread <= 0.035 m), water exclusions, real broken window and canonical inventory keys.

## Validation

- Dependency baseline (pack 10 branch commit): 220/220 tests.
- Initial full suite: 223/224; original scheduler test stopped one iteration before the newly inserted semantic batch allowed all existing traffic placements. Test now pumps the extra scheduled task; no traffic geometry or runtime assertions removed.
- Final targeted suite: 11/11 passed.
- Final full suite: 224/224 passed, zero failed/cancelled/skipped, 121268.99 ms.
- `npm run validate:assets`: 29 packages, 53 catalog entries, 87 native IDs.
- `npm run build:public`: 87 cleared converted assets, 210 native payloads.
- Native draw-submission comparison at same authored A01/D01 gameplay LOD: 167 -> 78 (53.3% fewer), unchanged 20,690 visible triangles. This compares unmerged native instanced batches against merged batches, not whole-game before/after FPS.
- Rain, independent inventory pickup, empty bag persistence, LOD and eviction/reload tested. Source geometry checks cover all 59 definitions at all three LODs, four source cluster recipes and ten scatter profiles. Extraction verifier accepts original raw HTML path.

## Actual playable WebGL2 capture and performance

Headless Chromium software WebGL (SwiftShader), temporary 2-vCPU sandbox, 640×360, identical saved-player position/yaw for each before/after pair, noon, same requested quality and URL switches. Eight sampled frame intervals during streaming, not a steady-state benchmark; full test activity and progressive loading cause extreme timing variance. Whole-scene renderer snapshots do not contain identical active-object counts. Do not claim a universal FPS increase or startup acceptance.

| Site / build | Start (ms) | Sample median interval (ms) | Sample p95 (ms) | Renderer calls | Triangles |
|---|---:|---:|---:|---:|---:|
| A before | 3687 | 91.70 | 13499.50 | 61 | 83906 |
| A after | 3652 | 33.25 | 400.00 | 84 | 88433 |
| D before | 23534 | 16.70 | 20349.20 | 183 | 131938 |
| D after | 25747 | 25.00 | 21499.20 | 247 | 152454 |

Both matched A and D before/after browser runs completed without reported page errors or failed asset requests. Candidate A snapshot: 29 planned states in two mounted owners, 43 rendered clutter draws versus 102 native submissions, 5428 triangles. Candidate D snapshot: 57 planned states in three mounted owners, 57 rendered clutter draws versus 133 native submissions; 17450 visible triangles versus 17480 native triangles before visibility masking. D start exceeded the 10 s target in this software-rendered test. D service-yard after-capture was inspected: [actual game capture](evidence/clutter-r01/D-after.jpg). The other three captures were generated in the expired sandbox but could not be transferred; do not claim those images were manually reviewed. Reproduce with `tools/qa/clutter-r01-browser.cjs /path/to/baseline-dist A,D` after build, with playwright/Chromium installed. The script exposes additional district camera points for further QA.

## Open acceptance gates

Dedicated eye-level B, C, D storefront, E and H/I transition review, full image-based roof-on/roof-off overlay comparison, sustained hardware performance/streaming budget, and final combined 19-pack audit remain incomplete. Candidate does not implement active movable clutter physics or a glass hazard health mechanic. No production deployment, main merge or modification of legacy pz. Retain on the chained pack 11 candidate branch until these gates and earlier unresolved packs are reviewed.
