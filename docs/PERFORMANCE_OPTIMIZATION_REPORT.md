# Performance optimization report

## Baseline
Commit c8d58ca9befdfa6e6fec3510d366b86bc2813256, Actions run 48801862480. Node 501/501 passed; audited 414 public files, 31,287,331 bytes. The prior software profile passed workload ceilings but used the old sub-Full-HD Low profile. Software p50/p95/p99 frame intervals (ms): residence 233.3/983.3/983.3, apartment 1100/4633.1/4633.1, supermarket 1266.6/3816.6/3816.6, woodland 500/1316.6/1316.6. Draw calls respectively 390, 851, 436 and 182. These are historical runner observations, not a physical GPU benchmark or a matched-resolution comparison.

The presentation UI gate failed because the exact empty-save text occurred twice; the revised harness checks the authoritative status element. The district tour also failed when Chromium closed during infected-road. Earlier residential visual workload exceeded its existing ceiling. Do not relax these gates or infer performance certification from the software profile.

## Implemented phase 1
Removed the reachable explicit 2D path and the retired runtime file. Fixed Full HD allocation, depth and capability checks, default-framebuffer guards, bounded renderer retirement, aspect-preserving presentation, P99 measurement and sustained detail-only adaptation. The existing approved geometry, vegetation, lighting, water, gameplay, map and saves are retained. No lower-resolution emergency route.

Local Node 22.16.0: 21/21 focused graphics tests passed. Test doubles demonstrate that four viewport changes perform one allocation rather than reallocating for each shape. The old Low ceiling was 921,600 pixels; the new main scene is 2,073,600 pixels (2.25 times that ceiling). A 960 x 540 Low window previously requested 624 x 351, only 219,024 pixels. Increasing resolution is a workload increase, not an FPS improvement. Public artifact replay from the exact previous build and changed runtime files: 31,281,710 bytes, reduction 5,621 bytes, within the unchanged 31,292,043-byte cap. Full rebuild/audit required.

Local Chromium could not create WebGL in the isolated probe. No screenshots or physical-device performance are claimed. Hosted browser harnesses have been updated to check actual Full HD buffers, legacy URL handling, presets, resize, movement, saves and native context restoration. Future offline cinematic captures use the real 1920 x 1080 buffer; the earlier verified 2048 x 1152 source capture remains pinned to its capture revision.

## Outstanding
Matched Full HD benchmarks, CPU/GPU attribution, measured chunk/vegetation/interior/lighting/water optimizations, independent higher-resolution choices and Medium/Ultra, full browser gates, physical-device testing, long-session memory/streaming and prior workload defects. No 30/60 FPS guarantees. Release remains NO-GO until relevant gates pass. No deployment.
