# Phase 10 validation evidence

| Check | Result |
|---|---|
| Targeted progression/survival/crafting | 21 passing, including randomized ownership across saved snapshots |
| Full Node suite | 638 passed; no failures or skips |
| Native browser | 2/2 native 1920×1080 WebGL2: rest and blocked recipe feedback; supermarket loot, two consumptions, craft and depleted stock through Continue. No browser errors or failed requests. [Results](evidence/phase-10/browser-rest-market.json) · [inventory capture](evidence/phase-10/inventory-preview.jpg). |
| Public packaging | 28/28 provenance checks; 430 audited public files, 31,290,060 bytes; manifest `677220aa169503bc195fb62119363650410bde27a32c7f6358873a1d24a06d2d`. A pre-fix smoke exposed a missing charging module (404); the explicit allowlist was corrected. |
| Controlled game-time probe | Two reproducible starter-only runs ended at 2.9833 days; no ordinary multi-day or renewable-base scenario. |

Reproduce with `node --test --test-concurrency=6 tests/*.test.mjs`, `node tools/qa/progression-sustainability.mjs` and the audited public build plus `PZ_GAMEPLAY_CASES=rest,market node tools/qa/gameplay-lifecycle-browser.cjs`. Software WebGL2 results are not real GPU measurements.
