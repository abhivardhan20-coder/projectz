# Phase 02 technical baseline

Acceptance is [qualified in the Phase 02 report](../qa/PHASE_02_ACCEPTANCE_REPORT.md); this freezes interfaces for review, not performance or production approval.

| Contract | Canonical code / technical section |
|---|---|
| Native 3D and recovery | [Graphics recovery](GRAPHICS_RECOVERY.md), [native target](../performance/NATIVE_1080P_VALIDATION.md); one WebGL2 gameplay canvas, strict 16:9 native framebuffer, no fallback, bounded restore. |
| Host lifecycle and simulation | [Lifecycle](GAME_LIFECYCLE.md), [fixed-step](FIXED_TIMESTEP_SIMULATION.md), [order](SYSTEM_UPDATE_ORDER.md); host publishes one generation and one authoritative clock. |
| Input and camera | [Input](INPUT_SYSTEM.md), [camera](PLAYER_CAMERA_CONTRACT.md); held physical ownership, approved mappings, real eye projection. |
| Physics and spatial | [Physics](PHYSICS_ARCHITECTURE.md), [collision](COLLISION_CONTRACT.md), [spatial index](SPATIAL_INDEX_CONTRACT.md); metres, bounded swept support, dynamic doors/current readiness. |
| Streaming and assets | [Streaming](WORLD_STREAMING_ARCHITECTURE.md), [library](NATIVE_ASSET_MANAGER.md), [GPU resources](GPU_RESOURCE_LIFECYCLE.md), [LOD](LOD_AND_INSTANCING_CONTRACT.md); one owner per ID, independent state and lease retirement. |
| State and persistence | [Events](EVENT_SYSTEM_CONTRACT.md), [ownership](STATE_OWNERSHIP_MATRIX.md), [entity](ENTITY_LIFECYCLE.md), [save](PERSISTENCE_INTEGRATION.md); stable v1 state, atomic preload and commit. |
| Diagnostics and qualification | [Benchmarks](../performance/BENCHMARK_SCENARIOS.md), [budgets](../performance/PERFORMANCE_BUDGET.md), [QA matrix](../qa/CORE_ENGINE_TEST_MATRIX.md); exact manifest, designated software vs physical evidence. |

Phase 03 must keep these contracts intact, preserve 100×100 at 3 m and authored IDs, and treat unclear graphic geometry as evidence, not permission to move it.
