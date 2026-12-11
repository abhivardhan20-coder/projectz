# Core engine performance baseline — P02-009

[Engine baseline](../engine/CORE_ENGINE_BASELINE.md) records f05131e actual native 1920×1080 New/Continue and SwiftShader. Its early frame observations are not matched sustained routes. [Profile protocol](ENGINE_PROFILE_PROTOCOL.md) preserves historic machine/renderer/readiness; older sub-1080p and unmatched CPUs are not comparisons. Keep [CI scene workload limits](../qa/release-baseline.json) unchanged.

Measured during Phase 02: P02-001 no stale close allocations (1 terrain/1 site → zero); P02-006 stable repeat visibility writes (12→2); P02-007 per-asset selector (54.0→34.6 ms for 87k calls); P02-009 local render-camera math (20.25→10.73 ms for 100k samples). These are isolated counters or Node operations, not FPS, actual GPU time or resident resource measurements. Accepted device list is open; schedule physical full-world profiling only with matching scenario definitions and support approval.
