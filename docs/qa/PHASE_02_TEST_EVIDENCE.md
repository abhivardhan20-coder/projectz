# Phase 02 test evidence

[Acceptance](PHASE_02_ACCEPTANCE_REPORT.md). Evidence is for the named local commits/artifacts and inputs, not authorization of a later release.

| Item | Result and scope |
|---|---|
| Unit / integration | 523 passed, 0 failed/skipped on the reviewed runtime; focused original curb/utility retest 10/10. |
| Build and provenance | 416 files, 31,286,047 bytes under 31,292,043 B; audited SHA-256 manifest c03d106cd3543d7f955d02bd0b6707116987eb074ad97c7584526e679f83947a. 16/16 provenance checks. |
| Native browser | P02-001 prior+candidate started and continued at 1920×1080; real A01 movement, door and save/reload, zero unexpected console/network errors. P02-004 browser repeated the same flow after fixed-clock/input work. |
| Graphics controlled loss | P02-002 inventory loss, native same-canvas recovery, frozen state, save/movement and ready 1080p (560 ms software). Later graphics suite evidence: menu, inventory and gameplay in-place native recovery passed (152/285/808 ms software); explicit gameplay save/replacement returned at 1920×1080 (9,728 ms software), retained door, inventory and position, with no browser/network errors. |
| Loaded region and identity | Bound tests for multi-cell owner, cache/eviction, close queue, duplicate asset/reference, atomic restore and state persistence; not a full uninterrupted physical world route. |
| Renderer checks | Wrong aspect/target, denial and stale handler fixtures; don’t claim platform-wide fullscreen/zoom or physical hardware certification. |
| QA partition | Exact set of 17 distinct scene names tested statically, missing and duplicate coverage rejected; separate browser jobs on same artifact. Matching hosted result not verified in this acceptance snapshot. |
| Perf and soak | [Performance summary](../performance/PHASE_02_PERFORMANCE_SUMMARY.md). Isolated changes measured; no certified whole-world physical 60 FPS, long uninterrupted memory, or native support floor. |

Environment for software browser: ANGLE SwiftShader, Chromium 131.0.6778.0, Playwright 1.62.1, Linux x86_64, Node 24.24.0. CI pinned Node 22.24.0 and Playwright 1.56.1. No real user saves, no deployment.

## Retest after concurrent Hillview consolidation

Rebased onto f7bbe5e241ac62c62c97e9a221e7608827c181b3; reconciled input dispatch without dropping the consolidation's furnishing or garden controls. Full Node **589/589**, zero failures/skips; exact combined public audit **428 files, 31,274,833 B**, digest **42759391d6464a5a50935c9066f854c1f9bf853323b918cd0e36f3e0569b40d3**, 28/28 source provenance checks, asset catalog, budget and all ten native survey artifacts passed. Combined software browser New/Continue at 1920×1080, door, movement and IndexedDB save/restore passed with no unexpected errors or failed requests. This retest is distinct from the earlier full recovery fixture and does not complete the hosted or physical gates.
