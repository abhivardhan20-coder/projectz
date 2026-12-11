# Grassland Botanical R01 — native integration

## Source and revision

Continue `integration/hillview-vegetation-parity` from `80e408bbd86a44e299e934d12e6ad588e9f5f706`. No main or legacy repository changes. Exact original `authoring/environment-labs/grassland/source/PZ_Grassland_Showcase(3).html`: 691042 bytes, SHA-256 `179b26550013d241e689e575854bde366d9660f6a9fbe4e93efa337686d74fe5`, Git blob `dd12cd69d38a6682154b1f95291c292d70c13942`. Existing (1) filename pins that digest; recovered (3) bytes match exactly. The separate interactive V3 archive remains unchanged (36773 bytes, SHA-256 `e44d0651dc523cb02d9ca83c638b602477138a3bc5ac65bbb778607e7d229611`).

The original preview contains Three.js r187 and a notice referring to THREE-LICENSE.txt. Exact upstream [r187 MIT license](https://github.com/mrdoob/three.js/blob/r187/LICENSE) is archived alongside it. The source and embedded preview are authoring-only; the game retains its existing Three.js r170 namespace, Botany, Field, Runtime, atlas-64 and forge-clumps APIs. No new engine or viewer boot code. The complete native section is verified against the exact donor with explicit ordered runtime deltas, including the prior baked-atlas adapter. Both manifests and the wave catalog retain the stable grassland key. Archive regeneration preserves this source alongside V3, bamboo and woodland.

## Complete catalog and states

| Family | IDs | Count | Source height (m) |
|---|---|---:|---:|
| Lawn | G1-01–G1-12 | 12 | 0.02–0.08 |
| Meadow | G2-01–G2-12 | 12 | 0.08–0.30 |
| Wild grass | G3-01–G3-12 | 12 | 0.30–1.20 |
| Dry grass | G4-01–G4-10 | 10 | 0.10–0.80 |
| Broadleaf weeds | G5-01–G5-12 | 12 | 0.10–1.00 |
| Seed heads | G6-01–G6-10 | 10 | 0.30–1.50 |
| Clover | G7-01–G7-10 | 10 | 0.05–0.20 |
| Dense roadside | G8-01–G8-12 | 12 | 0.20–1.00 |

All 90 IDs, source forms, seeds and flexibility/dryness/harvestability metadata retained. Growth: young, juvenile, mature, overgrown, aging, dead. Plant states: normal, wind, displaced, trampled, severely-trampled, cut, damaged, dry, dead, regrowing. LOD0/1 detailed/reduced geometry; LOD2/3 three/two alpha-tested cards. The source's static state geometry and source-only sparse field support do not imply persistent Hillview gameplay. Shared family atlas does not preserve all individual near-leaf morphology at distance.

## Verified defects and fixes

- Original live wave loader capped grass at LOD2, and existing host batch distance LOD was only a count change. The existing shared wave library now supports all four true geometry LODs, with matching color/depth materials, unchanged matrices and conservative instance bounds. Mixed batches reuse the source family weights and existing owner. Per-cell detail ceilings: 12000 LOD0 triangles (24000 ultra) and 16000 LOD1; low quality uses cards, medium uses at least LOD1, high/ultra allow LOD0. These are implementation ceilings, not measured FPS. Geometry is cached per recipe/LOD and retired when the library closes; cell meshes release on eviction. No per-blade objects.
- The source field restore previously cleared live state before fully inspecting payloads, accepted malformed rows/duplicates and a truncated origin. It now validates the complete state atomically before restoring. Source density zero previously generated nonempty samples due to the grid floor; return empty. Nonfinite inputs and inherited property keys are rejected. Valid source botanical configurations retain geometry totals.
- The live host previously created an extra DataTexture for the adapter even when using the ecology trail texture. The shared BotanicalLibrary accepts an externally owned texture and disposes only its own texture. Hillview still uses its one existing TrailField and fixed-step vegetation owner. Source cut/restore/regrowth remain diagnostic, not live survival actions.
- The packed native 256x128 atlas's RGBA pixels and digest are unchanged. The fixed-size bounded literal/back-reference decoder replaced pixel PackBits. Verified by exact equality of all 131072 decoded bytes in the connector execution. Old packed payload 56306 bytes, new 52687. Generated module 79129 -> 70573 bytes (-8556, 10.81%). Bake script reproduces the new encoding; existing SHA-256 regression retains `cfc9d0bebdc1e72098677b6bfd23f0670e9cdb6098b081281f3c3c4a97ec4ea4`. No lossy change, engine dependency or atlas resolution reduction.

## Canonical landscape

Hillview is the authored 100x100 grid at 3 metres/unit (300m square). Keep the original deterministic candidate coordinates, low-density prefix and road/parcel/world/terrain exclusions. On accepted dry grass/woodland points, classify forest, meadow, or dry roadside-adjacent grass outside the existing road reserve. At most two source-weighted families per zone per cell; spatial patch selection yields clusters. Use accepted cell-local trunk/culm blockers and existing compact ground-clutter and grass anchors to filter extra patches. No new trees, bamboo, shrubs, buildings, roads or resource anchor coordinates. Do not import the demonstration map. Road and parcel reserve is unchanged: actual garden/lawn interiors, paved cracks and carriageways remain excluded rather than invent approval. Additional adjacent-cell obstacle and animated extreme-wind overlap review is outstanding; the host excludes standing trunk roots by its accepted colliders, not a complete mesh boolean. Grass is nonblocking. Quality affects only rendering; no resource definition changes.

## Gameplay boundaries

Transient player and existing nearby actor footsteps, wind, crush and recovery retain the existing fixed-step sparse trail texture. Source InteractionField retains bounded per-stamp cells, cut/trample/vehicle/animal modes and a versioned diagnostic snapshot. Hillview does not yet have an approved vehicle contact-footprint adapter, animal grass-contact integration for every actor, mowing/cutting tool action, persistent gameplay grass ledger or authoritative game-time regrowth/yield policy. Source cut/regrowth uses elapsed diagnostic simulation time; do not claim it is save-backed gameplay. Harvestability (G5/G6/G7) is not permission to grant food, seeds, medicinal effects or plant fibre. No new items, inventory, crafting or gameplay reward paths.

## Measured geometry and release evidence

Local Node v22.16.0 extracted original Botany and Field sections only. All 21600 combinations (90 variants x four LODs x six growth stages x ten states) passed finite attribute, count and index checks; timings are full catalog generation/validation totals, not FPS.

| LOD | All 5400 combinations triangles | Mature normal catalog triangles | CPU ms |
|---|---:|---:|---:|
| 0 | 2091298 | 49567 | 3947.36 |
| 1 | 425798 | 9692 | 960.36 |
| 2 | 32400 | 540 | 3460.92 |
| 3 | 21600 | 360 | 3506.84 |

Original 100m fixture: 98 nonempty chunks, 28955 points (G1 5615, G2 9040, G3 4893, G4 2068, G5 2387, G6 1109, G7 2293, G8 1550). This is a source QA fixture, not Hillview population.

[Run 48810876773](https://github.com/abhivardhan20-coder/projectz/actions/runs/48810876773) at archive commit passed 511 Node tests, asset/provenance/world checks and exact source verifier; public size gate failed at 31292352 bytes vs unchanged 31292043 ceiling. [Run 48811834962](https://github.com/abhivardhan20-coder/projectz/actions/runs/48811834962) renderer build/audit on 56a0178 reported 414 exact public files, 31289063 bytes (2980 below ceiling). This verifies the audited size at that commit; full budget gate and browser gates need their own completed results.

Branch CI includes the 21600-config native regression, atlas hash/visual bake, field restore, real LOD and ownership, candidate exclusion and repeated terrain retirement tests; the full Node suite and seven existing browser release gates remain mandatory. Dedicated QA captures all eight botanical families and representative growth/state/LOD views, source fixture at four quality presets, controlled same-position mixed-LOD comparison and actual streamed western woodland/eastern bamboo/return transitions. Records resolution, renderer, measured frame interval, completed-render time, CPU updates, calls/triangles, buffer sizes and GPU timer queries where available. Software renderer is not physical-device FPS, VRAM or target GPU certification. Latest grass renderer evidence is pending at documentation creation.

## Additional verified CI evidence — 2026-12-11

[Run 48811834962](https://github.com/abhivardhan20-coder/projectz/actions/runs/48811834962), tested runtime commit `56a017867ebbe49c4879366003a1a3f00b5d844a`: 36 focused bamboo and 19 focused woodland/provenance regressions passed; 511 repository tests passed, zero failed. Asset, provenance, canonical world and repeated deterministic public audits passed. Exact 414-file manifest c286a1f0d2d5c4e2e2b91d0df64218fdbcd56bac5ebf21aa5394add58aef10c0; 31,289,063 bytes; public budget gate explicitly passed at unchanged 31,292,043 ceiling. Seven existing browser release gates began; their final results were not yet verified. Bamboo renderer passed; woodland renderer repeated a 30-second Playwright screenshot timeout. QA-only correction captures the exact rendered WebGL canvas PNG directly after completed render (same camera and geometry), removing the compositor screenshot wait. This correction still requires its own CI result; it does not suppress renderer errors or change the benchmark geometry.

[Run 48812187078](https://github.com/abhivardhan20-coder/projectz/actions/runs/48812187078), tested `83d239096487dd6e5a96192b53c3a3d77d91228b`: new focused Grassland R01 step completed successfully, including the full 21,600-state native catalog, atlas/forge tests, field validation, shared geometry/texture ownership, mixed LOD/quality, terrain and repeated disposal checks. The expanded full-suite run was still in progress at inspection. No final latest-head production acceptance claim.
