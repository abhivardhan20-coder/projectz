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
