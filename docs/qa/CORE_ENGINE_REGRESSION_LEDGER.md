# Core engine regression ledger

| Workstream | Result, scope and follow-up |
|---|---|
| Queued world close / dependency cycles | P02-001 reproduced and fixed; [issue IDs](../engine/PHASE_02_ENGINE_ISSUES.md). No stale queued allocation, no reverse damage imports. |
| Native format and listeners | P02-002 regression fixtures plus real inventory context loss/recovery; ordinary error state without fallback; hardware gaps remain. |
| Clock and input | Monotonic clock and physical edge ownership covered deterministically; scope limited to current bindings and rendering path. |
| Collision and state | Malformed collider/oversized sweep now bounded by the world diagonal; the first 3.84 m candidate regressed valid curb and utility routes and was corrected without editing those suites; late/partial site restore prohibited. Real geometry coverage is bounded by [report](COLLISION_REGRESSION_REPORT.md). |
| Assets, streaming, pacing | Existing source integrity and exact geometry retained. Avoid redundant visibility and LOD allocations; no broader FPS/lifetime claim. |
| District deadline | Fixed harness partition/partial evidence loss on selected runner configuration; mandatory complete hosted result not observed yet. |
| Remaining release gates | Hardware, continuous Hillview route, complete scenes and long memory/restart soak need exact candidate evidence; do not mark green from old commits. |
