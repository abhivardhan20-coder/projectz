# Phase 09 test evidence

| Check | Result |
|---|---|
| Baseline local tests | 12/12; wearable callback failure reproduced separately before rollback |
| Final targeted gameplay/navigation tests | 26/26 after P09-013 |
| Full Node suite | 627 passed; zero failures or skips |
| Native baseline and candidate | Two disposable street runs pass real WebGL2, 1920×1080, ordinary melee/damage and saved actor health. No logged errors or failed requests. |
| Local CPU work probe | 24→12 clear-impact obstacle observations; zero through-wall damage and identical candidate outcomes. |
| Public build and source provenance | 28/28 source checks, 428 public files, 31,286,489 bytes; manifest `feb56d6217a62af7f05346ec7ee85142721439ec66c3b3ec75f201d48f9e9bec`. |
| Ordinary progression probe | New Game loaded and walked out of A01 with AI/environment/dressing enabled; the automated route stopped before its first road waypoint (last x/z 64.5/95.705), so no ordinary end-to-end completion. [Evidence](evidence/phase-09/ordinary-route-probe.json). |

[Browser street and images](INFECTED_ENCOUNTER_PLAYTEST_REPORT.md). Reproduce `node --test --test-concurrency=6 tests/*.test.mjs`, `npm run validate:assets && npm run validate:provenance && npm run build:public && npm run audit:public`, `PZ_GAMEPLAY_CASES=infected-street node tools/qa/gameplay-lifecycle-browser.cjs`, and `node tools/qa/infected-decision-probe.mjs`. Browser tests require Playwright plus Chromium; executed with Chromium 131 software WebGL2, no real user saves. Automated browser probes are not a human playtest.
