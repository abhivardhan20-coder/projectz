# Portable light collision clipping — measured CPU pass

Baseline: main 98b3371f9a7caef83de78814526fa0edff09e89f.
The native donor optics, light count, zero portable shadow maps, occlusion
refresh cadence, placement, range margins, exact collision source and all
gameplay state remain unchanged.

The host range query previously allocated an oriented Vector3 for each body
and two Vector3s for each tested ray; it repeated the collider's sine/cosine
and origin transform for each ray. Reuse the scalar oriented origin and
rotation coefficients across all nine cone rays. The radial distance test
also uses scalar components rather than a temporary array. Dynamic bodies
continue to be read live; no new cache or approximate rejection.

## Controlled comparison

Node v24.24.0, isolated Linux amd64 sandbox, two vCPUs, 4 GB RAM. Same
authored native site instances, positions, range/angles and input order in
both implementations. 16 cone directions and one radial query per position,
25 repeats, warmed up, seven alternating trials per version; median elapsed
wall time. Each individual output compared with Object.is before timing.
No browser or GPU FPS claim.

| Site | Colliders | Queries/trial | Before ms | After ms | Reduction |
| --- | ---: | ---: | ---: | ---: | ---: |
| A01 | 114 | 850 | 51.813496 | 37.295814 | 28.0% |
| D01 | 309 | 1275 | 271.148160 | 185.346161 | 31.6% |
| E01 | 81 | 850 | 43.185429 | 35.395885 | 18.0% |
| F01 | 38 | 850 | 32.408687 | 23.215751 | 28.4% |

D01 query-batch checksum: 2712.9957707567173 in both implementations.
Individual cone and radial outputs are bit-identical in the measured cases.
The frozen original algorithm is a test fixture only. New tests cover
parallel rays, zero range, origin inside a collider, yaw, quaternion,
invalid/no-blocking bodies, moving bodies and four real site geometries.

Reproduce:
    node tools/qa/portable-occlusion-benchmark.mjs
    node --test tests/{portable-range-precision,hillview-portable-lighting-r01,market-collision-index,navigation}.test.mjs

Targeted suite: 14 passed, zero failures/skips. Asset catalog, public build
and all ten forge world survey checks passed. No authored geometry,
materials, source archives, saves, or fixed-step simulation were changed.
The historical whole-frame SwiftShader regression recorded in
portable-light-r01-integration.md is not attributed to this CPU component:
the early residential profile had zero active portable lamps and was
dominated by shader program status/log calls. Powered/unpowered and
physical-GPU comparative tests remain separate release gates.

Full npm test: 378 passed, zero failures or skips, 200.61 s.
