# Reproducible decisions

Use exact equality for the current kernels. All JS-facing values follow binary64 evaluation order until the original mesh or grid conversion. There is no epsilon added for the port. Collision retains the 1e-7 m contact margin. Sight keeps the 0.035 m inflation, 1e-9 parallel threshold and 1e-5 segment-end rule. Terrain still chooses the first triangle at u+v ≤ 1. The slide and 0.32 m rise policy remains in movePlayer.

tests/wasm-parity.test.mjs compares every civil buffer, normal, group and index for all 100 cells, multiple resolutions and world edges. D01 compares indexed results against exhaustive descriptors at 192 positions in each of three motion states. Full JSON state is compared for 80 infected decision ticks across JS, enabled kernels, disabled mode, failed initialization and an injected trap. A save is round-tripped mid-run. The 48-step rainy domain test checks exact arrays, metrics, drains, foundations, a restore and the sediment path.

Only JS applies movement, damage and save revisions. Nothing in the workspace changes save-store, validators, IndexedDB or the snapshot schema. Caches are disposable. Worker data is never committed to gameplay. A future approximation needs a separately justified tolerance and tests on both sides of every relevant decision boundary.
