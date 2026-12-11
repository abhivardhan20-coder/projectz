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
