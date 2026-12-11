# Project Z production roadmap

Source: [15-phase planning brief](https://chatgpt.com/library?file_id=libfile_e35982e2c2388191924c361be00e0027). Preserve sequence; measure current systems first and reuse them. This ordered plan does not reopen unrelated branch work or authorize Phase 02. [Work packages](PRODUCTION_BACKLOG.md) · [Scope](PUBLIC_ALPHA_SCOPE.md).

| Phase | Original phase boundary | Exit gate |
|---|---|---|
| 01 | Pre-production | Audit, scope, art/world/technical standards and explicit design acceptance decision. |
| 02 | Core 3D game engine | Native Full HD lifecycle and recovery, fixed-step and seam tests against current engine. |
| 03 | World foundation and map construction | Approved map/transform and evidence for equivalent anchors/routes before geometry changes. |
| 04 | Asset production pipeline | Native reusable assets, exact provenance, placement/collision/LOD/rights verification. |
| 05 | World construction and interiors | Valid furnished residential/civic paths with authored interactions and no duplicate state. |
| 06 | Player and character systems | Responsive input/pose/equipment with working scoped garment/pack. |
| 07 | Core survival mechanics | Health/threat/resource/craft/return loop and item conservation. |
| 08 | Living environment and ecology | Real woodland/farm/shore test, isolated habitat systems and bounded cost. |
| 09 | Infected AI, combat and stealth | Readable encounter, detection/escape/defense, state independent of LOD. |
| 10 | Long-term survival and progression | Owner-approved optional/deeper shelter/economy pilot and durable progression. |
| 11 | UI, audio and visual presentation | Accessible truthful state, actual game art plate pipeline, authorized sound. |
| 12 | Save system and persistence | Cross-session/stream, recovery/versions/rollback tests with disposable saves. |
| 13 | Performance optimization | Matched physical native workloads, no lower resolution fallback, full soak. |
| 14 | Testing and quality assurance | Exact artifact automation plus human gameplay/visual/rights/device acceptance. |
| 15 | Release stages | Technical prototype → pre-alpha → internal alpha → public alpha → beta → 1.0; no promotion without owner approval and manual deploy. |

The numbered engineering phases are not release labels. Slice V1.0 is a playable milestone, not Version 1.0. Early performance, map and save tests are dependencies throughout, not deferred until phases 12–14.

## Design checkpoint

Phase 01 is [ready for owner review](PHASE_01_ACCEPTANCE_REPORT.md), not approved. Resolve source interpretation, measured hardware tiers and the P0 garment/route decisions. The [Phase 02 backlog](PHASE_02_IMPLEMENTATION_BACKLOG.md) is prepared only; no implementation starts automatically.

Phase 02 [engine review](../qa/PHASE_02_ACCEPTANCE_REPORT.md) is **blocked for acceptance**, notwithstanding bounded engine improvements. Review its [Phase 03 prerequisites](PHASE_03_IMPLEMENTATION_BACKLOG.md) before geographical changes.

Phase 03 [world acceptance](../qa/PHASE_03_ACCEPTANCE_REPORT.md) is **blocked**. The [technical world snapshot](../world/HILLVIEW_WORLD_FOUNDATION_BASELINE.md) locks current geometry against drift, not against an approved calibrated survey. The [Phase 04 backlog](PHASE_04_IMPLEMENTATION_BACKLOG.md) is handoff only.

Phase 04 [asset acceptance](../qa/PHASE_04_ACCEPTANCE_REPORT.md) is **blocked**, despite audited registry, native representative QA and shared authoring tools. See the [Phase 05 prerequisites and backlog](PHASE_05_IMPLEMENTATION_BACKLOG.md). The 15-phase sequence is unchanged.

Phase 07 [survival acceptance](../qa/PHASE_07_ACCEPTANCE_REPORT.md) remains **blocked** despite bounded authoritative fixes, inventory tests and native software gameplay checks. [Phase 08 backlog](PHASE_08_IMPLEMENTATION_BACKLOG.md) is a handoff, not a phase advance. The previous Phase 05 and 06 acceptance gates remain open.

Phase 08 [living-world acceptance](../qa/PHASE_08_ACCEPTANCE_REPORT.md) remains **blocked**. Published scopes preserve source labs, apply saved initial daylight and protect the native estuary actor ledger. Complete autonomous ecology and physical-hardware signoff remain open. [Threat-system requirements](PHASE_09_THREAT_SYSTEM_REQUIREMENTS.md) are handoff only.

Phase 09 [threat acceptance](../qa/PHASE_09_ACCEPTANCE_REPORT.md) remains **blocked**. Native road encounter, bounded perception/pursuit, dynamic blockers and persistent combat fixes are verified in scope. Multi-storey routing, approved art/balance, full encounter and physical GPU gates remain open. See [Phase 10 dependencies](PHASE_10_PROGRESSION_REQUIREMENTS.md).

Phase 10 [progression acceptance](../qa/PHASE_10_ACCEPTANCE_REPORT.md) remains **blocked**. Scoped canonical inventory, charge, authored layout and persistence work does not establish a sustainable constructed base. See [presentation dependencies](PHASE_11_PRESENTATION_REQUIREMENTS.md).

Phase 11 [presentation acceptance](../qa/PHASE_11_ACCEPTANCE_REPORT.md) remains **blocked**. Native startup/UI regression and presentation-readiness fixes do not establish cleared sound and complete artistic, accessibility or hardware approval. See [save system prerequisites](PHASE_12_PERSISTENCE_REQUIREMENTS.md).

Phase 12 [persistence acceptance](../qa/PHASE_12_ACCEPTANCE_REPORT.md) remains **blocked**. Supported transactions, exact native recovery input, and sampled save state are verified. Unsupported gameplay/cross-browser and hardware gates remain open.

Phase 13 [performance acceptance](../qa/PHASE_13_ACCEPTANCE_REPORT.md) remains **blocked**. Matched software output and scoped operation counts are not physical certification. The primary renderer and release budgets are unchanged.

Phase 14 [release-readiness review](../qa/PHASE_14_ACCEPTANCE_REPORT.md) is **blocked**, with the original twenty technical/approval gates still enforced. [Phase 15](PHASE_15_RELEASE_REQUIREMENTS.md) does not authorize a release on its own.

Phase 15 [final release decision](../release/FINAL_PRODUCTION_ACCEPTANCE_REPORT.md) is **NO-GO**. The existing live development deployment remains separate; no Version 1.0 release tag, staged deployment or promotion has been issued.
