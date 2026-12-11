# Phase 13 validation evidence

| Test | Verified result |
|---|---|
| Full source suite | 668 passed; zero failures and skips. |
| Matched native software route | New Game and Continue passed at 1920×1080 on SwiftShader with no errors. First trial timed out on the implicit save-button wait; the repeat used the established suite timeout and passed. [Baseline](evidence/phase-13/baseline-native.json) · [Final](evidence/phase-13/candidate-native.json). |
| Public artifact | 429 files / 31,291,969 bytes, 74 bytes below the unchanged gate / manifest 778a83a04f34dd49b5e9ce54ee9dc2b5646d179cd33a25af0909164af8b73141. Excluded an unused public-only audit module and unused view helper; visual sources unchanged. |
| Reference physical certification | Not available; no revised minimum FPS claims. |

Reproduce with `node --test --test-concurrency=6 tests/*.test.mjs`, public build plus `node tools/validation/check-public-budget.mjs`, and `node tools/qa/release-browser.cjs candidate`.

The separate canonical survey source check found a stale Phase 10 farm source digest. It is a Phase 14 parity/preflight item, not an approved geometry change.
