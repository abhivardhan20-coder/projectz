# Public-source alpha candidate

Use the Node version in `.node-version`, run `npm ci --ignore-scripts`, `npm test`, then `npm run build:public && npm run audit:public`. Serve `dist/` over HTTP; do not
open the HTML through `file://`. This build uses the existing authored Three.js
factories for A01 furnishings instead of waiting for the local converted payloads.
It does not fabricate or activate a cleared status for the held assets.

The checked-in public native registry is a deliberately explicit allowlist. An
entry must be individually cleared and its descriptor and binary/image bytes
must match SHA-256 before it appears in the build. Public mode does not copy the
raw archive, private source manifest or unreviewed files. Local developers can
still generate and use the full private registry using checkpoint 003 and
`npm run registry && npm run build:dev`. Do not deploy the private build.

Vercel Git auto-deployment remains disabled. Publish only to the distinct
`projectz` project, pin the revision, and distinguish a preview from production.
Main now has nine-district evaluation, authored actor and wildlife coverage and
interior gameplay checks. Original donor provenance, full hosted CI and physical
GPU acceptance remain release gates; see [release readiness](qa/release-readiness.md).
Public mode restricts debug and gameplay override URL switches to loopback.

To repeat the browser smoke test, make Playwright available with its Chromium
installed, then run `node tools/qa/public-browser-smoke.cjs dist`. It drives
the on-screen controls and checks the persisted player position and A01 door
through IndexedDB after reloading. Set `PZ_SOFTWARE_GL=1` for a software run;
this verifies WebGL2 compatibility, not hardware FPS. Optionally set
`PZ_CHROMIUM_PATH` to use a specific Chromium executable.


## Strict native Full HD — phase 1

The new rendering contract removes the explicit and automatic 2D gameplay pathways and requires a verified 1920 x 1080 default WebGL2 drawing buffer before activation and during recovery. All three existing quality presets retain Full HD; other viewport shapes letterbox. Legacy renderer=2d is ignored. Local focused graphics tests: 21/21. Full browser and physical GPU validation, matched-resolution profiling, Medium/Ultra and higher-resolution choices remain pending. No deployment or relaxed render-work ceiling. See docs/STRICT_3D_RENDERING_CONTRACT.md, docs/NATIVE_1080P_RENDERING_POLICY.md and docs/PERFORMANCE_OPTIMIZATION_REPORT.md for the contract, baseline evidence and outstanding blockers.

## Phase 01 release scope

The [public alpha scope](design/PUBLIC_ALPHA_SCOPE.md) and [Vertical Slice V1.0 acceptance](qa/VERTICAL_SLICE_ACCEPTANCE_PLAN.md) now describe intended gates, not an accepted release. The [exact P01-001 audit](design/PROJECT_BASELINE.md) supersedes old test counts and saved-state assumptions only for its inspected revision. Public source builds, authority for individual visual assets, completed browser acceptance and manual deployment approval are independent.

## Current Phase 15 gate

The older existing public deployment is not evidence that the new candidate is accepted for public alpha. The current programme remains blocked by [release readiness](qa/PHASE_14_ACCEPTANCE_REPORT.md). No promotion, public tag, announcement or invitation was issued in this review.
