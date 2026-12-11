# Performance budget and measurement — P01-003

[Technological contract](../design/TECHNICAL_DESIGN_DOCUMENT.md) · [Existing profile protocol](ENGINE_PROFILE_PROTOCOL.md). Separate enforced workload gates, observed artifact facts and proposed physical targets.

| Measure | Gate or proposal | How to measure |
|---|---|---|
| Drawing buffer | Enforced native 1920×1080 (2,073,600 pixels) at all current presets. | Actual GL buffer/default depth and native frame, not CSS or screenshots alone. |
| Published bytes | Enforced 31,292,043 B per [release baseline](../qa/release-baseline.json); audited local 31,282,017 B on 3951143. | Build twice independently, exact manifest order/hash and content audit, capture determinism. |
| Draw/geometry | Enforce per-view limits and software profile budgets in the same JSON. A residential 588 calls/328,274 tris, B 819/807,380, D 525/675,485 are examples, not interchangeable scene maxima. | Fixed renderer/camera/weather/detail/buffer and readiness. Sample the same main pass and shadow policy; count separately if other passes are sampled. |
| Frame pacing | Proposed recommended 60 FPS / 16.67 ms total interval, p95≤20 ms, p99 report and proposed ≤33.3 ms. Minimum tier proposal ≥30 sustained FPS subject to owner and tests, never lower-than-Full-HD to qualify. | CPU and GPU are overlapping; report CPU spans and trustworthy GPU timer separately, completed frames, p50/p95/p99/drops, route/camera and power mode. |
| CPU/GPU allocation | Initial planning hypotheses: CPU main-loop p95 ≤8 ms steady, GPU p95 ≤12 ms on recommended tier, no assumptions about summing them. Tune on real device before new enforceable gate. | Segment input/sim/interior mount, shader/link and GC; identify stalls from driver calls rather than calling them measured GPU time. |
| Memory/textures | Proposed on 4 GB reference: instrument estimated texture resident bytes, peak active scene and heap; initial investigation envelope ≤512 MiB texture estimate and ≤512 MiB settled JS heap. Physical browser budget is not known from renderer counts. Existing format/size policies remain mandatory. | Derive approximate format/mip/sample bytes; sample heap/resources after equal warmup and loop end; identify persistent growth versus caches. |
| Loading | Proposed cold playable <10 s, warm <3 s on recommended tier, not a mandatory artwork delay. | Separate menu visible, input ready, first nonblank accepted frame, asset requests/decode and wall time cold/warm. |
| Soak | Proposed ≥60 min including repeated A–I/checkpoints, mutation, saves and recovery, with no unrecovered loss, save corruption or sustained retained-resource growth after equilibration. | Log fixed route loops, starting/ending time series, runtime errors and physical renderer. |

Keep the older [report](../PERFORMANCE_OPTIMIZATION_REPORT.md) pinned; timings from old sub-Full-HD and different runner fingerprints cannot prove a match or regression. Reduce scene complexity via spatial batches/culling, stable LOD, shared material/texture, bounded queues and view retirement before changing visual intent. Seek owner review before changing a measured budget.

Phase 02 [benchmark scenarios](BENCHMARK_SCENARIOS.md) and [camera optimization](CORE_ENGINE_OPTIMIZATION_REPORT.md) add isolated evidence, not a new hardware qualification or relaxed workload ceiling.

Phase 13 retains this budget and separates native software results from hardware sign-off. No existing scene threshold was changed.
