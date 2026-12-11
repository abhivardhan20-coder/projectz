# Phase 01 deliverables index

[Phase 01 acceptance and reviewed revision](PHASE_01_ACCEPTANCE_REPORT.md) · [Decision register](DESIGN_DECISION_REGISTER.md) · [Release ledger](../qa/release-readiness.md). Each layer below has one primary owner; older logs remain versioned evidence rather than competing specifications.

| Directive | Deliverables and authority |
|---|---|
| P01-001 repository audit | [Baseline](PROJECT_BASELINE.md), [status](SYSTEM_STATUS_MATRIX.md), [gaps](PREPRODUCTION_GAP_ANALYSIS.md). |
| P01-002 game design | [GDD](GAME_DESIGN_DOCUMENT.md), [GP requirements](GAMEPLAY_SYSTEMS_SPECIFICATION.md), [owner decision register](DESIGN_DECISION_REGISTER.md). |
| P01-003 engine | [TDD](TECHNICAL_DESIGN_DOCUMENT.md), [architecture](ENGINE_ARCHITECTURE.md), [graphics rendering](GRAPHICS_RENDERING_CONTRACT.md), [budget](../performance/PERFORMANCE_BUDGET.md), [hardware](../performance/HARDWARE_REQUIREMENTS.md); references [existing strict contract](../STRICT_3D_RENDERING_CONTRACT.md) and [native policy](../NATIVE_1080P_RENDERING_POLICY.md). |
| P01-004 world | [World Bible](HILLVIEW_WORLD_BIBLE.md), [map source and coordinates](CANONICAL_MAP_SPECIFICATION.md), [districts](DISTRICT_SPECIFICATIONS.md), [placements](WORLD_PLACEMENT_MANIFEST.md), [parity test](../qa/MAP_PARITY_ACCEPTANCE_PLAN.md). Existing [M68/M69 survey and original raster reference](../assets/forge-world-foundations.md) stay in place. |
| P01-005 art | [Art Bible](ART_BIBLE.md), [asset visual standards](ASSET_VISUAL_STANDARDS.md), [UI design](UI_DESIGN_SYSTEM.md), [Audio Bible](AUDIO_BIBLE.md). |
| P01-006 assets | [Catalog](../assets/ASSET_CATALOG.md), [production manifest](../assets/ASSET_PRODUCTION_MANIFEST.json), [asset gaps](../assets/ASSET_GAP_ANALYSIS.md), [provenance](../assets/ASSET_PROVENANCE_REGISTER.md), [acceptance checklist](../assets/ASSET_ACCEPTANCE_CHECKLIST.md). |
| P01-007 scope | [Vertical Slice](VERTICAL_SLICE_V1_SPECIFICATION.md), [alpha](PUBLIC_ALPHA_SCOPE.md), [backlog](PRODUCTION_BACKLOG.md), [15 phases](DEVELOPMENT_ROADMAP.md), [slice QA](../qa/VERTICAL_SLICE_ACCEPTANCE_PLAN.md), [existing public build policy](../PUBLIC_ALPHA_BUILD.md). |
| P01-008 acceptance | [Report](PHASE_01_ACCEPTANCE_REPORT.md), this index, [register](DESIGN_DECISION_REGISTER.md), [ordered Phase 02 backlog](PHASE_02_IMPLEMENTATION_BACKLOG.md), [roadmap](DEVELOPMENT_ROADMAP.md) and [release ledger](../qa/release-readiness.md). |

Technical code and native registry remain source of executable truth. Stable identifiers: GFX for renderer, GP for gameplay, VS/VS-Q for slice and its QA, GAP for evidence gaps, DEC for decisions, PK for work packages, ENG for Phase 02 sequence. Map uses original site/district IDs; content manifest preserves archive/native IDs without creating a second runtime registry.
