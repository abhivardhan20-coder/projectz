# Measured optimization — P02-009

Changed [eye-camera presentation](../../game/src/host/smooth-presentation.mjs) only: maintain three private previous-step scalars and avoid per-sample difference/map/spread arrays. Returned pose remains independent and preserves exactly the same horizontal interpolation, crouch height, damping, reset/snap and reduced-motion behavior. No gameplay-state or resolution changes.

Node 24.24.0, same generated 100,000 position/stance/fraction/delta observations, varied sampling histories, after warmup and nine alternating order runs. Before 20.25 ms median; after 10.73 ms median (about 47% less isolated runtime), all output triples exactly equal prior to timing. 22 focused camera/buffer/workload/clock tests passed. CPU-only, no accepted comparison of whole browser frame times or physical render metrics. Further scene diagnosis should use the named [scenarios](BENCHMARK_SCENARIOS.md); do not combine unrelated browser timing into this gain.
