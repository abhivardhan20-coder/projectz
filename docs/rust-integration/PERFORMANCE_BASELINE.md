# Reference measurements

Node 22.24.0 on the shared Linux runner, Chromium profiling concurrently. Run `node tools/wasm/bench.mjs` from the repository after npm ci. Median microseconds per operation over 11 passes after four warmups. Synthetic deterministic probes use the authored D01 site with 309 exported colliders, a canvas test double and all 100 terrain cells. These are separate workloads, not per-frame totals.

| Work | µs |
|---|---:|
| Occupancy |127.81|
| Sight through D01 |364.49|
| Infected roster |4.71|
| Clock dispatch, empty step |0.50|
| Civil chunk |396.76|
| 32-subdivision heightfield |82.52|
| Injected rainy flood step |743.48|
| One woodland spring |0.12|
| Five hens |5.19|

Compare paired runs in BENCHMARK_RESULTS.md to control for contention. The unchanged exact public manifest was b84e6b7ff8b10855500de8cb37478e91a7c4399e7d5afb60e309ab730741e07c, 31,291,887 bytes. For the separate software browser run use PZ_PROFILE_WIDTH=1920 PZ_PROFILE_HEIGHT=1080 PZ_PROFILE_FRAMES=8 PZ_PROFILE_WARMUP=2 node tools/qa/engine-profile.cjs dist. Preserve the default nine saved poses, clear weather, Low quality and 1920 × 1080 drawing buffer. Eight observations cannot certify tails.

## Software WebGL2 observations

All nine scene windows, unchanged reference, Chromium 156.0.8078.79, ANGLE SwiftShader on AMD EPYC 7763, four CPUs. Startup includes the menu click to initialization. The first row is New Game and the others use Continue. Frame values are milliseconds after warmup. P95 and P99 both select the maximum with eight observations. Simulation and GC are inclusive CDP sample totals across the initial and stable windows. Other workloads ran concurrently. Use for diagnosis only.

| Scene | Startup | P50 | P95/P99 | Sim | GC | Calls | Triangles | Geometries / textures / programs | V8 heap MiB before / after |
|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| starting-residence | 10321.1 | 2716.6 | 8416.4 | 6.5 | 468.5 | 347 | 242880 | 669 / 214 / 33 | 42.9 / 71.1 |
| apartment-b01-floor-1 | 12585.9 | 5233.1 | 14399.4 | 6.3 | 888.0 | 838 | 689359 | 482 / 171 / 44 | 56.9 / 65.9 |
| clinic | 14189.8 | 183.4 | 6733.0 | 21.7 | 144.5 | 316 | 117200 | 330 / 132 / 45 | 39.0 / 70.4 |
| supermarket | 23780.8 | 1116.7 | 40531.8 | 5.9 | 1048.6 | 452 | 575139 | 424 / 310 / 51 | 61.4 / 69.4 |
| workshop-night | 35395.3 | 7666.4 | 12116.2 | 27.1 | 2576.3 | 301 | 216141 | 287 / 134 / 33 | 63.2 / 54.7 |
| utility-compound | 40541.4 | 1083.2 | 14316.1 | 16.7 | 269.7 | 370 | 199884 | 360 / 248 / 52 | 62.8 / 43.5 |
| farm | 20639.9 | 2316.5 | 12266.2 | 10.6 | 428.4 | 205 | 146207 | 157 / 113 / 35 | 54.1 / 61.9 |
| woodland | 9365.0 | 2183.3 | 4066.5 | 3.3 | 472.7 | 165 | 118858 | 181 / 173 / 45 | 29.1 / 52.9 |
| estuary-wildlife | 14696.7 | 2516.6 | 5249.8 | 58.1 | 489.9 | 30 | 73075 | 29 / 26 / 14 | 70.2 / 33.9 |

The initial residence console check failed on a 404. All listed framebuffers reported 1920 × 1080. The nine-district CI performance gate uses its own fixed viewport and observation counts. It remains independently required.
