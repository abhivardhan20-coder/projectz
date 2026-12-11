# Phase 08 test evidence

Linux, Node 24.24.0 and Chromium 131 with software WebGL2. Local proofs don't substitute for physical hardware or hosted branch CI.

| Test | Verified result |
|---|---|
| Baseline targeted suite | 72 passed; includes native plants/wildlife, V100, geological support and stable source variants |
| Final full suite | 613 passed; zero failures or skips |
| Latest actual browser | 3/3 native 1920×1080 WebGL2 cases (noon, midnight, estuary swim); zero reported case errors or failed requests. Pause saves and first-draw time restoration checked. |
| Farm probe | G01 probe: five visible R08 actors, 191 draws / 136,269 triangles; save and Continue restored a five-record flock (identity and position replay verified separately in Node). Not a full farm route or hardware benchmark. |
| Archive/native validation | 14 checked archived files; npm asset validation, 28/28 provenance checks, 428 public files / 31,279,567 bytes / manifest 23beadac65204ed33976bd315213b1d7c0364c8d7275e3bf0fb978a75c87070c |
| Local ecology | 36,000 controlled simulation-only steps across two game days; validated four snapshots and eight unique known animal IDs. [Raw](evidence/phase-08/ecology-replay.json). |

[Final browser cases](evidence/phase-08/browser-daylight-estuary-final.json), [farm observation](evidence/phase-08/browser-farm-observation.json), [native farm frame](evidence/phase-08/g01-native-flock.jpg), [recorded matched daylight](evidence/phase-08/daylight-comparison.jpg) and [archive hashes](evidence/phase-08/lab-source-checksums.tsv). Reproduce: `node --test --test-concurrency=8 tests/*.test.mjs`, `npm run validate:assets && npm run validate:provenance && npm run build:public && npm run audit:public`, `PZ_GAMEPLAY_CASES=daylight-noon,daylight-night,swim node tools/qa/gameplay-lifecycle-browser.cjs`, and `QA_SITE=G01 node tools/qa/wildlife-native-browser.cjs` with installed Chromium. Tests use disposable sessions. No whole-map autonomous browser tour or physical GPU certification.
