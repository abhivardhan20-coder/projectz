# Project Z: Hillview — repository baseline (P01-001)

Inspected 2026-12-11 UTC at [39511432ff630f783436d19b02f0c662f37f6954](https://github.com/abhivardhan20-coder/projectz/tree/39511432ff630f783436d19b02f0c662f37f6954), clean main matching origin/main. This is not production acceptance. Read the [system matrix](SYSTEM_STATUS_MATRIX.md) and [gap analysis](PREPRODUCTION_GAP_ANALYSIS.md) with this snapshot.

## Repository and application path

| Area | Evidence and responsibility |
|---|---|
| Entrypoint | [index.html](../../index.html) contains the shell, title/menu/loading, canvas, HUD and dialogs. [game.mjs](../../game/src/host/game.mjs) orchestrates lifecycle, input, camera, frame, streaming, interaction, saves and recovery. |
| Runtime | [Core](../../game/src/core) owns chunk/data helpers; [world](../../game/src/world), [player](../../game/src/player), [gameplay](../../game/src/gameplay), [systems](../../game/src/systems) and [persistence](../../game/src/persistence) own domain behavior. Three.js is [vendored](../../game/src/vendor/three.mjs), not loaded from a CDN. |
| Content | [Factory sources](../../game/data/factory-sources.json), [production tracker](../../game/data/assets/production-tracker.json), [public native registry](../../game/data/public-native-registry.json), [rights](../../game/data/assets/public-rights.json) and [runtime allowlist](../../game/data/public-runtime-files.json) separate sources, maturity, clearance and packaging. [Authoring](../../authoring), [gallery](../../asset-gallery) and [notices](../../references/notices) do not establish runtime activation. |
| Build | [package.json](../../package.json) declares native ESM. build:dev is private; build:public creates static dist with explicit modules and content-addressed native payloads; audit:public checks exact files. Serve over HTTP, not file URLs. |
| Release | [Actions](../../.github/workflows/graphics-startup.yml) evaluates main on one audited artifact. [Vercel](../../vercel.json) builds dist and configures public security headers; Git auto-deploy is disabled. Configured headers are not live-header evidence. |
| Validation | [tests](../../tests) holds Node suites; [tools/validation](../../tools/validation) checks source/package/world; [tools/qa](../../tools/qa) exercises actual browser and records recovery, gameplay, visual and workload evidence. |

Menu/title → New Game or validated Continue → renderer probe and session-generation guard → assets and world → first scene submission on a verified Full HD WebGL2 buffer → input, HUD and simulation. Host advances simulation in bounded 1/60 s steps, then presents. Routine quality changes scene work, not resolution or save ownership. Context loss suspends gameplay; native recovery alone can resume it. IndexedDB is origin-local. Read the [3D contract](../STRICT_3D_RENDERING_CONTRACT.md) and [resolution policy](../NATIVE_1080P_RENDERING_POLICY.md).

## Local evidence

Linux x86_64; Node 24.24.0 (repository/hosted pin 22.24.0). Local browser alternative: Chromium 131.0.6778.0, Playwright 1.62.1 and SwiftShader (repo Playwright 1.56.1). Not the pinned hosted browser matrix or physical GPU certification.

| Command | Observation |
|---|---|
| npm test | 504 passed, 0 failures/skip. |
| npm run validate:assets | Pass: 29 packages, 53 catalog entries, 87 native IDs; approved UI sources/derivatives validated. |
| npm run validate:provenance | 16/16 source checks passed. |
| node tools/validation/forge-world.mjs --check | 10 deterministic artifacts match: 14 sites, 20 decks/site plans, 20 scale specimens and 87 public registry envelopes. |
| npm run build:public; npm run audit:public | Pass: 413 files, 31,282,017 bytes; manifest SHA-256 1c3f9a228fdfb45701ea0bc061d56760ff10606588f039d439a7b7783f251849. Build reported 210 native payload files. |
| node tools/validation/check-public-budget.mjs | Pass: 10,026 B below the 31,292,043 B ceiling. |
| node tools/qa/public-browser-smoke.cjs dist | Pass using the local Chromium alternate executable: new WebGL2 session, A01 door, movement, IndexedDB save/reload and module worker; zero unexpected console/HTTP errors. The system Chromium wrapper exited 127; the successful run used standalone Chromium 131 with PZ_SOFTWARE_GL=1. No physical GPU or Full HD buffer readout was asserted in this public-smoke fixture. |
| Physical hardware, soak, supported browser matrix, actual Vercel headers | Not certified. Prior results apply only to their pinned revisions. |

## Historical reconciliation

- [Checkpoint 0.0.3](../RELEASE_STATUS.md) reported 208 absent remote payloads and no launch. That paragraph is retained historical evidence: this checkout builds its public payloads and initializes native WebGL2.
- The [release ledger](../qa/release-readiness.md) retains old WebGL/compatibility and green-run wording. Current source and [strict recovery tests](../../tests/strict-3d-recovery.test.mjs) replace the prior behavior for this baseline, not its historical results.
- [Performance history](../PERFORMANCE_OPTIMIZATION_REPORT.md) separates the reverted traffic writer experiment and old sub-Full-HD timings from active performance. Do not infer active savings or compare unlike viewports/runners.
- [M68 screening](../assets/forge-world-raster-check.md) compared unlike anchors and does not prescribe building moves. Runtime survey equality is not proof of blueprint parity.
- [Asset ledger](../assets/PRODUCTION_LEDGER.md), [asset rights](../assets/ASSET_LICENSE_STATUS.md) and [Oak QA notes](../asset-integration/oak-kitchen-source-recovery.md) distinguish source, packaging, activation and playable acceptance. Do not import evidence from expansion branches as main proof.

Preserve native renderer, one authoritative state owner per subsystem, authored geography and donor bytes. Specify scope, exact parity and support criteria before later runtime work.
