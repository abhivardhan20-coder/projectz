# Cinematic UI integration ledger

Reference baseline: `2adb4252ae7a74cb230b1aaf00c181bb498fb8d1`. This document distinguishes published implementation from local candidate work. PZ-UI-001 through PZ-UI-005 retain their existing approved artwork, generation-scoped lifecycle and explicit save guards. Their full production acceptance remains open.

| Reference | Published implementation | Remaining verification/work |
| --- | --- | --- |
| PZ-UI-006 | Existing world loading status, not the new cinematic reference | World stage artwork, true destination and readiness integration |
| PZ-UI-007 | Existing Continue save/session flow | Restoration presentation, recovery interaction and failure paths |
| PZ-UI-008 | Compact live HUD, canonical location/time, accessible pause, renderer-aware reticle | Full hosted game/browser checks |
| PZ-UI-009 | Existing functional inventory and crafting | Reference-aligned live inventory layout and transaction tests |
| PZ-UI-010 | Existing container transactions | Dual-pane selection, accurate weights and specialized transfer verification |
| PZ-UI-012 | Existing native portable lighting controls | Reference-aligned equipment presentation and paused-scene feedback |
| PZ-UI-016 | Existing pause, saving and recovery controls | Cinematic hierarchy, truthful save feedback and responsive checks |
| PZ-UI-017 | Existing preference controls and bindings | Reference-aligned segmented controls and focus/persistence verification |
| PZ-UI-019 | Existing death/new-game/menu lifecycle | Direct validated Continue and death-specific save handling |
| PZ-UI-020 | Existing transaction feedback and backup recovery | Separate success/recovery states and explicit recovery confirmation |

## PZ-UI-008 evidence

- Source: `authoring/ui/gameplay-hud/provenance.json`; exact original 2048 x 1152 PNG preserved as three parts; never published as gameplay art.
- Runtime: `index.html`, `game/src/host/style.css`, `game/src/host/presentation-ui.mjs`, `game/src/host/game.mjs`.
- Supported actions: ordinary pause button and existing real keyboard interaction prompts; no new controls or changes to gameplay.
- Tests: `node --test tests/field-hud.test.mjs` (4/4 focused local), additional assertions in `tools/qa/presentation-ui-browser.cjs` (hosted pending).
- Isolated browser: ten viewport captures and four interaction/status checks. 1000 unchanged updates: zero DOM mutations. Actual live world and physical GPU remain unverified.
- Public replay estimate 30,980,860 bytes, within 31,292,043-byte ceiling; no additional runtime artwork.
- Intentional deviations: world-time line retained, exact existing prompt wording retained, dark contrast backing retained, warnings not removed, 2D reticle hidden in favor of the existing player marker.

See release-readiness.md for current blockers and hosted run evidence. Full source build and acceptance not certified; no deployment.

## Remaining cinematic screens: reconciled integration

Integration parent: `86fb12bf7222ff08981598dcaa517cc67f3a30d6`. The table above records the historical status before this update. The changes below preserve the newer PZ-UI-008 work rather than replacing it. All ten exact source PNGs are archived under authoring/ui with bounded exact-byte-split-v1 parts, SHA-256 and provenance; approvedCinematicArtwork validates the records. Only 006 and 007 add runtime imagery.

| Screen | Source directory | Runtime integration |
| --- | --- | --- |
| 006 | loading/world-streaming | Shared loader, actual startup streaming and canonical destination, first-render readiness |
| 007 | loading/continue | Shared loader, validated saved-state selection and existing startup |
| 008 | gameplay-hud | Existing stable vital/location nodes, genuine alerts, prompts, pause and renderer-aware reticle |
| 009 | inventory | Real carried weight, stack weights, available item and native equipment controls, existing recipes |
| 010 | container-search | Dual-pane selection delegates to the existing single-item transfer services; authoritative stock |
| 012 | portable-lighting | Actual device, charge, battery information and native equipment actions |
| 016 | pause | Existing resume/save/return, map/inventory/settings and graphics recovery |
| 017 | settings | Real graphics and motion preferences, sensitivity, movement binding validation and reset |
| 019 | death | Simulation health, saved-game availability probe, validated Continue and protected New Game |
| 020 | save-recovery | Real save transaction status, explicit previous-snapshot confirmation and cancellation |

Implementation: index.html, game/src/host/game.mjs, style.css, presentation-ui.mjs, field-presentation.mjs, loading-presentation.mjs and existing confirmation/menu controllers. Public policy, asset validation, provenance records and development build are extended; native registry/map/asset and renderer systems are unchanged. No new dependencies or public authoring-only reference images.

Local verification: node --test tests/cinematic-field-ui.test.mjs tests/loading-presentation.test.mjs tests/menu-presentation.test.mjs tests/field-hud.test.mjs (25/25 passed after reconciliation). Isolated Chromium: 100 responsive layout checks, 30 captures at 1920x1080, 3440x1440 and 800x560, four interaction checks (vital/bleeding state, transfer selection, real settings and recovery Cancel/focus), zero script errors or horizontal overflow. These fixtures execute actual presentation code with neutral canvas and controlled world/service doubles, not a full game or IndexedDB browser pass. Local served-game navigation returned ERR_BLOCKED_BY_ADMINISTRATOR. Hosted presentation assertions retain actual gameplay/HUD checks; persistence adds confirmation and unchanged records checks; death fixture now dies via the real simulation rather than attempting to continue a dead snapshot, with a separate saved-game Continue case. These hosted changes have not yet been executed locally.

Artwork: 006 WebP 132700 bytes (41.049 dB PSNR vs clean plate), 007 WebP 133932 bytes (45.169 dB), both 2048x1152 and reproducible from exact archived sources; text-covered pixels are estimated by constrained inpainting, not recovered originals. Approved shared wordmark and dark residential plate reused. Gameplay overlays retain the live canvas. No remote fonts, fake gameplay values or illustrative loading percentages. The exact display face is unavailable; condensed local system typography is used. Real action availability and long-inventory scrolling differ from the references where necessary. Manual save feedback remains transaction scoped; no artificial save timestamps. Existing native discard confirmation remains. A legacy dead current snapshot is not automatically replaced by a previous record.

Audited-parent artifact replay: 414 files, 31284017 bytes, 8026 bytes under the unchanged 31292043 ceiling. This is not a fresh source build. Earlier main run 48771484509 passed seven of nine gates; residential draw workload 734 > 588 and district-tour noncompletion remain open. No baseline change, no deployment. Actual gameplay screenshots, cold/warm startup, overlay latencies, full hosted validation, physical GPU and soak evidence remain required before release acceptance.
