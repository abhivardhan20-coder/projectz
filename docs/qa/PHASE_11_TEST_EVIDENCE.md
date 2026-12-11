# Phase 11 validation evidence

| Check | Verified result |
|---|---|
| Baseline visual | Title, menu and confirmation passed, then obsolete Canvas2D observer missed the first draw. Fixed probe passed against the captured baseline native build. |
| Final source suite | 650 passed; no failures or skips |
| Final candidate UI | Passed native loading, settings/keyboard remapping, HUD, inventory/map, save and retirement. Eight title and ten each menu/confirmation viewports; 1920×1080 first native draw verified. [Result](evidence/phase-11/native-presentation.json) · [four captured screens](evidence/phase-11/native-startup-contact.jpg). |
| Gameplay lifecycle | 3/3 native cases passed: death and confirmed restart, rest/crafting feedback, market consumption/save/reload. [Results](evidence/phase-11/native-gameplay.json). |
| Public artifact | 430 exact files, 31,291,781 bytes; manifest `581adcacad0d51ffe3fcf38bfc289346dd90eed7d25054dc61f4c8dbf786f011`. 28/28 provenance checks. |

No real GPU, live sound sessions, owner sign-off or full world acceptance. Commands: `node --test --test-concurrency=6 tests/*.test.mjs`, `npm run validate:assets && npm run validate:provenance && npm run build:public && npm run audit:public`, and `node tools/qa/presentation-ui-browser.cjs` with Chromium 131. The browser uses disposable local saves.
