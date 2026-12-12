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
