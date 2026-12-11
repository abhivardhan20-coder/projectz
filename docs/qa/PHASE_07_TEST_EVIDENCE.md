# Phase 07 test evidence

Linux, Node 24.24.0, Chromium 131 / SwiftShader. Hosted browsers, physical GPU and Node 22 CI results are not inferred.

| Check | Result |
|---|---|
| P07-001 starting fixture suite | 52 checked, plus new targeted tests as changes landed |
| Main candidate | 607 passed, zero failed, skipped or cancelled. |
| Provenance and public artifact | 28/28 checks, 428 files / 31,278,068 bytes / `3b58dd9af6b747bc938fd586ce079f3437e75b6d6159dff7a8efa8f476a8b477`. |
| Live lifecycle | 3/3 WebGL2 cases (death, rest including exact craft feedback, market depleted after Continue); zero recorded console or network errors. Playable cases enforced native 1920×1080. |
| Evidence | [Browser observations](evidence/phase-07/browser-scenarios.json), [actual crafting screen](evidence/phase-07/crafting-ui.jpg), [economy steps](evidence/phase-07/economy-clock.json), [transaction checks](SURVIVAL_TRANSACTION_REGRESSION_REPORT.md). |

Reproduce with `node --test --test-concurrency=8 tests/*.test.mjs`, `npm run validate:assets && npm run validate:provenance && npm run build:public && npm run audit:public`, and `PZ_GAMEPLAY_CASES=death,rest,market node tools/qa/gameplay-lifecycle-browser.cjs` with the supported Playwright Chromium. Individual cases seed isolated contexts; they do not sum to a one-day actual route.
