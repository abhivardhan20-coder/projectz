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

## PZ-UI-004 initial loading (2026-12-11)

Generation-scoped loading presentation reuses the original session, status and progress. Exact user source preserved in two parts; 193394-byte verified WebP and shared wordmark, no new context or dependencies. Existing save revision check retains accepted confirmation until loading opens; actual initial render precedes HUD/input. No fabricated progress or artificial delay. See [INITIAL_LOADING.md](INITIAL_LOADING.md) for exact source checksums, implementation and limitations. Focused Node 34/34 (9 new), 10 responsive Chromium captures and 5 isolated interaction fixtures passed. Parent hosted artifact verified 408/408; public overlay replay 410 files, 30739355 bytes within unchanged 31292043 ceiling. Full local game navigation blocked by browser administrator policy. Component-only timing medians 363.132/373.474 ms before/deferred; not gameplay performance. Actual startup/failure/IndexedDB browser checks added to existing presentation gate; full new hosted evaluation pending. Parent run 48765604160 passed 467/467 Node tests and startup, recovery, gameplay, persistence, presentation. No deployment.

## PZ-UI-005 native asset loading presentation (2026-12-11)

Parent `6d1f5f5af67419cf82c778a0bbd4ab2e9cb44582`. Extend the existing generation-scoped loading presenter at the real registry fetch/validation and resource preparation stage; share original status/progress, exact official wordmark and existing host lifecycle. Stage-specific heading/status/progress DOM order and optional reduced-motion-safe CSS fade; request the supermarket image only on native-stage activation, retain the prior plate if missing, no artificial wait or global percentage. Return to existing world/restoration stage until PZ-UI-006 is approved. No new native library, D01 geometry, asset dependency, save behavior or renderer. See [NATIVE_ASSET_LOADING.md](NATIVE_ASSET_LOADING.md) for reproduction, exact original source parts and public WebP hashes, local metrics and limitations.

40/40 focused Node cases (six new), ten real isolated Chromium 144 responsive captures, six interaction cases; public replay 411 files, 30,976,701 bytes, below unchanged 31,292,043 ceiling. Exact 3,155,529-byte source restored from two verified blobs; runtime plate 233,438 bytes, 48.829 dB against reconstructed plate. All tested blobs match local Git hashes. Additional component decode overhead is disclosed in the document; full served-game navigation was blocked by browser administrator policy. No full source or physical GPU acceptance claimed.

Parent run 48768676398 passed 476/476 Node tests, deterministic public build, provenance, startup, recovery, persistence and gameplay. The actual presentation UI harness passed; its subsequent canonical presentation comparator failed job 149928601437 at residential draw regression 731 > 588. Retain this prior unresolved rendering blocker, all old thresholds and reference signatures; investigate separately with comparable profiling, not a cosmetic/UI threshold change. The new hosted gate retains both real loading captures and extends invalid registry and artwork failure/retry checks. Complete hosted evaluation for this commit required. No production release or deployment authorized/performed.

## PZ-UI-008 compact live field HUD (2026-12-11)

Independent HUD slice of the ten-reference cinematic UI task, based on `2adb4252ae7a74cb230b1aaf00c181bb498fb8d1`. Local code starts from the exact hosted artifact and modified base blobs match the repository. Render all six existing player vitals as three-digit tabular numbers with unchanged danger thresholds (bleeding > 0, fatigue >= 75, depleted remaining vitals <= 25). Resolve actual site and district labels from canonical layout bounds at the 3-metre scale; preserve real world time and Hillview fallback for unclassified roads. Stable location nodes and unchanged-value guards avoid redundant HUD and interaction prompt writes. Initialize the HUD from the validated active session before first reveal. Real pause button retains its accessible name and Escape handling; four-segment reticle is hidden in compatibility mode, where the existing 2D player marker remains. Preserve all prior interaction labels, warnings, inventory, save, renderer and simulation behavior; no new image, renderer, framework or loop.

The supplied 3,870,454-byte PZ-UI-008 PNG is archived in three lossless parts under authoring/ui/gameplay-hud, with SHA-256 `f0fc195710b752381d7d789816050f8dbe55718e266f28547e4cd0be20bc60ee`. Runtime remains live canvas only. Four focused Node tests pass, including exact reference reassembly, all canonical parcels, unchanged location writes and alert direction. Isolated Chromium 144.0.7559.96 fixture passed ten viewport geometries (360x640 through 3840x2160), four interaction/status checks, and a replay of 1000 unchanged vital/location updates produced zero DOM mutations (3.2 ms in that isolated run). Fixture screenshots use a previously hosted canonical gameplay capture under the actual HUD, not a fresh live-world rendering. Local HTTP navigation was denied by browser administrator policy; real gameplay and pinned-browser checks require hosted CI. Existing presentation harness gains six-vital, time, pause and compatibility assertions. Public artifact replay estimate: 411 files, 30,980,860 bytes (4,159 extra bytes; unchanged 31,292,043 ceiling). This is not a fresh full production build.

Parent run [48771484509](https://github.com/abhivardhan20-coder/projectz/actions/runs/48771484509) passed build, provenance, startup, performance, recovery, gameplay and persistence but failed presentation (A draw calls 734 > 588) and district tour (browser/page closed during residential-kitchen evaluation). Root causes remain unverified. No render budgets or visual signatures changed. The other nine supplied interfaces are not yet integrated by this commit; offline work requires reconciliation of loading/save flows and browser assertions before publication. No deployment.

## Cinematic interface integration (2026-12-11)

Reconciled on main parent `86fb12bf7222ff08981598dcaa517cc67f3a30d6`, preserving the independently implemented HUD and its tests. All ten originals have exact-byte archives; nine remaining reference interfaces share the existing lifecycle. Two approved runtime WebP files total 266632 bytes. Local focused Node 25/25 and isolated Chromium 100 layout checks / 30 captures / four interaction checks pass; actual game navigation remains blocked locally by browser policy. Public artifact replay 414 files / 31284017 bytes, unchanged budget 31292043. Hosted browser harnesses extended for real recovery confirmation/cancel, death/Continue and current settings/HUD; hosted validation pending. No full-checkout build, physical GPU certification or deployment claimed. Parent run 48771484509 remains red for residential draw work (734 > 588) and incomplete district-tour browser job. No acceptance thresholds relaxed. See CINEMATIC_UI_INTEGRATION.md.

## Strict 3D recovery (2026-12-11)

User reports the deployed alpha automatically switches to 2D. On 0a68967f the native selector created Canvas 2D after exhausting WebGL2 profiles, and the live context-loss listener explicitly disposed the native renderer, switched canvas and disposed lighting/atmosphere. These transitions are removed for normal gameplay. The revised selector preserves the same five normal / three low-memory WebGL2 attempts, one-pixel fresh canvases and framebuffer safety limits, but fails with an actionable error instead of allocating a compatibility renderer. The existing explicitly requested renderer=2d URL mode remains available for intentional compatibility/testing only; there is no automatic path to it.

During live loss, preventDefault permits native WebGL restoration, the current canvas/renderer/scene/session remain owned, simulation and render submissions stop, input/pointer lock are cleared, and a modal recovery notice blocks gameplay resume. On restoration the renderer's internal listener restores resources before the host verifies a real 3D frame. No automatic save or reload, and no automatic quality downgrade. Existing panel state is retained; the player may resume once 3D is verified. If the context cannot restore, the explicit save-and-retry action must complete a normal save before restarting on a fresh low-memory WebGL2 context; failed save retains the session, failed replacement leaves the successful save available at the menu. Startup loss/denial cannot hand off a 2D game. Retired canvas events are ignored. Manual recovery preserves the selected quality subject to existing safety caps.

Local Node 22.16.0: 20/20 focused tests (15 existing graphics/clarity cases, with automatic fallback assertions replaced by fail-closed assertions while retaining explicit 2D draw tests, plus five new selection/event tests). Exact original and candidate Git blob hashes verified. Replay of denied profiles: original normal 5 WebGL attempts + 1 compatibility allocation, original low-memory 3 + 1; candidate 5 + 0 and 3 + 0, respectively. This is a deterministic allocation-count test with doubles, not a hardware benchmark. Host module syntax checked. Public artifact size estimate remains within the existing limit (roughly 3.3 KB additional runtime code, less than 4.8 KB headroom); fresh build audit required. Browser harnesses now require no automatic 2D during denial, successful retry, frozen player/render state, same-canvas real WebGL restoration in menu/inventory/gameplay, subsequent movement, save/inventory/door conservation and explicit fresh-context retry. The explicitly selected 2D scenario retains movement/save/reload coverage. Actual forced loss/restoration on pinned Chromium and physical GPU remains unverified until hosted/device testing.

Reference hosted run 48796097172 passed 494/494 Node tests and deterministic 414-file build (31284017 bytes) with provenance, startup, recovery, gameplay and persistence; presentation failed and remaining district/performance gates were still pending at this audit. Existing rendering-work regression remains open; no budget/quality or asset-placement changes. Root cause of the user's original GPU loss remains unknown; preventing automatic 2D does not guarantee WebGL availability or smoothness on every device. No deployment performed.


## Strict native Full HD — phase 1

The new rendering contract removes the explicit and automatic 2D gameplay pathways and requires a verified 1920 x 1080 default WebGL2 drawing buffer before activation and during recovery. All three existing quality presets retain Full HD; other viewport shapes letterbox. Legacy renderer=2d is ignored. Local focused graphics tests: 21/21. Full browser and physical GPU validation, matched-resolution profiling, Medium/Ultra and higher-resolution choices remain pending. No deployment or relaxed render-work ceiling. See docs/STRICT_3D_RENDERING_CONTRACT.md, docs/NATIVE_1080P_RENDERING_POLICY.md and docs/PERFORMANCE_OPTIMIZATION_REPORT.md for the contract, baseline evidence and outstanding blockers.

### Measured traffic texture optimization

Phase 1 Actions 48813750948 passed 502/502 Node tests, provenance and repeated deterministic 413-file public audits (31,281,710 bytes). The following narrowly scoped traffic pixel-write change passes its local golden-byte and cache regression. Median CPU generation time 995.284 to 759.813 ms across 32 textures, identical 8,388,608 RGBA bytes, six measured trials per version. See performance report for methodology. No gameplay FPS or physical-GPU certification; browser gates pending. No deployment.

### Phase 2 correction: source fidelity and native recovery

Run 48814702326 failed source provenance and selected-source catalogue because the traffic experiment changed a pinned factory. Restored exact original Git blob e50d6050064bc1b240b9c90f42f7152ecbd6f456 and retained the golden RGBA/cache test. No provenance gate relaxed; the experimental timing is not active. Phase 1 browser run 48813750948 found stale explicit-2D assertions in two gameplay harnesses, plus an inventory context-loss event-order race; corrected normal loss detection and retained errors for invalid live buffers. Release-browser passed actual Full HD new/continue, native asset retry, movement, door and saved-state checks. Local 23/23 focused tests passed. Gameplay/stream harnesses now require WebGL2 and Full HD, keep functional assertions, and use bounded software-renderer waits. Complete hosted retest, physical GPU, Medium/Ultra, matched-resolution optimization and prior render-work blockers remain open. No deployment.

## Phase 01 baseline (2026-12-11)

P01-001 documents inspected main 39511432ff630f783436d19b02f0c662f37f6954 in the [repository baseline](../design/PROJECT_BASELINE.md), [system status matrix](../design/SYSTEM_STATUS_MATRIX.md) and [gap analysis](../design/PREPRODUCTION_GAP_ANALYSIS.md). Local 504/504 Node, 16/16 source checks, asset/world audits, exact public package budget and scoped software Chromium smoke passed. This is not a hardware or release sign-off. No package/scene gate or deployment policy changed.

## Phase 01 documentation acceptance (2026-12-11)

[Design index](../design/PHASE_01_DELIVERABLES_INDEX.md) and [acceptance report](../design/PHASE_01_ACCEPTANCE_REPORT.md) are ready for owner review. This documentation series does not alter executable runtime, source assets, workloads, CI or release policy. Owner review, physical hardware/browser/soak, exact map parity, asset acceptance and uninterrupted native slice with durable state remain distinct gates. Nothing was deployed; Phase 02 is not started.

## P02-001 core engine audit (2026-12-11)

[Baseline](../engine/CORE_ENGINE_BASELINE.md) and [issue register](../engine/PHASE_02_ENGINE_ISSUES.md) record two independently bounded architectural fixes: closed worlds reject queued loads before allocating, and infected/estuary damage shares a pure leaf rather than importing survival back through its validator cycle. 507 local Node tests passed and software Chromium New/Continue, motion, A01 door and saves ran at verified 1920×1080. Public package remains under the existing ceiling; physical device, later engine acceptance and Phase 01 decisions remain open. No deployment.

P02-002: the [native renderer regression](RENDERER_REGRESSION_REPORT.md) confirms strict aspect checking, idempotent recovery-listener retirement, and actual software Chromium native WebGL loss/recovery with save continuity. 33 focused Node cases pass. No alternate renderer or changed workload/visual budget; no deployment.

P02-003: [fixed timestep](../engine/FIXED_TIMESTEP_SIMULATION.md) now has one monotonic owner and explicit bounded-loss policy. Controlled 30/144 Hz replay gives identical 60 ticks and authoritative state; 23 focused tests pass. Paused/saving/recovery wall time is not imported into gameplay.

P02-004: [input](../engine/INPUT_SYSTEM.md) and [camera](../engine/PLAYER_CAMERA_CONTRACT.md) keep physical press/release ownership across bindings, clear on pointer-lock loss and block text-entry leakage. 20 focused Node tests and actual 1080p A01 movement/save smoke passed. Existing approach rules and camera settings unchanged.

## Phase 02 review (2026-12-11)

See [Phase 02 acceptance](PHASE_02_ACCEPTANCE_REPORT.md), [evidence](PHASE_02_TEST_EVIDENCE.md), and [measured optimization](../performance/PHASE_02_PERFORMANCE_SUMMARY.md). Native software graphics and state fixtures passed in the scope identified. Full hosted district coverage/physical hardware/soak, Phase 01 approval and scope decisions remain open. No production release; no gate weakening.

## Phase 03 world foundation review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_03_ACCEPTANCE_REPORT.md), [test evidence](PHASE_03_TEST_EVIDENCE.md), [performance](../performance/PHASE_03_PERFORMANCE_SUMMARY.md). No source geography changed. Map registration decisions, actual matched roof-off/top-down imagery, continuous traversal, physical GPU verification and earlier unresolved release gates remain open. No deployment or Phase 04 implementation.

## Phase 04 asset review (2026-12-11)

**BLOCKED** for asset-library signoff. [Acceptance](PHASE_04_ACCEPTANCE_REPORT.md), [evidence](PHASE_04_TEST_EVIDENCE.md), [63-category matrix](MASTER_ASSET_ACCEPTANCE_MATRIX.md). Exact public payload is unchanged from the map-correction commit. Full per-asset evidence, rights gaps, matched game performance and exact-map placement remain open. No production deploy or unapproved construction.

## P07-001 survival baseline (2026-12-11)

[Scope and ownership](../survival/SURVIVAL_SYSTEM_BASELINE.md): fixed false exertion on stationary sprint input and verified scoped survival tests. This does not change prior map/asset/player acceptance or approve a Vercel deployment.

## Phase 07 survival review (2026-12-11)

**BLOCKED.** [Acceptance and outstanding gates](PHASE_07_ACCEPTANCE_REPORT.md); [evidence](PHASE_07_TEST_EVIDENCE.md). No approved uninterrupted day, full production mechanic scope, earlier phase approval or physical GPU certification. No production deployment or Phase 08 implementation.

## Phase 08 living-world review (2026-12-11)

**BLOCKED.** [Review](PHASE_08_ACCEPTANCE_REPORT.md) and [native evidence](PHASE_08_TEST_EVIDENCE.md). Global autonomous growth/behavior, approved shelter/sensory scope, prior map/player/survival gates and physical hardware are not certified. No production deployment or Phase 09 implementation.

## Phase 09 threat review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_09_ACCEPTANCE_REPORT.md) and [test evidence](PHASE_09_TEST_EVIDENCE.md). Existing roster and map preserved; local AI, combat, persistence and native road check verified. No final production art/balance, full encounter milestone or physical GPU certification. No production deployment.

## P10-001 progression intake (2026-12-11)

[Baseline and scope](../progression/PROGRESSION_SYSTEM_BASELINE.md). Long-term production acceptance is not implied by existing authored crop, shelter, cold-storage and utility art. Canonical inventories, resources and older saves are preserved.

## Phase 10 progression review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_10_ACCEPTANCE_REPORT.md) · [Evidence](PHASE_10_TEST_EVIDENCE.md). Scoped progression boundaries and existing systems verified; no approved long-term player construction/farming/utility/skill loop or seven-day ordinary proof. No production activation.

## Phase 11 presentation review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_11_ACCEPTANCE_REPORT.md) and [evidence](PHASE_11_TEST_EVIDENCE.md). Core native interfaces and loading frame verified in scope. Cleared production audio, full visual/accessibility review and physical GPU evidence remain open. No production release.

## Phase 12 persistence review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_12_ACCEPTANCE_REPORT.md) · [evidence](PHASE_12_TEST_EVIDENCE.md). No actual user saves modified; approved progression, full multi-district and physical-certification gates remain.

## Phase 13 optimization review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_13_ACCEPTANCE_REPORT.md) · [evidence](PHASE_13_TEST_EVIDENCE.md). Native 1080p retained; reference physical hardware, full district workloads, render budgets and owner review remain open.

## Phase 14 production QA review (2026-12-11)

**BLOCKED.** [Acceptance](PHASE_14_ACCEPTANCE_REPORT.md) · [twenty-gate matrix](FINAL_RELEASE_ACCEPTANCE_MATRIX.md). Exact audited package and pinned raster are verified; incomplete gameplay, audio, supported hardware and owner authorization prevent production promotion.

## Phase 15 controlled-release review (2026-12-11)

**NO-GO.** [Final decision](../release/FINAL_PRODUCTION_ACCEPTANCE_REPORT.md) · [evidence index](../release/FINAL_RELEASE_EVIDENCE_INDEX.md). Existing production was identified without change. Mandatory release gates and explicit authorization are still outstanding.

## Hybrid engine evaluation (2026-12-12)

**NO-GO for production.** The [Rust and WebAssembly evaluation](../rust-integration/FINAL_ACCEPTANCE_REPORT.md) adds reproducibility and browser parity gates. Public gameplay retains the JavaScript backend. The existing Phase 14 and Phase 15 blockers, hardware evidence and review requirements remain open. Preview verification cannot approve production.

## 2026-12-12 · Cinematic presentation r2

**Production remains blocked.** The [implementation report](../ui/CINEMATIC_R2.md) records the actual 4K Hillview captures, original reference archive, WebP derivatives, browser evidence and timing comparison. The six screens use the existing real host and one WebGL2 rendering lifecycle. All 700 Node tests, asset and provenance checks, world verification, WASM verification, dependency audit and repeated public build audit passed locally. The artifact contains 435 files and 30,998,788 bytes, with 293,255 bytes remaining under the existing limit.

The public UI browser flow and eight test-only holds passed. The preceding [main evaluation](https://github.com/abhivardhan20-coder/projectz/actions/runs/48928041265) had failures in the built, market, environment, performance and presentation browser groups. In particular the hosted visual signature still requires 624 × 351 while current gameplay captures are 1920 × 1080. No signature, camera, renderer minimum, timeout, performance threshold or gameplay gate was relaxed to make the UI pass. The [current main evaluation](https://github.com/abhivardhan20-coder/projectz/actions/workflows/graphics-startup.yml?query=branch%3Amain) must be assessed separately. Existing manual acceptance, target device, endurance and rights requirements remain in force. Git deployments remain disabled.

The paired local SwiftShader sample showed faster menu availability and more loading repaint opportunities, but New Game took 9,353 ms versus 6,609 ms and Continue took 12,586 ms versus 9,839 ms. These single samples are a regression signal requiring target-device investigation. No startup or frame-rate certification is granted.

### Cinematic continuation — hosted evidence and unresolved regression (2026-12-12)

[Main release evaluation 48933762557](https://github.com/abhivardhan20-coder/projectz/actions/runs/48933762557) for `cbb0e717`: build, Rust, provenance, startup, persistence, utility, recovery, gameplay and performance passed. The public presentation UI, eight held loading operations, and nine-camera presentation tour passed; the subsequent comparison aborted on the historical 624 × 351 signature dimensions. District-built and district-market failed on real 90-second compositor screenshot deadlines; district-environment failed its existing 15-second infected-road damage assertion. These are not approved exceptions.

The preserved nine full-HD captures were independently compared against the historical 16 × 9 RGB signature with the existing limits (mean ≤ 3, p90 ≤ 8). A/B/C/D/E/I were inside both limits; F (11.854 / 23.667), G (3.035 / 6.333), and H (7.595 / 22.000) exceeded at least one limit. This is evidence of actual color differences, not proof of a specific cause. Do not rebaseline, change cameras, lower resolution, or relax bounds before investigating.

The continuation commits retire an outgoing title on real menu actions, preserving the new focus owner, and explicitly require the 1920 × 1080 capture before comparing the same normalized grid to the archived signature. The old signature, thresholds, camera checks, render-work ceilings, and other gates are unchanged. This removes the incompatible dimension assertion, not the actual visual regression. Unit/browser regression tests were added; their hosted results must be checked on the new main head. No deployment or target-device performance certification follows from this fix.

### Repeated WebGL2 interruptions — recovery correction (2026-12-12)

The host previously treated invalid live framebuffers and rendering exceptions as context loss, then waited exclusively for a browser restoration event that may never occur. Real loss also had no automatic bounded replacement. This correction separates those incidents, repairs live buffers, and permits a single non-multisampled fresh-context rebind after a 15-second native restoration window (60-second replacement cooldown). It keeps the same live scene/state and never writes or discards saves during automatic recovery. It retains the strict Full HD/3D contract, explicit save/retry and actual scene-frame validation. The original player's physical GPU reset cause is unverified. Added policy, sampling, budget and real-browser regression cases; current-commit hosted results must be evaluated before release. Existing visual and performance blockers remain open.

### Road clarity and GPU submission pressure (2026-12-12)

The screenshot shows distant road breakup and an exhausted recovery dialog. Source inspection found independent terrain-conformed paint/road triangulation, alpha-cutout lane paint and an unconditional visible-frame submission path. Commit 23a6076 projects paint onto the actual asphalt/gutter triangle planes (unchanged collision/height index, original donor and map) and retains mipmapped RGB wear without alpha-cutout breakup. Added exact grade-break and canonical coverage checks; full visual validation is pending.

The renderer now uses a two-fence, nonblocking WebGL2 presentation queue, measures submitted-frame cadence, and adapts Auto detail to sustained backpressure. Hidden tabs and paused rendering retain their existing policies. A fence API failure on a still-live context uses bounded pacing instead of fabricating loss. Apply presentation-only site/road/terrain visibility before initial/recovered GPU upload; reset shadow ownership on real context restoration. Expose queue counts, actual browser status/error/failed profiles, and distinguish cooldown from exhausted attempts. No save or simulation update is performed by this preparation, no 2D path or resolution reduction is introduced. Focused queue/recovery/1080p tests added. These are verified source-level defects and preventative measures, not a diagnosis of the user's physical GPU. Native GPU reproduction and hosted regression results remain required; previous release blockers are unchanged.

### Windows ANGLE shader compiler compatibility (2026-12-12)

A local physical-GPU diagnostic report shows repeated HLSL X8000 (uninitialized temporary component), X3512 (sampler-array literal-index requirement), a dynamic pixel executable compilation failure, GL_INVALID_OPERATION, context loss, and GPU-process exit. This is direct evidence of a D3D11 compilation/reset failure, not proof of VRAM exhaustion. The exact failing draw/material is not yet isolated. Prior software-WebGL recovery tests passed and cannot certify the Windows compiler path.

Harden the live terrain shader adapter (not the archived donor or its atlas bytes): replace its indexed twelve-weight temporary array with fixed scalar reads in identical strict tie order, fully initialize sample values, and avoid out-parameter shader sampling. Preserve native material channels, geometry and detail policy. For explicitly detected Direct3D11/ANGLE, temporarily retain native direct sunlight and existing contact shading but do not enable the optional PCF directional shadow variant, including High. Other backends retain the existing policy. This conservative, backend-specific compatibility limitation must be removed only after hardware validation. No resolution or simulation change.

Added structural shader and ranking equivalence tests, backend-profile/rebind checks, and a physical Windows D3D11 mode in the existing startup browser gate (PowerShell: `$env:PZ_REQUIRE_D3D11='1'; node tools/qa/graphics-startup.cjs` after `npm ci`, Playwright browser installation and `npm run build:public`). The hardware mode refuses software/WARP adapters and observes an uninterrupted native 1080p gameplay window. Linux SwiftShader CI remains a separate test; do not claim the local driver problem is fixed until the physical run passes. Only sanitized diagnostic facts are retained here, not the user's full device report.

### Apartment exterior overlap correction (2026-12-12)

The actual host-generated apartment descriptors were evaluated against the donor Model, without the renderer. Positive-area, identical outward-plane overlaps were found at window/door frame corners, window reveals and ground-floor surround/plinth joins; connected railing runs emitted identical posts. The host now uses butt-jointed frame/reveal dimensions, an 8 mm outward extension of the affected noncolliding door surrounds, deduplicates exact static exterior boxes at the earliest detail level, and trims animated panel bars after native synchronization. Original source and textures unchanged. Precommit descriptor audit on both floor counts (seed 48291): [{"id":"B01","before":{"dark / dark":28,"windowFrame / windowFrame":280,"revealPaint / revealPaint":140,"concrete / concreteDark":12},"after":{},"duplicatePartsRemoved":28,"physicalUnchanged":true,"validation":[]},{"id":"B02","before":{"dark / dark":36,"windowFrame / windowFrame":376,"revealPaint / revealPaint":188,"concrete / concreteDark":12},"after":{},"duplicatePartsRemoved":36,"physicalUnchanged":true,"validation":[]}]. No claim about unmeasured arbitrary oblique faces or physical-device screenshot results. Tests audit canonical seeded blocks, animated glazing and existing collision/navigation gates.

### Road distance texture fidelity (2026-12-12)

Actual gameplay asphalt maps previously used 256-pixel textures over 6.4 m repeat spans (40 texels/m); donor MaterialLibrary and generic sampling policy capped anisotropy at 8. Host asphalt now uses 512-pixel maps over 3.2 m (160 texels/m), matching color, normal, roughness and AO channels; gutter and repair repeat spans tighten independently. Road materials receive up to 16x hardware-supported anisotropy, including renderer recovery, while other materials retain the existing policy. Independent projected lane geometry remains unchanged; its paint now has fully opaque, subtly weathered RGB source texels so mip generation cannot introduce transparent-chip fringes. No geometry/collision or graph changes, no renderer resolution reduction, no source-donor edit. The larger atlas adds bounded texture generation and memory cost; actual GPU and startup timing still require verification. Tests cover map dimensions, repeat spans, filters, all paint alpha bytes, and recovery anisotropy. Existing visual baseline remains unchanged.

### Grazing-angle road readability (2026-12-12)
The deployed 5296624 preview was confirmed in the player's open tab. Enlarging the reported A01 road capture revealed regular screen-space stair-step gaps in continuous yellow and white markings despite higher-resolution asphalt. A pre-change audit of the actual 156 authored road modules (21 barycentric samples per nondegenerate triangle) found zero terrain penetrations across asphalt, gutter, curb, concrete, joint and paint surfaces. The smallest asphalt clearance was 0.036917 m; sampled gutter clearance 0.032566 m. This evidence rules out sampled terrain penetration, not arbitrary untested intersections. Increasing asphalt texel density alone cannot antialias subpixel polygon silhouettes. 
The runtime now rasterizes the existing paint footprints and six stop bars into a deduplicated, padded coverage atlas, with premultiplied linear color and true coverage-preserving mipmaps. A single static sampler composites this independent layer into the existing asphalt/gutter surface, avoiding thin overlay rasterization, overlapping depth planes and added draw calls. Original metric paint footprints, road layout, surface/collision index, asphalt maps and native 1080p retained. Vertical side UVs use elevation rather than degenerate XZ coordinates. Geometry-only custom-material callers retain the draped paint path for canonical QA. Added exact coverage/raster and full runtime geometry/material tests. This does not certify the physical-device visual outcome until browser capture and player verification. Previous generated-world artifact mismatch and release failures must not be bypassed.

### Post-Codex continuation: traffic state churn and async phase ownership (2026-12-12)

Exact starting head `0e4aeb01e5b123ad3b00ac3bad7159c2bf7123af`, [main evaluation 48944339222](https://github.com/abhivardhan20-coder/projectz/actions/runs/48944339222): all 735 Node tests, deterministic public build, Rust and provenance pass; 10/11 browser groups pass, including road clarity, corrected melee, market, recovery and persistence. Presentation remains red: F mean/p90 11.845/23.667, G 3.250/6.333, H 7.625/22.000, with original limits 3/8. The exact same vista source is present at the historical and current heads; a row-wise comparison places F differences mainly in lower image rows, G at the horizon, H in canopy and foreground. New forest field blending, shrub/vegetation integration and async readiness changes are plausible contributors, not a proven causal attribution. Original baseline and approved assets remain intact. Physical GPU/long-soak and final visual approval remain open.

The original traffic donor (unchanged, byte-exact provenance) includes the pedestrian countdown in every display key, but the artwork reads that value only for clearance. The host's visual patch previously sent seven distinct WALK keys, rebuilding geometry/materials and allocating equivalent canvases for an invisible countdown. Canonicalize only the visually unused value; the real phase clock and all four clearance numerals remain intact. Precommit evaluation of the actual donor and host clock reduced powered phase display keys from 12 to 6, WALK keys from 7 to 1; normalized raw geometry, bounds and collision are unchanged. Also sample the host phase after the awaited kit and record the exact applied patch, so a streaming completion cannot suppress a necessary visual update. Tests cover the delayed-kit race, cancelled mount, complete clock and native descriptor parity. This removes verified redundant work, not a measured elimination of the workshop's original readback stall. Actual browser and hardware timing still require testing.

### Atomic vista ownership
Source inspection found that the vista renderer published its entire collision plan and index before constructing and validating its native instanced batches. A failure during batch construction could leave invisible, impassable tree locations, plus an untracked instanced allocation. Stage source leases, meshes and index privately; publish together only after all batches are valid; retire staged allocations on failure/cancellation. Retain the same templates, positions, scale, colors and collision plan on success. Added fault injection on the second actual native batch and close-during-construction tests. No claim that this caused the historical F/G/H visual deltas. Hosted regression evidence remains pending.

### Supplemental visual causality and actual traffic pixel evidence
F01 utility donor and its native adapter are byte-identical to the historical visual reference source. The original comparison is still mandatory. Added restricted loopback-only, paused-session diagnostic captures of the actual frozen eye camera, independently hiding contact shading, vista, town detail and local vegetation. Each restores the visible scene and requires byte-identical normal recapture. Supplemental images and per-layer historical deltas are labeled DIAGNOSTIC ONLY; they cannot satisfy or replace the original nine canonical captures, their budgets or mean/p90 thresholds. Public-origin smoke verifies the hook is absent. The original thresholds and baseline files are unchanged. Added a real Chromium Canvas byte comparison across all 12 original powered pedestrian display states using the untouched R03 donor, including the four distinct clearance numerals; this is separate from Node descriptor parity. Hosted results are pending.
