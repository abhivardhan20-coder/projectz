# Silent Civilization fidelity execution

Scope: [complete prompt collection](../assets/SILENT_CIVILIZATION_FIDELITY_MASTER_PROMPTS.md), current intake `46b3f31`. [Machine-readable inventory](silent-fidelity-inventory.json) gives all **1,480** records a separate identity and visual status. None of the identity matches is a claim of active placement or final artistic approval. Read and interpret the original 27 sources as photographed/illustrated targets, except the locked blueprint. The original PNG bytes and placement authorities were unchanged.

Resolution pass: all listed IDs matched their governing data, all 239 explicit fetch paths resolved, all 27 reference PNGs matched their SHA-256, and all 1,156 primary Wave 2 variants matched the native module exports. The 196 conifer support models, 24 shrub support models and nine archived UI references are additional support/reference scope, not extra certified world placements. Chicken R08's exact archive and Oak's eleven-part original resolve by digest. The initial tracked-tree audit could not verify the full bath donor ZIP or alternate Bedroom Realistic R02 donor; their existing native representations were present. See the source audit follow-up below. Existing food-equipment, utility and supermarket integration deltas match the separately approved current digests rather than the old extraction checkpoint. F32 and the explicit future feature rows are not approvals to implement or deploy new mechanics. Reproduce identity checks with `node tools/validation/check-silent-fidelity-inventory.mjs . "$(git rev-parse HEAD)" /tmp/hillview-fidelity-audit.json`; source-level checks do not replace runtime review.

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

## Six matched weather views: cloud separation

The registered crossing previously had a largely flat grey sky in clear and partly cloudy conditions. The native atmosphere now uses its same three filtered cloud samples to break up the cloud banks, warp the fine pattern and distinguish cool undersides from the sunward rims. No new texture, scene, pass, geometry, weather state, fog distance, ground shading, exposure or power rule was added or changed. The overcast and rain gates retain their original sky path.

Paired native 1080p in-engine comparisons at the same 70° shoulder camera covered morning, midday, post-rain, dry overcast, active rain and night. Camera, position, weather values, residency and render counters matched in each pair: **507 draws** in five views, **508** in rain, and **317,834 submitted triangles** in all. Every bottom-road sample (y=920–1059) is pixel-identical; the two complete overcast and rain PNGs match the baseline byte for byte. In a clear-noon sky patch (x=1010–1199, y=4–27), 8-bit luminance standard deviation rose from **1.70 to 5.11**. The afternoon increase is subtler. Compare the record in [capture evidence](silent-capture-evidence.json). This is cloud definition, not a complete lighting or atmosphere sign-off; scene-scale haze and night light direction still need separate artistic review.

A separate hosted startup failure named the A01 sofa but did not print a nested cause. Local fault injection on the same exact native sofa verified that a dropped binary response after valid headers previously failed at one request. With the bounded read retry, the same actual Chromium WebGL2 loader recovered at two requests and rendered its 15,300 triangles. Invalid, oversized, redirected and intentionally cancelled bodies still fail closed; the retry does not replace an asset or change geometry. The earlier hosted failure is not attributed conclusively to this transport condition.

## A01 exterior: weathered clay roof trial

Owner chose the earlier dark shingle look from the matched porch pair. Live A01 uses the original donor material; the clay candidate stays in source for inspection and is not in the public runtime bundle. The comparison below records the earlier trial, not the selected look.

The registered gameplay view toward A01 showed a dark, nearly flat roof where refs 005 and 006 call for warm, overlapping tile courses. The Hillview house presentation factory now binds slope-aligned 28 cm clay tiles on A01 only. Three small procedural maps express rolled crests, lap shadows, restrained aging and varied roughness. The original selected house factory remains byte-identical; no geometry, positions, collision, entry state or save data changed, and neighboring palettes are untouched. The gables and garage remain where the approved map and donor put them, rather than following a composition difference in ref 006.

In the matched high native 1920 × 1080 porch pair, position, camera, weather, active parcels and chunks match. Both runs recorded **279 draws, 189,662 triangles, 360 geometries, 213 textures and 60 shader programs**. The changed 117,945 pixels all fall within the roof region (inclusive bounds x307–1538, y119–259), with zero other pixels changed. These are software WebGL2 workload counts, not RTX 2050 measurements. Glazing, porch detailing and yard treatment still need their own passes. See `a01-clay-roof` in the capture evidence index.

Source audit follow-up: the original 86,223-byte Bedroom Realistic R02 and 3,155,573-byte Bath Atelier archive were both recovered from original owner-held material and raw SHA-256 matched the existing catalog pins. The bath archive has 171 entries. Neither original was added to the public tree; rights and the existing runtime/candidate statuses did not change.

## Phase VII · integrated play and review

[Comparison plates and gameplay](silent-comparisons/README.md) · [All 27 findings](../../authoring/references/hillview/reference-manifest.json) · [Verified collections](silent-capture-evidence.json) · [Asset execution](silent-fidelity-inventory.json) · [Nine-image owner review](presentation/silent-v1/README.md) · [Release checks](release-readiness.md#phase-vii--browser-runtime-at-cdb8516)

This section supersedes the earlier review counts. Initial sync advanced from c65e5b4 through the audited f888246 to **d7373460ec752dc486296c06d2abcea731285752**. The later owner selection in 54f6a54 restored A01 dark shingle after the clay trial. The alternate finish stays available in source. The [captured playable revision](https://github.com/abhivardhan20-coder/projectz/commit/cdb8516b1ea9ad9741dac2976393991f041d5f7a) includes six changes on main.

| Change | Result and evidence |
|---|---|
| a066b78 | Fronds and sedges compact visible instances and their colors before upload with conservative wind bounds. In a paired local woodland probe the frond batch fell from 52 to 37 instances and 6,552 to 4,662 triangles. The same low pine remained at 14,565 wood and 25,200 leaf triangles. The reduction of 1,890 triangles alone exceeds the original 920-triangle profile overrun. |
| 791419d | Corrected a 9.3 cm road support discrepancy at a restored pose, shortened the fringe, shaped the eye area, improved shoulder and knee motion, toe roll and shoe trim. The skin, shirt folds and reaching asymmetry changed on the existing infected rigs. No controller, inventory, AI or save conversion. |
| 0ef1034 | Compatible cosmetic daypack parts now use 10 submissions instead of 14. The material test compares original linear albedo per vertex and separates metal and fabric maps. This pack does not grant inventory space. |
| f0d9b59 | Introduced filtered canopy openings and a single 16,192-triangle bank beyond the eastern bound. High-angle cameras now show the channel across all ten strips. Sky reflection, small ripples and rain dimples are shading. Water depth, displacement and local wakes use solver state. |
| 3b3b642 | Added the missing B02 upper plan, landing and climb, individual action camera data and explicit water checks. Kept all prior views. |
| cdb8516 | Fitted porch boards and entrance surround, apartment rails and trim, glazed clinic leaf response, terrazzo and broom finish, shop hood, service plates, trench covers, straw and retained damp highlights. Regenerated affected M68 and M70 outputs through the existing generator. |

### What was checked

The [latest capture run](https://github.com/abhivardhan20-coder/projectz/actions/runs/48999445115) finished all 12 groups. The single index retains 58 frames at c65e5b4 and 80 at f888246 alongside 83 at cdb8516. The archive hashes, PNG bytes and native dimensions, sidecars, host digest from each build and capture driver at each revision were checked. Metadata follows the capture revision even after documentation or native experiments advance main. The new exposure of a former missing channel is visible in the plan. The prominent unresolved issues are angular far trees, sparse interiors and lawns, stylized faces and hands, repetitive surface bands and poor night separation. The references retain deviations and separate pending owner decisions.

- **Street and site geometry.** The 21 newer groves remain in the 154-tree, six-submission vista. The 21 root sites passed terrain, footprint, occupancy and recovery checks at four headings each. A further test transforms both meshes at all 21 sites and checks the resulting bounds against road, site and parking envelopes. The C01 visible surface matched navigation within 1 mm at 57 ray samples. The glazed leaf and frame moved and returned together. Open, closed, entry, exit and eviction checks passed.
- **Motion.** Both apartment climbs gained 0.763889 m over 46 steps. All 28 units have traversal coverage. The skeletal support test bounds the lowest sole between −13 and +22 mm over 320 forward, reverse, lateral and crouch samples. The 16 diagnostic motion frames supplement the turn and gameplay views. Motion continuity between samples remains subject to hardware review. The serving action consumed one can. Wading transitioned from 13 dry steps to 33 wet steps.
- **Water.** The short wildlife shot shows a resting animal with zero active solver patches. A separate 450-tick test used a real patrol and a matched still-water control. It registered 14 impulses after rest and a peak sampled height difference of 3.83 mm. Hydraulic mass, wetting, rain and drainage checks remain separate. The High gust study reached 88,071 triangles at 33 draws, above the numerical 86,038 Low scene limit by 2,033. High studies use another lens and detail policy. Keep this load visible in hardware testing. No limit was changed.
- **Source identity.** 1,480 rows in 21 groups, 239 explicit fetch paths and 1,156 primary Wave 2 exports reconciled. Of these rows, 41 have scoped comparisons across 15 asset families, 1,215 retain individual review pending, 152 stay historical and 72 retain alternate status with the prior owner digest recorded. Pending rows include sources, specifications and unsupported variants. The count does not measure missing placements. The 72 and the Bath package refer to the earlier recorded hash matches and current catalog sizes. Neither private original was available for a new byte comparison. No rights or production status changed. Road SHA-256 remains `88235c9f7af395896ec5d2ebaa5268cd287c005448034aba3f46e534066c69e3`.
- **Approval.** The accepted signature and budget files remain unchanged. Review the [nine canonical images](presentation/silent-v1/README.md) and [in-play views](silent-comparisons/README.md) before any promotion. For the next art pass, prioritize the dark E bench and distant H/I crowns at the same eye poses, plus the 5.415 m/s High gust view. Keep the 21 surveyed locations and the exact C01 access route. Repeat the locked checks and physical soak on the actual selected release revision.

## Phase VIII: residential front drifts

At ad678bf, the hosted baseline passed 796 tests, all 12 capture groups and 14 of 15 release jobs. The historical presentation comparison is still the red gate; it was not rebaselined. The 31,169,621-byte baseline package and seven hosted estuary captures were reviewed. The high gust fixture used 33 draws and 81,771 triangles, not a Low-profile or physical-GPU result.

Moved 133 existing decorative grass instances (G8-01 fresh dense, G5-02 plantain) into low asymmetrical drifts across A01–A06 while retaining each lot's grass prototypes, visible instance counts and all gameplay authority. Entrance, parcel, terrain, existing shrub and exact world-space driveway guards determine placement; the farm is unchanged. A heavier native shrub trial was not shipped: it added 21 High street draws for 3,222 changed pixels, with an identical hero image. Owner-selected A01 dark shingles are recorded independently of the clay trial.

Matched 70° High shoulder captures in pinned Chromium SwiftShader (1920 × 1080):

| View | Before draws / triangles | After draws / triangles | Changed pixels |
| --- | ---: | ---: | ---: |
| porch | 275 / 197,358 | 274 / 197,226 | 14,202 |
| street | 407 / 282,817 | 408 / 282,883 | 12,374 |
| hero | 642 / 332,625 | 642 / 332,625 | 93 |

Exact public audit: 450 files, 31,171,615 bytes (1,994 more than baseline), with 120,428 bytes left under the unchanged 31,292,043-byte cap. No new textures, runtime downloads or asset source changes. This is a scoped landscaping correction; full frontage and long-distance appearance, survivor, infected and all other outstanding ref deviations remain distinct. No hardware claim or release approval.

## Phase VIII: survivor face and hair fitting

Against REF022 the survivor's eyelids looked too dark and the cheek blended into the lower face without a convincing contour. The existing native head now has a fuller cheek plane, a soft hollow near the mouth, less pronounced orbital shading and a localized warm tint. The existing hair ribbons have a slightly shallower ridge and reduced contrast across each ribbon. Facial overlays use the same surface equation as the skin. No texture, skeleton, geometry count, gameplay camera or asset ID changed. In the exact previous native module comparison, infected variants 1–7 retained identical skin and feature mesh data; the survivor kept identical UVs, triangle indices, skin weights and bone assignments.

Matched `survivor-face` diagnostic: High, native 1920×1080, Chromium 141 SwiftShader WebGL2, existing residential street fixture at 16:15 post-rain with identical camera/lighting/stream configuration. The published baseline was `da4136b`. Candidate capture was taken on that checkout with the changed native module (SHA-256 `5ac21a020f9934bdddfdfdfab9f8b95589c334a31741a5290d6bcee42cb6ee04`). Both used driver SHA-256 `c45db13bb213b01d5c9894ff60b0b85a389851c265b18f495419e19ca67a9e52`.

| Paired capture | PNG SHA-256 | Draws | Triangles | Visible geometry bytes |
| --- | --- | ---: | ---: | ---: |
| Before | `88b13f7643070c1f01ec9b9bb01fbe5cfebfd4ef9b99d935ad073882be2c637e` | 271 | 191,878 | 18,347,100 |
| After | `d439e32e068d43bb2869b3141b1bc63cd87146feb2046e4a2e2f81562967900b` | 271 | 191,878 | 18,347,100 |

All 114,155 changed pixels fall within the head crop [700,100–1240,640). The separate native motion capture exercised walk, turn, sprint and crouch on the existing controller and produced its 15 diagnostic checkpoints. These are visible/workload comparisons, not physical-GPU results. Exact public audit: 450 files, 31,172,284 bytes, manifest `a64dfbb07e495ee4eb236d35f317d2a0cd1f545d4b3e93b7e1a2d612a2946036`. This pass does not establish REF022 parity; the chunky hair silhouette, eye and mouth detailing, hands, and garment folds remain open.

## Phase VIII: survivor hand and sleeve join

Subtly tapered fingertips and adjusted the relaxation of each finger on the existing hand bone; the back-of-hand ridges and nail tones stay inside the existing skin mesh. Between the published face pass and this fitting the largest skin displacement was 2.26 mm, limited to the two existing hand bones. Vertex count, indices and skin weights did not change. Infected variants 1–7 are unchanged. The canonical HD-01 sleeve already has a knitted band. The survivor no longer layers a second rigid sleeve and raised ribs over it, which produced jagged dark shapes when the bands intersected. The turned inner facing is bound to the same wrist joint as the hem; the outfit's existing equipment and collision are unchanged.

The matched native 1920×1080 motion hand study used the same gameplay state, all joint positions, camera, projection, lighting and renderer settings. Baseline runtime is `2f57664`; candidate was built from that checkout with `civilian.mjs` SHA-256 `345bc00e1db094bd4c1c8310cb4f7cd1b3f31bf93a02ddea38f3768b0b57fd4e` and `shoulder.mjs` SHA-256 `ed9c859e59599ced9e8f6794fca5e73243fc90d7b12ae024bd9887c3e6d40781` (source). The visible change is cleaner where the far sleeve meets the wrist; the surviving hand still needs more organic skin and joint detail.

| Matched hand study | PNG SHA-256 | Draws | Triangles |
| --- | --- | ---: | ---: |
| Before | `57b479ff62070b4c770b1d2837b1aa87f5872e0386fc2e75cd4691eb4f7d4b37` | 368 | 243,096 |
| After | `bc5174da73b456882df8f5d913ffd9b015255fcbe22d054d9dba8cb26fa64ac9` | 368 | 242,736 |

Public audit: 450 files, 31,172,955 bytes, manifest `15b7a045b1769a57f4fafb06cfc1e5a5a8af0e9904146811f78994779ce354ed`. The geometry count is a renderer workload measurement, not physical GPU acceptance.

## Phase VIII: infected civilian face, hair and clothing

REF023 made the largest local mismatch clear: the old civilian face had flat cheeks and a sharply painted mouth, with detached-looking hair over the temples. This pass adds sunken cheek planes, irregular skin tone, a muted gaze and a small off-axis mouth opening. The existing native hair ribbons sit closer to the scalp, and the existing civilian shirt batches have restrained, uneven wear instead of a uniformly tinted chest. Preserves the original six outfit selections, rig, draw batches, simulation, collision and animation. The survivor representation is unchanged. Forge World regenerated only the measured infected authoring-pose size, 0.615 × 1.766 × 0.307 m instead of 0.615 × 1.770 × 0.318 m; the player collider, site sizes and placement are unchanged.

Native 1920×1080 WebGL2 with Chromium 141 SwiftShader, comparing `fe2a9e6` with the candidate from that checkout. All three studies matched camera, weather, resolution, actor state and geometry workload. The candidate SHA-256s are `f0971ff02c4bd7ca99a313eaf9a01f178234f4f9b6bbacadfb475aca015e4b3e` (civilian) and `2b57968ad7bd64ae40196a78bf65fa4c11f8dd3620c6af62c450ec9e7fb31763` (infected owner).

| Study | Before PNG SHA-256 | After PNG SHA-256 | Draws / triangles, unchanged |
| --- | --- | --- | ---: |
| Close | `500416d0cd66c0f10810e54330b4b180be17cbbbdaed605f1fc1c7688676a493` | `09c568d7c0affe3707d8afd25504c8322b9682667f524f904d07932a1d90f540` | 322 / 162,552 |
| Motion A | `e6b3795705f2659de971f61db8ae2eb12730a8fcad300b1da63ef50c824e0933` | `76f3a506e123fea5af78a1542d9217ddedfc25c07a49f5feb6c9f57f87289e7b` | 517 / 221,630 |
| Motion B | `5cfceb2e15fcd427efad6260b5b4dcf68861aa76ab320fb4162b4ced8413ead9` | `719eca4067807267bc89b0eceaa76d7a407d45ae53ed25c6e4277b401e38e749` | 601 / 225,927 |

Public audit: 450 files, 31,174,209 bytes, manifest `b2274493631f00a29452d65d9dabd81415802b7de290796bc8190d4054caa347`. The face and temple changes are visible, but broad hair shapes, hand finish and detailed fabrics still fall short of the reference. This is not reference approval or physical GPU acceptance.

## Phase VIII: near-field handheld torch

The legacy AA torch washed out a hard disk on the E01 cabinet at arm's length. A host-only optical adjustment softens the hotspot when the held torch's conservative cutoff falls inside 1.70 m. It leaves the donor, emitter direction, cutoff geometry, batteries, stored lamps and long-range beam unchanged. A brighter casing trial was rejected: it barely lifted the casing and added a submission.

Reproduce with the opt-in `node tools/qa/silent-tour.cjs workshop-torch` at High, 01:00 simulation time. Both 1920×1080 images used the same seed, game camera, fixture, light instance and renderer. On the same cabinet crop (x 930–1214, y 550–801), near-white pixels (any RGB channel ≥245) fell from **13,035 to 7,851**; the texture was still readable, with no room-wide fill added. Conservative cutoff was 1.09748 m and the angle 10° half-width before and after. Both captures used 551 calls, 317,968 triangles, one spot and zero portable shadows. This is a close-range exposure correction, not a material-parity or hardware sign-off.

- Before (`33339b0`) PNG SHA-256: `757e0f21a14a57bce7b78fd4157e1b8ce2860d60f03744b6e786fc4025bc4f8c`.
- After PNG SHA-256: `a55f20b237fad9c57fe8c821a4e5c2da6d9ec5dec16a92fac88194a7b57789c8`.
- Exact audited public bundle: 450 files, 31,174,583 bytes, manifest `07471a85ccdcd78c961aba52edf98a2106cfecbc0c288be593efd66e35be2e90`.

## Phase VIII: woodland trail fern detail

The near fronds in the woodland route grew conspicuous triangle flags rather than low, tapered leaflets. The dry fern batch now uses swept leaflets with a darker fold and six stems instead of seven. It is still one draw per resident edge cell. Direct comparison over all twenty dry and wet edge cells verified unchanged instance transforms, instance colors and floor geometry; wet sedge geometry is unchanged as well. No authored tree position, trail width, terrain, navigation, placement or collision changed.

Matched High 1920×1080 native `forest` route at 16:15 post-rain: identical camera, seed, weather, site list and stream readiness. **254 draws both; 385,107 → 382,881 triangles**. Dry source batch falls from 126 to 120 triangles per instance. The close understory reads more naturally; wider canopy silhouette and density still fall short of REF018.

- Before `a267ce4` PNG SHA-256: `464f3475b21dfc65146f7f9ad4146d4430e5000e4dd99374db33b51ba651f943`.
- After PNG SHA-256: `3a9782c108de759ff1df4ee194d4ca8387253f26a3cbf304cfc9932554c409a0`.
- Exact public audit: 450 files / 31,175,072 bytes, manifest `3a56a4c7a06b52ef237df114f6d68cf98ff67e09075639ae7808ab75af428599`. Workload only; no hardware acceptance claim.

## Phase VIII: estuary optical filtering, not a solver change

The V100 estuary banks still showed ruler-like bands at grazing angles, especially in the 5.415 m/s gust view. This pass filters the **rendered normal** with distance and incidence angle, moderates highlight roughness, and breaks up the regular world-space silt bands. It does not change displacement, level, coastline, culverts, currents, foam transport, crocodile impulses or any playable boundary. It uses the existing Three.js water material without another mesh, texture, render pass or physics step.

Matched High 1920×1080 native studies used the same camera, frame seed and weather. The patch reduced mean absolute row-to-row luminance change in a fixed water-only strip (x 960–1359, y 178–282, mean on 8-bit Rec. 601 luma): bank **16.133 → 8.755**, gusts **19.225 → 11.714**. This is a local banding proxy, not a global fidelity score. The shallow bed and local displacement remain visible.

| Matched view | Before PNG SHA-256 at `a903961` | After PNG SHA-256 | Draws / triangles unchanged |
| --- | --- | --- | ---: |
| Bank | `08b7ce5dfc46ee81dac4b2c239b258e6026e8c6b273069060574ae208ec37eb5` | `6d34a02dd09b58e12c19548a911ac15703c19a127b98ab3fbfe92db7099314a2` | 33 / 80,961 |
| Gusts | `3e4d0ba4ef58e8b846c55cb3d1bd71d5ebd6ade6af6a1c7e60d2b9972ecbce1a` | `57cce481344d499084bb720bc5ea929f5e8ccdbdf82b8eae1e7b9efdac0398d7` | 33 / 81,411 |
| Shallows | `5974041cf6deb5e688a352173fb48cdd2833a6aa0d30a904e668bbdb2c604468` | `fc33c5a16b835418b12972c88c94cca30c6f76303488dd44b4a853efd0574f77` | 34 / 51,555 |
| Calm | `1ddf0b450a78d4992911185eaa909c1caf44401464499f3942c7131ddb6b92fe` | `9ccde9e4eb762cfbadda3115cb5c9de2b46784cbd178d58ad46c468b7b25def3` | 33 / 80,511 |
| Squall | `1d4c6da3514a3b3b1a494b0b33692ab3500320152cf9cd1c2f125489f23f0101` | `672fbbb57a508173a38bfe133934d9a8c938740c530747917f27523bc861a2aa` | 34 / 80,961 |
| Wildlife | `dbbda02cf3f17968f0fb3e0fc8ea6f1a30fcff9698606d955810243941a2ec62` | `d025a8ea03627e26d181f74d0f41f42744d66b1759998c44bb2dc90b728666a8` | 20 / 45,446 |
| Outflow | `a2364c35bd8e07c93df8bb48337e8dcfa412dc6498578893e5803e72693adc8c` | `473669c62bfd4c0c81ee3417930635c2fb4d0983a42d3132d27c16a239eba4cd` | 268 / 285,277 |

All seven paired captures retain the original hydraulic and wildlife diagnostics (excluding wall-clock timing counters).

Exact public audit: 450 files / 31,175,349 bytes, manifest `e51aadcfa21bbcd74d8a9942dceb4b0028ebb897009b8112669608ca17699349`. The distant bank treatment and broader REF020/021 composition are still separate work; no physical GPU acceptance.

## Phase VIII: C01 exterior plaster and glazing

The clinic's blank masonry read as a uniform block. A metre-scale exterior plaster variation and irregular splash marks now shade the existing walls; neither affects the clean inner faces. The existing glazing borrows a restrained sky/ground tint from the active hemisphere light while keeping its previous angle-dependent opacity, depth behavior and power wiring. This is an approximation, not a scene reflection. No façade geometry, texture or light source was added.

Direct factory comparison with `212ac2f` found identical C01 size, entry, colliders, rooms, furnishing positions and navigation surfaces with the glazed leaf both open and closed. The generated M68 changes only the extension module's source digest. In the three matched native 1920×1080 High views, the baseline C01 renders used `a903961`, before the unrelated estuary shader change; identical cameras, weather, streaming and wall geometry were registered. The candidate adds one shader program in each view, no textures and no draw submissions.

| View | Before PNG SHA-256 | After PNG SHA-256 | Draws / triangles unchanged |
| --- | --- | --- | ---: |
| Clinic apron | `683062b806e7203337b426048a61e5a0e07d8d694899e3ad4a7f5728b3ba90ef` | `51012e4ef66eda62d68764ec34910f0c65fc15c2399091418089abbe57cb56bf` | 519 / 216,217 |
| Reception | `a4040b705b474ae9034815b6cbf9aa300ce120ed06da2ec550b9f77002fea8c1` | `b2748ef19f43ab51f9f945ee99e57ba338e9bc69c15ff8cd18164ef112c72371` | 413 / 175,515 |
| Street | `a6e8e694e8e748857533f42037de86bb4b0a4eb548640408d08fb2f0d9cd4130` | `12ba2bf559d680ab79b58209e2bd4914cb2de64bcbd2e93d0ce186cd84e9d2e7` | 475 / 224,306 |

Public audit: 450 files / 31,177,063 bytes, manifest `2531f44e1a7ac0caa146220be154b0f82f712339ce522db45c3503fc72c9c49b`. The plaster change is deliberately quiet. Reception furniture and fixture variety and the wider REF011/012 composition remain unresolved.

## Phase VIII: A01 woven rug and curtains

Four existing A01 window anchors now use shallow, continuous linen folds instead of rigid strips. Muted woven diamonds soften the solid red field of the existing living-room rug, with a more faded centre and the original border. This uses the same single parcel-trim batch and no texture, light, fixture or prop. Anchor layout, collision, door/window state and furnishings are unchanged. The rest of the room, especially furniture variety and daylight, is still well short of REF007.

Matched native High 1920×1080 tests used the same camera, readiness, light and weather. The apartment landing serves as an unaffected control and is pixel-identical. The new folded trim removes 192 triangles; the patterned field adds 220, for 28 net. No draw counts, textures, or program counts increased.

| View | Before PNG SHA-256 at `27ad650` | After PNG SHA-256 | Draws / triangles |
| --- | --- | --- | ---: |
| Living | `5415867596f027042b1698a5425e43e37fcf068d8baa7f5c94951f57982bb60b` | `0a613f489af24f24df95706cebdffb307101c1b0ff473004148e3b7319a47c1d` | 724 / 514,042 → 514,070 |
| Kitchen | `0fc62ab3d6fd25b8bf0b77a82315ad9bd7f881d4fc252cbe3a621d965e439b81` | `34db5dbf2ddc5f600645a6f87aae580d13b9880bad442148fcbba5dd997aebdb` | 441 / 390,928 → 390,956 |
| Apartment landing | `33a5c5ffd0dde553b1085f67e78e6840c40dae8627ff5acafbe5dd3d5e9e9f7a` | same | 711 / 732,194 |

Public audit: 450 files / 31,178,122 bytes, manifest `4cb2ee6608eacbf775981f4d0f7cfe38aa69985bc0bf992221d15f1764f7f24f`. Draw and triangle measurements in these High views do not certify performance on physical hardware.

## Phase VIII: D01 sales tile and entrance notice

The D01 sales tile now has warmer worn paths and softer grout contrast rather than a cold, uniform checkerboard. The adaptation uses the original albedo, normal and roughness maps; no slab, wall, floor level, door route, stock quantity or merchandise fixture moved. At the entrance, the existing store-hours notice is 39 cm farther along the same wall bay so the mullion no longer bisects it. The material remains local to D01 and uses the existing draw batches. No new lighting or visible stock was added.

Matched High native 1920×1080 under the same weather, camera, sites and lighting retained all draw, triangle and texture counts; there is one additional shader program. Each sampled view still registers 927 native market slots. Separate native state tests covered fully stocked, partially depleted and empty shelf presentations and confirmed that restoration uses the original inventory ledger. The test exercises simulated stock state, not every aisle's appearance while playing.

| View | Before PNG SHA-256 at `24670db` | After PNG SHA-256 | Draws / triangles unchanged |
| --- | --- | --- | ---: |
| Entrance | `362987ecbdf766acda1950129fc1e802b93fc5b230a5c8862c4cf6c1a4a9b925` | `4d4307e271b3bd744f5e53ca419037f0c187a39a6c034112e5a59c665654849d` | 454 / 349,928 |
| Aisle | `7043bceefb22bd0fbb318bd2057256fd124b8c47a356c2626fb799c5fda063c5` | `ac2293e320008566dfe1376527c3c121090f13376b7eefbec8ae0b4d0718c2a9` | 440 / 527,401 |
| Shelves | `d7282f6a76242d383ec7ac875239b96286ae0a57b56e003ebc67e61c1ddd9e89` | `2a44506ea5eccd53592b6aa129940ff8c58033eafcf24c97030f7a8892721b2f` | 283 / 347,870 |

M68 regeneration changed only the market adapter source SHA-256, not the authored floor or geometry. Exact public audit: 450 files / 31,179,589 bytes, manifest `9a9613ef7de0c8ac2fc10f2383ff4a48969e4ee650f378ff7781fa8c8ae1a10e`. The worn tile and notice do not resolve the sparse stock composition or broad REF013/014 forecourt and interior differences, and software-rendered workload is not physical GPU certification.

## Phase VIII: E01 galvanized workshop cladding

E01's exterior now reads as painted, weathered galvanized sheet rather than a nearly black bare conductor. The host-only finish reuses the donor albedo, roughness and normal maps and is shared across shed LOD rebuilds by the existing utility factory. It does not affect the archived donor, standalone variants, sectional doors, roof envelope, collision, anchors or power state. The unchanged utility tests exercised the bay, personnel and office routes, restoration and independent F01 gate/cabinet state; the new test verified source-map identity and exactly one factory-owned material disposal.

Matched 1920×1080 native WebGL2 captures at 16:15 kept camera, weather, active sites, ready state, geometry, textures, shader programs, draws and triangles identical. The F01 capture also sees the far E01 facade; pixel differences in that shot end at the workshop's silhouette, outside the utility compound.

| View | Before PNG SHA-256 at `24670db` | After PNG SHA-256 | Draws / triangles unchanged |
| --- | --- | --- | ---: |
| Service bays | `d84b1350ce3596b9cb535952a851085411e90aed345861d9d3a0eb2edab989de` | `1468c4f628f29c994c3134bbe935a1b314ae5c9d2a9ff42a0f8259d38c52737f` | 950 / 312,094 |
| F01 view with E01 in background | `8e280994537ac3f75f5df4799d95403a88f32352a7868e57f89e6785ffcc0e1d` | `fb2ea4d883ed5d8098163c1d9c32f2776bdcc047a7db4153c1289baa5525e4a5` | 500 / 314,789 |

Public build: 450 files / 31,180,307 bytes, manifest `9f9aef237b86e88e643da609a384765bf7ea5c9ec00dc4977b1687a36628047b`. Forge regeneration was limited to the utility adapter checksum. This is a coating correction, not REF015 composition parity: workshop worktops and tools still lack tonal separation, and the scene does not establish physical GPU performance.

### E01/F01 integration after `06d8f84`

The utility slab now has muted wheel wear through the gate and uneven runoff around the existing cabinet row. This is a shader on the one existing slab mesh, with no added geometry, textures, lights or interactive entities. It leaves gate travel, pad elevation, cabinet positions and saved power state unchanged. Each site incarnation disposes only its own finish material; the original maps remain factory-owned across reload.

| Matched view | Before PNG SHA-256 | After PNG SHA-256 | Draws / triangles, unchanged |
| --- | --- | --- | ---: |
| E01 service | `1cd05c5cb77b79af43d9e0c71ad67fd5023f3c25490bd534719b6d5757ed0f16` | `71e275814d4038e87cbaf836b0616c8f0a2ff0fcd069087fc36848c0d1e6aa2c` | 950 / 309,218 |
| F01 utility yard | `6240a66a41e98da4df51d935fbe23573ee296611c1137d18f0f96c10387faa52` | `382b0d34c9e38d72831ca9cfd0840a2bbd8877cf1d25ee766b38122c9a5f51c6` | 500 / 317,425 |

Both views retained the same gameplay, camera, weather, texture counts and geometry and used one additional shader program. This exact candidate passed 809 tests, the public artifact audit (450 files / 31,194,471 bytes, manifest `7d27950ffa4339b29988d03f762890c9ed2125cf0463adba68cc58cd3d659ec8`), and all nine pinned Low software render-work checks (profile SHA-256 `0f35a07a727ae56222500da6ecbc76674949e242de2d0aeae83ee7c5c9bc04ea`). The software trace shows stalls; it is workload evidence and does not certify the target GPU. No claim of REF015/016 parity.

## Phase VIII: G01 run soil and fence verge

Retained the original soil map and one existing enclosure surface. Its visual finish now separates worn walking soil from less-trampled margins, with 37 deterministic short native grass clumps in a single existing-style yard batch at the fence. Roots sit on the original run and avoid its passage. No fence sections, door or crop transforms, collision, navigation, animal behavior, egg counts or saved resources changed.

| Native 1920×1080 High view | Before PNG SHA-256 | After PNG SHA-256 | Draws / submitted triangles |
| --- | --- | --- | ---: |
| Hen run | `085415c1b05de568b848d0032355b9709cc094cbf30b8a03fbb13cb2792964d2` | `8d06c325e4eb4758193a06acf864403ac33ddb952752d8fac49be0126ab654f4` | 202 → 203 / 116,236 → 116,458 |
| Homestead | `9ec120c4dd232107444a0ff196495c2adac154a80dfb161fd5cace5490f0229c` | `572adbf22dd67f8bf5ecc5e4ed6d131e60d97d27790ae7878980f15131b03ef4` | 494 → 495 / 251,907 → 252,129 |

Both camera pairs kept actor and flock states, weather and active sites identical. The separate route, ownership and flock regressions passed, along with the full 811-test suite. Public audit: 450 files / 31,198,954 bytes, manifest `8cf64fca30683b31178a9e4cd132b5fce12017128358445e1222c543342be603`. The limited fence treatment does not resolve the broader REF017 homestead landscaping or qualify physical GPU performance.

## Phase VIII: locked nine-camera release comparison at `a457182`

All nine pinned eye cameras retained their positions, time of day, full-HD 1920×1080 WebGL2 output, draw-call and triangle ceilings. All nine fail the historical spatial RGB guard (mean ≤3 and P90 ≤8). This guard records compatibility with an earlier hosted look, not agreement with the newer authoring references; a deliberate visual improvement is not grounds for silently changing it. The acceptance data and thresholds are unchanged.

| District | Mean / P90 | District | Mean / P90 | District | Mean / P90 |
| --- | ---: | --- | ---: | --- | ---: |
| A | 35.583 / 75.667 | D | 20.931 / 54.333 | G | 38.264 / 100.333 |
| B | 13.873 / 33.333 | E | 12.854 / 19.667 | H | 39.238 / 121.333 |
| C | 31.028 / 68.333 | F | 20.632 / 46.000 | I | 53.972 / 154.333 |

Report SHA-256: `3b9deffae4ea13a09f2f2c7814490ee20c8b2b145f56b573c9234b63f3a9e512`. In the diagnostic-only H probe, hiding distant vista vegetation lowered mean RGB deviation from 39.238 to 30.780, still ten times the acceptance ceiling. These visibility probes were restored and do not justify removing trees, changing canonical placement, or gating visual quality by the fixture. The historical visual gate remains red; physical RTX 2050 validation is still separate and open.

## Phase VIII: E01 workbench surface close-up

The existing E01 board now reads as perforated hardboard rather than uniform sheet timber. The worktop finish keeps the donor texture and uses a restrained wear pass near the work edge. The finishes are factory-owned, reuse the same source map across LOD rebuilds, and do not change the workbench or tooling geometry, condition, storage, bench anchor, torch optics or lighting state.

| Native High 1920×1080 | Before PNG SHA-256 at `a457182` | After PNG SHA-256 | Draws / triangles |
| --- | --- | --- | ---: |
| Steel desk detail | `507bf0b185d1b3d20d244f501c105adbb5d68f6f7bef7185f1d2969c011042ac` | `d4c345bbc2b40d975891256ff7711e5b00b37167da7bdb7e5cce0fa2b470b613` | 267 → 269 / 201,902 |
| Handheld torch at 01:00 | `ae6a86f1ce01fe6ccbfce427ab50fb445a0559653eeddd32f38a91d8796ffa28` | `eda99eca29e686f4080d4ba6b05a05de00f33678c9a144ef53a2fb52712a69ca` | 551 → 553 / 320,448 |

The two material splits add two draw calls without adding textures or triangles; both views preserve the sampled camera, scene, gameplay state and lights. All 812 tests and the asset, provenance and Forge checks passed. Public audit: 450 files / 31,200,790 bytes, manifest `8210f44e8766b7778dfd3f82cba7d64c3a298426211ff84808cfe65c9a09b752`. Tool material separation remains limited in low light; this is not a nighttime-lighting or hardware sign-off.
