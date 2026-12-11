# Bamboo Vegetation R01 — native integration and parity ledger

## Scope and provenance

Branch `integration/hillview-vegetation-parity` was created from the then-current main commit `78f1780acd707bea8ded384bcc34eda92beba26a`. It is separate from the earlier asset expansion branch. No main changes, no legacy repository changes.

Original archive: `authoring/environment-labs/bamboo/source/PZ_Bamboo_Vegetation_R01(3).html`, 53808 bytes, SHA-256 `c961c905f1874c43ed82cd89a66b77ecb1623866013a0521d7c55899ef871159`, Git blob `ea6e6aaf97ad160ccde86c64f43f971a4598bba1`. Two recovered library copies, with unsuffixed and (1) filenames, had identical pinned SHA-256 and byte counts. No distinct (3) attachment was present, so the requested canonical filename is a recorded alias of those exact bytes. The original interactive V1 archive (119236 bytes) remains independently pinned and unchanged.

The original 32467-character native source section matched the pre-change runtime exactly. The verified original stays in the authoring folder. A deterministic, explicit source-delta list in `tools/extraction/bamboo-r01-runtime-patch.json` accounts for each reviewed runtime fix; the source verifier reproduces the expected native section and checks all registry IDs and both manifests. Regeneration preserves the R01 archive entry and applies the explicit delta, rather than silently overwriting the fixes. No showcase renderer, standalone loop, UI, CDN imports or GLB/GLTF are introduced into the runtime.

## Complete catalog

| Family | Count | Default Hillview use |
|---|---:|---|
| B1 young shoots | 10 | Inspection; no new food yield |
| B2 juvenile stalks | 10 | Existing B2-02 anchors retained |
| B3 mature bare culms | 12 | Inspection |
| B4 branched bamboo | 12 | Existing B4-02 anchors retained |
| B5 detached leaf clusters | 12 | Inspection/component, not standalone trees |
| B6 groves | 10 | Native inspection/benchmark, no extra unapproved population |
| B7 cut sections | 14 | Native inspection, no inventory grant |
| B8 fallen bamboo | 10 | Native inspection, no standing collider |
| Total | 90 | All IDs and seeds unchanged |

Original profiles, hollow culms, wall thickness, nodes/internodes, branch attachment, individual leaves, shoots, rhizomes, root graphs, weathering and all four LODs retained. Native assets still use the single Three.js renderer and existing fixed-step motion system. Visible and depth materials share each handle's deformation uniforms; distinct instances do not share mutable wind/contact state.

## Verified defects and fixes

- **Section clipping:** reproduced a juvenile B2-04 cut at t=0.5031727563 (height 0.956028 m). Before the fix, the upper cut contained 72 sheath vertices extending down to y=0.191271 m. Local post-fix reproduction has zero upper sheath vertices, with 72 retained in the lower section. Sheath anchors obey the cut interval, cut lengths are clipped, and a branch exactly on a seam belongs to only the upper section.
- **Nested cut resurrection:** prior donor logic always returned [0,t] and [t,1], even for already clipped graphs. New logic restricts further cuts to the existing absolute source interval; nonfinite ranges are rejected. Original seed, graph and wall radius calculations remain authoritative.
- **Collision metadata:** partial cut graphs expose inspection-only interval metadata instead of a full-length standing collider through the shared wave loader. The host still excludes fallen assets from standing collision. This is not a ground-oriented log collision or world harvesting implementation.
- **Allocation duplication:** canonical identical recipes now share ref-counted BufferGeometry and frozen source graph ownership until the last handle retires. Independent per-instance materials and wind/contact/depth uniforms retain their behavior. Custom or cut graphs bypass the canonical cache; no cache collision based only on their ID. No triangle reduction or draw-call reduction is claimed from geometry sharing itself.

## Canonical landscape and gameplay boundaries

The 100x100 logical map at 3 metres per unit, actual terrain height/classification, deterministic eastern bamboo recipes, road/parcel/world-boundary checks and existing culm collision are unchanged. Existing planner positions and RNG must not be changed casually: resource placement consumes the dressing plan. Existing B2-02 and B4-02 placement is retained and tested for repeated eviction; no standalone leaf clusters, duplicate source stress-fixture population or relocation of map features is enabled. Additional approved woodland-edge, garden and moist-land groves require fit checks including actual neighboring resource approaches, slopes, culm roots and navigation. The current host still uses LOD2 for existing bamboo; adaptive live host LOD transitions remain outstanding.

The host has an existing inventory and container transfer API, wood material, a generic tool crafting recipe, and garden shears. No approved bamboo/shoot item or conversion/yield contract, appropriate mature culm cutting tool action, persistent bamboo placement/culm ledger, authoritative cut/fall transform or atomic collider-resource transaction exists in the inspected main baseline. The native cut descriptor is not permission to mint wood or food. Do not add a second inventory, automatic harvesting, depletion or regrowth without those contracts. World harvesting, grounded falling/collection, save-backed depletion and regrowth remain unimplemented. Old save shapes are unchanged.

## Measured local native geometry

Node v22.16.0 executed the exact extracted donor: all 90 IDs x four LODs (360 raw mesh configurations) passed finite positions, every attribute length/value and index bounds checks. The post-cut-fix geometry recheck produced identical complete catalog triangle totals.

| LOD | Triangles | Baseline generation + buffer validation (ms) |
|---|---:|---:|
| 0 | 3959464 | 6254.81 |
| 1 | 690566 | 2027.07 |
| 2 | 89634 | 1183.23 |
| 3 | 33115 | 1007.01 |

These timings are local CPU catalog totals, not frame times or GPU results. The dense B6-04 grove contains 36 logical culms and the original mesh totals 709808 / 77344 / 9344 / 4868 triangles at LOD0 / 1 / 2 / 3. No botanical detail is removed from default recipes.

## Validation and renderer evidence

The branch-specific CI runs the focused provenance/vegetation/streaming suite, full Node suite, asset and source validation, canonical world check, deterministic public build and exact audit, plus existing startup/district/recovery/persistence/gameplay/presentation/performance browser gates. A dedicated browser job captures shoots, mature and branched culms, groves, cutaway sections, fallen bamboo and actual Hillview placement. Its dense grove comparison uses nine identical B6-04 LOD2 groves, separate fresh graphs vs shared canonical geometry, matching geometry, lights/camera and renderer; it records allocation, unique typed-array payloads, interaction CPU, draw calls, completed render timing and GPU timer queries when available. Software renderer timings do not establish target GPU performance. Physical GPU VRAM is not measurable from WebGL renderer counters.

Full branch CI and browser evidence must be inspected after execution; target-device GPU, ground-oriented cut gameplay and full visual/production acceptance are not yet certified. Repository cloning is unavailable in the local environment (DNS restriction); the local source-only measurements are genuine, and actual repository execution uses branch CI.
