# Hillview Alpha — combined release preflight (Packs 01–19)
Runtime tested commit: 14731df604a27adc908467257f2e51d21492b133. The project remains on the existing integration branch. No changes to legacy pz.

## Verified from a fresh checkout
- Asset catalog validation and public build passed. 29 packages, 53 catalog entries, 87 cleared native IDs, 210 native payloads.
- Exact archived wildlife source audit passed: R04 original factory bytes; R08 420 typed accessors, exact texture bytes, skin and animation track mappings.
- npm test: 258 passed, 0 failed, 0 skipped, 68.682 seconds, on the committed runtime including the worker correction.
- Public dist contains zero .glb or .gltf files and neither archived wildlife HTML viewer. Both originals are preserved under authoring/wildlife.
- Existing live low-quality I01 and G01, and high-quality I01 checks passed without page errors or failed requests. G01 retained five actors on browser save/reload. I01 loaded exact full atlas at game LOD.
- Existing live road diagnostic: 153 connected modules of 153, 11 junctions, 4 corners, material maps present. This establishes existing graph connectivity, not proof of every road matching the blueprint.

## Nineteen requested packs — catalog/runtime preflight
| Stage | Evidence / limitation |
|---|---|
| 01 terrain | Existing native terrain factory and host terrain system. |
| 02 apartment | Existing native apartment factory and site adapter. |
| 03 supermarket equipment | Existing native retail market factory. |
| 04 checkout | Existing checkout/shelving integration. |
| 05 shelving | Existing native shelving factory and stock integration. |
| 06 utility | Existing native utility factory and site adapters. |
| 07 Oak kitchen | **Blocked:** registry still extraction-incomplete; recovered Oak native index is absent from this branch (404). Existing apartment kitchen models are not equivalent to the supplied Oak source. |
| 08 municipal furniture | Existing native street factory. |
| 09 traffic infrastructure | Existing native traffic factory. |
| 10 urban dumpster | Existing native dumpster factory. |
| 11 environmental clutter | Existing native clutter factory. |
| 12 resources | Existing native resource factory and state/placement adapters. |
| 13 workshop | Existing native workshop factory and state/placement adapters. |
| 14 medical | Existing native medical factory and clinic adapters. |
| 15 food/equipment | Existing native food/equipment factory. |
| 16 wearable storage | Existing native wearable factory and persistent ownership adapters. |
| 17 portable lighting | Existing native lighting factory and host adapter; measured Pack 17 SwiftShader regression remains open. |
| 18 chicken | Native source conversion audited, five host-owned G01 hens, save/reload, tested event uniqueness and LOD. |
| 19 crocodile | Exact native factory, three regional identities, tested footprint support and encounter state, live full atlas. |

The table describes present code/catalog evidence, not 19 independently release-certified packs. The registry explicitly identifies an outstanding source extraction; other packs still need complete gameplay, visual and performance acceptance.

## Blueprint lock and visual evidence
The original raster hash is 608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea. The current runtime layout uses 100 x 100 logical units, 3 metres/unit, 10-unit chunks, six residential sites, two apartment sites, clinic, supermarket, workshop, utility, rural house and rural farm. The user-provided original raster is preserved in the downloadable source archive; the repository holds the current world layout and source checksum. A static north-up parcel/road/shore overlay on the approximate raster frame (74,91)-(896,837) was generated for inspection. It is not a full roof-on render and parcel rectangles are not roof polygons. Existing road and parcel lines visibly disagree with portions of the illustration, particularly the south loop, east loop and rural parcel. Comparisons of parcel centers against the user's approximate roof-guide centers range from 1.72 to 5.71 logical units; these cannot establish actual roof-anchor error, but the requested <=0.5 surveyed anchor tolerance has not been established. No landmark was moved to hide discrepancies. G01 actual player-camera view also shows overly sparse/broad compacted soil; retain as a visual correction gate. I01 capture shows the native animal in the water, but the streamed overhead view is not a whole-world map render.

## Release decision
BLOCKED. Fresh regression tests and source/native audit pass. Full blueprint roof-on/roof-off/eye-level route comparison and sustained reference-GPU performance remain unverified. Pack 07 must be integrated before declaring all nineteen complete; Pack 17's performance gate must be resolved. Wildlife limitations documented in wildlife-r08-r04-integration.md include no invented feeding, breeding, hunting or other unsupported animal mechanics. The current integration runtime is 11 commits ahead and 2 behind main according to the GitHub compare performed at this checkpoint (diverged). Do not overwrite either history or promote production. A conflict-aware main consolidation and post-merge regression must happen after acceptance gates are met. No deployment performed.
