# Hillview environmental benchmark

Reproduce with `node tools/qa/environment-browser.cjs dist` (Playwright and
Chromium required; `PZ_CHROMIUM_PATH` selects the browser). Pass the previous
public build directory and `baseline` for a before sample. The harness uses
the distributed game, IndexedDB, the actual camera and the shared renderer,
measuring WebGL draw calls and submitted triangles. The estuary runs use
seeded save positions to isolate comparable camera locations.

Test configuration: headless Chromium at 800 × 450, device scale 1, ANGLE
SwiftShader CPU WebGL on a shared AMD EPYC cloud machine, default in-game
quality. These are smoke/CPU-host measurements, not physical GPU results.
Short windows and shared host load make frame-time comparisons noisy. The
60 FPS target is **not verified**; the roughly ten-second playable-start
target was met in these runs.

See the [compatibility report](../integration/SIMULATION_COMPATIBILITY_REPORT.md)
for features that were not exercised as part of the shipped world.

New Game to playable: **2,317 ms before / 1,590 ms after**.

| Scene | Build | FPS | Frame p50 / p95 / p99 (ms) | Mean draws | Mean submitted triangles |
|---|---|---:|---:|---:|---:|
| A01 dry interior | Before | 1.67 | 566.6 / 800.0 / 800.0 | 1231 | 329,870 |
| A01 dry interior | After | 2.10 | 316.6 / 1000.0 / 1000.0 | 1236 | 330,210 |
| Shallow estuary | Before | 4.72 | 16.7 / 533.3 / 550.0 | 408 | 645,444 |
| Shallow estuary | After | 5.60 | 16.7 / 366.6 / 383.4 | 412 | 647,148 |
| Deep estuary (storm input) | Before | 2.52 | 399.9 / 716.7 / 800.0 | 401 | 644,837 |
| Deep estuary (storm input) | After | 5.37 | 16.7 / 416.7 / 433.4 | 404 | 645,492 |

One deep-water diagnostic snapshot showed 3 active wave grids, 0.60 ms CPU wave work and 2.60 ms CPU surface update. These are individual samples, not GPU time. Renderer resource counts in that view: 13 geometries, 12 textures and 8 shader programs.

Public build size: 26,217,651 bytes before; 26,307,468 bytes after. This includes the whole emitted project, not just files requested before New Game. The five source archives remain outside the build. The vegetation WebGL fixture rendered three terrain cells and registered grass trails and active branch contact; absolute heap growth, shader compile duration, GPU time and hardware/mobile FPS were not measured.

[Swimming in the distributed game](evidence/swimming-gameplay.png) · [Shoreline shader in the coastal verification fixture](evidence/estuary-shader-fixture.png)
