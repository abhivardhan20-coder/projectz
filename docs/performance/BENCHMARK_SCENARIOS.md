# Hillview benchmark scenarios

Use [existing profile executable](../../tools/qa/engine-profile.cjs), [district harness](../../tools/qa/district-tour.cjs), [public browser smoke](../../tools/qa/public-browser-smoke.cjs) and [stream roundtrip](../../tools/qa/stream-roundtrip-browser.cjs). On one audited build and fixed Full HD verify actual GL buffer, viewport/DPR, GPU/driver, platform, camera/seed, preset, environment, asset-ready state and supported interactions. Record equally warmed and cold samples separately.

| Scenario | Evidence to capture |
|---|---|
| Startup/title → A01 New and Continue | Cold/warm first input plus actually rendered frame, asset decode/upload, requests/failed counts, initial cell readiness, save restore. |
| A residential road and furnished kitchen | Repeated forward/turn/door at same cue; render counters, collision candidates, generation/frame metrics. |
| B apartments / C clinic / D market / E workshop / F utilities | Check canonical scenes individually, furnished interiors, stairs, market work, portable light/night, attached dynamic objects, power/gate paths. |
| G farmland / H woodland bamboo grass / I waterfront | Fixed representative viewpoint and traveled route, ordinary foliage/water/wildlife active with whole-game quality; measure culling batches, native work and max stall. |
| Streaming, repeated A–I/cell cycles and same-document restart | Site/cache/pending counts, measured activation/retirement, asset leases, memory after warmup and post-cycle; no stale work. |
| Long idle/active and same-state recovery | Completed frames, p50/p95/p99, long-frame traces, CPU/actual available GPU spans, known renderer resource counts/heap or explicitly unavailable. Record no estimate as exact VRAM. |

Host-based software figures are diagnostic. Full scenario reruns, matched physical 60 FPS and extended memory evidence are not claimed; existing workload/byte caps remain.
