# Main release evaluation — 2026-12-11

Audit baseline: `20c183bdf15d4cbdcba685cb64ca00d402f4446c`. This is a release-candidate evaluation, not a production approval.

## CI policy

All direct pushes to main (including documentation, data, packaging and metadata) trigger one workflow, Main release evaluation. The asset source workflow is reusable only. Manual dispatch is main-only at the job level. No PR, legacy or integration-branch triggers remain. All Actions dependencies are pinned to full commit IDs, Node to .node-version and Playwright to the lockfile. Checkout does not persist credentials; workflow permissions are contents: read. No deployment step is present. Vercel Git deployments remain disabled.

| Gate | Enforcement |
| --- | --- |
| Source provenance | Existing 16 extraction/source verification commands, independently reported, failures fail the job |
| Dependency, catalog and world | npm ci, npm audit high/critical gate, validate:assets, forge-world --check |
| Unit/integration | Complete Node suite; collision/navigation, loot conservation, stream lifecycle, save versions and gameplay |
| Public artifact | Two identical builds and manifests, exact allowlist and SHA-256 verification, byte ceiling |
| Startup | Existing WebGL2/compatibility startup and public smoke |
| Districts | Utility and complete district tours |
| Recovery | Real context loss in menu, inventory and gameplay; native fetch failure/retry |
| Persistence | WebGL2 save/load/autosave reliability and stream round trip |
| Gameplay | Gameplay lifecycle and nine-district gameplay |
| Presentation | UI checks, nine canonical captures, baseline checks |
| Performance | Nine-scene software WebGL2 profiles, report validity and rendering-work budgets |

Build output is uploaded once and reused by the browser matrix. Independent provenance failure does not suppress the build/browser jobs. Each browser group keeps logs, reports, screenshots and profiles on failure as available; artifacts expire after 14 days (public build after 7). No gate uses continue-on-error.

## Security and artifact policy

Public packaging now explicitly enumerates runtime source files, cleared registry entries, content-addressed payloads, index and attribution. Validate descriptor structure, file types, paths, hashes, binary indices, finite values and image dimensions; reject symlinks and unexpected output. The audit computes a sorted per-file SHA-256 manifest outside dist. Authoring/source archives, private manifests, Oak QA-only source and development tools remain excluded. The existing public registry and source rights decisions are not expanded.

Native loader rejects unsafe relative filenames, cross-resource mismatches, redirects, prototype-related keys, cycles, out-of-bounds accessors/indices and excessive allocations. Byte limits: descriptor/registry 2 MiB, individual geometry 16 MiB, individual image 4 MiB, aggregate payload 32 MiB; image dimensions capped at 4096 per side and 64 Mi aggregate pixels. Save version 1 remains supported; bounded plain-data checks reject malformed graphs and unsafe keys before existing subsystem validation. Public URLs cannot enable development diagnostics or gameplay overrides; quality and renderer choices remain supported. QA-only switches require loopback. The old diagnostic-dependent live production/upgrade harness explicitly refuses unsupported diagnostics; use public-browser-smoke for the public-origin check.

CSP, nosniff, frame denial, no-referrer and restrictive permissions policy are set in vercel.json. Browser harnesses exercise these headers through local HTTP and synthetic public-origin routing. The CSP permits same-origin modules/workers, image data/blob URLs and same-origin fetches; no unsafe-eval or inline-script exception. No deployment has been made. Review actual Vercel response headers separately before production acceptance.

## Recorded baseline and local evidence

The checked-in release-baseline.json names the prior commit and actual presentation evidence. New ceilings: public bytes +5% over the exact old file set, render-work +25% over observed B/D/I counts to allow streaming readiness variation, workshop-night central luminance 6–30 (observed 12.105). Canonical camera poses and all nine views are mandatory. Screenshot checks cover blank/unreadable captures, camera changes and selected render-work regressions, not pixel-perfect image equivalence. Software p50/p95/p99 are recorded and checked for completeness; no cross-runner or physical-GPU FPS claim is made. No previous assertions were relaxed.

Local candidate validation used Node 22.24.0 and pinned Playwright/Chromium with SwiftShader. Complete Node suite: 409 passed, zero failures/skips. All eight new security regression tests passed. Asset catalog: 29 packages, 53 catalog entries, 87 native IDs; 210 native payload files. World verifier passed. Both workflows passed actionlint. npm audit reported zero known npm dependency vulnerabilities at the time checked. The public-origin browser smoke passed native WebGL2 startup, actual movement, door persistence, IndexedDB reload, diagnostic lockout and the real crocodile atlas module worker under the configured header policy. Real WebGL context loss passed in gameplay, menu and inventory, retaining position, door state and inventory. Native fetch failure/retry passed (two hits, one successful response), as did new/continue save verification and presentation UI at three viewports. Final repeated public builds contain 402 files, 29,816,967 bytes, identical manifest SHA-256 3ea35d628ce0e6b1ab85ba42d869f10e017e6fed2b57b9cf4028471408238b50. See hosted run artifacts for the complete matrix result after publication; local verification is not a substitute for hosted CI.

## Open release blockers

The first main workflow, 48735741834 at `064522ae`, failed provenance on eight absent original donors while its build, recovery and gameplay jobs passed. The eight missing donor families (clutter R01, dumpster R05, food viewer R03, medical R04, resource assets R01, traffic R03, wearable storage R05, workshop R03) have now been restored under `authoring/<family>/source/`, including the exact pre-subtraction wearable native module. Every restored source matches the original pinned SHA-256; independent local re-extraction reproduced all eight runtime factories, including all 19 food sections, with exact SHA-256 and Git blob identity against `064522ae`. The food and wearable checkers now default to those repository-relative archives; every existing hash and assertion is unchanged. Checkout preserves original donor bytes. No runtime file or public allowlist changed. Original source archives remain excluded from `dist`.

Hosted [run 48736986533](https://github.com/abhivardhan20-coder/projectz/actions/runs/48736986533) on `38c25947c67fb2dcbbb316dce9440e2b3a54c581` passed all nine jobs, including 16/16 provenance checks, 409/409 Node tests and the complete existing browser matrix. Actual deployment headers, exact blueprint alignment, complete asset placement, supported-browser coverage, physical GPU performance and long-session soak acceptance remain open. The hosted result applies only to that revision.

## Reproduce

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run validate:assets
npm run validate:provenance
node tools/validation/forge-world.mjs --check
npm test
npm run build:public
npm run audit:public
node tools/validation/check-public-budget.mjs
npx --no-install playwright install chromium
node tools/qa/run-release-gates.mjs startup
```

Repeat the last command for districts, recovery, persistence, gameplay, presentation and performance. On Linux use the Playwright system dependencies appropriate to that distribution. Source verification is intentionally nonzero with missing donors. Never deploy dist-oak-qa or a private build.

## Core hardening follow-up (2026-12-11)

Reference parent: `38c25947c67fb2dcbbb316dce9440e2b3a54c581`. This change is submitted directly to main with the existing push-triggered release evaluation as the full-checkout gate. Local source snapshot blob hashes were verified against the reference. The new focused suite passed 10/10 tests on Node 22.16.0; all 87 approved native descriptor/binary pairs from the reference public artifact passed the revised validator. This is not a fresh full-checkout or hardware certification.

| Finding | Correction | Evidence |
| --- | --- | --- |
| QA-004 | Deduplicate exact binary accessor ranges and cap aggregate scalar validation work; use the strictest shared index bound. | Overlap, duplicate-range, nonfinite, index-bound and oversize regression cases; all 87 approved pairs accepted. |
| QA-005 | Promote audited builds with a sibling lock and recoverable previous artifact. | Success, injected promotion failure, rollback failure and lock contention tests. |
| QA-007 | Bounded TERM/KILL escalation for QA process groups, retaining output and failure reports. | Normal failure, TERM-resistant child and spawn error tests. |
| QA-008 | Require all 16 baseline provenance verifiers; still discover additional checks. | Missing mandatory verifier and additional verifier tests. |

Full hosted CI for this follow-up is required before these findings are closed. No old assertions, asset clearances, public allowlists, or production deployment settings were changed. Performance and visual baseline calibration, credential scanning, browser trace collection, physical GPU certification and actual deployment header verification remain open. If a build promotion lock survives an interrupted operation, inspect the destination and the `previous` directory within the lock before operator recovery; never blindly delete the retained backup.

## Save-confirmation QA race (2026-12-11)

Hosted [run 48745965073](https://github.com/abhivardhan20-coder/projectz/actions/runs/48745965073) on `e3d570728c2b480927624d98758047d53c49e54d` passed 419/419 Node tests with no failures/skips, provenance, public startup, presentation, gameplay and persistence. The repeated audited build contains 402 files, 29,817,669 bytes, manifest SHA-256 `ddba818b0a16c5552d3d36253a9f5cdf2285b4e6938d7852314de4a8d46562cb`. Recovery job 149850600008 failed in the inventory case at the manual-save wait: the visible HUD and pause dialog both displayed "Saved to IndexedDB". The diagnostics reported saving false and a successful notice; the test stopped before inventory context loss. The independent asset-failure/retry and continue-save case in the same job passed. This is an ambiguous test locator, not evidence of a failed save or proof of inventory recovery.

The old locator also accepts stale HUD success while a new transaction is pending. A shared manual-save wait now requires the exact visible status within the Paused dialog in six existing release harnesses. The graphics-retirement gate first runs a disposable DOM fixture that reproduces both original failure modes and rejects hidden or failed feedback. Real local Chromium 144.0.7559.96 with Playwright Core 1.57.0 beta and Node 22.16.0 passed the fixture in 2,016 ms. The production host, public assets and all subsequent persistence, movement and context-recovery assertions are unchanged. Pinned Chromium 141 hosted evaluation remains required for closure. At the time of this entry the prior district and performance jobs were still in progress; no complete-matrix pass is claimed.

Authorized preview `dpl_6t1mCce7yqazvHghfKMFm6QhyBgo` built successfully from e3d5707, not from this follow-up. Actual preview gameplay/headers and production acceptance remain unverified. No deployment was performed for this correction. Git automatic deployment remains disabled.

## Nine-district render-work regression gates (2026-12-11)

QA-002 and the workload portion of QA-001: the prior presentation comparator silently omitted a draw/triangle ceiling for six districts; the software profile checked only positive counters. The two retained hosted samples (48736986533, 48745965073) use the same pinned Chromium 141.0.7390.37, 960x540, low quality; the profiler uses 12 measured frames and 8 warmup frames. CPU models differ (Intel Xeon 6975P-C versus AMD EPYC 7763). Apartment profile draw calls are 854/856, triangles 682082/682910; supermarket calls are 440/440 and triangles 544518/544518. Apartment software p95 is 3583/6616 ms and supermarket p95 4133/7016 ms. Do not infer a runtime timing regression from unlike hosts.

The release baseline records exact artifact IDs and extends the existing 25% workload headroom to the six missing presentation districts and all nine profile scenes, using the maximum observed count for each new limit. Original B/D/I, package size and night luminance ceilings are unchanged. Both report checkers fail on missing budgets, malformed counts or a single excess call/triangle. The complete two archived software reports and all 18 archived presentation workload rows pass replay (36 measured scene rows); three focused Node regression tests pass, including coverage deletion, exact-limit and limit+1 cases. No scene, geometry, material, quality setting, test assertion or deployment configuration changed.

This is a severe rendering-work regression guard, not an FPS target, visual-equivalence certification or proven performance optimization. Full new hosted evaluation is pending. Comparable-runner timing calibration, spatial visual regression, actual device optimization and physical GPU/soak acceptance remain open. Do not automatically raise a failing threshold.

## Native image decode deduplication (2026-12-11)

Reference parent: `ea62ba4ec50d417125872f642037eba04749e679`. The previous save-feedback fix passed the hosted recovery job on both e2537400 (run 48747934147, job 149857229129) and ea62ba4e (run 48748403477, job 149858969208). The latter also passed the new all-district presentation budget gate (job 149858969037). Complete latest-run status was still pending at the start of this cycle.

Runtime startup/resource optimization: the native payload loader fetched and decoded once per descriptor image index, even where multiple indices referred to the same content-addressed filename. Three approved descriptors contain repeated files: LR_AssembledRoom_LOD1 (34 -> 22), LR_Sofa_3Seat_LOD0 (9 -> 7), LU_Washer_FrontLoad_LOD0 (4 -> 2). The change shares decoded bitmap ownership within a single template load, retaining the original ordered image slots and independent Three.js texture/material/sampler settings. No cross-template global cache, donor edits, geometry reductions, or changes to retirement/error propagation. Failed sibling decodes still settle before cleanup, and each unique owned image closes once.

Reproduction and benchmark: byte-verified native-payload and native-asset modules from the e3d5707 hosted public artifact (16501825559), unchanged at ea62ba4e. All six new regression cases fail on the original loader and pass after the change. The 12 existing native payload/resource lifecycle tests, verified against their Git blob hashes, also pass (18/18 total, Node 22.16.0). Reproduce with node --test tests/native-payload.test.mjs tests/native-resource-lifecycle.test.mjs tests/native-image-dedup.test.mjs. A local replay loads and instantiates all 87 approved descriptors using real file bytes and Response objects with an instrumented dimension-reading decoder stub, then retires every lease/template:

| Metric | Original | Candidate |
| --- | ---: | ---: |
| Image fetch/decode/close operations | 87 / 87 / 87 | 71 / 71 / 71 |
| Image payload bytes processed | 3371393 | 2650001 |
| Sum of decoded image pixels | 4024320 | 3074048 |
| RGBA8 equivalent bytes (estimate, not peak/GPU memory) | 16097280 | 12296192 |

16 duplicate fetch/decode operations removed (18.4% across one load of each approved descriptor), 721392 fewer bytes processed and 3801088 fewer RGBA8-equivalent bytes. The same scene signature (mesh names, geometry counts, instance counts, world transforms, material type, texture dimensions/sampler/color-space/transforms, clip count) was recorded before/after: `5ca8814d6152e34bfae370c084de7f5298928f27ff3901089b304418e5e8d3fc`. This is a structural comparison with a stub decoder, not visual pixel equivalence or measured browser/GPU memory. No wire-transfer or FPS improvement is asserted. Full hosted regression, browser rendering and soak acceptance remain required. No deployment was performed.

## Canonical spatial visual regression guard (2026-12-11)

QA-003 follow-up. The old presentation comparator checked nonblank images, central luminance, camera pose and rendering workload but did not measure spatial color agreement. A reversed grid of the real D-supermarket RGB averages retains the exact global RGB histogram while changing the spatial content; the new comparator rejects it. This extends the existing presentation-tour harness; no runtime or existing acceptance threshold was changed.

Replayed all 27 real canonical JPEGs (three captures per district), generated by pinned Chromium 141.0.7390.37/SwiftShader at low quality, from runs 48736986533, 48745965073 and 48748403477. Artifact IDs, exact reference JPEG SHA-256 values and 16x9 RGB8 averages are recorded in docs/qa/hosted-visual-baseline.json. Local signature decoding used Chromium 144.0.7559.96 with the same browser-evaluated capture function. The largest pairwise mean cell-color difference is 0.321759/255 (F); largest observed p90 is 0. Initial fixed mean <= 3 and p90 <= 8 provide roughly nine times the largest observed mean and tolerance for renderer/decoder rounding. These are conservative severe spatial-change screening limits, not proof of pixel-perfect or blueprint equivalence. No automatic threshold update.

All 27 signature comparisons passed replay. Three focused Node tests pass (all nine reference cases, spatial reversal with identical histogram, small rounding tolerance, broad color shifts and malformed signatures). Live presentation now records the 16x9 signature alongside the original screenshot and stats; comparator requires all nine references, matching scenario/browser/dimensions, valid signatures, and both spatial thresholds in addition to every old assertion. Existing screenshots and logs are retained by the current workflow. Full pinned-browser validation of the new gate and runtime image-deduplication is pending; no physical GPU or production certification is claimed.

## Graphics pressure and recoverable 3D retry (2026-12-11)

User reported real context-loss fallback and severe hangs in the deployed alpha. Device, resolution, browser, GPU and original loss cause are unknown. The prior renderer chose multisampling first, used a ratio cap without a viewport pixel cap, and retained a 2D renderer for the rest of the document after loss. The earlier hosted profile also identifies synchronous shader-driver status calls as major stalls (residential e3d5707: getProgramInfoLog 12530.161 ms, getShaderInfoLog 3209.953 ms sampled self time). No suppression of shader errors or change to the authoritative simulation, asset placements or saved schema.

Runtime changes: bound drawing buffers to 1280x720 pixels in Low, 1920x1080 in Auto and 2560x1440 in High, also bounded by the GL viewport/renderbuffer dimensions and a 4096 dimension ceiling. Allocate size and ratio in one operation; context attempts start with 1x1 canvases rather than cloning large buffers. Auto, large Low viewports and explicit recovery use non-multisampled WebGL2 profiles. Ordinary small Low canonical captures retain their prior renderer profile and ratio. Repeated severe stalls cause faster adaptive resolution/detail backoff. Explicit High retains its selected quality, subject to the safety ceiling.

Context loss still preserves and pauses the game in 2D. New "Save and retry 3D graphics" action performs a successful normal save and reloads that save into a rebuilt renderer-dependent world on a fresh low-memory context; failed save leaves the active session intact. A denied fresh context retains the compatibility option. The menu can also retry 3D before beginning or continuing a game. Explicit renderer=2d selection is respected. The existing recovery harness now additionally tests actual post-loss 3D restart, render submissions, no multisampling, saved position, inventory and open-door state after the original fallback assertions. Hosted execution is pending.

Six focused Node tests passed against byte-verified original runtime files plus the candidate changes (Node 22.16.0). Reproduce with node --test tests/framebuffer-recovery.test.mjs. Deterministic policy replay (not measured GPU memory or FPS): 3840x2160 CSS viewport at DPR 2, Auto 18,662,400 -> 2,073,600 pixels (-88.89%); 1920x1080 DPR 2 Auto 4,665,600 -> 2,073,600 (-55.56%); 960x540 DPR 1 Low unchanged at 219,024 pixels. Synthetic 180 ms frame intervals: first resolution/detail downshift at 720/1080 ms before versus 360/360 ms after; reaches 0.65 ratio at 2160 versus 1080 ms. The local Chromium 144 environment returned null for WebGL2 even with SwiftShader launch arguments; real hosted recovery and browser regression tests remain required. These fixes reduce a proven allocation hazard and remove the permanent-fallback dead end, but do not establish that the user's GPU reset was caused by framebuffer allocation or that all shader/streaming stalls are resolved. Physical GPU profiling and long-session acceptance remain open. No deployment performed.

## Desktop clarity regression hotfix (2026-12-11)

User reported pronounced pixelation in the preview of 8286bbd0 and supplied a 1917x856 screenshot. The earlier graphics allocation/recovery change passed all nine hosted jobs in run 48752625475, including 437/437 Node tests and actual post-loss 3D restart in 2139 ms with preserved position, inventory and door state. However, its Auto policy permits an aggressive 0.65 resolution ratio and disables multisampling for all normal Auto startups. The screenshot is consistent with these policies; the actual device DPR, GPU and selected quality are not known. At 1917x856 CSS and DPR 1, the original Auto policy falls to 1246x556 under sustained 180 ms synthetic intervals. The candidate retains 1917x856 (about 2.37x as many rendered pixels) while the detail tier still adapts. On a resize from a cap-limited large viewport back to desktop size, the ratio is clamped to the new valid range rather than retaining a stale undersized buffer.

Restore the normal antialiased-first startup profile for ordinary Auto desktops within the 1920x1080 pixel budget; keep fresh 1x1 context attempts, non-multisampled recovery and large-viewport Auto paths, all prior framebuffer pixel/dimension caps, explicit Low's reduced resolution, all save/recovery behavior and rapid detail backoff. Auto may reduce supersampling, but does not reduce below one drawing-buffer pixel per CSS pixel where DPR and existing safety limits permit. Explicit Low remains intentionally reduced resolution and is now labelled accordingly. Recovery still begins in Low; users may select Adaptive after recovery. No asset, collision, simulation, scene or public allowlist changes.

Fourteen focused Node tests passed locally (Node 22.16.0), including three new tests for sustained desktop stalls, large/small viewport transitions, capped GPU dimensions and AA profile selection; previous adaptive assertions now require the sharper floor and retain detail/backoff/hysteresis checks. Source and candidate Git blob hashes verified. The existing hosted graphics startup harness additionally requires real WebGL drawing-buffer dimensions of 1917x856 and 960x540 after resize and uses the existing transaction-scoped save feedback helper. This new browser assertion has not yet run. Prior CI timings are not a physical GPU benchmark; higher pixel count and restored antialiasing can increase render cost, so smoothness and device-specific quality/context stability still need measurement. No new deployment authorized/performed in this hotfix.

## PZ-UI-001 — Official cinematic title (2026-12-11)

Reference parent: `375ca5b8a04da51b427523b32667c5cafb64e834`. The owner supplied the locked official title artwork and requested source preservation and publication within the game. The exact 2048x1152 PNG is retained under authoring; its 192806-byte WebP derivative is explicitly allowlisted and checked against its SHA-256, dimensions, MIME and authorization record. The source is 2802995 bytes and is excluded from the public artifact. The new title layer uses the existing menu/entry lifecycle, no new WebGL context or dependencies, safe skip, reduced-motion handling, bounded transition cleanup, image-failure fallback and game-entry recovery. No simulation, graphics-quality, save-format or native asset changes. See [TITLE_SCREEN.md](TITLE_SCREEN.md) for provenance and reproduction instructions.

Ten focused Node tests passed (zero failures/skips). Local Chromium 144.0.7559.96 isolated fixtures captured all eight requested viewport sizes plus the original size, with no crop or scrolling. The original-size screenshot PSNR was 48.643 dB; wordmark RMSE 0.988. Four browser fixture cases passed, including safe skip, reduced motion, failed artwork and game-entry failure. Five isolated timing samples measured old/new medians 81.303/124.667 ms; these are fixture timings, not full game startup. A real hosted title regression harness extends the existing presentation gate and retains the previous assertions. All eighteen candidate files were transferred with exact Git blob verification; the title source is not substituted or re-encoded. Patch application checked against exact source blobs. Full source CI and served-artifact browser checks for this commit are required. Previous sharpness revision run 48755827093 passed 440/440 Node tests and deterministic 402-file build (29823271 bytes); at publication its job status was: build=success, provenance / provenance=success, browser (presentation)=success, browser (gameplay)=success, browser (startup)=success, browser (recovery)=success, browser (performance)=success, browser (persistence)=success, browser (districts)=in_progress. No deployment performed. Hardware performance, complete release certification and other open gates remain outstanding.

## PZ-UI-002 official cinematic menu (2026-12-11)

Reference parent `044134cbf1fccd9b290d4d0e407ea7ba5584f276`. Implemented source-derived static environment and transparent official fractured-Z/HILLVIEW brand, real menu buttons and selection/focus states, responsive containment and artwork fallback, preserving the existing title, session/save/settings/graphics-recovery architecture. Continue status is a disposable read-only probe (no active save observation changes); absent saves are visually unavailable but the action can deliberately recheck. Original source bytes stored as two exact parts because the connector rejected the single large blob; restored PNG and both WebP derivatives match the local original/derived checksums byte-for-byte. See [MAIN_MENU.md](MAIN_MENU.md) and the authoring provenance for exact hashes and restore procedure.

18/18 focused Node title/menu cases passed (8 new); real local Chromium 144 captures at ten sizes passed isolated DOM/geometry, focus/selection and missing-art fallback checks. Candidate public replay of the verified hosted parent has 407 files, 30,524,922 bytes, below unchanged 31,292,043-byte budget. Full source build, real application, CSP and pinned-browser matrix require hosted validation. Local component-only startup median 103.5 -> 226.2 ms includes in-memory data URLs and image decoding, not an end-to-end browser-network or FPS result. New Game retains the existing native save-protection confirmation. No deployment or production certification.

Parent hosted title presentation job 149894428488 failed at screenshot font readiness while game module was deliberately held, not an established runtime startup failure. New harness waits for completed fade and uses Chromium native CDP screenshot; actual hosted verification remains required. No assertion was dropped. The prior hosted build, provenance, startup, recovery, persistence, gameplay and performance jobs passed; final matrix was not certified before this update.

## PZ-UI-003 cinematic New Game confirmation (2026-12-11)

Reference parent `151c6e62b303305741012a7d3605b4f43cd58932`. Replaces the native New Game confirm popup at both main-menu and death-panel entry points with a full-screen native HTML dialog, shared approved background and exact existing brand. A separate Return to main menu discard confirmation remains unchanged. The original 3340423-byte 2048x1152 PNG is stored as two exact parts and the authoring manifest records its SHA-256, dimensions, shared asset paths and owner publication authorization. No new runtime image, font, dependency, renderer or animation loop. No source-only reference enters public output.

Existing save inspection, single-flight host guard, startGame(null), explicit-save replacement, backup recovery and autosave restrictions remain authoritative. After consent, read-only assertUnchanged compares the inspected raw snapshot without adopting a newer observation; a concurrent tab change fails closed. A subsequent write still checks the same observation. Cancel, Escape, page hide, visibility loss and external close settle the pending decision without starting a session. Native modal isolation and scoped keyboard handling prevent the underlying death/menu actions and panel Tab handler from stealing focus. Origin focus is restored by the host after the busy guard releases.

25/25 locally executed focused Node tests (seven new confirmation/source cases, existing title/menu suites retained). Ten responsive real Chromium 144.0.7559.96 isolated captures and six modal fixture cases passed. Actual 1920x1080 visual review led to condensed heading refinement; shared background deliberately differs in the left-side house, and Cancel focus and accurate save copy differ from the static reference. Local browser policy blocks test-origin navigation, so no actual local IndexedDB lifecycle or full game test is claimed. Added two further save-store regression cases to its existing test fixture (hosted execution pending). Updated existing presentation, persistence and gameplay harnesses to use the real dialog, preserve and compare raw save records, verify death-screen cancellation and explicit replacement, and keep all original assertions. All locally transferred code and original reference parts match the exact candidate Git blob hashes. Full source build and hosted matrix required; no deployment. See [NEW_GAME_CONFIRMATION.md](NEW_GAME_CONFIRMATION.md).
