# Phase 02 test matrix — P02-010

| Gate | Evidence / status |
|---|---|
| Startup, first render, denied WebGL, context profile | Focused unit green at P02-002, native A01 New/Continue browser passed. Physical/complete browser matrix unrun. |
| Graphics/context recovery | P02-002 inventory loss/restoration at actual 1920×1080; previous state retained. See [failure report](GRAPHICS_FAILURE_TEST_REPORT.md). |
| Fixed loop and input/camera | Controlled 30/144 Hz replay, bounds/pause, rebind/reset/normalization and exact pose checks passed; P02-004 browser movement and save passed. |
| Collision/traversal | P02-005 focused terrain/site/door/water fixtures pass; no claim all requested paths are traversable. |
| World streaming and resource ownership | P02-001/006/007/008: regression/order/dedup/active lookup, reentry/save and leases pass; sustained full-world native churn soak pending. |
| State and save recovery | Disposable v1/cross-tab/backup/transaction tests and native reload; no access to live player stores. Additional browser quota, migration cohort and denial not certified here. |
| Districts | 17 exact required names partitioned across four CI jobs on one audited build. Unit test fails missing/duplicated rows. Complete exact new hosted run not yet observed. |
| Build/source/performance | Exact deterministic manifests and 16 source checks; native workload gates unchanged. Software timing samples separate from real GPU and long-run memory. |

Commands/limitations: [stress report](CORE_ENGINE_STRESS_TEST_REPORT.md), [benchmark scenarios](../performance/BENCHMARK_SCENARIOS.md).
