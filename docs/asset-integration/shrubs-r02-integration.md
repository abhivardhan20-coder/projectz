# Shrubs and Wild Plant R02 — native Hillview integration

## Provenance
Exact original `authoring/hillview-wave-02/shrubs-r02/source/PZ_Shrub_Showcase (1)(2).html`, 742832 bytes, SHA-256 `730f6e3fad56a2b21b7b40d2988b6e6ea37cc5e81c0e97ed5d192eafed2c1b2e`, git blob `c173e124156dfaeff1f807fda396852ff30a79d2`. The shared Maths and the complete 60,937-character extracted native Mesh/Structure/Geometry/Textures/Impostor/Runtime section are identical to the donor. The embedded renderer, viewer, grass demo and stress fixtures are authoring-only. No GLB/GLTF or duplicate renderer.

## Host landscape
Plan rear and side hedge runs from canonical parcel edges, existing fences, yard trees, existing vegetation and all real exterior door corridors. Connector, corner, end and slope variants use donor geometry; selected full runs fit or are declined as a unit. Isolated legacy hedge decorations superseded by the new run are removed, not duplicated. All house and road bounds are retained. Actual terrain normals orient plants and footprint checks reject steep/invalid surfaces. Woodland is populated with ferns, broadleaf and berry specimens near actual tree placements; wildflower and weed groups occupy dry meadow/verge. Overgrown forms use the existing overgrown-vacant mask; houses have no separate abandonment designation and none is invented. Terrain and yard grass excludes shrub footprints and the existing climbing anchor pads; town/resource footprints and natural solid clutter remain reserved.

## Gameplay and release blocker
The existing equipped garden shears activate the nearest reachable garden action (G): hedge trim, woody side-branch prune or cut small plant; existing climbing action is preserved. Native R02 source reducer is used after host approval. Small plants can be trampled by actual player movement; cut and trampled state recovers from simulation time (6 hours trample recovery, 24 hours until cut regrowth, 2 further days until mature). State is revision-qualified in `world.shrubsR02`, with stable IDs, original seeds and support signatures. Only fitted hedge cores use movement collision; no small plant collision. Escaping existing overlap is allowed. Pruned branch IDs and trim state persist. **No approved berry inventory item or harvest ledger exists in current host.** The existing `fruit` item is canned fruit, not a berry. Native fruiting and harvested appearances remain available for inspection, but gathering remains disabled pending an explicit host item/quantity/approval decision. Cutting and pruning award no resources.

## Performance and verification
One lazy shared donor PlantLibrary across terrain and town chunk owners; original merged leaf/branch buffers, materials and depth shaders, instanced placement, stable distance-based small-plant density, three validated mesh LODs and one bounded chunk refresh per tick interval. LOD3 donor mesh-derived impostors remain available and are audited by family; world uses mesh LOD2 at distance, not expensive synchronous per-plant raster baking.

| Summer catalog | Triangles |
|---|---:|
| LOD0 | 524002 |
| LOD1 | 238902 |
| LOD2 | 107552 |

Local deterministic donor audit passed all 120 IDs, five seasons and three mesh LODs (1800 configurations). The full catalog triangle reduction at LOD2 is 79.5%; this is not FPS. The native CI exercises habitat, boundary, shared mesh ownership, garden tools, save recovery and real stream eviction. The first pass exposed a rear-only boundary planner (7 modules, no corner); the search now covers actual side and rear edges without weakening door/footprint exclusions. The browser workflow captures the public native world and separately the playable host; instanced versus individual submissions compare identical geometry with equal culling conditions, and software-completed render and RAF timings are recorded in artifacts. Verify latest results before production approval.

### Follow-up legacy salvage correction
The subsequent integration's full-suite logs exposed A01 collectible wood loss when newly generated hedge exclusions altered the older deterministic clutter population. Preserve the original yard prop reservations and seeded clutter rows; new hedge candidates avoid those actual footprints and reserve an additional 0.70 m around loot. New hedges do not feed back into the old clutter RNG. The earlier hedge totals are therefore provisional and may decrease; existing collectible IDs and access take priority. Regression coverage explicitly checks the unchanged legacy population and no hedge intersection.

## Verified CI evidence — 2026-12-11

Evidence applies to tested commit `0c0aac16faf2f57a14778eb0bf2dfd7d01866618` on the integration branch (not main). The original feature commit is [`ed057097`](https://github.com/abhivardhan20-coder/projectz/commit/ed057097b2adde013d1d2c618b8626c21fcbc50c). [Workflow run 48796550490](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490), shrub job 150023101905, completed successfully.

- Focused regression: 39 passed, zero failed; 20.963 seconds, including shrub catalog, canonical placement, maintenance, save recovery, stream eviction and neighboring vegetation regressions.
- Donor audit: 120 IDs, 10 families, 1800 seasonal mesh configurations; summer triangle totals 524002 / 238902 / 107552 for LOD0 / LOD1 / LOD2.
- Canonical residential hedge plan after salvage fixes: A01 11, A02 6, A03 7, A04 14, A05 12, A06 7, G01-HOUSE 12 (69 modules total; one G01-HOUSE corner).
- Natural habitat plan: 471 placements (98 woodland, 324 meadow, 45 verge, 4 neglected-vacant). These are planned placements, not the number simultaneously rendered.
- Shrub public build and public audit passed; residential and woodland native/playable browser capture step passed. The same run's complete Node suite, asset catalog, source provenance, public build and public audit steps passed. The wider office job was still running unrelated visual comparisons at the time of inspection; no overall workflow success is claimed.
- Evidence: [native regression artifact](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490/artifacts/16528575458), [browser evidence artifact](https://github.com/abhivardhan20-coder/projectz/actions/runs/48796550490/artifacts/16527603195). Artifacts were present and unexpired at inspection; capture contents were not independently visually reviewed.

### Renderer comparison

Three.js r170, CI Chromium WebGL; individual and instanced submissions have identical geometry and matched culling within each comparison. Times are software-completed render samples in milliseconds, not hardware FPS or a guarantee of real-device frame rate.

| Scene | View | Triangles (both) | Calls individual / instanced | Median ms individual / instanced | P95 ms individual / instanced |
|---|---|---:|---:|---:|---:|
| Residential A01 | Close | 136079 | 235 / 221 | 3.00 / 2.00 | 8.90 / 5.30 |
| Residential A01 | Distant | 92001 | 287 / 261 | 4.00 / 1.55 | 8.30 / 2.00 |
| Woodland 0:3 | Close | 77459 | 132 / 106 | 1.15 / 1.20 | 2.40 / 1.60 |
| Woodland 0:3 | Distant | 48889 | 142 / 118 | 1.20 / 1.25 | 4.40 / 4.00 |

The playable host recorded median/P95 frame times of 616.7/1683.3 ms (residential, 273 calls, 162659 triangles) and 216.6/783.3 ms (woodland, 35 calls, 62733 triangles). These slow CI frame samples are reported explicitly; real-device gameplay performance and visual signoff remain unverified. Instancing reduced calls in all four controlled comparisons, but did not improve every median render time.

Berry harvesting remains intentionally unavailable: an approved berry item, yield policy and persistent harvest contract are absent. Do not substitute canned fruit or grant loot from decorative species. No gameplay or geometry changes are justified solely by the green regression results.
