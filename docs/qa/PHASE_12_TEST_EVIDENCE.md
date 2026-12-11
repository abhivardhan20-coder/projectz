# Phase 12 test evidence

| Check | Result |
|---|---|
| Targeted persistence, progression and survival | 41 targeted checks pass, including legacy shape, stale revision, charge and depletion. |
| Full Node | 662 passed; zero failures or skips. |
| Actual Chromium storage and lifecycle | Actual IndexedDB quota fault rolled back, stale tab rejected, confirmed recovery worked and three sessions retired. [Raw](evidence/phase-12/final-browser.json). |
| Actual browser process/profile reopen | Actual Chromium process reopened the same isolated profile. Exact saved state, empty stock, 2 wood and native 1920×1080 reconstructed. [Raw](evidence/phase-12/restart.json). |
| Native graphics loss | Inventory context-loss/recovery scenario passed with unchanged scoped save state. [Raw](evidence/phase-12/graphics.json). |
| Public artifact | 430 files / 31,292,794 bytes / manifest 703158348fae8d2053efef5ec5a41cecdfa9fb9d0c82213e38b9afad4bdeb735; 28/28 provenance. |

Software WebGL2 and isolated saves only. No real user IndexedDB, physical GPU, or all-district production sign-off. Reproduce with `node --test --test-concurrency=6 tests/*.test.mjs`, the public build/audit, `node tools/qa/save-profile-restart.cjs` and `node tools/qa/reliability-browser.cjs`.
