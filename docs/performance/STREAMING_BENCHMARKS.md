# Streaming benchmarks — P02-006

The [world stream](../../tests/world-stream.test.mjs) radius-zero fixture with stable A01 and terrain compared six identical requests. Baseline performed 12 root visibility writes; candidate performs 2 initial writes, zero repeated (83.3% fewer writes for this fixture). Transitions and reloaded objects still receive correct assignments. Not a triangle, memory or FPS improvement claim.

Native-world, world-stream, chunk lifecycle, dressing and furnishing tests cover multi-cell ownership, cancel/drain, asynchronous retirement and saved site state. Record future repeated physical A–I route with active/cache/pending IDs, actual terrain/site readiness, activation latency (median/p95), frames, renderer memory estimates and resident sample trend. Compare matched fixed Full HD, routes, readiness and hardware; no measured long-session memory sign-off here.
