# Silent Civilization fidelity execution

Scope: [complete prompt collection](../assets/SILENT_CIVILIZATION_FIDELITY_MASTER_PROMPTS.md), current intake `46b3f31`. [Machine-readable inventory](silent-fidelity-inventory.json) gives all **1,480** records a separate identity and visual status. None of the identity matches is a claim of active placement or final artistic approval. Read and interpret the original 27 sources as photographed/illustrated targets, except the locked blueprint. The original PNG bytes and placement authorities were unchanged.

Resolution pass: all listed IDs matched their governing data, all 239 explicit fetch paths resolved, all 27 reference PNGs matched their SHA-256, and all 1,156 primary Wave 2 variants matched the native module exports. The 196 conifer support models, 24 shrub support models and nine archived UI references are additional support/reference scope, not extra certified world placements. Chicken R08's exact archive and Oak's eleven-part original resolve by digest. The full bath donor ZIP and alternate Bedroom Realistic R02 donor remain unverified; their existing native representations are not missing as a result. Existing food-equipment, utility and supermarket integration deltas match the separately approved current digests rather than the old extraction checkpoint. F32 and the explicit future feature rows are not approvals to implement or deploy new mechanics. Reproduce identity checks with `node tools/validation/check-silent-fidelity-inventory.mjs . "$(git rev-parse HEAD)" /tmp/hillview-fidelity-audit.json`; source-level checks do not replace runtime review.

## Original-reference review

Each original PNG was opened and checked. These findings identify where to compare actual captures, not implementation acceptance.

| Source | Concrete visual target | Existing runtime comparison |
|---|---|---|
| Blueprint | Preserve drawn road, parcel and storey relationships; printed coordinate discrepancies remain in the [overlay audit](HILLVIEW_BLUEPRINT_PARITY_REPORT.md). | plan + overlay |
| 001 identity | Layered woodland, separated warm roofs, cooler estuary, not a uniformly colored world. | overview, hero |
| 002 overview | A legible grid, paired apartment courtyard and irregular east bank. | overview, plan |
| 003 crossing | Grounded signals, bright broken wet road at grazing angles. Illustrative UI and storefronts are not world instructions. | crossing, hero |
| 004 street | Contrast dry aggregate and discontinuous road film; litter collects at actual edges. | asphalt, street |
| 005 residences | Six distinct roofs, porch rhythms and real fenced garden paths. Labels stay out of runtime. | residences |
| 006 A01 exterior | Tile gable, deep frames, low porch threshold, low planting. | porch |
| 007 A01 living | Warm window light, intentional fabric and wood, garage left and kitchen rear. | living, kitchen |
| 008 A01 cutaway | Garage west, domestic core, east service rooms and bedroom. Illustration cannot replace the blueprint. | house-plan |
| 009 apartments | Opposing balconies, strong courtyard canopy and clear paths/parking. | estate, court |
| 010 apartment floor | Four furnished units organized around shared circulation and stairs. | floor-plan, landing |
| 011 clinic exterior | Cross, recessed glazed entry, shallow canopy, accessible apron. | clinic, supplemental hero-clinic |
| 012 clinic interior | Cleanable floor, blue-gray chairs, quieter timber reception. | reception, desk |
| 013 market exterior | Ribbed cladding, red band, real loading approach and damp parking. | arrival, parking |
| 014 market aisles | Clear circulation and varied density; no implied loot changes. | aisle, shelves |
| 015 workshop | Steel bays, dry-to-wet threshold, sturdy benches and stored tools. | service, garage, steel |
| 016 utility | Real mesh, switchgear, porcelain and overhead wire; preserve actual clearances. | power, gate |
| 017 farm | Timber coop, planted rows, scale-appropriate hens and muddy access. | farm, homestead |
| 018 woodland | Angled nearby stems, varied crowns, ferns, visible slopes and dapple. | forest (close canopy still pending) |
| 019 vegetation | Recognizable bamboo, pines, broadleaf trees, shrubs and cover at multiple LODs. | trees-0/1/2, street, bank |
| 020 estuary | Mixed sediment, reed runs, culverts and low crocodile silhouette. | bank, wildlife |
| 021 water study | Distinguish calm, wind, shallows, rain, wakes and outflow by size and direction. | calm, gusts, squall, shallows, outflow, wildlife |
| 022 survivor | Lean physique, ribbed cuffs, cargo shorts, trainers and fitted pack; image cannot verify gait. | turn-0–7 and actual movement separately |
| 023 infected | Human shape, rolled plaid, readable asymmetry and restrained skin dirt. | encounter, infected-study-0–2 |
| 024 six weather views | Registration across six times/weather states, especially genuinely dry overcast. | morning, noon, crossing, overcast, rain, night |
| 025 material sheet | Differentiate dielectric aggregate, plaster, tile, timber, painted metal and matte fabric. | asphalt, oak, steel; comparable concrete close-up still needed |
| 026 definitive gameplay | Credible shoulder view, tiered canopy, deliberate moisture, survivor fit and a legible clinic. | hero, street, crossing and supplemental clinic view |

## First shared runtime change: distant timberline

The existing native `tree-line.mjs` rendered the rear woodland edge as thick, steeply sided foliage columns and pointed floating cap triangles. It now uses tapered stems, differently scaled crown cross-sections and a connected scalloped upper crown. A single periodic 64×64 mipmapped texture supplies subtle foliage density variation; trunks and soil use its neutral texel. Meshes remain off-map and opaque, with no collision, near-tree, wind, building, weather, or canonical placement changes. Geometry and the single shared texture are retired once.

The paired gameplay hero uses an identical 70° shoulder camera, native 1920×1080, tree/building residency, and partly cloudy post-rain state (rain 0, wetness .330, cloud .431). The change removes the excessive solid rear columns and keeps separated crowns; the horizon is still recognizably an economical LOD, not reference-level foliage. No claim is made for near woodland or architecture based on this pass. Chromium 141 SwiftShader recorded **639 draws** on both, **317,245 → 319,005 triangles**, 483 geometries on both, and **285 → 286** textures. The isolated mid/far renders isolated the same native factory at 5/8 draws and 6,000/9,600 → 7,100/11,360 triangles respectively. The texture payload is 16 KiB plus mips.

The candidate's Low native 1080p software fixtures reported woodland **97 draws / 93,189 triangles** and estuary **34 / 46,315**, below the existing ceilings (230 / 152,449 and 37 / 86,038). These are workload checks, not a physical FPS measurement or a nine-scene candidate pass. The high diagnostic hero's observed initial streaming was 17.56 s before and 17.49 s after in this single software run; it is not a startup improvement claim. See [capture evidence](silent-capture-evidence.json) for canonical reproduction and hashes. Existing release tolerances, Vercel and physical RTX 2050 acceptance remain unchanged.
