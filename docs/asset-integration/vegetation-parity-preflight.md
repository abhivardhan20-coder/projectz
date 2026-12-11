# Vegetation parity preflight — 2026-12-11

Branch `integration/hillview-vegetation-parity`; independent from `integration/hillview-asset-expansion` and main. No merge authorized. This ledger distinguishes verified prior evidence from changes requiring rerun.

## Preserved scope

| Pack | Runtime key | Primary variants | State |
|---|---|---:|---|
| Bamboo R01 | bamboo-r01 | 90 | Exact archive, cut-range fix and geometry leases retained |
| Woodland R03 | woodland-r03 | 60 | Exact archive, leaf support/stump/season fixes retained |
| Grassland R01 | grassland | 90 | Exact archive, field validation, atlas, mixed native LOD integration |
| Conifers | conifer-r02 | 60 | Existing branch runtime retained; separate R03 archive/support work not merged |
| Shrubs | shrubs-r02 | 120 | Existing branch runtime retained; separate branch evidence not assumed |
| Climbing | climbing-r01 / climbing-r02 | 80 each | Existing registry retained, R02 default planned |
| Ground clutter | ground-clutter | 144 | Existing branch runtime retained |

Three.js r170 runtime; embedded preview engines remain authoring-only. Existing shared terrain planner, vegetation motion/TrailField, world streaming, resource ownership and save schema retained. No new resource rewards; no duplicate managers. Grass placement candidates keep the original canonical coordinates and reserve rules; only mixed species selection and blocker filtering change mounted grass. Existing woodland all-season fit policy in prior CI: 29 planned, 15 prior summer-only accepted, 14 all-season accepted. No relocation.

## Verified prior combined CI and benchmark evidence

[Run 48804106654](https://github.com/abhivardhan20-coder/projectz/actions/runs/48804106654) at woodland HEAD:
- 36 focused bamboo and 19 focused woodland/provenance/texture checks passed; full repository 511 passed, zero failed. Asset, source, canonical world, exact public build/audit passed. Public budget failed by 309 bytes (31292352 versus 31292043); seven browser release gates skipped.
- Bamboo and woodland renderer jobs passed; Chromium SwiftShader, 960x640 DPR1. Bamboo nine B6-04 LOD2 groves: 84096 triangles, 27 calls in both modes. Unique geometry payload 5878548 -> 653172 bytes; allocation 1526.0 -> 151.4 ms in first ordering and 1624.1 -> 156.1 ms in reverse ordering. Not physical VRAM or GPU speedup.
- Woodland 71 visible of 80 fixture trees: 76681 triangles both modes; 148 -> 146 calls, 5618890 -> 4104378 geometry bytes. Allocation 982.3 vs 1053.7 ms; median completed-render 1.65 vs 1.10 ms. No valid GPU timer in either stress case.
- Actual native terrain western summer/winter visits retained the same T1-02 placement, six terrain cells and combined woodland/conifer/shrub/grass/clutter/climbing. Median completed tick+render .80/.40 ms, P95 1627.2/97.7 ms. Streaming 2038.1/1846.2 ms. These measurements reveal stalls, not production performance.
- Evidence artifacts exist in the workflow; screenshots not independently visually inspected.

[Archive run 48810876773](https://github.com/abhivardhan20-coder/projectz/actions/runs/48810876773) also passed full 511 Node tests, source verifier and exact build/audit, but budget failed unchanged; woodland screenshot timed out once. Bamboo renderer passed. Do not conceal this failure as overall green.

[Atlas/runtime run 48811834962](https://github.com/abhivardhan20-coder/projectz/actions/runs/48811834962) successful bamboo renderer public audit measured 31289063 bytes, 414 files: 2980 bytes below the unchanged ceiling. New geometry-state regression and grass renderer need completion. The exact original grassland mesh audit locally passed 21600 configurations. See [grassland integration](grassland-r01-integration.md).

## Release blockers

- Full latest-HEAD native, exact provenance, budget, renderer and seven browser gates must complete successfully; previous evidence is not a latest-HEAD certificate.
- Review actual grass/woodland/bamboo screenshots, alpha coverage/overdraw, extreme animation bounds and streaming stalls; physical target GPU profiling absent. Actual combined native terrain is not full playable host performance.
- Canonical placement beyond existing approvals, additional neighboring-chunk obstacle/grass interaction checks and all actor/vehicle footprints.
- Approved resource definitions/tools, persistent chopping/felling/cut/depletion, atomic standing/fallen collisions and transactional save-safe harvest/regrowth are not established. Do not mint decorative resource loot or add a parallel calendar/inventory.
- The existing bamboo/woodland runtime changes remain in this branch; separate branch conifer/shrub/climbing integration must not be claimed merged. Main remains untouched.

Release certification is blocked until the above gates and gameplay/design constraints are resolved.

## Additional verified CI evidence — 2026-12-11

[Run 48811834962](https://github.com/abhivardhan20-coder/projectz/actions/runs/48811834962), tested runtime commit `56a017867ebbe49c4879366003a1a3f00b5d844a`: 36 focused bamboo and 19 focused woodland/provenance regressions passed; 511 repository tests passed, zero failed. Asset, provenance, canonical world and repeated deterministic public audits passed. Exact 414-file manifest c286a1f0d2d5c4e2e2b91d0df64218fdbcd56bac5ebf21aa5394add58aef10c0; 31,289,063 bytes; public budget gate explicitly passed at unchanged 31,292,043 ceiling. Seven existing browser release gates began; their final results were not yet verified. Bamboo renderer passed; woodland renderer repeated a 30-second Playwright screenshot timeout. QA-only correction captures the exact rendered WebGL canvas PNG directly after completed render (same camera and geometry), removing the compositor screenshot wait. This correction still requires its own CI result; it does not suppress renderer errors or change the benchmark geometry.

[Run 48812187078](https://github.com/abhivardhan20-coder/projectz/actions/runs/48812187078), tested `83d239096487dd6e5a96192b53c3a3d77d91228b`: new focused Grassland R01 step completed successfully, including the full 21,600-state native catalog, atlas/forge tests, field validation, shared geometry/texture ownership, mixed LOD/quality, terrain and repeated disposal checks. The expanded full-suite run was still in progress at inspection. No final latest-head production acceptance claim.
