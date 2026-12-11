# Phase 03 evidence log

2026-12-11 UTC, Linux cloud workspace, Node **24.24.0**, npm **11.21.3**. Repository declares Node 22.x; no claim that this run is the hosted Node 22 matrix. No runtime changes from P02; exact public output comparison below.

| Test / command | Observed result |
|---|---|
| `npm test` | 593 passed; zero failures, skips or cancellations |
| Focused P03-003–005 civil/foundry/road/water | 20 pass |
| Focused P03-006 forge/apartment/extensions | 12 pass |
| Focused P03-007–009 placement/navigation/stream/native | 55 pass |
| `node --test tests/hillview-traversal-foundation.test.mjs` | 1 pass, actual MID native seam both directions |
| `npm run validate:assets` and `npm run validate:provenance` | pass, 28/28 provenance |
| `node tools/validation/forge-world.mjs --check --verify-raster "$BLUEPRINT"` | Original bytes pinned; 10 artifacts, 14 sites, 20 decks/site plans, 20 specimens and 87 registry envelopes |
| `npm run build:public && npm run audit:public` | 428 exact files, 31,274,833 bytes, manifest `42759391d6464a5a50935c9066f854c1f9bf853323b918cd0e36f3e0569b40d3`, identical to P02 |
| `node tools/qa/presentation-tour.cjs` (Chromium 131.0.6778.0, configured SwiftShader, software desktop, low preset) | Nine independently seeded [district views](evidence/phase-03/district-browser.csv), 1920 × 1080 WebGL2 each, zero reported case console errors or failed requests |
| Relative Markdown links and `git diff --cached --check` | Scoped Phase 03 links and whitespace checked before each local commit |
| `python3 tools/qa/hillview-registration-screening.py "$BLUEPRINT" authoring/blueprints/forge/world/M68-hillview-world.json /tmp/hillview-screen` | Registered screening PNG and byte-identical committed CSV generated from original checksum |

No actual ortho/roof-off browser capture matching the source, full A–I continuous traversal, or physical GPU certification. Positive fixture counts overlap across suites; do not add counts to the full run.
