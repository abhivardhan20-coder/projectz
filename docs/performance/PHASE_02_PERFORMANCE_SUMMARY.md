# Phase 02 performance acceptance summary

See [baseline](CORE_ENGINE_BASELINE.md), [bench scenarios](BENCHMARK_SCENARIOS.md), [budget](PERFORMANCE_BUDGET.md). Camera and selector are isolated Node microbenchmarks at identical outputs; streaming and invalid-operation numbers are work counts. Browser samples are software evidence with actual default Full HD, not results from a physical GPU.

| Improvement | Measured result |
|---|---|
| Queued closed world | 1 terrain + 1 site allocation → zero; entered updates still retire. |
| Stable stream visibility | 12 → 2 setter writes after six identical visits in the fixture. |
| Variant selector | 54.0 → 34.6 ms median/87k lookups with identical selected IDs. |
| Eye camera | 20.25 → 10.73 ms median/100k samples; identical XYZ. |
| Pathological collision requests | Nonfinite or impossible beyond-world displacement rejected; ordinary and long within-world tested curb/door sweeps preserved. |

No comparable native device or soak measurement; 60 FPS remains a proposed qualification target. Do not relax accepted draw/triangle/byte caps or suppress scenarios to achieve it.
