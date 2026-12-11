# Vertical Slice V1.0 acceptance plan

[Exact journey](../design/VERTICAL_SLICE_V1_SPECIFICATION.md) · [P0/P1 scope](../design/PUBLIC_ALPHA_SCOPE.md). Evaluate an exact audited main commit and manifest. Pending Phase 01 review, hardware, map parity and garment/route prerequisites; no completed slice claimed.

| Gate | Method and record |
|---|---|
| VS-Q01 native 3D/recovery | Verify capable hardware startup, default framebuffer 1920×1080+, actual frame+depth, all current presets and mixed viewport; deny WebGL and lose/recover real context in disposable sessions. No fallback, state mutation, spurious activation or resume from blank buffer. |
| VS-Q02 map/player/building | Pass [map parity](MAP_PARITY_ACCEPTANCE_PLAN.md) first; one real legal movement sequence including A01 entry, stairs/thresholds if relevant, H, I safe bank and round trip. Log exact authored entrances, seam transitions, camera/obstacles and visible fixtures, no teleports. |
| VS-Q03 survival/equip/actions | Real new session: collect exact recorded resource via live fixture, equip garment and pack, compare counts/weights, eat/drink/heal, react to infected, harvest, craft and rest. Log pre/post item IDs, quantities, vitals and state, observation separate from scripted expectation. |
| VS-Q04 persistence | Save manually and verify success after transaction; close/reopen browser with same disposable profile/origin and validated Continue; match exact intended state incl. position, door, inventory, consumables, depleted targets and actor. Negative branches: denial/quota, conflict, stale read, safe recovery/rollback. |
| VS-Q05 quality/rights | Inspect accepted native visual assets in scenes and attached states, readable interior/night UI, material/LOD/collision and license provenance. No placeholder or unauthorized source. |
| VS-Q06 native performance | Matched physical tier/preset/renderer/buffer/route; report distributions and actual observed memory/resources over logged soak. Compare existing scene thresholds and seek owner decision for proposals. |
| VS-Q07 release readiness | Exact SHA full CI artifact (Node/build/provenance, native browser/persistence/recovery/gameplay/presentation/performance/districts), independent manual full journey and asset/visual/device review. Failure or unrun gate is not a pass. |

Record viewer screenshots, instrumentation, cold/warm setup, hardware/driver/browser, saves from disposable profile, failures and required retest. Export redacted evidence only. The [public alpha build policy](../PUBLIC_ALPHA_BUILD.md) remains manual; successful review alone does not authorize deploy.
