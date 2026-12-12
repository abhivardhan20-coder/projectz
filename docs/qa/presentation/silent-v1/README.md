# Silent Civilization v1 · owner review

**Decision pending.** This is one candidate set for the nine canonical eye views. The current [historical baseline](../../hosted-visual-baseline.json) remains active. No visual update, production deployment or hardware acceptance has been authorized by this record.

**Review requested** — Decide whether the intended scene and material changes in the right column are suitable for a future visual regression reference. I recommend holding promotion while assessing night visibility, the sparse interiors and the distant tree shapes. If requesting changes, identify the district and the detail to preserve or revise. A change to the live baseline requires a separate owner decision. The [playable shoulder views](../../silent-comparisons/README.md) and [individual deviations](../../../../authoring/references/hillview/reference-manifest.json) give the wider context.

## How to read the plates

Columns from left to right show the **art target**, **accepted historical JPEG**, [f888246](https://github.com/abhivardhan20-coder/projectz/actions/runs/48989663259/artifacts/16623028474) and [cdb8516](https://github.com/abhivardhan20-coder/projectz/actions/runs/48999445402/artifacts/16627817201). The concept images sometimes show another angle or time of day. The historical source is 624 × 351. Both later columns use the same recorded player position, eye position, yaw and scenario time. The release test compares normalized 16 × 9 RGB means. Its limits remain **mean 3, P90 8**. All nine exceed them. These numbers measure spatial change and do not rank the art.

### A–C · rooms and circulation

![A to C comparison, reference, historical, integrated and candidate](comparison-A-C.jpg)

- **A** — Curtains, cabinet fittings, the backsplash and changed plaster tone are intentional. The kitchen view still lacks the warm variety of the illustrated living space. The separate lounge study covers the sofa and rug.
- **B** — Door surrounds, unit numbers, handrails and the bright far opening replace a plain wall run. The corridor remains uniform. Check both upper floors in the [climb study](../../silent-comparisons/climb.jpg).
- **C** — The designed trim, notice board, door labels and sealed floor make the waiting area legible. Chair repetition and the lack of equipment on the walls remain obvious.

### D–F · commerce and service

![D to F comparison, reference, historical, integrated and candidate](comparison-D-F.jpg)

- **D** — Lighting and cream shelving are much brighter. Products reflect live inventory. Preserve readable labels and test partially depleted rows before adding more objects.
- **E** — The fixed 01:00 view faces the wooden work area. The opening above it changes the upper cells. Black equipment still merges with shadows. The [daytime service view](../../silent-comparisons/refs-12.jpg) has a different purpose.
- **F** — The original fence is still present. The foreground lighting, service pole and skyline change behind it. The extent of bare slab remains a weak point.

### G–I · natural environments

![G to I comparison, reference, historical, integrated and candidate](comparison-G-I.jpg)

- **G** — The hens and crop rows remain visible. The new distant ridge replaces empty sky. Its right edge and the long fence line are too regular.
- **H** — The open brown field now has a trail, birches, pine, ground cover and a wooded horizon. Distant shade merges some crowns. Frustum culling retains the measured tree detail.
- **I** — The opposite bank closes the former unbounded horizon. Sediment, exposed wood and reflections replace flat green water. This is the largest color shift. The bank reads as a row of angular crowns against the sky, and some surface bands repeat. The far bank is scenery outside the playable map.

## Exact images and checks

Each district link opens the unchanged candidate JPEG. The [candidate data](candidate.json) records file hashes, raw RGB8 signatures, camera registration, seed weather, renderer submissions and the original limits. The [release job](https://github.com/abhivardhan20-coder/projectz/actions/runs/48999445402/job/150714051401) passed UI, load integrity and the tour before failing historical comparison.

| Native candidate | Art target | Mean / P90 | Draws / limit | Triangles / limit |
|---|---|---:|---:|---:|
| [A · residential-kitchen](A-residential-kitchen.jpg) | [007](../../../../authoring/references/hillview/residential/PZ_REF_007_A01_Living_Interior.png) | 35.975 / 78.000 | 369 / 588 | 247127 / 328274 |
| [B · apartment-b01-floor-1](B-apartment-b01-floor-1.jpg) | [010](../../../../authoring/references/hillview/apartments/PZ_REF_010_B01_Typical_Floor.png) | 15.829 / 21.000 | 590 / 819 | 575349 / 807380 |
| [C · clinic](C-clinic.jpg) | [012](../../../../authoring/references/hillview/medical/PZ_REF_012_C01_Clinic_Interior.png) | 29.315 / 68.000 | 251 / 328 | 93564 / 133719 |
| [D · supermarket](D-supermarket.jpg) | [014](../../../../authoring/references/hillview/commercial/PZ_REF_014_D01_Supermarket_Interior.png) | 25.458 / 65.333 | 359 / 525 | 501214 / 675485 |
| [E · workshop-night](E-workshop-night.jpg) | [015](../../../../authoring/references/hillview/workshop/PZ_REF_015_E01_Maintenance_Workshop.png) | 5.333 / 13.000 | 279 / 287 | 204938 / 236233 |
| [F · utility-compound](F-utility-compound.jpg) | [016](../../../../authoring/references/hillview/utilities/PZ_REF_016_F01_Utility_Compound.png) | 18.523 / 45.333 | 338 / 467 | 204731 / 238252 |
| [G · farm](G-farm.jpg) | [017](../../../../authoring/references/hillview/rural/PZ_REF_017_G01_Rural_Property.png) | 36.681 / 81.333 | 154 / 225 | 108061 / 165428 |
| [H · woodland](H-woodland.jpg) | [018](../../../../authoring/references/hillview/woodland/PZ_REF_018_H01_Woodland.png), [019](../../../../authoring/references/hillview/woodland/PZ_REF_019_Vegetation_Visual_Standards.png) | 31.845 / 96.000 | 96 / 158 | 124126 / 143223 |
| [I · estuary-wildlife](I-estuary-wildlife.jpg) | [020](../../../../authoring/references/hillview/estuary/PZ_REF_020_I01_Estuary.png), [021](../../../../authoring/references/hillview/estuary/PZ_REF_021_Water_Physics_Standards.png) | 46.512 / 125.000 | 18 / 37 | 37576 / 86038 |

**Reproduction.** At `cdb8516b1ea9ad9741dac2976393991f041d5f7a`, build and audit the public output with locked dependencies, install the pinned Chromium and run `node tools/qa/presentation-tour.cjs` followed by `node tools/qa/compare-presentation-baseline.mjs`. The clear override fixes cloud, rain and moisture at zero. Noon is the scenario seed except E. The eye lens is 66° vertical. The 960 × 540 CSS viewport produces a native 1920 × 1080 image, Low, WebGL2 and SwiftShader. The clock may advance before pause. Exact wind at the shutter is unavailable. A second Chromium 141 decode of the nine saved JPEGs reproduced every candidate channel. That verifies the saved files only. Streaming, animation and shader compilation can vary across new runs.
