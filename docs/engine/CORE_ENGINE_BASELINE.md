# Core engine baseline — P02-001

Inspected [f05131e3d235b35196929c2a551d75de77b2906d](https://github.com/abhivardhan20-coder/projectz/tree/f05131e3d235b35196929c2a551d75de77b2906d), 2026-12-11 UTC, clean main matching origin/main. [Phase 01 was ready for review](../design/PHASE_01_ACCEPTANCE_REPORT.md), not approved. Changes here are independent of unresolved blueprint anchors and physical hardware selection.

## Entrypoints and setup

[index.html](../../index.html) starts the local title module and ESM browser host. [Build](../../package.json) is static, release uses explicit native allowlist, vendored Three.js r170 and dist. [Vercel](../../vercel.json) has Git auto-deploy disabled; [CI](../../.github/workflows/graphics-startup.yml) evaluates but does not deploy. The [dependency map](ENGINE_DEPENDENCY_MAP.md) traces startup and [matrix](MODULE_RESPONSIBILITY_MATRIX.md) assigns owners across inspected host/core/world/assets/player/gameplay/systems/persistence/data and test/tool trees.

## Exact validation

Linux x86_64, Node 24.24.0, Chromium 131.0.6778.0, Playwright 1.62.1 and ANGLE/SwiftShader. Hosted pins differ (Node 22.24.0, Playwright 1.56.1).

| Check | Result |
|---|---|
| npm test | Baseline 504; candidate **507 passed**, zero failed/skipped. |
| Focused stream, native world, survival, actor and save suites | 44 passed, including two close-order regressions and shared damage behavior. |
| npm run build:public; npm run audit:public; node tools/validation/check-public-budget.mjs; npm run validate:assets | Pass. 414 files, 31,282,427 B, digest 20a97229bee4739c4ea1a590a7cd2dfc0cd0f664d66605b13a3493261556deef. 9,616 B headroom under unchanged cap. |
| node tools/qa/release-browser.cjs candidate, with standalone Chromium path and PZ_REPORT | Both exact local artifacts: New/Continue actual 1920×1080; A01 position [64.5,6.4354,78.825], door opens, walking changes Z, save restores it. Zero console/asset/network errors recorded. |
| Startup and short sample | Baseline New/Continue 7,496/5,917 ms, candidate 20,341/8,003 ms under shared host load. Baseline seven rAF intervals p50 483 ms/p95 1,550 ms; candidate four p50 633 ms/p95 1,717 ms. Not matched or sufficient for a regression claim, and not physical GPU FPS. No memory time series collected in this smoke. |
| World streaming | Exact deterministic radius-zero close fixtures: previously one terrain and one site load after close; candidate zero. Work already entered drains and retires once. This is allocation count, not browser FPS. |

Use the strict recovery and native matrix separately; ordinary A01 smoke cannot establish repeated context loss, world-scale eviction, device compatibility, memory soak or production readiness.
