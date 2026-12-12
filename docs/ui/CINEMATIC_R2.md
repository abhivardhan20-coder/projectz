# Hillview cinematic presentation · 12 December 2026

The title, main menu and four loading layouts run in the existing HTML host. The first native draw remains gated on gameplay readiness. Release approval is separate and still blocked. No Vercel deployment was requested for this revision.

## Visual review

| Title | Menu |
| --- | --- |
| ![Title](../qa/presentation/r2/title-1920x1080.webp) | ![Menu](../qa/presentation/r2/menu-1920x1080.webp) |
| **Initializing Hillview** | **Preparing the World** |
| ![Initialization](../qa/presentation/r2/initial-1920.webp) | ![Native resources](../qa/presentation/r2/native-assets-1920.webp) |
| **Entering Hillview** | **Resuming Survival** |
| ![Streaming](../qa/presentation/r2/world-streaming-1920.webp) | ![Restoration](../qa/presentation/r2/continue-1920.webp) |

These are browser screenshots converted to WebP for review. [Compact layouts](../qa/presentation/r2/compact.webp) show the same screens at 360 × 640. The browser fixtures hold actual operations for inspection. These holds are absent from the shipped game. The title can be brief on a warm load.

The title uses the supplied fractured Z and its weathered lettering over a darkened native street. Its two reveals clip the same transparent 1064 × 280 wordmark. The street view, left navigation and brass rail, two lower-left loading layouts and two centered layouts follow the [reference hierarchy](APPROVED_SCREEN_REFERENCE_REGISTER.md). The live scene differs in architecture, road wear and lighting. D01 shows the retail aisle and coolers. The A01 interior uses its actual table and supplies. The aerial shows the residential street with the original crossings. No vehicles, poles, portable props or distant buildings were inserted to fill the frame. The real map boundary is visible in the distance. No artistic sign-off or hardware certification is implied.

## Reproduce the plates

The capture baseline was `bd646020c6f26b33be77717f855f0ae252a9bf50` on main. The canonical map has no randomly selected global seed. Each run uses the named district-tour newGame fixture with the reported position and time. The terrain atlas uses the engine default seed 482917. The real camera rotation in radians, look target, full active site list, furnishing keys, dressing models, renderer statistics, weather, native PNG hashes and byte lengths are in the linked JSON records.

| Plate | Fixture and site | Camera XYZ, metres | Look target | Vertical FOV | Game hour |
| --- | --- | --- | --- | --- | --- |
| [Title](../../authoring/ui/captures/title.json) | Residential street A01 | 58, 8, 100.2 | 107, 7.4, 100.8 | 41° | 19.30 |
| [Menu](../../authoring/ui/captures/main-menu.json) | Residential street A01 | 50, 7.92, 104.4 | 83, 7.45, 102.5 | 44° | 17.60 |
| [Initial](../../authoring/ui/captures/initial.json) | Residential street A01 | 40, 7.48, 98.2 | 91, 8.3, 98 | 42° | 6.45 |
| [Resources](../../authoring/ui/captures/native-assets.json) | Supermarket D01 | 92.4, 7.17, 216.71 | 91.8, 6.9, 205 | 65° | 10.50 |
| [Streaming](../../authoring/ui/captures/world-streaming.json) | Residential street A01–06 | 29, 47, 100.5 | 92, 13, 100.5 | 51° | 16.85 |
| [Continue](../../authoring/ui/captures/continue.json) | Kitchen A01 | 67.78, 7.84, 71.96 | 69, 7.3, 72.06 | 67° | 17.75 |

1. Use Node 22.24.0, the locked dependencies, pinned Playwright and Chromium 141.0.7390.37 with SwiftShader. Supply the matching public build for the source revision. For fresh captures from today's main run `npm run build:public` followed by `GITHUB_SHA=$(git rev-parse HEAD) node tools/qa/hillview-plates.cjs`. To reproduce the original setup set GITHUB_SHA to the full baseline above and PZ_DIST to the preserved baseline dist directory. Optional positional arguments select plate names.
2. A local-only response extends the specified host from Git. The tool starts a valid disposable save through Continue, freezes after the playable handoff, drains the real scheduler and runs 170 dressing ticks without advancing the save. It uses the same WebGL2 context, camera and scene with High quality, clear weather and infected disabled. It reads the native 3840 × 2160 canvas without any DOM overlay. No capture hooks or extra world are shipped. Browser, driver and asynchronous resource timing can affect raster bytes.
3. Inspect `qa-artifacts/plates` before promoting any replacements. The checked-in [native masters](../../authoring/ui/captures) allow re-encoding without a GPU. Copy those PNGs to that temporary directory and run `bash authoring/ui/encode-plates.sh` with ImageMagick 7.1.1-43. The script uses Lanczos downsampling, WebP method 6 and explicit per-plate qualities. It extracts only the lettering from the title reference. Changes to approved bytes require reviewing the corresponding source and derivative manifests. Do not automatically accept regenerated hashes.

## Implementation and validation

* [Title and menu](STARTUP_PRESENTATION_SPECIFICATION.md) use the local OFL font and one brand asset. [Screen mapping](LOADING_SCREEN_REFERENCE_MAP.md) and [progress contract](LOADING_PROGRESS_CONTRACT.md) document the real startup order, unknown work, failure paths and handoff.
* The real [public-browser run](../qa/presentation/r2/public-browser.json) covered startup error recovery, reduced motion, safe skip, menu and confirmation, absent saves, intercepted registry failures, missing artwork, settings persistence, keyboard controls and an actual first WebGL2 draw with the overlay visible and HUD hidden. The two opening screens each passed 11 viewports.
* [The separate stall trace](../qa/presentation/r2/held-operations.json) observed one generation through inspection, renderer setup, registry, resources, distant terrain, saved state, streaming and first-frame submission. All eight holds retained their counts. No menu flash was detected. The fixture validated 87 registry records, 25 terrain tiles, 156 road modules and two successive batches of three cells and one site. These are observations for the test save. They are never constants in the UI.
* Each loading layout passed 1280 × 720, 1366 × 768, 1920 × 1080, 2048 × 1152, 2560 × 1440, 3840 × 2160, 3440 × 1440, 1920 × 1200, 360 × 640 and 800 × 420. The compact viewports change layout only. The first submitted gameplay buffer was 1920 × 1080.
* Run `node tools/qa/presentation-ui-browser.cjs` and `node tools/qa/loading-integrity.cjs` against the public build. The latter adds holds to the unminified local host only. Both run in the presentation release group alongside the original nine-district tour.

## Change map on main

The base was [bd64602](https://github.com/abhivardhan20-coder/projectz/commit/bd646020c6f26b33be77717f855f0ae252a9bf50). The [complete file comparison](https://github.com/abhivardhan20-coder/projectz/compare/bd646020c6f26b33be77717f855f0ae252a9bf50...main) includes the source records, six masters, live layers, tests and documentation.

| Commit | Scope |
| --- | --- |
| [ea9b72b](https://github.com/abhivardhan20-coder/projectz/commit/ea9b72bf481e6b26f31d5e7baf223525643f6c66) | r2 source folders and reference integrity tests |
| [d0a16a7](https://github.com/abhivardhan20-coder/projectz/commit/d0a16a7c65340c1a63fdbd6e9be56f7d565096a8) | Host game and loading controllers, save-store, native-library, chunk-stream, world-stream and native-world |
| [5801a39](https://github.com/abhivardhan20-coder/projectz/commit/5801a391803bd8e0f69d0864053dd8e3fd736d77) | Native capture tooling and masters, title/menu/confirmation controllers, index.html, styles, font, licensing, runtime files, artwork manifests, public policy and integrity checks |
| [155face](https://github.com/abhivardhan20-coder/projectz/commit/155face4889c764c7ba810199cb770468557f90c) | Cooperative native-world, far-ground-tiles and modular-roads construction, panel isolation fixes and tests |
| [2414ceb](https://github.com/abhivardhan20-coder/projectz/commit/2414ceb34aec4b6b84ccb0cdd75e24eeaf2b577a) | Browser holds, release runner, profile harness and review evidence |

## Release checks

Node 22.24.0 passed 700 tests with zero skips. Asset validation passed 29 packages, 53 catalog entries and 87 native IDs. All 28 provenance checks and the canonical world check passed. WASM artifact verification passed and npm audit reported zero vulnerabilities. Two public builds produced the same audited manifest SHA-256 `33d785287ae5b4e2a8b1a605c2c0d6d1fc31b2bbe13e1a021c9c0e00d7a73fbc`.

The [release ledger](../qa/release-readiness.md) retains the existing blockers. The current commit's [Main release evaluation](https://github.com/abhivardhan20-coder/projectz/actions/workflows/graphics-startup.yml?query=branch%3Amain) runs the existing startup, district, persistence, recovery, gameplay, presentation and performance groups. A green local browser fixture cannot establish that all those groups passed. Physical GPU, soak, human visual approval and production acceptance remain separate.

## Package impact

| Item | Before | r2 |
| --- | ---: | ---: |
| Seven UI WebPs, bytes | 1,381,116 | 1,070,422 |
| Local Bebas Neue, bytes | 0 | 13,768 |
| Public artifact, bytes | 31,276,882 | 30,998,788 |
| Unchanged ceiling, bytes | 31,292,043 | 31,292,043 |

The six environmental WebPs are 2048 × 1152. The six master PNGs and six owner-supplied design PNGs stay outside the 435-file public artifact. The reference archive increases repository size. Runtime memory depends on decoded dimensions and caching, not just transferred bytes.

## Browser measurements

One paired run of `node tools/qa/presentation-profile.cjs <dist-directory>` per build. Each uses its own fresh Chromium 141.0.7390.37 context on the same four-vCPU Linux host with SwiftShader. Static subresources have a 600-second local test cache. Both use High, 1920 × 1080, clear weather, infected off, default gameplay backend and the same Continue position (53, ground, 100.5). [Raw samples](../qa/presentation/r2/performance.json) include timestamps, long tasks, heap and graphics counters.

| Metric | bd64602 | r2 |
| --- | ---: | ---: |
| Cold DOMContentLoaded, ms | 529 | 565 |
| Cold menu enabled, ms | 868 | 565 |
| Cold UI image transfer, bytes | 882246 | 494688 |
| Cold menu JS heap, MiB | 9.26 | 9.54 |
| Warm DOMContentLoaded, ms | 195 | 176 |
| Warm menu enabled, ms | 640 | 176 |
| Warm UI image transfer, bytes | 0 | 0 |
| Warm menu JS heap, MiB | 10.42 | 10.45 |
| New Game click to handoff, ms | 6609 | 9353 |
| New Game loading animation-frame callbacks | 9 | 51 |
| New Game longest callback gap, ms | 2625 | 3469 |
| New Game longest observed entry task, ms | 2608 | 3464 |
| New Game early JS heap, MiB | 143.06 | 167.07 |
| New Game early browser frames/s | 0.41 | 0.4 |
| New Game draw calls / triangles | 513 / 252094 | 513 / 252094 |
| New Game geometries / textures / programs | 933 / 178 / 32 | 948 / 178 / 32 |
| Continue click to handoff, ms | 9839 | 12586 |
| Continue loading animation-frame callbacks | 9 | 47 |
| Continue longest callback gap, ms | 5011 | 5041 |
| Continue longest observed entry task, ms | 5009 | 5039 |
| Continue early JS heap, MiB | 123.42 | 148.08 |
| Continue early browser frames/s | 0.68 | 0.58 |
| Continue draw calls / triangles | 128 / 137011 | 129 / 137425 |
| Continue geometries / textures / programs | 426 / 140 / 35 | 427 / 142 / 36 |

Menu readiness is measured when the menu stops being inert. Gameplay handoff is the first DOM observation of a visible HUD and hidden menu and loader. Timings exclude the deliberate QA holds. Loading callbacks are repaint opportunities, not proof of physical display updates. Early frame rate spans five requestAnimationFrame intervals after handoff while the scene is still streaming. GPU counts are renderer counters, not GPU memory bytes. No hardware frame rate or sustained improvement is inferred. Heap samples vary with GC. Long-task measurements use browser entries reported before handoff, excluding prior navigation. The long reload between sessions is recorded in the raw trace and excluded from the click-to-entry calculation.

The menu unlocked sooner and image transfer fell. New Game and Continue took longer in this run. Starting immediately on the inert-state change now overlaps the outgoing title on a fast cached navigation. In a separate diagnostic run that clicked after the title was removed, New Game took 8,294 ms, including about 971 ms for renderer setup. Removing filters alone did not eliminate the delay. This does not establish a single cause. Cooperative preparation increased the number of repaint opportunities, but long tasks remain in graphics initialization, material generation, site construction and first draw. Immediate entry, memory and sustained frame pacing need further measurements on target devices. Keep the release blocked.
