# Paired results

Node 22.24.0 on four shared CPUs. Median microseconds per operation in one local paired run (JS then WASM). These include adapter packing and result validation. Workload checksums match. Run `npm run bench:wasm`. Other browser and test processes were active. Even unchanged control workloads varied considerably. These numbers are observations, not stable speed ratios.

| Workload | JS | WASM | Decision |
|---|---:|---:|---|
|D01 indexed occupancy|291.29|222.07|QA only. Earlier paired run was 133.42 vs 129.13.|
|D01 infected sight|428.64|544.31|Retain JS. Packing loses short-circuit benefits.|
|Civil mesh per chunk|480.80|175.44|Promising. Check live frame tails before enabling.|
|32-subdivision field|184.62|77.77|QA only. The field API is not a per-frame workload.|
|Rain plus complete V100 step|1248.93|1121.21|Keep JS. Below target and p95 rose from 1471 to 1803 µs.|

The independent Chromium 141.0.7390.37 public-build check (tools/wasm/browser.cjs) measured a median 43.6 ms JS vs 24.8 ms WASM for 100 warmed civil chunks, a 43.1% reduction. Earlier pre-remap run was 56.0 vs 18.8 ms. The harness compares all position and normal elements, checks exactly 1,000 calls and times seven passes between warmup and comparison. No scene rendering or GPU timing is included in this comparison. A separate worker sampled a 256-subdivision field in 343.4 ms cold and 3.7–39.1 ms on nine subsequent calls including transfer and scheduling. Worker output matched JS exactly.

## Compiler experiments

The pinned release uses speed level 3, full LTO, one codegen unit, panic abort and stripped symbols. A size-oriented variant used opt-level s, LTO off and eight units. A separate Binaryen 125 wasm-opt -Oz pass used the release module as input. Use tools/wasm/variants.mjs with the experimental binaries as positional arguments to repeat the exact mesh comparison and timings.

| Variant | Bytes | 100 chunks, median ms in two trials |
|---|---:|---|
|Pinned|9,939|43.31 / 48.89|
|Size settings|22,046|17.89 / 24.79|
|wasm-opt -Oz|7,658|21.86 / 27.92|

The alternatives ran after the pinned variant on a contended host. JIT order and contention prevent isolating the compiler effect. The larger variant exceeds the 16 KiB module cap. The smaller variant requires additional pinned tooling and full ABI, gameplay and browser retesting. Neither experimental file is distributed.

## Interpreting game profiles

The JS baseline has high shader and scheduling stalls on SwiftShader. Its long frame intervals cannot certify any physical hardware tier. The extended engine profiler reports long-task quantiles, optional GPU intervals with disjoint rejection (append &gpuProfile=1 to PZ_PROFILE_QUERY), backend counters and CDP sampling categories. Distinguish sampled inclusive cost from actual per-call durations. Keep the renderer, authored camera, time, save and graphics configuration fixed across runs. Never use these microbenchmarks to infer FPS.
