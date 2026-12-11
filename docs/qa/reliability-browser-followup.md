# Reliability browser follow-up — 2026-12-11

Runtime baseline: efad48d2da7b71d4d4c170046f93eb16297b996c.
Disposable Chromium 141, Amazon Linux sandbox. WebGL2 uses SwiftShader;
the resource counters below are renderer allocations, not physical GPU
memory or full browser heap certification. No production writes.

## Native session retirement

The committed reliability-browser harness passed with WebGL2, low quality,
dressing, infected and environment disabled. It also repeated the real
two-tab conflict, malformed recovery and injected quota rollback tests.
Three new-game/menu cycles retired all world/library references.

| Cycle | Geometries before / after | Textures before / after | Programs before / after |
|---|---:|---:|---:|
| 1 | 353 / 10 | 59 / 0 | 15 / 0 |
| 2 | 353 / 10 | 59 / 0 | 15 / 0 |
| 3 | 245 / 10 | 59 / 0 | 15 / 0 |

Retired baseline 10 geometries, 0 textures, 0 programs; no cumulative
counter growth. Render call/triangle counters reflect the most recent draw
and are not live allocations. Zero unexpected errors or failed HTTP responses.

## Repeated district checkpoint and continuous streaming

Two complete runs of district-gameplay.cjs: 18/18 checkpoints passed;
zero unexpected browser errors and failed HTTP responses. Seeded authored
positions, ordinary movement and IndexedDB saves/reloads, Canvas 2D.

A separate continuous central-road round trip, using the actual W/S keys,
from [153.9, terrain height, 48] to z=242 and back, preserved the seeded
authored A03 open entry target and empty dining-table container. Saved and
reloaded at both ends. No teleport during the legs. A03 exited the active
view on departure and reentered on return. Test uses Canvas 2D, dressing,
infected and environment disabled. The tested temporary script is included
as stream-roundtrip-browser.cjs with configurable report/build paths.

| Leg | Distance (m) | Duration (ms), including save | Chunk bands |
|---|---:|---:|---|
| Southbound | 194.350 | 83325 | 1-8 |
| Northbound | 194.783 | 79193 | 8-1 |

389.133 m total, 162518 ms including the two saves (reloads between legs
not included in duration), 290 diagnostic samples. Distinct sites B01,
A03, A06, C01, E01, G01. Peak observed active sites 4, native templates 3,
leases 7. Both saves retained door target 1 and empty stock. No unexpected
errors or failed HTTP requests. Return to menu released library reference.
This is not a single uninterrupted A-I expedition or multi-hour soak.

## Graphics-context loss regression and correction

After session retirement the old handler returned early when state was null,
skipping the main menu recovery message despite installing the compatibility
renderer. Reproduced with real WEBGL_lose_context on efad48d. Remember successful
context fallback independently of an active world, including while retirement
is in progress. The existing comprehensive release-browser menu run also
timed out during a menu-button click under software-renderer load; it is not
claimed as passing. Focused graphics-retirement-browser.cjs reproduced the
missing message, then passed both menu and inventory loss cases on the
corrected candidate: visible fallback notice, Canvas 2D painted player marker,
actual movement and successful save, inventory preserved and door target 1.
Zero unexpected errors/failed HTTP responses. Pixel test scans a small
marker region instead of depending on one antialiased pixel at a fixed offset.

26/26 targeted gameplay, save, streaming and activation tests passed;
public build, asset catalog and canonical world validation passed.
Full 396/396 suite passed on efad48d before this narrow host status fix.

## Reproduction

From repository root with Playwright Chromium and its system dependencies:

    npm run build:public
    PZ_RELIABILITY_RENDERER=webgl2 node tools/qa/reliability-browser.cjs
    node tools/qa/district-gameplay.cjs
    node tools/qa/stream-roundtrip-browser.cjs
    node tools/qa/graphics-retirement-browser.cjs

Optional PZ_CHROMIUM_PATH, PZ_DIST, PZ_STREAM_REPORT, PZ_GRAPHICS_REPORT.
A multi-hour soak and representative physical-GPU leak/performance
certification, exhaustive worker/listener fault injection, full uninterrupted
A-I traversal and user-controlled export/import remain open.
