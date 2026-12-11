# Office Foundry R01 integration — branch checkpoint

Base: `f93aa579d1634d2d75ad83af65ca61fd8e1fe4d1`. Branch: `integration/hillview-asset-expansion`.

## Verified
- Original 737153-byte upload exactly matches the source manifest and archived Git blob.
- Existing 90107-character procedural generator section is byte-for-byte identical to the uploaded donor; do not regenerate or replace it.
- Local Node 22.16.0 donor inspection (original embedded Three.js r187, no WebGL): all 120 IDs at each of three LODs constructed finite geometry, exercised unlocked mechanisms and round-tripped native state. Aggregate donor mesh statistics: LOD0 139170 triangles / 672 visible mesh submissions; LOD1 48126 / 674; LOD2 22720 / 565. Construction/check wall times in a single process: 856 ms, 125 ms, 67 ms respectively. These are sequential CPU inspection measurements, not in-game draw calls, FPS or GPU benchmarks.
- Isolated adapter test used the original donor runtime with a rotated mock site and injected occupancy: drawer motion, collision rollback, closed storage, state round-trip and town-power switching passed.

## Changes
- Retain the A05 room assignment and original furniture IDs. Use reachable study-only placement, native socket-mounted desk props and one office source registry.
- Existing paper_goods item, one unit per filing cabinet, uses the existing host container ledger. No new item type or refill system.
- K uses the existing furniture interaction key. Cabinet drawers and powered workstation controls are site-owned; town power is authoritative.
- No new architecture, map layout, runtime Three.js instance, GLB/GLTF or release deployment.

## Open acceptance gates
Direct Git checkout was unavailable (DNS resolution failed). The full pinned-runtime Node suite, asset/provenance validators, public build/audit, browser QA, actual world placement acceptance and before/after GPU metrics are NOT yet verified. The regression test covers them where applicable, but its presence is not a passing result. Keep the branch isolated until gates pass. No claim of production readiness.

## Comparable native LOD2 geometry counts
The local donor-runtime inspection measured these representative A05 asset sets (same LOD, no GPU render, no scene-wide shadows or draw-call accounting).

| Set | Triangles | Visible mesh submissions |
| --- | ---: | ---: |
| Prior three core furnishings | 1788 | 34 |
| Prior core plus existing monitor, keyboard, mouse | 2180 | 48 |
| Candidate core plus socket-mounted monitor, keyboard, mouse, tower and documents | 2382 | 57 |

The candidate adds 202 triangles and 9 mesh submissions over the prior furnished/decorated set. Native close-up detail and articulated parts remain intact. The donor telephone did not fit alongside the other desktop props and was skipped. These counts do not certify frame performance.

The first integration-branch run [48767524871](https://github.com/abhivardhan20-coder/projectz/actions/runs/48767524871) passed the three targeted tests on the repository's pinned runtime, including actual A05 streaming and restoration. The public-build review then identified the missing explicit runtime-allowlist entry for the new controller; this checkpoint adds the entry. The complete CI run for this latest commit remains to be verified.
