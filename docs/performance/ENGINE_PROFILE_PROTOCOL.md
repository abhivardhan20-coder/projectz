# Engine performance profile protocol — 2026-12-11

## Baseline and scope

Current public runtime baseline 98b3371f9a7caef83de78814526fa0edff09e89f.
Retain existing world stream, budget, fixed timestep, presentation,
collision grid, atlas and cache changes. Do not edit exact donor extraction
files or their provenance to optimize a host hot path.

The first fresh cold-HTTP-cache residential-street sample was collected
before source edits: Chromium 141.0.7390.37, SwiftShader, two vCPUs / 4 GB,
800 x 560, DPR 1, Low quality, framebuffer ratio 0.65, clear weather.
Existing district-tour seed; only 12 early animation-frame intervals.
Menu hidden at 3973 ms after Continue; two requestAnimationFrame callbacks
at 4835 ms. Intervals p50 100 ms, p95/p99 3316.6 ms. 116 resource requests,
3350432 transfer bytes, 3315632 encoded bytes, 3192921 module bytes.
263 draw calls, 203155 triangles, 295 geometries, 96 textures, 30 programs.
Heap sampled 60213216 -> 60723112 bytes. Zero failed requests and page errors.
No active portable lights, spots, points or portable shadows.

Sampled self time: getProgramInfoLog 6618.0 ms; getShaderInfoLog 1040.7 ms;
municipal clutter texturePixels 352.6 ms; traffic textureCanvas 107.4 ms;
garbage collector 71.4 ms. These are CPU sampling estimates including
blocking driver calls, not independent GPU durations. This is an early
startup sample, not sustained performance or verified input latency.
The first profiling sandbox expired; the logged result was recovered,
but the remaining district results and raw CPU profile were not available.

The municipal clutter source checker needs the absent authoring
clutter-r01/source HTML. The unchanged extracted runtime matches the
pinned b7eef8141f1cb7bf6fda9e9dd45600ee9c11d36c7c109159a4af5312e190294a
SHA-256. Do not label the missing-source check as a pass.

## Reproducible browser sampling

Run the public build and profile the authored district-tour save positions:
    npm run build:public
    node tools/qa/engine-profile.cjs

Playwright Chromium and system libraries required. Default software mode
uses SwiftShader; PZ_SOFTWARE_GL=0 requests the ordinary browser GPU and
records the actual GL renderer, not an assumed hardware device.
PZ_CHROMIUM_PATH supports an explicitly installed Chromium executable.
PZ_PROFILE_SITES is comma-separated, PZ_PROFILE_FRAMES (default 60),
PZ_PROFILE_WARMUP (15), PZ_PROFILE_WIDTH (960), PZ_PROFILE_HEIGHT (540),
PZ_PROFILE_QUALITY (low), PZ_PROFILE_QUERY and PZ_PROFILE_OUTPUT configure
the report. Use the same settings and seed for both builds. The optional
positional build directory allows before/after comparisons without a branch.
The harness samples cold HTTP-cache startup, early and post-warmup intervals,
CDP task/script/compile counters, inclusive/self CPU profile categories,
resource transfer, heap and renderer counters, and tests the actual inventory
keyboard action separately. It records extension availability only; no
GPU elapsed timer result is fabricated. Heap and renderer resource counts
are observations, not exact GPU byte accounting or leak certification.
Separate contexts prevent a previous site's save from altering a case.
Shader caches can still be warm within the browser process; document order.

## Proposed physical reference configurations (not measured)

Mid-range: Ryzen 5 5600 / RTX 3060 12 GB / 16 GB dual-channel RAM, 1920x1080,
DPR 1, auto quality. Integrated: Core i5-1135G7 / Iris Xe / 16 GB
dual-channel RAM, 1920x1080, DPR 1, auto quality. Record exact OS, driver,
Chromium version, power mode and renderer in each report; use one fixed
browser version on both before/after runs. No such physical GPU is attached
to the current sandbox. These are proposed reference profiles, not claims
about the user's hardware.

Targets: mid-range sustained 60 FPS and p95 <= 20 ms; integrated sustained
30 FPS or better; cold playable < 10 s and warm < 3 s, measured with actual
input response and presented first frame; no sustained heap/resource growth
after repeated A-I traversal; no gameplay-blocking recurring spikes; 60-min
soak with save/load and movement coverage. Compare p50/p95/p99 over adequate
steady-state windows, not the 12-frame startup sample. Measure JS parsing,
compile stalls, simulation, chunk activation/retirement, collision,
interaction, GC and GPU timings separately where supported. Preserve
fixed-step survival and movement semantics and all canonical map anchors.
Shader error reporting must remain enabled. Hardware certification is open.

## Measured candidate run: 2026-12-11

Runtime tree c45ba4883250237d4243d5fd1bc44a71dc5d0032 (main 54047d4), Chromium 141.0.7390.37, ANGLE Vulkan SwiftShader Subzero, Intel Xeon 2.90 GHz, 2 vCPU, 4 GiB allocation, 800x560, DPR 1, Low quality (0.65 render ratio), clear weather. Fresh contexts and disabled HTTP cache; eight initial intervals, three warmup callbacks, eight subsequent intervals. This is a diagnostic sample, not steady state. The run was bounded by a six-minute command limit. Completed results below; other scenes remain unmeasured.

| Scene | Init ms | Two rAF ms | Early p50/p95/p99 ms | Later p50/p95/p99 ms | Calls | Triangles | Geometries/textures/programs |
|---|---:|---:|---|---|---:|---:|---|
| starting-residence | 4493 | 6439 | 1316.5/4333.1/4333.1 | 1183.4/7183.1/7183.1 | 328 | 207692 | 579/143/32 |
| supermarket | 17851 | 26581 | 466.6/2799.9/2799.9 | 2049.8/4499.8/4499.8 | 392 | 520756 | 372/275/40 |
| estuary-wildlife | 1866 | 2552 | 83.3/1600.0/1600.0 | 316.7/1449.9/1449.9 | 24 | 65348 | 25/26/13 |
| apartment-b01-floor-1 | 6540 | 7876 | 49.9/24282.4/24282.4 | 49.9/3799.8/3799.8 | 818 | 675028 | 464/153/34 |
| clinic | 4601 | 5389 | 133.4/750.0/750.0 | 650.0/2349.9/2349.9 | 291 | 105697 | 296/109/36 |
| workshop-night | 9435 | 10054 | 1416.6/2450.0/2450.0 | 999.9/12732.8/12732.8 | 310 | 191254 | 284/119/31 |

| Scene | Transfer bytes | Module bytes | Heap before/after bytes | Sampled shader ms | Simulation ms | Collision ms | Interaction ms | GC ms | Input |
|---|---:|---:|---|---:|---:|---:|---:|---:|---|
| starting-residence | 9350152 | 5862833 | 43730512/49717608 | 9618.1 | 3.2 | 0.0 | 6.3 | 255.8 | pass |
| supermarket | 7963540 | 4962422 | 82585052/69503592 | 13951.5 | 0.8 | 0.0 | 10.6 | 141.0 | pass |
| estuary-wildlife | 3397355 | 3237744 | 36102012/34474356 | 14.3 | 488.8 | 0.0 | 0.0 | 225.1 | pass |
| apartment-b01-floor-1 | 5864760 | 5706949 | 72034248/66558216 | 5325.9 | 1.1 | 0.0 | 6.5 | 339.6 | pass |
| clinic | 5931129 | 5771518 | 52656752/46227412 | 3793.9 | 7.5 | 0.0 | 0.0 | 124.9 | pass |
| workshop-night | 5864760 | 5706949 | 47439248/84515912 | 4623.5 | 0.0 | 19.1 | 0.0 | 184.9 | pass |

All completed scenes had verified inventory input, no page errors or failed HTTP requests, and zero active portable lights at the sampled endpoint. Sampled CPU time is not wall time or exclusive frame cost; zero samples do not imply zero work. Resource counts are not GPU byte allocations. KHR_parallel_shader_compile was unavailable; the timer extension was exposed but GPU elapsed queries were not collected. The V8 compile metric did not yield a separate parse measurement. D01 has a confirmed severe startup shader-status hotspot; the portable-light scalar optimization is independently measured but has not been shown to resolve the full-frame regression. Warm startup, utility/farm/woodland completion, chunk lifecycle timing, powered-light frame comparisons, and physical hardware traversal/soak certification remain open.
