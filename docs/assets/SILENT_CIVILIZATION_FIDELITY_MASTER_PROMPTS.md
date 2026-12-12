# Silent Civilization — asset fidelity master prompt pack

Baseline: 1749dbf90b17d8c73533314799c3c868174599ec. Scope: 27 reference manifest entries (one blueprint, 26 numbered PNGs), 1480 design records across 21 groups. These are distinct record types, not unique live placements. This pack was derived from the manifest text; PNG pixel inspection and live render comparisons remain pending. Exact paths are recorded source locations, not an assertion that every candidate is live or still exists. 

## Mandatory common master prompt

Work in the existing main checkout of https://github.com/abhivardhan20-coder/projectz; baseline reviewed 1749dbf90b17d8c73533314799c3c868174599ec. Fetch source from the exact paths below at current main, compare against the pinned baseline, and stop on conflicts. Read AGENTS.md if present, docs/design/ART_BIBLE.md, docs/assets/NATIVE_ASSET_FACTORY_CONTRACT.md, docs/assets/ASSET_PRODUCTION_MANIFEST.json, game/data/assets/registry.json, game/data/public-native-registry.json and authoring/references/hillview/reference-manifest.json. Open actual reference PNGs locally, verify recorded SHA-256, and capture matching real render before changing anything. The supplied manifest is descriptive, not pixel-review evidence. Respect owner placement blueprint over concept-art geometry. Preserve original authoring bytes, provenance, stable asset IDs, dimensions, pivots, animation bones/sockets, interaction state, save compatibility, navigation and collision. Maintain Silent Civilization: 21 days after collapse, intact architecture, subdued weathering, physically plausible roughness/metalness, metre-scale textures, neutral daylight, readable shadows; no uniform grime, cartoon outlines or baked illumination in albedo. Reuse native Three.js r170 factories and pooled geometry/materials; no duplicated renderer, simulation, network runtime or new GLB dependency. Keep historical alternatives archived; do not activate candidates or missing assets without proof and rights. Measure close/mid/far silhouettes, dry/wet response, draw calls, triangle counts, texture bytes and streaming disposal; optimize via shared atlases, instancing, LOD and bounded detail. Do not reduce true render resolution to pass. Target RTX 2050 4GB at 1080p, 60 FPS medium/45 FPS heavy; only physical-device measurement can certify FPS. Test actual interactions, door/route clearance, save/load and affected tests, record before/after genuine screenshots from matched cameras, and list remaining deviations. Commit only verified changes to main, no force push, no manual production build/deploy unless expressly requested. If a path is missing, resolve from registry/provenance; do not guess or pretend.

## Reference-by-reference executable prompts

Prepend the common prompt to each stage. Execute shared dependencies once, not independently for every reference. 

### PZ_PLAN — Blueprint

Reference: [`authoring/references/hillview/blueprint/Hillview_Alpha_World_Placement_Blueprint.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/blueprint/Hillview_Alpha_World_Placement_Blueprint.png). SHA-256: `61d278793ea4796ff3476b2c766f348634e699e233d47c4fa193302479a1f9cb`.

Fetch and inspect: [`game/src/world/layout.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/layout.mjs), [`game/src/world/civil-mesh.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/civil-mesh.mjs), [`game/src/world/native-sites.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-sites.mjs). Keep plan and ownership exact: verify parcel outlines, road widths, walkways, terrain grades, entrances, and district positions against approved layout; overlay plan and actual top-down capture. Recorded target: Western slope, 6 houses opposite the apartment pair, southern farm, 6.5 m carriageways and two 2 m walks.  Checkpoints: crossing, street. Associated assets: H04, H03, H05, H01, H02, H06, APARTMENT, CLINIC, MARKET, UTIL_U06, UTIL_U04, CHICKEN_HABITAT. Known deviations: Plan capture is a diagnostic aerial view; the archived parcel overlay is approximate and does not certify all interior routes or exact raster coordinates.

### PZ_REF_001 — Silent Civilization Visual Identity

Reference: [`authoring/references/hillview/visual-identity/PZ_REF_001_Silent_Civilization_Visual_Identity.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/visual-identity/PZ_REF_001_Silent_Civilization_Visual_Identity.png). SHA-256: `3c397fc0ef15960b381e94d0f01f9bdca925e8f7480d796bcf6db064803e1bc4`.

Fetch and inspect: [`game/src/host/world-lighting.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/world-lighting.mjs), [`game/src/host/atmosphere.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/atmosphere.mjs), [`game/src/world/native-vista.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-vista.mjs). Build coherent atmospheric depth through haze layers, sun elevation, canopy density, warm roof albedo and neutral grading; compare overview and shoulder view without changing geography. Recorded target: Oblique view, continuous canopy, warm roofs, low glancing light across intact blocks. Visual identity only; do not derive geography from this image. Checkpoints: crossing, street. Associated assets: resolve from registry and consuming files. 

### PZ_REF_002 — Hillview World Overview

Reference: [`authoring/references/hillview/world/PZ_REF_002_Hillview_World_Overview.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/world/PZ_REF_002_Hillview_World_Overview.png). SHA-256: `d37161ce56c50e5845515dbd195433429e5f978e9b1bd582f714cba5b3d140f0`.

Fetch and inspect: [`game/src/world/layout.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/layout.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs), [`game/src/world/district-b-exterior.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/district-b-exterior.mjs). Preserve all plot IDs and floor counts; refine tree belts, paths, courtyards, roof variation and bank transition; use plan-relative aerial evidence. Recorded target: North-up gridded streets, mirrored courtyards, tree belts and irregular east bank. Oblique/aerial source art is not a survey. Use the original blueprint for geometry. Checkpoints: crossing, court, farm. Associated assets: H04, H03, H05, H01, H02, H06, APARTMENT, CLINIC, MARKET, UTIL_U06, UTIL_U04, CHICKEN_HABITAT. 

### PZ_REF_003 — Central Intersection

Reference: [`authoring/references/hillview/world/PZ_REF_003_Central_Intersection.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/world/PZ_REF_003_Central_Intersection.png). SHA-256: `8d04a2d7cdf4b7a9a54b3dc3887f4ea4de7e9f37efc37e5f46cecc06d543d525`.

Fetch and inspect: [`game/src/world/modular-roads.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/modular-roads.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs), [`game/src/world/traffic-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/traffic-dressing.mjs). Refine asphalt patching, stop bars, traffic mast silhouettes, curb drainage and weather-dependent reflection; do not add unapproved storefronts. Recorded target: Shoulder under traffic arms with warm grazing sun, broad wet crossing, cool distance. Do not reproduce any illustrative storefronts north of MID; use the blueprint. Checkpoints: crossing. Associated assets: H06, APARTMENT, CLINIC. 

### PZ_REF_004 — Street And Road Materials

Reference: [`authoring/references/hillview/world/PZ_REF_004_Street_And_Road_Materials.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/world/PZ_REF_004_Street_And_Road_Materials.png). SHA-256: `65238f9a731a123e4a0db4ed7e55ba8f82ca53cef50074c6ef51d5e896955716`.

Fetch and inspect: [`game/src/world/modular-roads.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/modular-roads.mjs), [`game/src/world/road-paint-atlas.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/road-paint-atlas.mjs), [`game/src/world/ground-shading.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/ground-shading.mjs). Use physically scaled aggregate, worn lane paint, flush patch repairs, wet roughness modulation and sparse debris along curbs; ensure no slip/collision changes. Recorded target: Wet aggregate and road repairs, fine curb clutter, tree shade, parked vehicle.  Checkpoints: street. Associated assets: resolve from registry and consuming files. 

### PZ_REF_005 — Residential District

Reference: [`authoring/references/hillview/residential/PZ_REF_005_Residential_District.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/residential/PZ_REF_005_Residential_District.png). SHA-256: `24b7ef7ec47e0d8e75cdca640ad885000b3d63877ea02ecb99ad2eeb7a0bdf4f`.

Fetch and inspect: [`game/src/world/native-sites.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-sites.mjs), [`game/src/world/yard-landscape.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/yard-landscape.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs). Distinguish six homes via roof geometry, believable fascia, sill depth, window frames, garden boundaries and driveways; keep footprints and entrances fixed. Recorded target: Two ranks of three differing roofs, driveways, garden edges, parked cars. Roof labels are reference annotations, not world signage. Checkpoints: porch, street. Associated assets: H04, H03, H05, H01, H02, H06. 

### PZ_REF_006 — A01 House Exterior

Reference: [`authoring/references/hillview/residential/PZ_REF_006_A01_House_Exterior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/residential/PZ_REF_006_A01_House_Exterior.png). SHA-256: `dc40c9cabb93e33cd7b013f19523be99f62c603b5b06549cce39f12a946cbe8e`.

Fetch and inspect: [`game/src/world/native-sites.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-sites.mjs), [`game/src/world/yard-landscape.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/yard-landscape.mjs), [`game/src/world/climbing-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/climbing-world.mjs). Refine porch posts, roof tile seams, glazing reveals, gutter/downpipe junctions, foundation contact, planting and front walk; test door and porch traversal. Recorded target: Gabled porch, tile courses, glazing, connected walk and deep planted frontage. Source art may include overlay graphics; not an approved UI reference. Checkpoints: porch. Associated assets: H04. 

### PZ_REF_007 — A01 Living Interior

Reference: [`authoring/references/hillview/residential/PZ_REF_007_A01_Living_Interior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/residential/PZ_REF_007_A01_Living_Interior.png). SHA-256: `7555a80ec315e9f31e1926ce393b09c30e777be3263843d7297efdc4837ffa71`.

Fetch and inspect: [`game/src/world/home-furnishings.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/home-furnishings.mjs), [`game/src/world/interior-detail.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/interior-detail.mjs), [`game/src/world/oak-kitchen-placement.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/oak-kitchen-placement.mjs). Refine upholstered seams and compression, wood grain, appliance finishes, handles and daily-use clutter with coherent window illumination; preserve loot and circulation. Recorded target: Worn wood, textiles, domestic objects, warm side light from real windows.  Checkpoints: kitchen. Associated assets: H04. 

### PZ_REF_008 — A01 House Cutaway

Reference: [`authoring/references/hillview/residential/PZ_REF_008_A01_House_Cutaway.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/residential/PZ_REF_008_A01_House_Cutaway.png). SHA-256: `7f612033b3ade7f75f4466581d1a10fe5c6952bc283cc90c4ddc08d5caebddce`.

Fetch and inspect: [`game/src/world/native-sites.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-sites.mjs), [`game/src/world/home-extra-placement.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/home-extra-placement.mjs), [`game/src/world/home-furnishings.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/home-furnishings.mjs). Improve furniture-scale fit, room boundaries, bathroom and laundry plumbing, garage junctions; verify actual roof-off plan and walking paths, not illustrative extra rooms. Recorded target: Roof-off garage west, open domestic core, laundry, bath and east bedroom. Use the original A01 plan for room count and partitions; do not adopt illustrative extra rooms. Checkpoints: kitchen. Associated assets: H04. 

### PZ_REF_009 — B01 B02 Apartment Courtyard

Reference: [`authoring/references/hillview/apartments/PZ_REF_009_B01_B02_Apartment_Courtyard.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/apartments/PZ_REF_009_B01_B02_Apartment_Courtyard.png). SHA-256: `70a27e73e1a3db150fb111ec502f00f5ecc560a4ef8dede5756deae26ec87de3`.

Fetch and inspect: [`game/src/world/apartment-hillview.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/apartment-hillview.mjs), [`game/src/world/district-b-exterior.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/district-b-exterior.mjs). Improve balcony depth, rails, facade bays, entry recesses, path edge details, tree and seating; verify opposing entrances and floor counts. Recorded target: Opposing balconies, recessed entries, paths around a central tree, bikes, benches. Use the blueprint and approved floor counts, not the perspective in this image, for massing. Checkpoints: court. Associated assets: APARTMENT, architecture.apartment.factory. 

### PZ_REF_010 — Apartment interior and circulation

Reference: [`authoring/references/hillview/apartments/PZ_REF_010_B01_Typical_Floor.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/apartments/PZ_REF_010_B01_Typical_Floor.png). SHA-256: `d536cde21f34791977669ff10f307657a201df7713da624077d1423c3da76a9a`.

Fetch and inspect: [`game/src/world/apartment-hillview.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/apartment-hillview.mjs), [`game/src/world/apartment-loot.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/apartment-loot.mjs), [`game/src/world/site-view.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/site-view.mjs). Refine apartment finishes and furniture, stairs, landings, handrails, corridor and balcony thresholds; verify every accessible route and door swing. Recorded target: Four furnished units, center stairs, shared corridor and outer balconies. The plan page top holds the shared stairs. Use the blueprint, not the illustration, for wall dimensions, exact doors and plumbing. Checkpoints: landing. Associated assets: APARTMENT, architecture.apartment.factory. 

### PZ_REF_011 — C01 clinic exterior

Reference: [`authoring/references/hillview/medical/PZ_REF_011_C01_Clinic_Exterior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/medical/PZ_REF_011_C01_Clinic_Exterior.png). SHA-256: `8ea2dc18651fb71dcc3c483cea8a8867efb01d0032339852f759d3a021eafbf0`.

Fetch and inspect: [`game/src/world/district-extensions.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/district-extensions.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs). Use credible clinic signage, window framing, plaster microtexture, canopy drainage, marked parking and accessible threshold; do not alter plan. Recorded target: Low ivory shell, projecting entry, medical sign, glazing and marked parking. Reference for facade and outdoor materials. Do not infer tenant signage, sustained power or exact ramp dimensions from art. Checkpoints: clinic. Associated assets: CLINIC. Known deviations: The current clinic has the cross, entry accents and apartment backdrop. Its approach remains grass-dominant, and the facade reads flatter than the glazed vestibule and planted forecourt treatment. Keep the approved footprint, entrance and accessible route.

### PZ_REF_012 — C01 clinic interior

Reference: [`authoring/references/hillview/medical/PZ_REF_012_C01_Clinic_Interior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/medical/PZ_REF_012_C01_Clinic_Interior.png). SHA-256: `1a817d219f8294dcd9bfa7415e568dbdee9f5b910e4ba6017f23374ca9842f16`.

Fetch and inspect: [`game/src/world/clinic-medical.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/clinic-medical.mjs), [`game/src/world/medical-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/medical-world.mjs), [`game/src/world/district-extensions.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/district-extensions.mjs). Refine reception desk, clinical vinyl, upholstery, exam fixtures and medical packaging; preserve usable doors, exam clearances and loot identity. Recorded target: Clinical vinyl, fabric seats, interrupted reception desk and exam-room supplies. Fixture placement and powered lighting are illustrative; C01 blueprint and approved power rules win. Checkpoints: reception. Associated assets: CLINIC. 

### PZ_REF_013 — D01 supermarket exterior

Reference: [`authoring/references/hillview/commercial/PZ_REF_013_D01_Supermarket_Exterior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/commercial/PZ_REF_013_D01_Supermarket_Exterior.png). SHA-256: `c329ac65099b984a3e51f92f3b3a21d983e05103d666b8b9a43b4d8cfcf5f583`.

Fetch and inspect: [`game/src/world/market-hillview.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/market-hillview.mjs), [`game/src/world/traffic-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/traffic-dressing.mjs). Refine ribbed metal, fascia, entry mullions, trolley corral, loading approach and damp parking; verify public/service separation. Recorded target: Ribbed metal, red fascia, trolley corral, glazed doors, damp lot and loading approach. Marketing signage and storefront materials only; D01 blueprint controls apron, east parking and loading geometry. Checkpoints: parking. Associated assets: MARKET, retail.market.factory. 

### PZ_REF_014 — D01 supermarket interior

Reference: [`authoring/references/hillview/commercial/PZ_REF_014_D01_Supermarket_Interior.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/commercial/PZ_REF_014_D01_Supermarket_Interior.png). SHA-256: `de0383f8bd94a534948a19c122429c581dc536e471fa20708485c2d600e0b385`.

Fetch and inspect: [`game/src/world/market-retail-r02.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/market-retail-r02.mjs), [`game/src/world/market-shelving-plan.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/market-shelving-plan.mjs), [`game/src/world/interior-detail.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/interior-detail.mjs). Refine shelves, package silhouettes, irregular depletion, produce, cooler glazing and three tills; share atlases and preserve item identities. Recorded target: Stocked rows punctuated by gaps, produce, rear coolers, three tills, storefront light. Use the D01 drawing for lanes and navigation. Do not infer powered displays or real loot contents from art. Checkpoints: aisle. Associated assets: MARKET, retail.market.factory. 

### PZ_REF_015 — E01 maintenance workshop exterior and interior

Reference: [`authoring/references/hillview/workshop/PZ_REF_015_E01_Maintenance_Workshop.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/workshop/PZ_REF_015_E01_Maintenance_Workshop.png). SHA-256: `1ddb4debcf2f2fbd910664e500de485a2d167f6f788eaa3a4fcab72071a9ab66`.

Fetch and inspect: [`game/src/world/utility-hillview.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/utility-hillview.mjs), [`game/src/world/workshop-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/workshop-world.mjs), [`game/src/world/workshop-detail.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/workshop-detail.mjs). Refine steel bays, bench edges, vice/tools, oil stains, parts storage and floor markings; keep functional bay and tool interactions. Recorded target: Open steel bays, task benches, floor markings, oily concrete, stored parts. Reference for garage threshold materials and furnishing. Use E01 drawing for aisle and service bay locations. Checkpoints: garage. Associated assets: UTIL_U06. 

### PZ_REF_016 — F01 utility infrastructure

Reference: [`authoring/references/hillview/utilities/PZ_REF_016_F01_Utility_Compound.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/utilities/PZ_REF_016_F01_Utility_Compound.png). SHA-256: `0fb5b8394843ada4668c51cb349ab8e863e57b67b6746a5fdd6e1c7e6f2517fc`.

Fetch and inspect: [`game/src/world/utility-hillview.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/utility-hillview.mjs), [`game/src/world/utility-props.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/utility-props.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs). Refine fence wire, insulators, cabinet hinges, conduit, pole bases and overhead line sag; preserve power system and clearances. Recorded target: Chain-link service gate, insulators, steel cabinets and overhead lines. Visual equipment spacing is illustrative; not electrical or service-clearance design evidence. Checkpoints: gate. Associated assets: UTIL_U04. 

### PZ_REF_017 — G01 farmhouse and chicken habitat

Reference: [`authoring/references/hillview/rural/PZ_REF_017_G01_Rural_Property.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/rural/PZ_REF_017_G01_Rural_Property.png). SHA-256: `26ff4f6e6ca7f6b7718ebd718ea66491f08b0abd52dd3821995cac0839d6c7b4`.

Fetch and inspect: [`game/src/world/district-extensions.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/district-extensions.mjs), [`game/src/world/hen-r08-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/hen-r08-world.mjs), [`game/src/world/town-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/town-dressing.mjs). Refine coop slats, timber end grain, soil beds, chicken plumage and farm props; preserve animal state and enclosure collision. Recorded target: West house, weathered timber coop, feeding hens and east cultivated beds. Official farm, coop and plot boundaries come from the blueprint; chicken pose is illustrative. Checkpoints: farm. Associated assets: H03, CHICKEN_HABITAT, animals.poultry.chicken-r08. 

### PZ_REF_018 — H01 realistic woodland environment

Reference: [`authoring/references/hillview/woodland/PZ_REF_018_H01_Woodland.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/woodland/PZ_REF_018_H01_Woodland.png). SHA-256: `6f3367c6cf03f22c6496a74e45d5c6fac37dc578d50a250243956698ae5a7a9e`.

Fetch and inspect: [`game/src/world/hillview-terrain-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/hillview-terrain-dressing.mjs), [`game/src/world/native-vista.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/native-vista.mjs), [`game/src/world/natural-ground-clutter.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/natural-ground-clutter.mjs). Use irregular branch architecture, species-specific bark, canopy gaps, roots, leaf litter and grounded ferns; test slope placement and LOD silhouettes. Recorded target: Backlit conifers, ferns, broken canopy, branches and exposed roots on sloping ground. Native asset art target, not permission to erase or reposition approved vegetation. Checkpoints: forest. Associated assets: G34, G35. Known deviations: The sampled runtime frame shows an open brown clearing and dark, fairly continuous foliage on the left. The reference calls for a layered near canopy, richer understory and dappled shade; close-range foliage remains a separate review from the passing software budget.

### PZ_REF_019 — Vegetation system realism sheet

Reference: [`authoring/references/hillview/woodland/PZ_REF_019_Vegetation_Visual_Standards.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/woodland/PZ_REF_019_Vegetation_Visual_Standards.png). SHA-256: `b58f25eadc784d0c7bd74b1495dc4270eac84105edd531ed6ffecfefc82a2834`.

Fetch and inspect: [`game/src/world/hillview-terrain-dressing.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/hillview-terrain-dressing.mjs), [`game/src/world/shrub-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/shrub-world.mjs), [`game/src/world/climbing-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/climbing-world.mjs). Improve age/size variation, leaf shapes, bamboo nodes, branching and undergrowth strata; keep seeded selection, pooled rendering and wind continuity. Recorded target: Age variation, segmented bamboo, open shrub silhouettes, ground cover at several distances. Specimens and LOD silhouettes are illustrative; confirm species and all points of integration in canonical data. Checkpoints: forest, street, bank. Associated assets: G33, G34, G35, wave2.bamboo-r01.b1-01, wave2.climbing-r02.cv-01-01. 

### PZ_REF_020 — I01 estuary shoreline

Reference: [`authoring/references/hillview/estuary/PZ_REF_020_I01_Estuary.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/estuary/PZ_REF_020_I01_Estuary.png). SHA-256: `70146d3eff18802aed8fd6cccdc35655158e930f2afc5613e2188a8ad2c0957a`.

Fetch and inspect: [`game/src/world/estuary-wildlife-view.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/estuary-wildlife-view.mjs), [`game/src/systems/water/water-system.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/systems/water/water-system.mjs), [`game/src/world/civil-mesh.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/civil-mesh.mjs). Refine bank reeds, sediment gradients, woody debris, outfall geometry and crocodile silhouette; preserve water boundary and wildlife authority. Recorded target: Reeded bank, sediment and submerged timber, low crocodile silhouette and outfalls. Blueprint controls bank shape and drainage locations. A render does not establish depth, hazard or species behavior. Checkpoints: bank. Associated assets: animals.crocodile.factory, L63. Known deviations: The runtime shows the crocodile, sedges and a shallow-water gradient. The shoreline appears straighter and the tufts more repetitive than the reference; the shot does not certify bathymetry or hydraulic behavior.

### PZ_REF_021 — Water physics visual benchmark

Reference: [`authoring/references/hillview/estuary/PZ_REF_021_Water_Physics_Standards.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/estuary/PZ_REF_021_Water_Physics_Standards.png). SHA-256: `e534a138200dd1480cffd7eb80ad8b64094a1a23296ae3e857df3a0627ac8fbf`.

Fetch and inspect: [`game/src/systems/water/water-surface.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/systems/water/water-surface.mjs), [`game/src/systems/water/water-system.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/systems/water/water-system.mjs), [`game/src/systems/water/flood-domain.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/systems/water/flood-domain.mjs). Improve shallow-water color/attenuation, wind ripple scale, localized rain/wake/foam, shoreline contact; no duplicate simulation or global mirror. Recorded target: Clear shallows, wind chop, rain impacts, localized wakes and outfall foam. Static illustration; no physical hydrodynamics, verified shoreline depths or frame-rate claims. Checkpoints: bank. Associated assets: L63, H42. 

### PZ_REF_022 — Canonical player character

Reference: [`authoring/references/hillview/characters/PZ_REF_022_Player_Character.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/characters/PZ_REF_022_Player_Character.png). SHA-256: `7dcb897fff403444af54180506ea3ec6e5d3a33ec62d41899498197172464564`.

Fetch and inspect: [`game/src/host/game.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/game.mjs), [`game/src/assets/characters/clothing/clothing-r01/index.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/assets/characters/clothing/clothing-r01/index.mjs), [`game/src/world/wearable-world.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/wearable-world.mjs). Refine anatomy, facial/hair detail, hoodie folds and seams, shorts, trainers and pack; test rig fit, gait, foot IK, camera and equipment compatibility. Recorded target: Lean youth in a charcoal hoodie, shorts and worn trainers, dark hair and small pack. Character look target only; no approval of a new rig, collision or runtime replacement. Checkpoints: crossing, street. Associated assets: H42. Known deviations: Eight diagnostic turnaround views show the intended hoodie, shorts, sneakers and backpack. Arms and shoulders read boxy, folds and hair/facial forms are less articulated, and straps and fabric response remain simpler than the reference. Static views do not verify gait, hands or combat deformation.

### PZ_REF_023 — Infected character visual standard

Reference: [`authoring/references/hillview/characters/PZ_REF_023_Infected_Character.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/characters/PZ_REF_023_Infected_Character.png). SHA-256: `883a29a9148bdd0cf35cb75aed45e17587b6c8e69ba39312f1fcf9206f5be3b6`.

Fetch and inspect: [`game/src/world/infected-view.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/infected-view.mjs), [`game/src/gameplay/infected-state.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/gameplay/infected-state.mjs). Use plausible civilian clothing, mottled skin, subtle damage and asymmetric posture; preserve locomotion state, capsules and hitboxes. Recorded target: Ordinary weathered civilian, pale mottled skin, slumped shoulder, asymmetric gait. Fictional infected character look and poses only; no rig or medical claims. Checkpoints: encounter. Associated assets: I46, I48. 

### PZ_REF_024 — Official atmospheric consistency sheet

Reference: [`authoring/references/hillview/weather/PZ_REF_024_Lighting_Weather_Consistency.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/weather/PZ_REF_024_Lighting_Weather_Consistency.png). SHA-256: `1d671863640918db88e07e5b1c1d08a31a3cc55bc85632a86bebf7c38e033c79`.

Fetch and inspect: [`game/src/host/atmosphere.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/atmosphere.mjs), [`game/src/host/world-lighting.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/world-lighting.mjs), [`game/src/systems/environment/weather.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/systems/environment/weather.mjs). Compare same camera/time states; tune sky/exposure/sun, shadow softness and wetness consistently with existing weather ownership. Recorded target: Same intersection and player through six lighting states, coherent sky, shadow and road moisture. Revised to use the same central-intersection composition as image 26. Lighting and electrical state are illustrative; verify power availability and camera registration in runtime. Checkpoints: crossing, rain, night. Associated assets: H06, APARTMENT, CLINIC, H42. Known deviations: In the captured c65e5b4 overcast panel rain was zero and cloud cover .947, but retained wetness was .685. The corrected capture fixture chooses a dry front and checks actual rain, cloud cover and wetness. Re-capture this panel on the corrected driver before accepting.

### PZ_REF_025 — PBR material realism reference

Reference: [`authoring/references/hillview/materials/PZ_REF_025_Physical_Material_Standards.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/materials/PZ_REF_025_Physical_Material_Standards.png). SHA-256: `5c84f8846b6fd85fe7d62da426fee564a2c9d3c5b1636c94c609687560f2bf56`.

Fetch and inspect: [`game/src/world/foundry-render.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/foundry-render.mjs), [`game/src/world/modular-roads.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/world/modular-roads.mjs), [`game/src/assets/materials/forge-pbr.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/assets/materials/forge-pbr.mjs). Refine actual scale, periodic normals, material differentiation, dry/wet response and filtered detail; avoid uniform metallic/plastic surfaces. Recorded target: Dielectric aggregate, plaster, tiles, weathered steel, wood grain and contrasting matte fabric. Surface appearance reference, not baked albedo/normal/roughness maps. Checkpoints: street, porch, garage. Associated assets: L66. 

### PZ_REF_026 — The definitive Project Z gameplay screenshot

Reference: [`authoring/references/hillview/gameplay/PZ_REF_026_Definitive_Gameplay_Benchmark.png`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/authoring/references/hillview/gameplay/PZ_REF_026_Definitive_Gameplay_Benchmark.png). SHA-256: `0bcb39d64974734c110c7b713f084c3d1eb4e1090de1d2d653a8aba2ba35e4a7`.

Fetch and inspect: [`game/src/host/game.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/game.mjs), [`game/src/host/smooth-presentation.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/host/smooth-presentation.mjs), [`game/src/player/navigation.mjs`](https://github.com/abhivardhan20-coder/projectz/blob/1749dbf90b17d8c73533314799c3c868174599ec/game/src/player/navigation.mjs). Match shoulder framing and readability, character silhouette, layered streets and patchy reflections; no cinematic-only impostors or hidden geometry. Recorded target: Offset shoulder, small pack, ~70 degree horizontal view, layered houses and clinic, patchy reflections. Generated art, not a gameplay capture. Use the blueprint for exact building and pole positions; validate a runtime camera independently. Checkpoints: crossing. Associated assets: H06, APARTMENT, CLINIC, H42, architecture.apartment.factory. Known deviations: Current gameplay uses the intended 70-degree shoulder lens, with the survivor, crosswalk and apartment silhouettes visible. Archive camera was eye-height and survivor-free; this is not a like-for-like image signature.; Current verges lack the reference canopy overhang and layering. Near-surface wetness reads in broader gray patches, lighting is cooler and flatter, and the survivor bag and garment shapes remain simpler. Do not change canonical positions to force composition.; C01 is not identifiable in the registered hero frame. The clinic is shown in its separate exterior study; test a neighboring canonical shoulder bearing rather than moving any site to recreate the art.

## Asset family and individual ID execution register

Each grouped stage is a master prompt. For each listed ID, fetch the exact shared file(s), then resolve the named generator/descriptor variant and apply the assigned family instructions only to that variant or its common owner. A row without a tracked runtime path is an audit or gap, not permission to fabricate a file. The original manifest supplies per-ID dimensions, rights, state and dependencies. Do not edit generated descriptors by hand; regenerate through existing conversion tools and update hashes atomically.

### public-native-representations (87 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_BasinFaucet_LOD0.json`.

IDs to review individually: `BA_BasinFaucet_LOD0` (BA BasinFaucet LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_BasinFaucet_LOD1.json`.

IDs to review individually: `BA_BasinFaucet_LOD1` (BA BasinFaucet LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_BasinFaucet_LOD2.json`.

IDs to review individually: `BA_BasinFaucet_LOD2` (BA BasinFaucet LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathroom.json`.

IDs to review individually: `BA_Bathroom` (BA Bathroom).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathroom_Complete.json`.

IDs to review individually: `BA_Bathroom_Complete` (BA Bathroom Complete).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathtub_LOD0.json`.

IDs to review individually: `BA_Bathtub_LOD0` (BA Bathtub LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathtub_LOD1.json`.

IDs to review individually: `BA_Bathtub_LOD1` (BA Bathtub LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathtub_LOD2.json`.

IDs to review individually: `BA_Bathtub_LOD2` (BA Bathtub LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Bathtub_open.json`.

IDs to review individually: `BA_Bathtub_open` (BA Bathtub open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CabinetHinge_LOD0.json`.

IDs to review individually: `BA_CabinetHinge_LOD0` (BA CabinetHinge LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CabinetHinge_LOD1.json`.

IDs to review individually: `BA_CabinetHinge_LOD1` (BA CabinetHinge LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CabinetHinge_LOD2.json`.

IDs to review individually: `BA_CabinetHinge_LOD2` (BA CabinetHinge LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Containers_LOD0.json`.

IDs to review individually: `BA_Containers_LOD0` (BA Containers LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Containers_LOD1.json`.

IDs to review individually: `BA_Containers_LOD1` (BA Containers LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Containers_LOD2.json`.

IDs to review individually: `BA_Containers_LOD2` (BA Containers LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CurvedTrap_LOD0.json`.

IDs to review individually: `BA_CurvedTrap_LOD0` (BA CurvedTrap LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CurvedTrap_LOD1.json`.

IDs to review individually: `BA_CurvedTrap_LOD1` (BA CurvedTrap LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_CurvedTrap_LOD2.json`.

IDs to review individually: `BA_CurvedTrap_LOD2` (BA CurvedTrap LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_DrainFitting_LOD0.json`.

IDs to review individually: `BA_DrainFitting_LOD0` (BA DrainFitting LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_DrainFitting_LOD1.json`.

IDs to review individually: `BA_DrainFitting_LOD1` (BA DrainFitting LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_DrainFitting_LOD2.json`.

IDs to review individually: `BA_DrainFitting_LOD2` (BA DrainFitting LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Escutcheon_LOD0.json`.

IDs to review individually: `BA_Escutcheon_LOD0` (BA Escutcheon LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Escutcheon_LOD1.json`.

IDs to review individually: `BA_Escutcheon_LOD1` (BA Escutcheon LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Escutcheon_LOD2.json`.

IDs to review individually: `BA_Escutcheon_LOD2` (BA Escutcheon LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FloorDrain_LOD0.json`.

IDs to review individually: `BA_FloorDrain_LOD0` (BA FloorDrain LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FloorDrain_LOD1.json`.

IDs to review individually: `BA_FloorDrain_LOD1` (BA FloorDrain LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FloorDrain_LOD2.json`.

IDs to review individually: `BA_FloorDrain_LOD2` (BA FloorDrain LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FloorDrain_open.json`.

IDs to review individually: `BA_FloorDrain_open` (BA FloorDrain open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FoldedTowels_LOD0.json`.

IDs to review individually: `BA_FoldedTowels_LOD0` (BA FoldedTowels LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FoldedTowels_LOD1.json`.

IDs to review individually: `BA_FoldedTowels_LOD1` (BA FoldedTowels LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_FoldedTowels_LOD2.json`.

IDs to review individually: `BA_FoldedTowels_LOD2` (BA FoldedTowels LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_GlassClamp_LOD0.json`.

IDs to review individually: `BA_GlassClamp_LOD0` (BA GlassClamp LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_GlassClamp_LOD1.json`.

IDs to review individually: `BA_GlassClamp_LOD1` (BA GlassClamp LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_GlassClamp_LOD2.json`.

IDs to review individually: `BA_GlassClamp_LOD2` (BA GlassClamp LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_HangingTowel_LOD0.json`.

IDs to review individually: `BA_HangingTowel_LOD0` (BA HangingTowel LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_HangingTowel_LOD1.json`.

IDs to review individually: `BA_HangingTowel_LOD1` (BA HangingTowel LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_HangingTowel_LOD2.json`.

IDs to review individually: `BA_HangingTowel_LOD2` (BA HangingTowel LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MedicineCabinet_LOD0.json`.

IDs to review individually: `BA_MedicineCabinet_LOD0` (BA MedicineCabinet LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MedicineCabinet_LOD1.json`.

IDs to review individually: `BA_MedicineCabinet_LOD1` (BA MedicineCabinet LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MedicineCabinet_LOD2.json`.

IDs to review individually: `BA_MedicineCabinet_LOD2` (BA MedicineCabinet LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MedicineCabinet_open.json`.

IDs to review individually: `BA_MedicineCabinet_open` (BA MedicineCabinet open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MirrorCabinet_LOD0.json`.

IDs to review individually: `BA_MirrorCabinet_LOD0` (BA MirrorCabinet LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MirrorCabinet_LOD1.json`.

IDs to review individually: `BA_MirrorCabinet_LOD1` (BA MirrorCabinet LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MirrorCabinet_LOD2.json`.

IDs to review individually: `BA_MirrorCabinet_LOD2` (BA MirrorCabinet LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MirrorCabinet_open.json`.

IDs to review individually: `BA_MirrorCabinet_open` (BA MirrorCabinet open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MountingRail_LOD0.json`.

IDs to review individually: `BA_MountingRail_LOD0` (BA MountingRail LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MountingRail_LOD1.json`.

IDs to review individually: `BA_MountingRail_LOD1` (BA MountingRail LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_MountingRail_LOD2.json`.

IDs to review individually: `BA_MountingRail_LOD2` (BA MountingRail LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerEnclosure_LOD0.json`.

IDs to review individually: `BA_ShowerEnclosure_LOD0` (BA ShowerEnclosure LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerEnclosure_LOD1.json`.

IDs to review individually: `BA_ShowerEnclosure_LOD1` (BA ShowerEnclosure LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerEnclosure_LOD2.json`.

IDs to review individually: `BA_ShowerEnclosure_LOD2` (BA ShowerEnclosure LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerEnclosure_open.json`.

IDs to review individually: `BA_ShowerEnclosure_open` (BA ShowerEnclosure open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHead_LOD0.json`.

IDs to review individually: `BA_ShowerHead_LOD0` (BA ShowerHead LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHead_LOD1.json`.

IDs to review individually: `BA_ShowerHead_LOD1` (BA ShowerHead LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHead_LOD2.json`.

IDs to review individually: `BA_ShowerHead_LOD2` (BA ShowerHead LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHinge_LOD0.json`.

IDs to review individually: `BA_ShowerHinge_LOD0` (BA ShowerHinge LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHinge_LOD1.json`.

IDs to review individually: `BA_ShowerHinge_LOD1` (BA ShowerHinge LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerHinge_LOD2.json`.

IDs to review individually: `BA_ShowerHinge_LOD2` (BA ShowerHinge LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerMixer_LOD0.json`.

IDs to review individually: `BA_ShowerMixer_LOD0` (BA ShowerMixer LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerMixer_LOD1.json`.

IDs to review individually: `BA_ShowerMixer_LOD1` (BA ShowerMixer LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_ShowerMixer_LOD2.json`.

IDs to review individually: `BA_ShowerMixer_LOD2` (BA ShowerMixer LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SinkVanity_LOD0.json`.

IDs to review individually: `BA_SinkVanity_LOD0` (BA SinkVanity LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SinkVanity_LOD1.json`.

IDs to review individually: `BA_SinkVanity_LOD1` (BA SinkVanity LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SinkVanity_LOD2.json`.

IDs to review individually: `BA_SinkVanity_LOD2` (BA SinkVanity LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SinkVanity_open.json`.

IDs to review individually: `BA_SinkVanity_open` (BA SinkVanity open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_StorageShelf_LOD0.json`.

IDs to review individually: `BA_StorageShelf_LOD0` (BA StorageShelf LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_StorageShelf_LOD1.json`.

IDs to review individually: `BA_StorageShelf_LOD1` (BA StorageShelf LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_StorageShelf_LOD2.json`.

IDs to review individually: `BA_StorageShelf_LOD2` (BA StorageShelf LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SupplyValve_LOD0.json`.

IDs to review individually: `BA_SupplyValve_LOD0` (BA SupplyValve LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SupplyValve_LOD1.json`.

IDs to review individually: `BA_SupplyValve_LOD1` (BA SupplyValve LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_SupplyValve_LOD2.json`.

IDs to review individually: `BA_SupplyValve_LOD2` (BA SupplyValve LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Toilet_LOD0.json`.

IDs to review individually: `BA_Toilet_LOD0` (BA Toilet LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Toilet_LOD1.json`.

IDs to review individually: `BA_Toilet_LOD1` (BA Toilet LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Toilet_LOD2.json`.

IDs to review individually: `BA_Toilet_LOD2` (BA Toilet LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_Toilet_open.json`.

IDs to review individually: `BA_Toilet_open` (BA Toilet open).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TowelRack_LOD0.json`.

IDs to review individually: `BA_TowelRack_LOD0` (BA TowelRack LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TowelRack_LOD1.json`.

IDs to review individually: `BA_TowelRack_LOD1` (BA TowelRack LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TowelRack_LOD2.json`.

IDs to review individually: `BA_TowelRack_LOD2` (BA TowelRack LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TubMixer_LOD0.json`.

IDs to review individually: `BA_TubMixer_LOD0` (BA TubMixer LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TubMixer_LOD1.json`.

IDs to review individually: `BA_TubMixer_LOD1` (BA TubMixer LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/BA_TubMixer_LOD2.json`.

IDs to review individually: `BA_TubMixer_LOD2` (BA TubMixer LOD2).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/CHICKEN_R08_LOD0.json`.

IDs to review individually: `CHICKEN_R08_LOD0` (CHICKEN R08 LOD0).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/CHICKEN_R08_LOD1.json`.

IDs to review individually: `CHICKEN_R08_LOD1` (CHICKEN R08 LOD1).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/CHICKEN_R08_LOD2.json`.

IDs to review individually: `CHICKEN_R08_LOD2` (CHICKEN R08 LOD2).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/LR_AssembledRoom_LOD1.json`.

IDs to review individually: `LR_AssembledRoom_LOD1` (LR AssembledRoom LOD1).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/LR_Sofa_3Seat_LOD0.json`.

IDs to review individually: `LR_Sofa_3Seat_LOD0` (LR Sofa 3Seat LOD0).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: public-allowlisted; exact activation not presumed.

Fetch: `public/assets/native/LU_Washer_FrontLoad_LOD0.json`.

IDs to review individually: `LU_Washer_FrontLoad_LOD0` (LU Washer FrontLoad LOD0).

Governing data: `game/data/public-native-registry.json`.

### catalog-families (53 records)

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: published-source.

Fetch: `game/src/assets/animals/crocodile.mjs`.

IDs to review individually: `animals.crocodile.factory` (Crocodile factory).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/CHICKEN_R08_LOD0.json`; `public/assets/native/CHICKEN_R08_LOD1.json`; `public/assets/native/CHICKEN_R08_LOD2.json`.

IDs to review individually: `animals.poultry.chicken-r08` (Chicken R08).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: published-source.

Fetch: `game/src/assets/architecture/apartment.mjs`.

IDs to review individually: `architecture.apartment.factory` (Apartment factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/architecture/boundary.mjs`.

IDs to review individually: `architecture.boundary.factory` (Boundary factory).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: published-source.

Fetch: `game/src/assets/architecture/house.mjs`.

IDs to review individually: `architecture.house.factory` (House factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/architecture/utility.mjs`.

IDs to review individually: `architecture.utility.factory` (Utility factory).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: published-source.

Fetch: `game/src/assets/environment/clutter.mjs`.

IDs to review individually: `environment.clutter.factory` (Clutter factory).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: published-source.

Fetch: `game/src/assets/environment/terrain.mjs`.

IDs to review individually: `environment.terrain.factory` (Terrain factory).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: published-source.

Fetch: `game/src/assets/equipment/food-equipment.mjs`.

IDs to review individually: `equipment.food-equipment.factory` (Food Equipment factory).

**Master prompt:** Compare PZ_REF_011, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine realistic medical equipment, cleanable surface finishes, labels, hardware and packaging; preserve affordances and examination clearance. Recorded status: published-source.

Fetch: `game/src/assets/equipment/medical.mjs`.

IDs to review individually: `equipment.medical.factory` (Medical factory).

**Master prompt:** Compare PZ_REF_001, PZ_REF_024, PZ_REF_026 (exact PNG links above). Improve coherent sky, sun, shadow and wetness; compare fixed camera and time. Recorded status: published-source.

Fetch: `game/src/assets/equipment/portable-lighting.mjs`.

IDs to review individually: `equipment.portable-lighting.factory` (Portable Lighting factory).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: published-source.

Fetch: `game/src/assets/equipment/resources.mjs`.

IDs to review individually: `equipment.resources.factory` (Resources factory).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: published-source.

Fetch: `game/src/assets/equipment/wearable.mjs`.

IDs to review individually: `equipment.wearable.factory` (Wearable factory).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: published-source.

Fetch: `game/src/assets/equipment/workshop.mjs`.

IDs to review individually: `equipment.workshop.factory` (Workshop factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/drainage.mjs`.

IDs to review individually: `infrastructure.drainage.factory` (Drainage factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/dumpster.mjs`.

IDs to review individually: `infrastructure.dumpster.factory` (Dumpster factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/electrical.mjs`.

IDs to review individually: `infrastructure.electrical.factory` (Electrical factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/roads.mjs`.

IDs to review individually: `infrastructure.roads.factory` (Roads factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/street.mjs`.

IDs to review individually: `infrastructure.street.factory` (Street factory).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: published-source.

Fetch: `game/src/assets/infrastructure/traffic.mjs`.

IDs to review individually: `infrastructure.traffic.factory` (Traffic factory).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_BasinFaucet_LOD0.json`; `public/assets/native/BA_BasinFaucet_LOD1.json`; `public/assets/native/BA_BasinFaucet_LOD2.json`.

IDs to review individually: `interiors.bathroom.basin-faucet` (Basin Faucet).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Bathroom.json`.

IDs to review individually: `interiors.bathroom.bathroom` (Bathroom).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Bathroom_Complete.json`.

IDs to review individually: `interiors.bathroom.bathroom-complete` (Bathroom Complete).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Bathtub_LOD0.json`; `public/assets/native/BA_Bathtub_LOD1.json`; `public/assets/native/BA_Bathtub_LOD2.json`; `public/assets/native/BA_Bathtub_open.json`.

IDs to review individually: `interiors.bathroom.bathtub` (Bathtub).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_CabinetHinge_LOD0.json`; `public/assets/native/BA_CabinetHinge_LOD1.json`; `public/assets/native/BA_CabinetHinge_LOD2.json`.

IDs to review individually: `interiors.bathroom.cabinet-hinge` (Cabinet Hinge).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Containers_LOD0.json`; `public/assets/native/BA_Containers_LOD1.json`; `public/assets/native/BA_Containers_LOD2.json`.

IDs to review individually: `interiors.bathroom.containers` (Containers).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_CurvedTrap_LOD0.json`; `public/assets/native/BA_CurvedTrap_LOD1.json`; `public/assets/native/BA_CurvedTrap_LOD2.json`.

IDs to review individually: `interiors.bathroom.curved-trap` (Curved Trap).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_DrainFitting_LOD0.json`; `public/assets/native/BA_DrainFitting_LOD1.json`; `public/assets/native/BA_DrainFitting_LOD2.json`.

IDs to review individually: `interiors.bathroom.drain-fitting` (Drain Fitting).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Escutcheon_LOD0.json`; `public/assets/native/BA_Escutcheon_LOD1.json`; `public/assets/native/BA_Escutcheon_LOD2.json`.

IDs to review individually: `interiors.bathroom.escutcheon` (Escutcheon).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_FloorDrain_LOD0.json`; `public/assets/native/BA_FloorDrain_LOD1.json`; `public/assets/native/BA_FloorDrain_LOD2.json`; `public/assets/native/BA_FloorDrain_open.json`.

IDs to review individually: `interiors.bathroom.floor-drain` (Floor Drain).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_FoldedTowels_LOD0.json`; `public/assets/native/BA_FoldedTowels_LOD1.json`; `public/assets/native/BA_FoldedTowels_LOD2.json`.

IDs to review individually: `interiors.bathroom.folded-towels` (Folded Towels).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_GlassClamp_LOD0.json`; `public/assets/native/BA_GlassClamp_LOD1.json`; `public/assets/native/BA_GlassClamp_LOD2.json`.

IDs to review individually: `interiors.bathroom.glass-clamp` (Glass Clamp).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_HangingTowel_LOD0.json`; `public/assets/native/BA_HangingTowel_LOD1.json`; `public/assets/native/BA_HangingTowel_LOD2.json`.

IDs to review individually: `interiors.bathroom.hanging-towel` (Hanging Towel).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_MedicineCabinet_LOD0.json`; `public/assets/native/BA_MedicineCabinet_LOD1.json`; `public/assets/native/BA_MedicineCabinet_LOD2.json`; `public/assets/native/BA_MedicineCabinet_open.json`.

IDs to review individually: `interiors.bathroom.medicine-cabinet` (Medicine Cabinet).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_MirrorCabinet_LOD0.json`; `public/assets/native/BA_MirrorCabinet_LOD1.json`; `public/assets/native/BA_MirrorCabinet_LOD2.json`; `public/assets/native/BA_MirrorCabinet_open.json`.

IDs to review individually: `interiors.bathroom.mirror-cabinet` (Mirror Cabinet).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_MountingRail_LOD0.json`; `public/assets/native/BA_MountingRail_LOD1.json`; `public/assets/native/BA_MountingRail_LOD2.json`.

IDs to review individually: `interiors.bathroom.mounting-rail` (Mounting Rail).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_ShowerEnclosure_LOD0.json`; `public/assets/native/BA_ShowerEnclosure_LOD1.json`; `public/assets/native/BA_ShowerEnclosure_LOD2.json`; `public/assets/native/BA_ShowerEnclosure_open.json`.

IDs to review individually: `interiors.bathroom.shower-enclosure` (Shower Enclosure).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_ShowerHead_LOD0.json`; `public/assets/native/BA_ShowerHead_LOD1.json`; `public/assets/native/BA_ShowerHead_LOD2.json`.

IDs to review individually: `interiors.bathroom.shower-head` (Shower Head).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_ShowerHinge_LOD0.json`; `public/assets/native/BA_ShowerHinge_LOD1.json`; `public/assets/native/BA_ShowerHinge_LOD2.json`.

IDs to review individually: `interiors.bathroom.shower-hinge` (Shower Hinge).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_ShowerMixer_LOD0.json`; `public/assets/native/BA_ShowerMixer_LOD1.json`; `public/assets/native/BA_ShowerMixer_LOD2.json`.

IDs to review individually: `interiors.bathroom.shower-mixer` (Shower Mixer).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_SinkVanity_LOD0.json`; `public/assets/native/BA_SinkVanity_LOD1.json`; `public/assets/native/BA_SinkVanity_LOD2.json`; `public/assets/native/BA_SinkVanity_open.json`.

IDs to review individually: `interiors.bathroom.sink-vanity` (Sink Vanity).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_StorageShelf_LOD0.json`; `public/assets/native/BA_StorageShelf_LOD1.json`; `public/assets/native/BA_StorageShelf_LOD2.json`.

IDs to review individually: `interiors.bathroom.storage-shelf` (Storage Shelf).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_SupplyValve_LOD0.json`; `public/assets/native/BA_SupplyValve_LOD1.json`; `public/assets/native/BA_SupplyValve_LOD2.json`.

IDs to review individually: `interiors.bathroom.supply-valve` (Supply Valve).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_Toilet_LOD0.json`; `public/assets/native/BA_Toilet_LOD1.json`; `public/assets/native/BA_Toilet_LOD2.json`; `public/assets/native/BA_Toilet_open.json`.

IDs to review individually: `interiors.bathroom.toilet` (Toilet).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_TowelRack_LOD0.json`; `public/assets/native/BA_TowelRack_LOD1.json`; `public/assets/native/BA_TowelRack_LOD2.json`.

IDs to review individually: `interiors.bathroom.towel-rack` (Towel Rack).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/BA_TubMixer_LOD0.json`; `public/assets/native/BA_TubMixer_LOD1.json`; `public/assets/native/BA_TubMixer_LOD2.json`.

IDs to review individually: `interiors.bathroom.tub-mixer` (Tub Mixer).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/LU_Washer_FrontLoad_LOD0.json`.

IDs to review individually: `interiors.laundry.washer-front-load` (Washer Front Load).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/LR_AssembledRoom_LOD1.json`.

IDs to review individually: `interiors.living-room.assembled-room` (Assembled Room).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: published-resource-not-necessarily-placed.

Fetch: `public/assets/native/LR_Sofa_3Seat_LOD0.json`.

IDs to review individually: `interiors.living-room.sofa-3-seat` (Sofa 3 Seat).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: published-source.

Fetch: `game/src/assets/retail/checkout-shelving.mjs`.

IDs to review individually: `retail.checkout-shelving.factory` (Checkout Shelving factory).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: published-source.

Fetch: `game/src/assets/retail/checkout.mjs`.

IDs to review individually: `retail.checkout.factory` (Checkout factory).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: published-source.

Fetch: `game/src/assets/retail/market.mjs`.

IDs to review individually: `retail.market.factory` (Market factory).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: published-source.

Fetch: `game/src/assets/retail/shelving.mjs`.

IDs to review individually: `retail.shelving.factory` (Shelving factory).

Governing data: `game/data/assets/registry.json`.

### forge-deliverables (45 records)

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_005, PZ_REF_015, PZ_REF_025 (exact PNG links above). Refine panels, glazing, trim, tyre tread, cabin ergonomics, lamps and localized dirt; preserve wheel/steering pivots, doors, physics and camera anchors. Recorded status: FUNCTIONAL_QA.

Fetch: `game/src/assets/vehicles/sedan.mjs`; `game/src/assets/vehicles/sedan-geometry.mjs`; `authoring/blueprints/forge/vehicles/F28-sedan-r01.png`.

IDs to review individually: `F28` (Civilian Sedan).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_005, PZ_REF_015, PZ_REF_025 (exact PNG links above). Refine panels, glazing, trim, tyre tread, cabin ergonomics, lamps and localized dirt; preserve wheel/steering pivots, doors, physics and camera anchors. Recorded status: FUNCTIONAL_QA.

Fetch: `game/src/assets/vehicles/suv.mjs`; `game/src/assets/vehicles/pickup.mjs`; `authoring/blueprints/forge/vehicles/F29-suv-r01.png`; `authoring/blueprints/forge/vehicles/F29-pickup-r01.png`.

IDs to review individually: `F29` (SUV and Pickup Truck).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_005, PZ_REF_015, PZ_REF_025 (exact PNG links above). Refine panels, glazing, trim, tyre tread, cabin ergonomics, lamps and localized dirt; preserve wheel/steering pivots, doors, physics and camera anchors. Recorded status: FUNCTIONAL_QA.

Fetch: `game/src/assets/vehicles/commercial.mjs`; `authoring/blueprints/forge/vehicles/F30-commercial-r01.png`.

IDs to review individually: `F30` (Delivery Van and Commercial Utility Vehicle).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_005, PZ_REF_015, PZ_REF_025 (exact PNG links above). Refine panels, glazing, trim, tyre tread, cabin ergonomics, lamps and localized dirt; preserve wheel/steering pivots, doors, physics and camera anchors. Recorded status: MODEL_IMPLEMENTED.

Fetch: `game/src/assets/vehicles/abandoned-vehicle.mjs`; `game/src/assets/vehicles/suv.mjs`; `authoring/blueprints/forge/vehicles/F31-suv-conditions-r01.png`.

IDs to review individually: `F31` (Abandoned and Damaged Vehicles).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_005, PZ_REF_015, PZ_REF_025 (exact PNG links above). Refine panels, glazing, trim, tyre tread, cabin ergonomics, lamps and localized dirt; preserve wheel/steering pivots, doors, physics and camera anchors. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `F32` (Vehicle Parts and Garage Equipment).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: FUNCTIONAL_QA.

Fetch: `game/src/assets/environment/vegetation/grassland/forge-clumps.mjs`; `authoring/blueprints/forge/vegetation/G33-grass-r01.png`.

IDs to review individually: `G33` (Interactive Grassland).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/vegetation/woodland-r03/index.mjs`.

IDs to review individually: `G34` (Woodland Trees).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/vegetation/conifer-r02/index.mjs`.

IDs to review individually: `G35` (Pine and Conifer Trees).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/vegetation/bamboo-r01/index.mjs`.

IDs to review individually: `G36` (Interactive Bamboo).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/vegetation/climbing-r02/index.mjs`.

IDs to review individually: `G37` (Climbing Vegetation).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/vegetation/shrubs-r02/index.mjs`.

IDs to review individually: `G38` (Shrubs and Wild Plants).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/assets/environment/natural-clutter/ground-clutter/index.mjs`.

IDs to review individually: `G39` (Natural Ground Clutter).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `H40` (Universal Human Anatomy and Rig); `H41` (Adventurer Survivor); `H42` (Hoodie Survivor); `H45` (Human Animation Library).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: SPECIFIED.

Fetch: `game/src/assets/characters/clothing/clothing-r01/index.mjs`.

IDs to review individually: `H43` (Modular Clothing Collection).

**Master prompt:** Compare PZ_REF_001, PZ_REF_025, PZ_REF_026 (exact PNG links above). Inspect exact source, identify material and geometry weaknesses against applicable targets; retain functionality and record blockers rather than inventing geometry. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `H44` (Civilian NPC Collection).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: SPECIFIED.

Fetch: `game/src/world/infected-view.mjs`.

IDs to review individually: `I46` (Standard Infected); `I48` (Infected Variants and Animations).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `I47` (Office Infected).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `J49` (Lightweight Realistic Husky); `J50` (High-Fidelity Textured Husky); `J51` (Domestic Horse); `J52` (Domestic Cow); `J53` (Black Bull); `J54` (Chicken); `J55` (Small Wildlife).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: SPECIFIED.

Fetch: `game/src/assets/interiors/bedroom/bedroom-foundry-r02/index.mjs`.

IDs to review individually: `K56` (Bedroom Furniture).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: SPECIFIED.

Fetch: `game/src/assets/interiors/office/office-r01/index.mjs`.

IDs to review individually: `K57` (Office and Workplace).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: SPECIFIED.

Fetch: `game/src/assets/architecture/house.mjs`; `game/src/assets/architecture/apartment.mjs`.

IDs to review individually: `K58` (Architectural Openings and Circulation).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: SPECIFIED.

Fetch: `game/src/assets/retail/shelving.mjs`; `game/src/assets/architecture/utility.mjs`.

IDs to review individually: `K59` (Warehouse and Industrial Storage).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: SPECIFIED.

Fetch: `game/src/assets/retail/market.mjs`.

IDs to review individually: `K60` (Refrigeration and Commercial Appliances).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: SPECIFIED.

Fetch: `game/src/assets/architecture/boundary.mjs`; `game/src/player/navigation.mjs`.

IDs to review individually: `K61` (Construction and Base Building).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: SPECIFIED.

Fetch: `game/src/assets/infrastructure/street.mjs`.

IDs to review individually: `K62` (Playground and Public Park).

**Master prompt:** Compare PZ_REF_020, PZ_REF_021, PZ_REF_024 (exact PNG links above). Refine shoreline, depth-dependent attenuation, wave scale, wakes and foam while preserving water authority and bounded rendering. Recorded status: SPECIFIED.

Fetch: `game/src/systems/water/water-system.mjs`.

IDs to review individually: `L63` (Water Physics Laboratory).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: SPECIFIED.

Fetch: `game/src/systems/environment/weather.mjs`.

IDs to review individually: `L64` (Weather System).

**Master prompt:** Compare PZ_REF_001, PZ_REF_024, PZ_REF_026 (exact PNG links above). Improve coherent sky, sun, shadow and wetness; compare fixed camera and time. Recorded status: SPECIFIED.

Fetch: `game/src/host/game.mjs`.

IDs to review individually: `L65` (Day–Night Cycle).

**Master prompt:** Compare PZ_REF_004, PZ_REF_025, PZ_REF_024 (exact PNG links above). Improve metre-scale periodic texture normals, albedo, roughness, local wear and wet response without excessive GPU memory. Recorded status: FUNCTIONAL_QA.

Fetch: `game/src/assets/materials/forge-pbr.mjs`; `authoring/blueprints/forge/materials/PZ-L66-blueprint.png`.

IDs to review individually: `L66` (Shared PBR Material Library).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `L67` (Decals and Environmental Wear).

**Master prompt:** Compare PZ_REF_001, PZ_REF_025, PZ_REF_026 (exact PNG links above). Inspect exact source, identify material and geometry weaknesses against applicable targets; retain functionality and record blockers rather than inventing geometry. Recorded status: MODEL_IMPLEMENTED.

Fetch: `authoring/blueprints/forge/world/M68-hillview-world.json`; `authoring/blueprints/forge/world/M68-hillview-world.svg`.

IDs to review individually: `M68` (Complete 100 × 100 Hillview World).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: MODEL_IMPLEMENTED.

Fetch: `authoring/blueprints/forge/world/M69-houses.json`; `authoring/blueprints/forge/world/M69-apartments.json`; `authoring/blueprints/forge/world/M69-civic.json`; `authoring/blueprints/forge/world/M69-houses.svg`; `authoring/blueprints/forge/world/M69-apartments.svg`; `authoring/blueprints/forge/world/M69-civic.svg`.

IDs to review individually: `M69` (Complete Building Floor Plans).

**Master prompt:** Compare PZ_REF_001, PZ_REF_025, PZ_REF_026 (exact PNG links above). Inspect exact source, identify material and geometry weaknesses against applicable targets; retain functionality and record blockers rather than inventing geometry. Recorded status: FUNCTIONAL_QA.

Fetch: `authoring/blueprints/forge/world/M70-scale-reference.json`; `authoring/blueprints/forge/world/M70-scale-reference.svg`.

IDs to review individually: `M70` (Universal Asset Scale Reference).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: QUEUED.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `N71` (Inventory Item Icon Atlas).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: SPECIFIED.

Fetch: `index.html`; `game/src/host/game.mjs`.

IDs to review individually: `N72` (Complete Survival Game Interface).

Governing data: `game/data/assets/production-tracker.json`.

### wave2:bamboo-r01 (90 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/bamboo-r01/index.mjs`.

IDs to review individually: `wave2.bamboo-r01.b1-01` (Newly emerging); `wave2.bamboo-r01.b1-02` (Short developing); `wave2.bamboo-r01.b1-03` (Tall emerging); `wave2.bamboo-r01.b1-04` (Thick emerging); `wave2.bamboo-r01.b1-05` (Slender emerging); `wave2.bamboo-r01.b1-06` (Curved shoot); `wave2.bamboo-r01.b1-07` (Opened sheath); `wave2.bamboo-r01.b1-08` (Damaged shoot); `wave2.bamboo-r01.b1-09` (Dry aborted); `wave2.bamboo-r01.b1-10` (Harvested shoot); `wave2.bamboo-r01.b2-01` (Straight juvenile); `wave2.bamboo-r01.b2-02` (Slender juvenile); `wave2.bamboo-r01.b2-03` (Thick juvenile); `wave2.bamboo-r01.b2-04` (Partially sheathed); `wave2.bamboo-r01.b2-05` (Early branching); `wave2.bamboo-r01.b2-06` (Dense-leaved juvenile); `wave2.bamboo-r01.b2-07` (Leaning juvenile); `wave2.bamboo-r01.b2-08` (Curved juvenile); `wave2.bamboo-r01.b2-09` (Damaged juvenile); `wave2.bamboo-r01.b2-10` (Recently cut juvenile); `wave2.bamboo-r01.b3-01` (Straight green); `wave2.bamboo-r01.b3-02` (Tall mature); `wave2.bamboo-r01.b3-03` (Thick mature); `wave2.bamboo-r01.b3-04` (Slender mature); `wave2.bamboo-r01.b3-05` (Naturally curved); `wave2.bamboo-r01.b3-06` (Leaning mature); `wave2.bamboo-r01.b3-07` (Long internodes); `wave2.bamboo-r01.b3-08` (Short internodes); `wave2.bamboo-r01.b3-09` (Golden mature); `wave2.bamboo-r01.b3-10` (Weathered mature); `wave2.bamboo-r01.b3-11` (Cracked mature); `wave2.bamboo-r01.b3-12` (Partially dead); `wave2.bamboo-r01.b4-01` (Balanced mature); `wave2.bamboo-r01.b4-02` (Dense upper canopy); `wave2.bamboo-r01.b4-03` (Sparse upper canopy); `wave2.bamboo-r01.b4-04` (Broad spreading); `wave2.bamboo-r01.b4-05` (Narrow upright); `wave2.bamboo-r01.b4-06` (Naturally arching); `wave2.bamboo-r01.b4-07` (Asymmetric); `wave2.bamboo-r01.b4-08` (Low branching); `wave2.bamboo-r01.b4-09` (Wind shaped); `wave2.bamboo-r01.b4-10` (Partly defoliated); `wave2.bamboo-r01.b4-11` (Damaged branched); `wave2.bamboo-r01.b4-12` (Aging branched); `wave2.bamboo-r01.b5-01` (Small terminal spray); `wave2.bamboo-r01.b5-02` (Sparse cluster); `wave2.bamboo-r01.b5-03` (Medium cluster); `wave2.bamboo-r01.b5-04` (Dense cluster); `wave2.bamboo-r01.b5-05` (Broad spreading); `wave2.bamboo-r01.b5-06` (Narrow spray); `wave2.bamboo-r01.b5-07` (Young fresh green); `wave2.bamboo-r01.b5-08` (Mature dark green); `wave2.bamboo-r01.b5-09` (Yellowing); `wave2.bamboo-r01.b5-10` (Dry brown); `wave2.bamboo-r01.b5-11` (Damaged cluster); `wave2.bamboo-r01.b5-12` (Drooping cluster); `wave2.bamboo-r01.b6-01` (Small young clump); `wave2.bamboo-r01.b6-02` (Sparse mature grove); `wave2.bamboo-r01.b6-03` (Medium density); `wave2.bamboo-r01.b6-04` (Dense mature grove); `wave2.bamboo-r01.b6-05` (Tall narrow grove); `wave2.bamboo-r01.b6-06` (Broad spreading); `wave2.bamboo-r01.b6-07` (Mixed age grove); `wave2.bamboo-r01.b6-08` (Woodland edge grove); `wave2.bamboo-r01.b6-09` (Partially harvested); `wave2.bamboo-r01.b6-10` (Aging damaged grove); `wave2.bamboo-r01.b7-01` (Fresh short); `wave2.bamboo-r01.b7-02` (Fresh medium); `wave2.bamboo-r01.b7-03` (Fresh long); `wave2.bamboo-r01.b7-04` (Internode only); `wave2.bamboo-r01.b7-05` (Single node); `wave2.bamboo-r01.b7-06` (Multiple nodes); `wave2.bamboo-r01.b7-07` (Open hollow tube); `wave2.bamboo-r01.b7-08` (Intact diaphragm); `wave2.bamboo-r01.b7-09` (Longitudinal half); `wave2.bamboo-r01.b7-10` (Quarter split); `wave2.bamboo-r01.b7-11` (Cracked section); `wave2.bamboo-r01.b7-12` (Jagged broken); `wave2.bamboo-r01.b7-13` (Dry weathered); `wave2.bamboo-r01.b7-14` (Moss covered); `wave2.bamboo-r01.b8-01` (Fresh intact); `wave2.bamboo-r01.b8-02` (Fallen leafy); `wave2.bamboo-r01.b8-03` (Fresh cut culm); `wave2.bamboo-r01.b8-04` (Broken midsection); `wave2.bamboo-r01.b8-05` (Splintered fallen); `wave2.bamboo-r01.b8-06` (Bent collapsed); `wave2.bamboo-r01.b8-07` (Dry fallen); `wave2.bamboo-r01.b8-08` (Weathered fallen); `wave2.bamboo-r01.b8-09` (Moss covered); `wave2.bamboo-r01.b8-10` (Decayed fragment).

Governing data: `game/data/assets/registry.json`.

### wave2:bedroom-foundry-r02 (72 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: selected assets in A01 front bedroom; per-variant activation not inferred.

Fetch: `game/src/assets/interiors/bedroom/bedroom-foundry-r02/index.mjs`.

IDs to review individually: `wave2.bedroom-foundry-r02.br-01-01` (Traditional wooden single); `wave2.bedroom-foundry-r02.br-01-02` (Open pine slat headboard); `wave2.bedroom-foundry-r02.br-01-03` (Painted panel single); `wave2.bedroom-foundry-r02.br-01-04` (Tubular metal single); `wave2.bedroom-foundry-r02.br-01-05` (Under-bed drawer single); `wave2.bedroom-foundry-r02.br-01-06` (Rustic raised-panel single); `wave2.bedroom-foundry-r02.br-02-01` (Traditional wooden double); `wave2.bedroom-foundry-r02.br-02-02` (Low platform double); `wave2.bedroom-foundry-r02.br-02-03` (Raised-panel double); `wave2.bedroom-foundry-r02.br-02-04` (Upholstered headboard double); `wave2.bedroom-foundry-r02.br-02-05` (Tubular metal double); `wave2.bedroom-foundry-r02.br-02-06` (Storage double); `wave2.bedroom-foundry-r02.br-03-01` (Quilted single); `wave2.bedroom-foundry-r02.br-03-02` (Quilted double); `wave2.bedroom-foundry-r02.br-03-03` (Thin foam); `wave2.bedroom-foundry-r02.br-03-04` (Deep spring); `wave2.bedroom-foundry-r02.br-03-05` (Pillow-top); `wave2.bedroom-foundry-r02.br-03-06` (Tri-fold foam); `wave2.bedroom-foundry-r02.br-04-01` (Standard sleeping pillow); `wave2.bedroom-foundry-r02.br-04-02` (Long sleeping pillow); `wave2.bedroom-foundry-r02.br-04-03` (Square decorative pillow); `wave2.bedroom-foundry-r02.br-04-04` (Thin sleeping pillow); `wave2.bedroom-foundry-r02.br-04-05` (Overfilled pillow); `wave2.bedroom-foundry-r02.br-04-06` (Compressed asymmetric pillow); `wave2.bedroom-foundry-r02.br-05-01` (Thin woven spread); `wave2.bedroom-foundry-r02.br-05-02` (Quilted duvet); `wave2.bedroom-foundry-r02.br-05-03` (Knitted wool); `wave2.bedroom-foundry-r02.br-05-04` (Folded blanket); `wave2.bedroom-foundry-r02.br-05-05` (Side-draped spread); `wave2.bedroom-foundry-r02.br-05-06` (Rumpled bedding); `wave2.bedroom-foundry-r02.br-06-01` (Single drawer with shelf); `wave2.bedroom-foundry-r02.br-06-02` (Two drawers); `wave2.bedroom-foundry-r02.br-06-03` (Three drawers); `wave2.bedroom-foundry-r02.br-06-04` (Open shelving); `wave2.bedroom-foundry-r02.br-06-05` (Hinged cabinet); `wave2.bedroom-foundry-r02.br-06-06` (Steel frame nightstand); `wave2.bedroom-foundry-r02.br-07-01` (Single door); `wave2.bedroom-foundry-r02.br-07-02` (Two hinged doors); `wave2.bedroom-foundry-r02.br-07-03` (Three hinged doors); `wave2.bedroom-foundry-r02.br-07-04` (Doors and lower drawers); `wave2.bedroom-foundry-r02.br-07-05` (Sliding doors); `wave2.bedroom-foundry-r02.br-07-06` (Open wardrobe); `wave2.bedroom-foundry-r02.br-08-01` (Three drawers); `wave2.bedroom-foundry-r02.br-08-02` (Four drawers); `wave2.bedroom-foundry-r02.br-08-03` (Six drawers); `wave2.bedroom-foundry-r02.br-08-04` (Tall narrow chest); `wave2.bedroom-foundry-r02.br-08-05` (Mixed drawer chest); `wave2.bedroom-foundry-r02.br-08-06` (Low contemporary dresser); `wave2.bedroom-foundry-r02.br-09-01` (Rectangular wooden mirror); `wave2.bedroom-foundry-r02.br-09-02` (Full length wall mirror); `wave2.bedroom-foundry-r02.br-09-03` (Leaning mirror with stand); `wave2.bedroom-foundry-r02.br-09-04` (Rounded decorative mirror); `wave2.bedroom-foundry-r02.br-09-05` (Thin metal frame); `wave2.bedroom-foundry-r02.br-09-06` (Dressing table mirror); `wave2.bedroom-foundry-r02.br-10-01` (Classic fabric shade); `wave2.bedroom-foundry-r02.br-10-02` (Cylindrical shade); `wave2.bedroom-foundry-r02.br-10-03` (Articulated desk lamp); `wave2.bedroom-foundry-r02.br-10-04` (Ceramic base lamp); `wave2.bedroom-foundry-r02.br-10-05` (Metal reading lamp); `wave2.bedroom-foundry-r02.br-10-06` (Floor lamp); `wave2.bedroom-foundry-r02.br-11-01` (Writing desk); `wave2.bedroom-foundry-r02.br-11-02` (Minimal four-leg desk); `wave2.bedroom-foundry-r02.br-11-03` (Central drawer desk); `wave2.bedroom-foundry-r02.br-11-04` (Side drawer desk); `wave2.bedroom-foundry-r02.br-11-05` (Metal study desk); `wave2.bedroom-foundry-r02.br-11-06` (Corner desk); `wave2.bedroom-foundry-r02.br-12-01` (Slat back chair); `wave2.bedroom-foundry-r02.br-12-02` (Upholstered wooden chair); `wave2.bedroom-foundry-r02.br-12-03` (Dining chair); `wave2.bedroom-foundry-r02.br-12-04` (Metal study chair); `wave2.bedroom-foundry-r02.br-12-05` (Swivel office chair); `wave2.bedroom-foundry-r02.br-12-06` (Stool).

Governing data: `game/data/assets/registry.json`.

### wave2:bedroom-lab (72 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: historical; per-variant activation not inferred.

Fetch: `game/src/assets/interiors/bedroom/bedroom-lab/index.mjs`.

IDs to review individually: `wave2.bedroom-lab.br-01-01` (Single bed); `wave2.bedroom-lab.br-01-02` (Single bed); `wave2.bedroom-lab.br-01-03` (Single bed); `wave2.bedroom-lab.br-01-04` (Single bed); `wave2.bedroom-lab.br-01-05` (Single bed); `wave2.bedroom-lab.br-01-06` (Single bed); `wave2.bedroom-lab.br-02-01` (Double bed); `wave2.bedroom-lab.br-02-02` (Double bed); `wave2.bedroom-lab.br-02-03` (Double bed); `wave2.bedroom-lab.br-02-04` (Double bed); `wave2.bedroom-lab.br-02-05` (Double bed); `wave2.bedroom-lab.br-02-06` (Double bed); `wave2.bedroom-lab.br-03-01` (Mattress); `wave2.bedroom-lab.br-03-02` (Mattress); `wave2.bedroom-lab.br-03-03` (Mattress); `wave2.bedroom-lab.br-03-04` (Mattress); `wave2.bedroom-lab.br-03-05` (Mattress); `wave2.bedroom-lab.br-03-06` (Mattress); `wave2.bedroom-lab.br-04-01` (Pillow); `wave2.bedroom-lab.br-04-02` (Pillow); `wave2.bedroom-lab.br-04-03` (Pillow); `wave2.bedroom-lab.br-04-04` (Pillow); `wave2.bedroom-lab.br-04-05` (Pillow); `wave2.bedroom-lab.br-04-06` (Pillow); `wave2.bedroom-lab.br-05-01` (Blanket); `wave2.bedroom-lab.br-05-02` (Blanket); `wave2.bedroom-lab.br-05-03` (Blanket); `wave2.bedroom-lab.br-05-04` (Blanket); `wave2.bedroom-lab.br-05-05` (Blanket); `wave2.bedroom-lab.br-05-06` (Blanket); `wave2.bedroom-lab.br-06-01` (Bedside table); `wave2.bedroom-lab.br-06-02` (Bedside table); `wave2.bedroom-lab.br-06-03` (Bedside table); `wave2.bedroom-lab.br-06-04` (Bedside table); `wave2.bedroom-lab.br-06-05` (Bedside table); `wave2.bedroom-lab.br-06-06` (Bedside table); `wave2.bedroom-lab.br-07-01` (Wardrobe); `wave2.bedroom-lab.br-07-02` (Wardrobe); `wave2.bedroom-lab.br-07-03` (Wardrobe); `wave2.bedroom-lab.br-07-04` (Wardrobe); `wave2.bedroom-lab.br-07-05` (Wardrobe); `wave2.bedroom-lab.br-07-06` (Wardrobe); `wave2.bedroom-lab.br-08-01` (Dresser); `wave2.bedroom-lab.br-08-02` (Dresser); `wave2.bedroom-lab.br-08-03` (Dresser); `wave2.bedroom-lab.br-08-04` (Dresser); `wave2.bedroom-lab.br-08-05` (Dresser); `wave2.bedroom-lab.br-08-06` (Dresser); `wave2.bedroom-lab.br-09-01` (Mirror); `wave2.bedroom-lab.br-09-02` (Mirror); `wave2.bedroom-lab.br-09-03` (Mirror); `wave2.bedroom-lab.br-09-04` (Mirror); `wave2.bedroom-lab.br-09-05` (Mirror); `wave2.bedroom-lab.br-09-06` (Mirror); `wave2.bedroom-lab.br-10-01` (Lamp); `wave2.bedroom-lab.br-10-02` (Lamp); `wave2.bedroom-lab.br-10-03` (Lamp); `wave2.bedroom-lab.br-10-04` (Lamp); `wave2.bedroom-lab.br-10-05` (Lamp); `wave2.bedroom-lab.br-10-06` (Lamp); `wave2.bedroom-lab.br-11-01` (Desk); `wave2.bedroom-lab.br-11-02` (Desk); `wave2.bedroom-lab.br-11-03` (Desk); `wave2.bedroom-lab.br-11-04` (Desk); `wave2.bedroom-lab.br-11-05` (Desk); `wave2.bedroom-lab.br-11-06` (Desk); `wave2.bedroom-lab.br-12-01` (Chair); `wave2.bedroom-lab.br-12-02` (Chair); `wave2.bedroom-lab.br-12-03` (Chair); `wave2.bedroom-lab.br-12-04` (Chair); `wave2.bedroom-lab.br-12-05` (Chair); `wave2.bedroom-lab.br-12-06` (Chair).

Governing data: `game/data/assets/registry.json`.

### wave2:bedroom-realistic-r02 (72 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: alternative; per-variant activation not inferred.

Fetch: `game/src/assets/interiors/bedroom/bedroom-realistic-r02/index.mjs`.

IDs to review individually: `wave2.bedroom-realistic-r02.br-01-01` (Single bed); `wave2.bedroom-realistic-r02.br-01-02` (Single bed); `wave2.bedroom-realistic-r02.br-01-03` (Single bed); `wave2.bedroom-realistic-r02.br-01-04` (Single bed); `wave2.bedroom-realistic-r02.br-01-05` (Single bed); `wave2.bedroom-realistic-r02.br-01-06` (Single bed); `wave2.bedroom-realistic-r02.br-02-01` (Double bed); `wave2.bedroom-realistic-r02.br-02-02` (Double bed); `wave2.bedroom-realistic-r02.br-02-03` (Double bed); `wave2.bedroom-realistic-r02.br-02-04` (Double bed); `wave2.bedroom-realistic-r02.br-02-05` (Double bed); `wave2.bedroom-realistic-r02.br-02-06` (Double bed); `wave2.bedroom-realistic-r02.br-03-01` (Mattress); `wave2.bedroom-realistic-r02.br-03-02` (Mattress); `wave2.bedroom-realistic-r02.br-03-03` (Mattress); `wave2.bedroom-realistic-r02.br-03-04` (Mattress); `wave2.bedroom-realistic-r02.br-03-05` (Mattress); `wave2.bedroom-realistic-r02.br-03-06` (Mattress); `wave2.bedroom-realistic-r02.br-04-01` (Pillow); `wave2.bedroom-realistic-r02.br-04-02` (Pillow); `wave2.bedroom-realistic-r02.br-04-03` (Pillow); `wave2.bedroom-realistic-r02.br-04-04` (Pillow); `wave2.bedroom-realistic-r02.br-04-05` (Pillow); `wave2.bedroom-realistic-r02.br-04-06` (Pillow); `wave2.bedroom-realistic-r02.br-05-01` (Blanket); `wave2.bedroom-realistic-r02.br-05-02` (Blanket); `wave2.bedroom-realistic-r02.br-05-03` (Blanket); `wave2.bedroom-realistic-r02.br-05-04` (Blanket); `wave2.bedroom-realistic-r02.br-05-05` (Blanket); `wave2.bedroom-realistic-r02.br-05-06` (Blanket); `wave2.bedroom-realistic-r02.br-06-01` (Bedside table); `wave2.bedroom-realistic-r02.br-06-02` (Bedside table); `wave2.bedroom-realistic-r02.br-06-03` (Bedside table); `wave2.bedroom-realistic-r02.br-06-04` (Bedside table); `wave2.bedroom-realistic-r02.br-06-05` (Bedside table); `wave2.bedroom-realistic-r02.br-06-06` (Bedside table); `wave2.bedroom-realistic-r02.br-07-01` (Wardrobe); `wave2.bedroom-realistic-r02.br-07-02` (Wardrobe); `wave2.bedroom-realistic-r02.br-07-03` (Wardrobe); `wave2.bedroom-realistic-r02.br-07-04` (Wardrobe); `wave2.bedroom-realistic-r02.br-07-05` (Wardrobe); `wave2.bedroom-realistic-r02.br-07-06` (Wardrobe); `wave2.bedroom-realistic-r02.br-08-01` (Dresser); `wave2.bedroom-realistic-r02.br-08-02` (Dresser); `wave2.bedroom-realistic-r02.br-08-03` (Dresser); `wave2.bedroom-realistic-r02.br-08-04` (Dresser); `wave2.bedroom-realistic-r02.br-08-05` (Dresser); `wave2.bedroom-realistic-r02.br-08-06` (Dresser); `wave2.bedroom-realistic-r02.br-09-01` (Mirror); `wave2.bedroom-realistic-r02.br-09-02` (Mirror); `wave2.bedroom-realistic-r02.br-09-03` (Mirror); `wave2.bedroom-realistic-r02.br-09-04` (Mirror); `wave2.bedroom-realistic-r02.br-09-05` (Mirror); `wave2.bedroom-realistic-r02.br-09-06` (Mirror); `wave2.bedroom-realistic-r02.br-10-01` (Lamp); `wave2.bedroom-realistic-r02.br-10-02` (Lamp); `wave2.bedroom-realistic-r02.br-10-03` (Lamp); `wave2.bedroom-realistic-r02.br-10-04` (Lamp); `wave2.bedroom-realistic-r02.br-10-05` (Lamp); `wave2.bedroom-realistic-r02.br-10-06` (Lamp); `wave2.bedroom-realistic-r02.br-11-01` (Desk); `wave2.bedroom-realistic-r02.br-11-02` (Desk); `wave2.bedroom-realistic-r02.br-11-03` (Desk); `wave2.bedroom-realistic-r02.br-11-04` (Desk); `wave2.bedroom-realistic-r02.br-11-05` (Desk); `wave2.bedroom-realistic-r02.br-11-06` (Desk); `wave2.bedroom-realistic-r02.br-12-01` (Chair); `wave2.bedroom-realistic-r02.br-12-02` (Chair); `wave2.bedroom-realistic-r02.br-12-03` (Chair); `wave2.bedroom-realistic-r02.br-12-04` (Chair); `wave2.bedroom-realistic-r02.br-12-05` (Chair); `wave2.bedroom-realistic-r02.br-12-06` (Chair).

Governing data: `game/data/assets/registry.json`.

### wave2:climbing-r01 (80 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: historical; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/climbing-r01/index.mjs`.

IDs to review individually: `wave2.climbing-r01.cv-01-01` (Straight young); `wave2.climbing-r01.cv-01-02` (Curved); `wave2.climbing-r01.cv-01-03` (Branching); `wave2.climbing-r01.cv-01-04` (Dense leafy); `wave2.climbing-r01.cv-01-05` (Sparse woodland); `wave2.climbing-r01.cv-01-06` (Fence-wrapping); `wave2.climbing-r01.cv-01-07` (Tree-climbing); `wave2.climbing-r01.cv-01-08` (Thick woody); `wave2.climbing-r01.cv-01-09` (Irregular sprawling); `wave2.climbing-r01.cv-01-10` (Partially dead); `wave2.climbing-r01.cv-01-11` (Broken and damaged); `wave2.climbing-r01.cv-01-12` (Aging overgrown); `wave2.climbing-r01.cv-02-01` (Emerging wall); `wave2.climbing-r01.cv-02-02` (Young vertical); `wave2.climbing-r01.cv-02-03` (Sparse climbing); `wave2.climbing-r01.cv-02-04` (Medium-density); `wave2.climbing-r01.cv-02-05` (Dense mature); `wave2.climbing-r01.cv-02-06` (Broad wall-covering); `wave2.climbing-r01.cv-02-07` (Brick-corner wrapping); `wave2.climbing-r01.cv-02-08` (Window-frame); `wave2.climbing-r01.cv-02-09` (Wooden-fence); `wave2.climbing-r01.cv-02-10` (Tree-trunk); `wave2.climbing-r01.cv-02-11` (Roof-edge overhang); `wave2.climbing-r01.cv-02-12` (Yellowing); `wave2.climbing-r01.cv-02-13` (Partially dead); `wave2.climbing-r01.cv-02-14` (Thick aged woody); `wave2.climbing-r01.cv-03-01` (Small emerging); `wave2.climbing-r01.cv-03-02` (Sparse creeping); `wave2.climbing-r01.cv-03-03` (Medium-density); `wave2.climbing-r01.cv-03-04` (Dense mature); `wave2.climbing-r01.cv-03-05` (Broad irregular); `wave2.climbing-r01.cv-03-06` (Woodland floor); `wave2.climbing-r01.cv-03-07` (Wall base); `wave2.climbing-r01.cv-03-08` (Pavement edge); `wave2.climbing-r01.cv-03-09` (Sloped terrain); `wave2.climbing-r01.cv-03-10` (Trampled); `wave2.climbing-r01.cv-03-11` (Dry); `wave2.climbing-r01.cv-03-12` (Partially dead); `wave2.climbing-r01.cv-04-01` (Short hanging); `wave2.climbing-r01.cv-04-02` (Long hanging); `wave2.climbing-r01.cv-04-03` (Thin sparse); `wave2.climbing-r01.cv-04-04` (Dense strand); `wave2.climbing-r01.cv-04-05` (Branching); `wave2.climbing-r01.cv-04-06` (Multi-strand curtain); `wave2.climbing-r01.cv-04-07` (Roof-edge ivy); `wave2.climbing-r01.cv-04-08` (Balcony trailing); `wave2.climbing-r01.cv-04-09` (Fence-top); `wave2.climbing-r01.cv-04-10` (Tree-branch); `wave2.climbing-r01.cv-04-11` (Broken hanging); `wave2.climbing-r01.cv-04-12` (Dry hanging); `wave2.climbing-r01.cv-05-01` (Emerging straight); `wave2.climbing-r01.cv-05-02` (Searching curved); `wave2.climbing-r01.cv-05-03` (Loose spiral); `wave2.climbing-r01.cv-05-04` (Tight gripping); `wave2.climbing-r01.cv-05-05` (Fence-wire wrapping); `wave2.climbing-r01.cv-05-06` (Branch-wrapping); `wave2.climbing-r01.cv-05-07` (Forked); `wave2.climbing-r01.cv-05-08` (Dry broken); `wave2.climbing-r01.cv-06-01` (Straight flexible); `wave2.climbing-r01.cv-06-02` (Curved); `wave2.climbing-r01.cv-06-03` (S-shaped); `wave2.climbing-r01.cv-06-04` (Branching Y-shaped); `wave2.climbing-r01.cv-06-05` (Multi-branch woody); `wave2.climbing-r01.cv-06-06` (Thick aged); `wave2.climbing-r01.cv-06-07` (Twining); `wave2.climbing-r01.cv-06-08` (Cracked damaged); `wave2.climbing-r01.cv-06-09` (Dead woody); `wave2.climbing-r01.cv-06-10` (Freshly cut); `wave2.climbing-r01.cv-07-01` (Juvenile ivy); `wave2.climbing-r01.cv-07-02` (Mature ivy); `wave2.climbing-r01.cv-07-03` (Heart-shaped); `wave2.climbing-r01.cv-07-04` (Broad lobed); `wave2.climbing-r01.cv-07-05` (Oval); `wave2.climbing-r01.cv-07-06` (Serrated); `wave2.climbing-r01.cv-07-07` (Small terminal); `wave2.climbing-r01.cv-07-08` (Sparse foliage); `wave2.climbing-r01.cv-07-09` (Dense foliage); `wave2.climbing-r01.cv-07-10` (Drooping); `wave2.climbing-r01.cv-07-11` (Damaged foliage); `wave2.climbing-r01.cv-07-12` (Dry brown).

Governing data: `game/data/assets/registry.json`.

### wave2:climbing-r02 (80 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/climbing-r02/index.mjs`.

IDs to review individually: `wave2.climbing-r02.cv-01-01` (Straight young); `wave2.climbing-r02.cv-01-02` (Curved); `wave2.climbing-r02.cv-01-03` (Branching); `wave2.climbing-r02.cv-01-04` (Dense leafy); `wave2.climbing-r02.cv-01-05` (Sparse woodland); `wave2.climbing-r02.cv-01-06` (Fence-wrapping); `wave2.climbing-r02.cv-01-07` (Tree-climbing); `wave2.climbing-r02.cv-01-08` (Thick woody); `wave2.climbing-r02.cv-01-09` (Irregular sprawling); `wave2.climbing-r02.cv-01-10` (Partially dead); `wave2.climbing-r02.cv-01-11` (Broken and damaged); `wave2.climbing-r02.cv-01-12` (Aging overgrown); `wave2.climbing-r02.cv-02-01` (Emerging wall); `wave2.climbing-r02.cv-02-02` (Young vertical); `wave2.climbing-r02.cv-02-03` (Sparse climbing); `wave2.climbing-r02.cv-02-04` (Medium-density); `wave2.climbing-r02.cv-02-05` (Dense mature); `wave2.climbing-r02.cv-02-06` (Broad wall-covering); `wave2.climbing-r02.cv-02-07` (Brick-corner wrapping); `wave2.climbing-r02.cv-02-08` (Window-frame); `wave2.climbing-r02.cv-02-09` (Wooden-fence); `wave2.climbing-r02.cv-02-10` (Tree-trunk); `wave2.climbing-r02.cv-02-11` (Roof-edge overhang); `wave2.climbing-r02.cv-02-12` (Yellowing); `wave2.climbing-r02.cv-02-13` (Partially dead); `wave2.climbing-r02.cv-02-14` (Thick aged woody); `wave2.climbing-r02.cv-03-01` (Small emerging); `wave2.climbing-r02.cv-03-02` (Sparse creeping); `wave2.climbing-r02.cv-03-03` (Medium-density); `wave2.climbing-r02.cv-03-04` (Dense mature); `wave2.climbing-r02.cv-03-05` (Broad irregular); `wave2.climbing-r02.cv-03-06` (Woodland floor); `wave2.climbing-r02.cv-03-07` (Wall base); `wave2.climbing-r02.cv-03-08` (Pavement edge); `wave2.climbing-r02.cv-03-09` (Sloped terrain); `wave2.climbing-r02.cv-03-10` (Trampled); `wave2.climbing-r02.cv-03-11` (Dry); `wave2.climbing-r02.cv-03-12` (Partially dead); `wave2.climbing-r02.cv-04-01` (Short hanging); `wave2.climbing-r02.cv-04-02` (Long hanging); `wave2.climbing-r02.cv-04-03` (Thin sparse); `wave2.climbing-r02.cv-04-04` (Dense strand); `wave2.climbing-r02.cv-04-05` (Branching); `wave2.climbing-r02.cv-04-06` (Multi-strand curtain); `wave2.climbing-r02.cv-04-07` (Roof-edge ivy); `wave2.climbing-r02.cv-04-08` (Balcony trailing); `wave2.climbing-r02.cv-04-09` (Fence-top); `wave2.climbing-r02.cv-04-10` (Tree-branch); `wave2.climbing-r02.cv-04-11` (Broken hanging); `wave2.climbing-r02.cv-04-12` (Dry hanging); `wave2.climbing-r02.cv-05-01` (Emerging straight); `wave2.climbing-r02.cv-05-02` (Searching curved); `wave2.climbing-r02.cv-05-03` (Loose spiral); `wave2.climbing-r02.cv-05-04` (Tight gripping); `wave2.climbing-r02.cv-05-05` (Fence-wire wrapping); `wave2.climbing-r02.cv-05-06` (Branch-wrapping); `wave2.climbing-r02.cv-05-07` (Forked); `wave2.climbing-r02.cv-05-08` (Dry broken); `wave2.climbing-r02.cv-06-01` (Straight flexible); `wave2.climbing-r02.cv-06-02` (Curved); `wave2.climbing-r02.cv-06-03` (S-shaped); `wave2.climbing-r02.cv-06-04` (Branching Y-shaped); `wave2.climbing-r02.cv-06-05` (Multi-branch woody); `wave2.climbing-r02.cv-06-06` (Thick aged); `wave2.climbing-r02.cv-06-07` (Twining); `wave2.climbing-r02.cv-06-08` (Cracked damaged); `wave2.climbing-r02.cv-06-09` (Dead woody); `wave2.climbing-r02.cv-06-10` (Freshly cut); `wave2.climbing-r02.cv-07-01` (Juvenile ivy); `wave2.climbing-r02.cv-07-02` (Mature ivy); `wave2.climbing-r02.cv-07-03` (Heart-shaped); `wave2.climbing-r02.cv-07-04` (Broad lobed); `wave2.climbing-r02.cv-07-05` (Oval); `wave2.climbing-r02.cv-07-06` (Serrated); `wave2.climbing-r02.cv-07-07` (Small terminal); `wave2.climbing-r02.cv-07-08` (Sparse foliage); `wave2.climbing-r02.cv-07-09` (Dense foliage); `wave2.climbing-r02.cv-07-10` (Drooping); `wave2.climbing-r02.cv-07-11` (Damaged foliage); `wave2.climbing-r02.cv-07-12` (Dry brown).

Governing data: `game/data/assets/registry.json`.

### wave2:clothing-r01 (96 records)

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: inspection-rig-only; per-variant activation not inferred.

Fetch: `game/src/assets/characters/clothing/clothing-r01/index.mjs`.

IDs to review individually: `wave2.clothing-r01.tf-01` (Crew neck); `wave2.clothing-r01.tf-02` (Slim fit); `wave2.clothing-r01.tf-03` (Relaxed fit); `wave2.clothing-r01.tf-04` (V-neck); `wave2.clothing-r01.tf-05` (Chest pocket); `wave2.clothing-r01.tf-06` (Heavyweight work); `wave2.clothing-r01.ls-01` (Cotton long sleeve); `wave2.clothing-r01.ls-02` (Thermal); `wave2.clothing-r01.ls-03` (Henley); `wave2.clothing-r01.ls-04` (Button-front); `wave2.clothing-r01.ls-05` (Flannel); `wave2.clothing-r01.ls-06` (Relaxed work shirt); `wave2.clothing-r01.hd-01` (Pullover); `wave2.clothing-r01.hd-02` (Zip-front); `wave2.clothing-r01.hd-03` (Heavy fleece); `wave2.clothing-r01.hd-04` (Lightweight); `wave2.clothing-r01.hd-05` (Oversized); `wave2.clothing-r01.hd-06` (Utility hoodie); `wave2.clothing-r01.dj-01` (Classic denim); `wave2.clothing-r01.dj-02` (Slim denim); `wave2.clothing-r01.dj-03` (Relaxed work); `wave2.clothing-r01.dj-04` (Lined denim); `wave2.clothing-r01.dj-05` (Cropped denim); `wave2.clothing-r01.dj-06` (Longline denim); `wave2.clothing-r01.rj-01` (Light hooded shell); `wave2.clothing-r01.rj-02` (Waterproof); `wave2.clothing-r01.rj-03` (High collar); `wave2.clothing-r01.rj-04` (Packable); `wave2.clothing-r01.rj-05` (Heavy outdoor shell); `wave2.clothing-r01.rj-06` (Long rain shell); `wave2.clothing-r01.ct-01` (Field coat); `wave2.clothing-r01.ct-02` (Winter parka); `wave2.clothing-r01.ct-03` (Light outdoor coat); `wave2.clothing-r01.ct-04` (Heavy canvas); `wave2.clothing-r01.ct-05` (Long coat); `wave2.clothing-r01.ct-06` (Hooded winter coat); `wave2.clothing-r01.tr-01` (Straight cargo); `wave2.clothing-r01.tr-02` (Slim cargo); `wave2.clothing-r01.tr-03` (Relaxed cargo); `wave2.clothing-r01.tr-04` (Heavy work); `wave2.clothing-r01.tr-05` (Reinforced hiking); `wave2.clothing-r01.tr-06` (Light utility); `wave2.clothing-r01.jn-01` (Straight jeans); `wave2.clothing-r01.jn-02` (Slim jeans); `wave2.clothing-r01.jn-03` (Relaxed jeans); `wave2.clothing-r01.jn-04` (Bootcut); `wave2.clothing-r01.jn-05` (Heavy work jeans); `wave2.clothing-r01.jn-06` (High rise); `wave2.clothing-r01.sh-01` (Casual shorts); `wave2.clothing-r01.sh-02` (Cargo shorts); `wave2.clothing-r01.sh-03` (Denim shorts); `wave2.clothing-r01.sh-04` (Hiking shorts); `wave2.clothing-r01.sh-05` (Work shorts); `wave2.clothing-r01.sh-06` (Knee-length shorts); `wave2.clothing-r01.gl-01` (Fabric gloves); `wave2.clothing-r01.gl-02` (Leather work); `wave2.clothing-r01.gl-03` (Winter insulated); `wave2.clothing-r01.gl-04` (Fingerless); `wave2.clothing-r01.gl-05` (Reinforced outdoor); `wave2.clothing-r01.gl-06` (Waterproof); `wave2.clothing-r01.bt-01` (Hiking boots); `wave2.clothing-r01.bt-02` (Heavy work boots); `wave2.clothing-r01.bt-03` (Trail boots); `wave2.clothing-r01.bt-04` (Waterproof boots); `wave2.clothing-r01.bt-05` (High ankle); `wave2.clothing-r01.bt-06` (Winter insulated); `wave2.clothing-r01.sn-01` (Classic low top); `wave2.clothing-r01.sn-02` (Running shoes); `wave2.clothing-r01.sn-03` (Canvas sneakers); `wave2.clothing-r01.sn-04` (High top); `wave2.clothing-r01.sn-05` (Trail running); `wave2.clothing-r01.sn-06` (Walking shoes); `wave2.clothing-r01.cp-01` (Baseball cap); `wave2.clothing-r01.cp-02` (Curved brim); `wave2.clothing-r01.cp-03` (Flat brim); `wave2.clothing-r01.cp-04` (Mesh back); `wave2.clothing-r01.cp-05` (Low profile); `wave2.clothing-r01.cp-06` (Canvas work cap); `wave2.clothing-r01.bn-01` (Cuffed); `wave2.clothing-r01.bn-02` (Uncuffed); `wave2.clothing-r01.bn-03` (Short fitted); `wave2.clothing-r01.bn-04` (Slouch); `wave2.clothing-r01.bn-05` (Heavy ribbed); `wave2.clothing-r01.bn-06` (Light knit); `wave2.clothing-r01.sc-01` (Wrapped); `wave2.clothing-r01.sc-02` (Loose drape); `wave2.clothing-r01.sc-03` (Thick wool); `wave2.clothing-r01.sc-04` (Short neck wrap); `wave2.clothing-r01.sc-05` (Long hanging); `wave2.clothing-r01.sc-06` (Lightweight); `wave2.clothing-r01.bl-01` (Standard leather); `wave2.clothing-r01.bl-02` (Heavy leather); `wave2.clothing-r01.bl-03` (Woven outdoor); `wave2.clothing-r01.bl-04` (Canvas utility); `wave2.clothing-r01.bl-05` (Narrow belt); `wave2.clothing-r01.bl-06` (Heavy buckle).

Governing data: `game/data/assets/registry.json`.

### wave2:conifer-r02 (60 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/conifer-r02/index.mjs`.

IDs to review individually: `wave2.conifer-r02.c1-01` (Straight juvenile); `wave2.conifer-r02.c1-02` (Narrow young); `wave2.conifer-r02.c1-03` (Broad young); `wave2.conifer-r02.c1-04` (Dense juvenile); `wave2.conifer-r02.c1-05` (Sparse juvenile); `wave2.conifer-r02.c1-06` (Leaning young); `wave2.conifer-r02.c1-07` (Forked leader); `wave2.conifer-r02.c1-08` (Woodland regeneration); `wave2.conifer-r02.c1-09` (Damaged young); `wave2.conifer-r02.c1-10` (Wind-shaped young); `wave2.conifer-r02.c2-01` (Tall straight mature); `wave2.conifer-r02.c2-02` (Broad-crowned mature); `wave2.conifer-r02.c2-03` (Open-grown park); `wave2.conifer-r02.c2-04` (Dense woodland); `wave2.conifer-r02.c2-05` (Sparse mature); `wave2.conifer-r02.c2-06` (Exposed lower trunk); `wave2.conifer-r02.c2-07` (Forked mature); `wave2.conifer-r02.c2-08` (Leaning mature); `wave2.conifer-r02.c2-09` (Old irregular); `wave2.conifer-r02.c2-10` (Partially dead mature); `wave2.conifer-r02.c2-11` (Storm-damaged); `wave2.conifer-r02.c2-12` (Gnarled mature); `wave2.conifer-r02.c3-01` (One-sided woodland); `wave2.conifer-r02.c3-02` (Wind-shaped); `wave2.conifer-r02.c3-03` (Strongly leaning); `wave2.conifer-r02.c3-04` (Curved-trunk); `wave2.conifer-r02.c3-05` (Forked irregular); `wave2.conifer-r02.c3-06` (Sparse forest-edge); `wave2.conifer-r02.c3-07` (Broad asymmetric); `wave2.conifer-r02.c3-08` (Broken leader); `wave2.conifer-r02.c3-09` (Partially dead woodland); `wave2.conifer-r02.c3-10` (Old gnarled); `wave2.conifer-r02.c4-01` (Dense mature spruce); `wave2.conifer-r02.c4-02` (Tall narrow spruce); `wave2.conifer-r02.c4-03` (Broad lower-crown spruce); `wave2.conifer-r02.c4-04` (Compact spruce); `wave2.conifer-r02.c4-05` (Open-grown suburban spruce); `wave2.conifer-r02.c4-06` (Dense forest spruce); `wave2.conifer-r02.c4-07` (Sparse woodland spruce); `wave2.conifer-r02.c4-08` (Asymmetric spruce); `wave2.conifer-r02.c4-09` (Drooping-branch spruce); `wave2.conifer-r02.c4-10` (Damaged-leader spruce); `wave2.conifer-r02.c4-11` (Partially dead spruce); `wave2.conifer-r02.c4-12` (Old irregular spruce); `wave2.conifer-r02.c5-01` (Recently dead pine); `wave2.conifer-r02.c5-02` (Recently dead spruce); `wave2.conifer-r02.c5-03` (Bare standing snag); `wave2.conifer-r02.c5-04` (Broken-top conifer); `wave2.conifer-r02.c5-05` (Bark-stripped conifer); `wave2.conifer-r02.c5-06` (Hollow decaying conifer); `wave2.conifer-r02.c5-07` (Severe storm damage); `wave2.conifer-r02.c5-08` (Advanced weathered snag); `wave2.conifer-r02.c6-01` (Freshly felled pine); `wave2.conifer-r02.c6-02` (Freshly felled spruce); `wave2.conifer-r02.c6-03` (Weathered pine log); `wave2.conifer-r02.c6-04` (Storm-fallen trunk); `wave2.conifer-r02.c6-05` (Uprooted root plate); `wave2.conifer-r02.c6-06` (Moss-covered log); `wave2.conifer-r02.c6-07` (Hollow decaying log); `wave2.conifer-r02.c6-08` (Rotten trunk fragment).

Governing data: `game/data/assets/registry.json`.

### wave2:grassland (90 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/grassland/index.mjs`.

IDs to review individually: `wave2.grassland.g1-01` (fine turf); `wave2.grassland.g1-02` (fresh cut); `wave2.grassland.g1-03` (uneven lawn); `wave2.grassland.g1-04` (sparse lawn); `wave2.grassland.g1-05` (flattened turf); `wave2.grassland.g1-06` (yellow tips); `wave2.grassland.g1-07` (fine turf); `wave2.grassland.g1-08` (fresh cut); `wave2.grassland.g1-09` (uneven lawn); `wave2.grassland.g1-10` (sparse lawn); `wave2.grassland.g1-11` (flattened turf); `wave2.grassland.g1-12` (yellow tips); `wave2.grassland.g2-01` (arched meadow); `wave2.grassland.g2-02` (upright meadow); `wave2.grassland.g2-03` (sparse meadow); `wave2.grassland.g2-04` (dense meadow); `wave2.grassland.g2-05` (summer tips); `wave2.grassland.g2-06` (wide leaves); `wave2.grassland.g2-07` (arched meadow); `wave2.grassland.g2-08` (upright meadow); `wave2.grassland.g2-09` (sparse meadow); `wave2.grassland.g2-10` (dense meadow); `wave2.grassland.g2-11` (summer tips); `wave2.grassland.g2-12` (wide leaves); `wave2.grassland.g3-01` (drooping); `wave2.grassland.g3-02` (upright); `wave2.grassland.g3-03` (twisted); `wave2.grassland.g3-04` (old tips); `wave2.grassland.g3-05` (splayed); `wave2.grassland.g3-06` (seed-bearing); `wave2.grassland.g3-07` (drooping); `wave2.grassland.g3-08` (upright); `wave2.grassland.g3-09` (twisted); `wave2.grassland.g3-10` (old tips); `wave2.grassland.g3-11` (splayed); `wave2.grassland.g3-12` (seed-bearing); `wave2.grassland.g4-01` (straw tuft); `wave2.grassland.g4-02` (brittle stems); `wave2.grassland.g4-03` (collapsed); `wave2.grassland.g4-04` (mixed green); `wave2.grassland.g4-05` (cut remnants); `wave2.grassland.g4-06` (straw tuft); `wave2.grassland.g4-07` (brittle stems); `wave2.grassland.g4-08` (collapsed); `wave2.grassland.g4-09` (mixed green); `wave2.grassland.g4-10` (cut remnants); `wave2.grassland.g5-01` (dandelion); `wave2.grassland.g5-02` (plantain); `wave2.grassland.g5-03` (serrated weed); `wave2.grassland.g5-04` (creeping weed); `wave2.grassland.g5-05` (upright weed); `wave2.grassland.g5-06` (flowering weed); `wave2.grassland.g5-07` (dandelion); `wave2.grassland.g5-08` (plantain); `wave2.grassland.g5-09` (serrated weed); `wave2.grassland.g5-10` (creeping weed); `wave2.grassland.g5-11` (upright weed); `wave2.grassland.g5-12` (flowering weed); `wave2.grassland.g6-01` (narrow spike); `wave2.grassland.g6-02` (wheat-like); `wave2.grassland.g6-03` (feathery panicle); `wave2.grassland.g6-04` (branched panicle); `wave2.grassland.g6-05` (green spike); `wave2.grassland.g6-06` (narrow spike); `wave2.grassland.g6-07` (wheat-like); `wave2.grassland.g6-08` (feathery panicle); `wave2.grassland.g6-09` (branched panicle); `wave2.grassland.g6-10` (green spike); `wave2.grassland.g7-01` (young clover); `wave2.grassland.g7-02` (white blossom); `wave2.grassland.g7-03` (pink blossom); `wave2.grassland.g7-04` (spreading mat); `wave2.grassland.g7-05` (damaged clover); `wave2.grassland.g7-06` (young clover); `wave2.grassland.g7-07` (white blossom); `wave2.grassland.g7-08` (pink blossom); `wave2.grassland.g7-09` (spreading mat); `wave2.grassland.g7-10` (damaged clover); `wave2.grassland.g8-01` (fresh dense); `wave2.grassland.g8-02` (dry mixed); `wave2.grassland.g8-03` (wide verge); `wave2.grassland.g8-04` (tall layered); `wave2.grassland.g8-05` (weed mix); `wave2.grassland.g8-06` (seed mix); `wave2.grassland.g8-07` (fresh dense); `wave2.grassland.g8-08` (dry mixed); `wave2.grassland.g8-09` (wide verge); `wave2.grassland.g8-10` (tall layered); `wave2.grassland.g8-11` (weed mix); `wave2.grassland.g8-12` (seed mix).

Governing data: `game/data/assets/registry.json`.

### wave2:ground-clutter (144 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/natural-clutter/ground-clutter/index.mjs`.

IDs to review individually: `wave2.ground-clutter.gc-01-01` (Rounded river pebble.); `wave2.ground-clutter.gc-01-02` (Flattened pebble.); `wave2.ground-clutter.gc-01-03` (Smooth oval stone.); `wave2.ground-clutter.gc-01-04` (Angular granite-style stone.); `wave2.ground-clutter.gc-01-05` (Dark basalt-style stone.); `wave2.ground-clutter.gc-01-06` (Pale quartz-rich stone.); `wave2.ground-clutter.gc-01-07` (Small sandstone fragment.); `wave2.ground-clutter.gc-01-08` (Layered stone fragment.); `wave2.ground-clutter.gc-01-09` (Chipped pebble.); `wave2.ground-clutter.gc-01-10` (Irregular triangular stone.); `wave2.ground-clutter.gc-01-11` (Elongated stone.); `wave2.ground-clutter.gc-01-12` (Compact rough stone.); `wave2.ground-clutter.gc-01-13` (Weathered cracked stone.); `wave2.ground-clutter.gc-01-14` (Thin slate-like fragment.); `wave2.ground-clutter.gc-01-15` (Irregular fractured chip.); `wave2.ground-clutter.gc-01-16` (Naturally pitted stone.); `wave2.ground-clutter.gc-02-01` (Rounded granite-style rock.); `wave2.ground-clutter.gc-02-02` (Angular granite-style rock.); `wave2.ground-clutter.gc-02-03` (Dark volcanic-style rock.); `wave2.ground-clutter.gc-02-04` (Layered sandstone-style rock.); `wave2.ground-clutter.gc-02-05` (Flat sedimentary rock.); `wave2.ground-clutter.gc-02-06` (Slate-like rock.); `wave2.ground-clutter.gc-02-07` (Elongated rock.); `wave2.ground-clutter.gc-02-08` (Broad low-profile rock.); `wave2.ground-clutter.gc-02-09` (Tall irregular rock.); `wave2.ground-clutter.gc-02-10` (Fractured rock.); `wave2.ground-clutter.gc-02-11` (Split rock.); `wave2.ground-clutter.gc-02-12` (Pitted weathered rock.); `wave2.ground-clutter.gc-02-13` (Partially buried rock.); `wave2.ground-clutter.gc-02-14` (Irregular eroded rock.); `wave2.ground-clutter.gc-03-01` (Large rounded boulder.); `wave2.ground-clutter.gc-03-02` (Angular fractured boulder.); `wave2.ground-clutter.gc-03-03` (Broad low-profile boulder.); `wave2.ground-clutter.gc-03-04` (Tall irregular boulder.); `wave2.ground-clutter.gc-03-05` (Layered sedimentary boulder.); `wave2.ground-clutter.gc-03-06` (Granite-style boulder.); `wave2.ground-clutter.gc-03-07` (Dark volcanic-style boulder.); `wave2.ground-clutter.gc-03-08` (Split boulder.); `wave2.ground-clutter.gc-03-09` (Large flat rock slab.); `wave2.ground-clutter.gc-03-10` (Weathered pitted boulder.); `wave2.ground-clutter.gc-03-11` (Partially embedded boulder.); `wave2.ground-clutter.gc-03-12` (Multi-lobed irregular boulder.); `wave2.ground-clutter.gc-04-01` (Sparse fine gravel.); `wave2.ground-clutter.gc-04-02` (Medium-density fine gravel.); `wave2.ground-clutter.gc-04-03` (Dense fine gravel.); `wave2.ground-clutter.gc-04-04` (Mixed coarse gravel.); `wave2.ground-clutter.gc-04-05` (Angular crushed stone.); `wave2.ground-clutter.gc-04-06` (Rounded natural gravel.); `wave2.ground-clutter.gc-04-07` (Elongated gravel strip.); `wave2.ground-clutter.gc-04-08` (Irregular roadside gravel patch.); `wave2.ground-clutter.gc-04-09` (Trail-edge gravel scatter.); `wave2.ground-clutter.gc-04-10` (Partially embedded gravel.); `wave2.ground-clutter.gc-04-11` (Gravel mixed with soil.); `wave2.ground-clutter.gc-04-12` (Mixed gravel and organic debris.); `wave2.ground-clutter.gc-05-01` (Straight exposed root.); `wave2.ground-clutter.gc-05-02` (Curved exposed root.); `wave2.ground-clutter.gc-05-03` (Forked root.); `wave2.ground-clutter.gc-05-04` (Multi-branch root system.); `wave2.ground-clutter.gc-05-05` (Large structural root.); `wave2.ground-clutter.gc-05-06` (Fine branching root cluster.); `wave2.ground-clutter.gc-05-07` (Shallow surface root.); `wave2.ground-clutter.gc-05-08` (Erosion-exposed root.); `wave2.ground-clutter.gc-05-09` (Broken root section.); `wave2.ground-clutter.gc-05-10` (Uprooted root fragment.); `wave2.ground-clutter.gc-06-01` (Fresh-cut oak log.); `wave2.ground-clutter.gc-06-02` (Fresh-cut maple log.); `wave2.ground-clutter.gc-06-03` (Birch log.); `wave2.ground-clutter.gc-06-04` (Pine log.); `wave2.ground-clutter.gc-06-05` (Spruce log.); `wave2.ground-clutter.gc-06-06` (Naturally broken log.); `wave2.ground-clutter.gc-06-07` (Forked fallen log.); `wave2.ground-clutter.gc-06-08` (Curved fallen log.); `wave2.ground-clutter.gc-06-09` (Hollow decaying log.); `wave2.ground-clutter.gc-06-10` (Partially collapsed rotten log.); `wave2.ground-clutter.gc-06-11` (Moss-covered weathered log.); `wave2.ground-clutter.gc-06-12` (Uprooted log with root remnants.); `wave2.ground-clutter.gc-07-01` (Straight small twig.); `wave2.ground-clutter.gc-07-02` (Curved twig.); `wave2.ground-clutter.gc-07-03` (Forked twig.); `wave2.ground-clutter.gc-07-04` (Multi-forked branch.); `wave2.ground-clutter.gc-07-05` (Thin broken branch.); `wave2.ground-clutter.gc-07-06` (Thick broken branch.); `wave2.ground-clutter.gc-07-07` (Long slender branch.); `wave2.ground-clutter.gc-07-08` (Knotted woody branch.); `wave2.ground-clutter.gc-07-09` (Splintered branch.); `wave2.ground-clutter.gc-07-10` (Bark-stripped branch.); `wave2.ground-clutter.gc-07-11` (Branch with retained dry leaves.); `wave2.ground-clutter.gc-07-12` (Decaying branch fragment.); `wave2.ground-clutter.gc-08-01` (Small flat bark chip.); `wave2.ground-clutter.gc-08-02` (Thick oak-style bark fragment.); `wave2.ground-clutter.gc-08-03` (Thin maple-style bark fragment.); `wave2.ground-clutter.gc-08-04` (Curled birch bark.); `wave2.ground-clutter.gc-08-05` (Pine bark plate.); `wave2.ground-clutter.gc-08-06` (Spruce bark fragment.); `wave2.ground-clutter.gc-08-07` (Long narrow bark strip.); `wave2.ground-clutter.gc-08-08` (Layered broken bark.); `wave2.ground-clutter.gc-08-09` (Cracked weathered bark.); `wave2.ground-clutter.gc-08-10` (Decaying irregular bark fragment.); `wave2.ground-clutter.gc-09-01` (Flattened dry oak leaf.); `wave2.ground-clutter.gc-09-02` (Curled oak leaf.); `wave2.ground-clutter.gc-09-03` (Dry maple leaf.); `wave2.ground-clutter.gc-09-04` (Folded maple leaf.); `wave2.ground-clutter.gc-09-05` (Dry birch leaf.); `wave2.ground-clutter.gc-09-06` (Oval dry leaf.); `wave2.ground-clutter.gc-09-07` (Long narrow dry leaf.); `wave2.ground-clutter.gc-09-08` (Torn leaf.); `wave2.ground-clutter.gc-09-09` (Partially decomposed leaf.); `wave2.ground-clutter.gc-09-10` (Sparse leaf scatter.); `wave2.ground-clutter.gc-09-11` (Dense leaf pile.); `wave2.ground-clutter.gc-09-12` (Mixed woodland leaf-litter patch.); `wave2.ground-clutter.gc-10-01` (Thin sparse moss patch.); `wave2.ground-clutter.gc-10-02` (Dense ground moss mat.); `wave2.ground-clutter.gc-10-03` (Raised cushion moss.); `wave2.ground-clutter.gc-10-04` (Irregular spreading moss.); `wave2.ground-clutter.gc-10-05` (Rock-surface moss.); `wave2.ground-clutter.gc-10-06` (Log-surface moss.); `wave2.ground-clutter.gc-10-07` (Root-surface moss.); `wave2.ground-clutter.gc-10-08` (Damp dark-green moss.); `wave2.ground-clutter.gc-10-09` (Dry yellow-green moss.); `wave2.ground-clutter.gc-10-10` (Mixed moss and exposed soil patch.); `wave2.ground-clutter.gc-11-01` (Small rounded young mushroom.); `wave2.ground-clutter.gc-11-02` (Mature brown-capped mushroom.); `wave2.ground-clutter.gc-11-03` (Broad flat-capped mushroom.); `wave2.ground-clutter.gc-11-04` (Umbrella-shaped mushroom.); `wave2.ground-clutter.gc-11-05` (Pale cream mushroom.); `wave2.ground-clutter.gc-11-06` (Orange woodland mushroom.); `wave2.ground-clutter.gc-11-07` (Red-and-white fly agaric-inspired mushroom.); `wave2.ground-clutter.gc-11-08` (Bolete-inspired mushroom with pore underside.); `wave2.ground-clutter.gc-11-09` (Chanterelle-inspired mushroom.); `wave2.ground-clutter.gc-11-10` (Small clustered mushrooms.); `wave2.ground-clutter.gc-11-11` (Shelf fungus growing on deadwood.); `wave2.ground-clutter.gc-11-12` (Aging collapsed mushroom.); `wave2.ground-clutter.gc-12-01` (Mixed dry leaf and twig litter.); `wave2.ground-clutter.gc-12-02` (Bark and wood-chip scatter.); `wave2.ground-clutter.gc-12-03` (Leaf litter with small stones.); `wave2.ground-clutter.gc-12-04` (Pine needle and cone litter.); `wave2.ground-clutter.gc-12-05` (Moss and twig cluster.); `wave2.ground-clutter.gc-12-06` (Damp woodland debris.); `wave2.ground-clutter.gc-12-07` (Dry roadside organic debris.); `wave2.ground-clutter.gc-12-08` (Tree-base debris accumulation.); `wave2.ground-clutter.gc-12-09` (Fallen-log surrounding debris.); `wave2.ground-clutter.gc-12-10` (Seed-pod and leaf cluster.); `wave2.ground-clutter.gc-12-11` (Rich decaying forest-floor patch.); `wave2.ground-clutter.gc-12-12` (Sparse mixed natural clutter.).

Governing data: `game/data/assets/registry.json`.

### wave2:office-r01 (120 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: selected assets in A05 study; per-variant activation not inferred.

Fetch: `game/src/assets/interiors/office/office-r01/index.mjs`.

IDs to review individually: `wave2.office-r01.desk-01` (Rectangular office desk); `wave2.office-r01.desk-02` (Compact writing desk); `wave2.office-r01.desk-03` (Three-drawer workstation); `wave2.office-r01.desk-04` (L-shaped workstation); `wave2.office-r01.desk-05` (Collaborative double-sided); `wave2.office-r01.desk-06` (Executive desk); `wave2.office-r01.mon-01` (24-inch flat monitor); `wave2.office-r01.mon-02` (Compact office monitor); `wave2.office-r01.mon-03` (Widescreen monitor); `wave2.office-r01.mon-04` (Thin-bezel display); `wave2.office-r01.mon-05` (Thick-bezel LCD); `wave2.office-r01.mon-06` (Legacy CRT); `wave2.office-r01.kbd-01` (Full-size keyboard); `wave2.office-r01.kbd-02` (Tenkeyless keyboard); `wave2.office-r01.kbd-03` (Slim keyboard); `wave2.office-r01.kbd-04` (Mechanical keyboard); `wave2.office-r01.kbd-05` (Split ergonomic keyboard); `wave2.office-r01.kbd-06` (Compact wireless keyboard); `wave2.office-r01.mse-01` (Wired optical mouse); `wave2.office-r01.mse-02` (Compact wireless mouse); `wave2.office-r01.mse-03` (Right-handed ergonomic mouse); `wave2.office-r01.mse-04` (Symmetric office mouse); `wave2.office-r01.mse-05` (Rounded legacy mouse); `wave2.office-r01.mse-06` (Trackball mouse); `wave2.office-r01.pc-01` (Mid-tower PC); `wave2.office-r01.pc-02` (Micro tower); `wave2.office-r01.pc-03` (Small-form-factor PC); `wave2.office-r01.pc-04` (Horizontal desktop PC); `wave2.office-r01.pc-05` (Beige legacy tower); `wave2.office-r01.pc-06` (Serviceable workstation tower); `wave2.office-r01.chr-01` (Fabric swivel chair); `wave2.office-r01.chr-02` (Mesh ergonomic chair); `wave2.office-r01.chr-03` (Executive high-back chair); `wave2.office-r01.chr-04` (Adjustable headrest chair); `wave2.office-r01.chr-05` (Armless task chair); `wave2.office-r01.chr-06` (Fixed-leg visitor chair); `wave2.office-r01.fil-01` (Four-drawer vertical filing cabinet); `wave2.office-r01.fil-02` (Two-drawer cabinet); `wave2.office-r01.fil-03` (Three-drawer cabinet); `wave2.office-r01.fil-04` (Lateral filing cabinet); `wave2.office-r01.fil-05` (Hinged storage cabinet); `wave2.office-r01.fil-06` (Mobile filing pedestal); `wave2.office-r01.cub-01` (Standard fabric partition); `wave2.office-r01.cub-02` (Low desk divider); `wave2.office-r01.cub-03` (Tall privacy partition); `wave2.office-r01.cub-04` (Glazed upper partition); `wave2.office-r01.cub-05` (Solid lower partition); `wave2.office-r01.cub-06` (Open-ended doorway module); `wave2.office-r01.prn-01` (Compact inkjet); `wave2.office-r01.prn-02` (Laser printer); `wave2.office-r01.prn-03` (A4 multifunction); `wave2.office-r01.prn-04` (A3 copier); `wave2.office-r01.prn-05` (Flatbed scanner); `wave2.office-r01.prn-06` (Floor-standing MFP); `wave2.office-r01.mtb-01` (Rectangular conference table); `wave2.office-r01.mtb-02` (Rounded meeting table); `wave2.office-r01.mtb-03` (Oval conference table); `wave2.office-r01.mtb-04` (Circular discussion table); `wave2.office-r01.mtb-05` (Sectional conference table); `wave2.office-r01.mtb-06` (Four-person table); `wave2.office-r01.wbr-01` (Wall-mounted whiteboard); `wave2.office-r01.wbr-02` (Compact board); `wave2.office-r01.wbr-03` (Conference board); `wave2.office-r01.wbr-04` (Mobile whiteboard); `wave2.office-r01.wbr-05` (Rotating two-sided board); `wave2.office-r01.wbr-06` (Glass presentation board); `wave2.office-r01.tel-01` (Corded desk telephone); `wave2.office-r01.tel-02` (Compact telephone); `wave2.office-r01.tel-03` (Digital display phone); `wave2.office-r01.tel-04` (Multi-line reception phone); `wave2.office-r01.tel-05` (Analog rotary phone); `wave2.office-r01.tel-06` (Cordless charging base); `wave2.office-r01.stn-01` (Ballpoint pen); `wave2.office-r01.stn-02` (Wooden pencil); `wave2.office-r01.stn-03` (Whiteboard marker); `wave2.office-r01.stn-04` (Stapler); `wave2.office-r01.stn-05` (Sticky-note pad); `wave2.office-r01.stn-06` (Notebook); `wave2.office-r01.doc-01` (100-sheet A4 stack); `wave2.office-r01.doc-02` (Manila folder); `wave2.office-r01.doc-03` (Ring binder); `wave2.office-r01.doc-04` (Envelope); `wave2.office-r01.doc-05` (Loose curled sheets); `wave2.office-r01.doc-06` (Document tray); `wave2.office-r01.stn-07` (Mechanical pencil); `wave2.office-r01.stn-08` (Highlighter); `wave2.office-r01.stn-09` (Pen cap); `wave2.office-r01.stn-10` (Eraser); `wave2.office-r01.stn-11` (Pencil sharpener); `wave2.office-r01.stn-12` (Pen holder); `wave2.office-r01.stn-13` (Scissors); `wave2.office-r01.stn-14` (Ruler); `wave2.office-r01.stn-15` (Tape dispenser); `wave2.office-r01.stn-16` (Calculator); `wave2.office-r01.stn-17` (Paper clip); `wave2.office-r01.stn-18` (Binder clip); `wave2.office-r01.stn-19` (Rubber band); `wave2.office-r01.stn-20` (Coffee mug); `wave2.office-r01.stn-21` (Desk organizer); `wave2.office-r01.stn-22` (Wastepaper bin); `wave2.office-r01.stn-23` (Correction tape); `wave2.office-r01.stn-24` (Staple remover); `wave2.office-r01.doc-07` (Open folder); `wave2.office-r01.doc-08` (Closed folder); `wave2.office-r01.doc-09` (Hanging file); `wave2.office-r01.doc-10` (Mixed folder stack); `wave2.office-r01.doc-11` (Open ring binder); `wave2.office-r01.doc-12` (Closed ring binder); `wave2.office-r01.doc-13` (Hardcover notebook); `wave2.office-r01.doc-14` (Spiral notebook); `wave2.office-r01.doc-15` (Archive box); `wave2.office-r01.doc-16` (Document storage box); `wave2.office-r01.doc-17` (Crumpled paper); `wave2.office-r01.doc-18` (Torn paper); `wave2.office-r01.doc-19` (Folded document); `wave2.office-r01.doc-20` (Scattered paper cluster); `wave2.office-r01.doc-21` (Newspaper sheet); `wave2.office-r01.doc-22` (Clipboard); `wave2.office-r01.doc-23` (Generic ID card); `wave2.office-r01.doc-24` (Empty paper packaging).

Governing data: `game/data/assets/registry.json`.

### wave2:shrubs-r02 (120 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/shrubs-r02/index.mjs`.

IDs to review individually: `wave2.shrubs-r02.sw-01-01` (Standard rectangular); `wave2.shrubs-r02.sw-01-02` (Low garden); `wave2.shrubs-r02.sw-01-03` (Tall privacy); `wave2.shrubs-r02.sw-01-04` (Narrow boundary); `wave2.shrubs-r02.sw-01-05` (Wide compact); `wave2.shrubs-r02.sw-01-06` (Rounded top); `wave2.shrubs-r02.sw-01-07` (Rounded ornamental); `wave2.shrubs-r02.sw-01-08` (Straight connector); `wave2.shrubs-r02.sw-01-09` (External corner); `wave2.shrubs-r02.sw-01-10` (Internal corner); `wave2.shrubs-r02.sw-01-11` (Natural end); `wave2.shrubs-r02.sw-01-12` (Slope module); `wave2.shrubs-r02.sw-02-01` (Lightly overgrown); `wave2.shrubs-r02.sw-02-02` (Moderately overgrown); `wave2.shrubs-r02.sw-02-03` (Heavily overgrown); `wave2.shrubs-r02.sw-02-04` (Tall neglected privacy); `wave2.shrubs-r02.sw-02-05` (Broad spreading); `wave2.shrubs-r02.sw-02-06` (Asymmetric); `wave2.shrubs-r02.sw-02-07` (Protruding branches); `wave2.shrubs-r02.sw-02-08` (Partially dead); `wave2.shrubs-r02.sw-02-09` (Broken sections); `wave2.shrubs-r02.sw-02-10` (Passage gap); `wave2.shrubs-r02.sw-02-11` (Vine entangled); `wave2.shrubs-r02.sw-02-12` (Aging neglected); `wave2.shrubs-r02.sw-03-01` (Compact pink); `wave2.shrubs-r02.sw-03-02` (Broad hydrangea); `wave2.shrubs-r02.sw-03-03` (White flowering); `wave2.shrubs-r02.sw-03-04` (Purple azalea); `wave2.shrubs-r02.sw-03-05` (Wild rose); `wave2.shrubs-r02.sw-03-06` (Sparse flowering); `wave2.shrubs-r02.sw-03-07` (Dense flowering); `wave2.shrubs-r02.sw-03-08` (Tall spreading); `wave2.shrubs-r02.sw-03-09` (Budding shrub); `wave2.shrubs-r02.sw-03-10` (Overgrown flowering); `wave2.shrubs-r02.sw-03-11` (Faded blossoms); `wave2.shrubs-r02.sw-03-12` (Partially dead); `wave2.shrubs-r02.sw-04-01` (Small rounded); `wave2.shrubs-r02.sw-04-02` (Medium dense); `wave2.shrubs-r02.sw-04-03` (Large spreading); `wave2.shrubs-r02.sw-04-04` (Tall narrow); `wave2.shrubs-r02.sw-04-05` (Low spreading); `wave2.shrubs-r02.sw-04-06` (Open branching); `wave2.shrubs-r02.sw-04-07` (Dense woodland); `wave2.shrubs-r02.sw-04-08` (Foundation side); `wave2.shrubs-r02.sw-04-09` (Asymmetric roadside); `wave2.shrubs-r02.sw-04-10` (Overgrown garden); `wave2.shrubs-r02.sw-04-11` (Dry declining); `wave2.shrubs-r02.sw-04-12` (Partially dead); `wave2.shrubs-r02.sw-05-01` (Juvenile fern); `wave2.shrubs-r02.sw-05-02` (Emerging fiddleheads); `wave2.shrubs-r02.sw-05-03` (Woodland fern); `wave2.shrubs-r02.sw-05-04` (Large spreading); `wave2.shrubs-r02.sw-05-05` (Sword fern); `wave2.shrubs-r02.sw-05-06` (Broad arching); `wave2.shrubs-r02.sw-05-07` (Sparse shaded); `wave2.shrubs-r02.sw-05-08` (Tall upright); `wave2.shrubs-r02.sw-05-09` (Asymmetric); `wave2.shrubs-r02.sw-05-10` (Overgrown clump); `wave2.shrubs-r02.sw-05-11` (Dry brown); `wave2.shrubs-r02.sw-05-12` (Trampled fern); `wave2.shrubs-r02.sw-06-01` (White daisy); `wave2.shrubs-r02.sw-06-02` (Yellow meadow); `wave2.shrubs-r02.sw-06-03` (Purple meadow); `wave2.shrubs-r02.sw-06-04` (Mixed meadow); `wave2.shrubs-r02.sw-06-05` (Clover flowers); `wave2.shrubs-r02.sw-06-06` (Sparse roadside); `wave2.shrubs-r02.sw-06-07` (Dense meadow); `wave2.shrubs-r02.sw-06-08` (Low growing); `wave2.shrubs-r02.sw-06-09` (Tall mixed); `wave2.shrubs-r02.sw-06-10` (Budding); `wave2.shrubs-r02.sw-06-11` (Dry seed heads); `wave2.shrubs-r02.sw-06-12` (Trampled); `wave2.shrubs-r02.sw-07-01` (Pavement crack); `wave2.shrubs-r02.sw-07-02` (Dandelion); `wave2.shrubs-r02.sw-07-03` (Broadleaf plantain); `wave2.shrubs-r02.sw-07-04` (Thistle); `wave2.shrubs-r02.sw-07-05` (Tall upright); `wave2.shrubs-r02.sw-07-06` (Branching weed); `wave2.shrubs-r02.sw-07-07` (Sparse roadside); `wave2.shrubs-r02.sw-07-08` (Dense neglected); `wave2.shrubs-r02.sw-07-09` (Mixed seed heads); `wave2.shrubs-r02.sw-07-10` (Dry weed); `wave2.shrubs-r02.sw-07-11` (Broken trampled); `wave2.shrubs-r02.sw-07-12` (Partially harvested); `wave2.shrubs-r02.sw-08-01` (Compact blackberry); `wave2.shrubs-r02.sw-08-02` (Spreading blackberry); `wave2.shrubs-r02.sw-08-03` (Raspberry canes); `wave2.shrubs-r02.sw-08-04` (Red currant); `wave2.shrubs-r02.sw-08-05` (Sparse berries); `wave2.shrubs-r02.sw-08-06` (Tall berry shrub); `wave2.shrubs-r02.sw-08-07` (Low spreading); `wave2.shrubs-r02.sw-08-08` (Dense woodland edge); `wave2.shrubs-r02.sw-08-09` (Heavy fruiting); `wave2.shrubs-r02.sw-08-10` (Partially harvested); `wave2.shrubs-r02.sw-08-11` (Aging berry); `wave2.shrubs-r02.sw-08-12` (Declining berry); `wave2.shrubs-r02.sw-09-01` (Small rosette); `wave2.shrubs-r02.sw-09-02` (Large rosette); `wave2.shrubs-r02.sw-09-03` (Rounded leaf); `wave2.shrubs-r02.sw-09-04` (Heart shaped); `wave2.shrubs-r02.sw-09-05` (Elongated leaf); `wave2.shrubs-r02.sw-09-06` (Dense hosta); `wave2.shrubs-r02.sw-09-07` (Variegated hosta); `wave2.shrubs-r02.sw-09-08` (Tall stemmed); `wave2.shrubs-r02.sw-09-09` (Low spreading); `wave2.shrubs-r02.sw-09-10` (Damaged leaf); `wave2.shrubs-r02.sw-09-11` (Yellowing leaf); `wave2.shrubs-r02.sw-09-12` (Dry collapsed); `wave2.shrubs-r02.sw-10-01` (Orange daylily); `wave2.shrubs-r02.sw-10-02` (Yellow daylily); `wave2.shrubs-r02.sw-10-03` (Purple iris); `wave2.shrubs-r02.sw-10-04` (White garden flower); `wave2.shrubs-r02.sw-10-05` (Compact ornamental grass); `wave2.shrubs-r02.sw-10-06` (Tall ornamental grass); `wave2.shrubs-r02.sw-10-07` (Variegated foliage); `wave2.shrubs-r02.sw-10-08` (Low garden border); `wave2.shrubs-r02.sw-10-09` (Dense flowering); `wave2.shrubs-r02.sw-10-10` (Overgrown ornamental); `wave2.shrubs-r02.sw-10-11` (Post flowering); `wave2.shrubs-r02.sw-10-12` (Dry garden plant).

Governing data: `game/data/assets/registry.json`.

### wave2:woodland-r03 (60 records)

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: selected variants in streamed terrain; per-variant activation not inferred.

Fetch: `game/src/assets/environment/vegetation/woodland-r03/index.mjs`.

IDs to review individually: `wave2.woodland-r03.t1-01` (broad); `wave2.woodland-r03.t1-02` (tall); `wave2.woodland-r03.t1-03` (low-branched); `wave2.woodland-r03.t1-04` (dense); `wave2.woodland-r03.t1-05` (open-grown); `wave2.woodland-r03.t1-06` (asymmetric); `wave2.woodland-r03.t1-07` (forked); `wave2.woodland-r03.t1-08` (leaning); `wave2.woodland-r03.t1-09` (part-dead); `wave2.woodland-r03.t1-10` (storm-damaged); `wave2.woodland-r03.t1-11` (gnarled); `wave2.woodland-r03.t1-12` (aging); `wave2.woodland-r03.t2-01` (rounded); `wave2.woodland-r03.t2-02` (tall); `wave2.woodland-r03.t2-03` (broad); `wave2.woodland-r03.t2-04` (dense); `wave2.woodland-r03.t2-05` (sparse); `wave2.woodland-r03.t2-06` (forked); `wave2.woodland-r03.t2-07` (leaning); `wave2.woodland-r03.t2-08` (asymmetric); `wave2.woodland-r03.t2-09` (aging); `wave2.woodland-r03.t2-10` (storm-damaged); `wave2.woodland-r03.t2-11` (part-dead); `wave2.woodland-r03.t2-12` (irregular); `wave2.woodland-r03.t3-01` (single); `wave2.woodland-r03.t3-02` (double); `wave2.woodland-r03.t3-03` (multi-stem); `wave2.woodland-r03.t3-04` (narrow); `wave2.woodland-r03.t3-05` (leaning); `wave2.woodland-r03.t3-06` (open-crown); `wave2.woodland-r03.t3-07` (dense); `wave2.woodland-r03.t3-08` (sparse); `wave2.woodland-r03.t3-09` (weathered); `wave2.woodland-r03.t3-10` (storm-damaged); `wave2.woodland-r03.t4-01` (oak); `wave2.woodland-r03.t4-02` (maple); `wave2.woodland-r03.t4-03` (birch); `wave2.woodland-r03.t4-04` (sapling); `wave2.woodland-r03.t4-05` (narrow); `wave2.woodland-r03.t4-06` (broad); `wave2.woodland-r03.t4-07` (forked); `wave2.woodland-r03.t4-08` (leaning); `wave2.woodland-r03.t4-09` (garden); `wave2.woodland-r03.t4-10` (part-dead); `wave2.woodland-r03.t5-01` (recent); `wave2.woodland-r03.t5-02` (leafless); `wave2.woodland-r03.t5-03` (broken-top); `wave2.woodland-r03.t5-04` (lightning); `wave2.woodland-r03.t5-05` (hollow); `wave2.woodland-r03.t5-06` (collapsed); `wave2.woodland-r03.t5-07` (stripped); `wave2.woodland-r03.t5-08` (snag); `wave2.woodland-r03.t6-01` (fresh-oak); `wave2.woodland-r03.t6-02` (fresh-maple); `wave2.woodland-r03.t6-03` (birch); `wave2.woodland-r03.t6-04` (weathered); `wave2.woodland-r03.t6-05` (moss); `wave2.woodland-r03.t6-06` (hollow); `wave2.woodland-r03.t6-07` (jagged); `wave2.woodland-r03.t6-08` (rotten).

Governing data: `game/data/assets/registry.json`.

### oak-source-models (45 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: QA-only; not public runtime.

Fetch: `authoring/oak-kitchen`.

IDs to review individually: `oak:base-0.3` (base-0.3); `oak:base-0.6` (base-0.6); `oak:base-0.9` (base-0.9); `oak:upper-0.3` (upper-0.3); `oak:upper-0.6` (upper-0.6); `oak:upper-0.9` (upper-0.9); `oak:corner` (corner); `oak:sink` (sink); `oak:top-0.3` (top-0.3); `oak:top-0.6` (top-0.6); `oak:top-0.9` (top-0.9); `oak:top-sink` (top-sink); `oak:top-corner` (top-corner); `oak:top-cooktop` (top-cooktop); `oak:top-end` (top-end); `oak:filler` (filler); `oak:backsplash` (backsplash); `oak:fridge-bay` (fridge-bay); `oak:fridge` (fridge); `oak:stove-bay` (stove-bay); `oak:cooker` (cooker); `oak:built-in` (built-in); `oak:pantry` (pantry); `oak:pantry-bin` (pantry-bin); `oak:island-storage` (island-storage); `oak:island-seating` (island-seating); `oak:table` (table); `oak:chair` (chair); `oak:bench` (bench); `oak:stool` (stool); `oak:clutter-cutting-board` (clutter-cutting-board); `oak:clutter-knife` (clutter-knife); `oak:clutter-mug` (clutter-mug); `oak:clutter-plate` (clutter-plate); `oak:clutter-plate-stack` (clutter-plate-stack); `oak:clutter-bowl` (clutter-bowl); `oak:clutter-kettle` (clutter-kettle); `oak:clutter-saucepan` (clutter-saucepan); `oak:clutter-utensil-holder` (clutter-utensil-holder); `oak:clutter-folded-towel` (clutter-folded-towel); `oak:clutter-dish-rack` (clutter-dish-rack); `oak:clutter-jar` (clutter-jar); `oak:clutter-food-tin` (clutter-food-tin); `oak:clutter-jar-tall` (clutter-jar-tall); `oak:clutter-tin-tall` (clutter-tin-tall).

Governing data: `game/data/assets/oak-kitchen-catalog.json`.

### source-factory-units (53 records)

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/electrical.mjs`.

IDs to review individually: `factory:game/src/assets/factories/electrical.mjs` (electrical.mjs).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: native-factory.

Fetch: `game/src/assets/factories/clutter.mjs`; `authoring/clutter-r01/source/Project_Z_Environmental_Clutter_Kit.html`.

IDs to review individually: `factory:game/src/assets/factories/clutter.mjs` (clutter.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/street.mjs`.

IDs to review individually: `factory:game/src/assets/factories/street.mjs` (street.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: native-factory.

Fetch: `game/src/assets/factories/food-equipment.mjs`.

IDs to review individually: `factory:game/src/assets/factories/food-equipment.mjs` (food-equipment.mjs).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: native-factory.

Fetch: `game/src/assets/factories/wearable.mjs`; `authoring/wearable-r05/source/Project_Z_Wearable_Storage_Viewer_R05.html`.

IDs to review individually: `factory:game/src/assets/factories/wearable.mjs` (wearable.mjs).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: native-factory.

Fetch: `game/src/assets/factories/house.mjs`.

IDs to review individually: `factory:game/src/assets/factories/house.mjs` (house.mjs).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: native-factory.

Fetch: `game/src/assets/factories/crocodile.mjs`.

IDs to review individually: `factory:game/src/assets/factories/crocodile.mjs` (crocodile.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/roads.mjs`.

IDs to review individually: `factory:game/src/assets/factories/roads.mjs` (roads.mjs).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: native-factory.

Fetch: `game/src/assets/factories/terrain.mjs`; `authoring/terrain-foundry/source/modular_terrain_tile_kit.html`.

IDs to review individually: `factory:game/src/assets/factories/terrain.mjs` (terrain.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/utility.mjs`; `authoring/utility-r02/source/small_utility_structures_r02.html`.

IDs to review individually: `factory:game/src/assets/factories/utility.mjs` (utility.mjs).

**Master prompt:** Compare PZ_REF_011, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine realistic medical equipment, cleanable surface finishes, labels, hardware and packaging; preserve affordances and examination clearance. Recorded status: native-factory.

Fetch: `game/src/assets/factories/medical.mjs`; `authoring/medical-r04/source/Project_Z_HVR09_Medical_Props_R04.html`.

IDs to review individually: `factory:game/src/assets/factories/medical.mjs` (medical.mjs).

**Master prompt:** Compare PZ_REF_001, PZ_REF_024, PZ_REF_026 (exact PNG links above). Improve coherent sky, sun, shadow and wetness; compare fixed camera and time. Recorded status: native-factory.

Fetch: `game/src/assets/factories/portable-lighting.mjs`.

IDs to review individually: `factory:game/src/assets/factories/portable-lighting.mjs` (portable-lighting.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/dumpster.mjs`; `authoring/dumpster-r05/source/Project_Z_HVR14_Urban_Dumpster_R05.html`.

IDs to review individually: `factory:game/src/assets/factories/dumpster.mjs` (dumpster.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/boundary.mjs`.

IDs to review individually: `factory:game/src/assets/factories/boundary.mjs` (boundary.mjs).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: native-factory.

Fetch: `game/src/assets/factories/resources.mjs`; `authoring/resources-r01/source/Project_Z_Resource_Assets.html`.

IDs to review individually: `factory:game/src/assets/factories/resources.mjs` (resources.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/traffic.mjs`; `authoring/traffic-r03/source/Project_Z_Traffic_Infrastructure_Kit.html`.

IDs to review individually: `factory:game/src/assets/factories/traffic.mjs` (traffic.mjs).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: native-factory.

Fetch: `game/src/assets/factories/drainage.mjs`.

IDs to review individually: `factory:game/src/assets/factories/drainage.mjs` (drainage.mjs).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: native-factory.

Fetch: `game/src/assets/factories/workshop.mjs`; `authoring/workshop-r03/source/Project_Z_Workshop_Tools_R03.html`.

IDs to review individually: `factory:game/src/assets/factories/workshop.mjs` (workshop.mjs).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: native-factory.

Fetch: `game/src/assets/factories/apartment.mjs`; `authoring/apartment-kit/source/residential_apartment_building_aaa_v1.6.html`.

IDs to review individually: `factory:game/src/assets/factories/apartment.mjs` (apartment.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: native-factory.

Fetch: `game/src/assets/factories/market.mjs`; `authoring/market-v5/source/small_town_supermarket_equipment_v5.html`.

IDs to review individually: `factory:game/src/assets/factories/market.mjs` (market.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: native-factory.

Fetch: `game/src/assets/factories/shelving.mjs`; `authoring/shelving-aaa/source/retail_shelving_system_aaa.html`.

IDs to review individually: `factory:game/src/assets/factories/shelving.mjs` (shelving.mjs).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: native-factory.

Fetch: `game/src/assets/factories/checkout-shelving.mjs`; `authoring/retail-r02/source/supermarket_interior_asset_pack_checkout_R02_1.html`.

IDs to review individually: `factory:game/src/assets/factories/checkout-shelving.mjs` (checkout-shelving.mjs).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: native-factory.

Fetch: `game/src/assets/factories/checkout.mjs`; `authoring/retail-r02/source/supermarket_interior_asset_pack_checkout_R02_1.html`.

IDs to review individually: `factory:game/src/assets/factories/checkout.mjs` (checkout.mjs).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/appliances.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/appliances.ts` (appliances.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/connections.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/connections.ts` (connections.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/core.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/core.ts` (core.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/definitions.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/definitions.ts` (definitions.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/materials.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/materials.ts` (materials.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/props.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/props.ts` (props.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/room.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/room.ts` (room.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/laundry-utility-kit/types.ts`.

IDs to review individually: `factory:authoring/laundry-utility-kit/types.ts` (types.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/adapters.ts`.

IDs to review individually: `factory:authoring/living-room-kit/adapters.ts` (adapters.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/decor.ts`.

IDs to review individually: `factory:authoring/living-room-kit/decor.ts` (decor.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/export.ts`.

IDs to review individually: `factory:authoring/living-room-kit/export.ts` (export.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/furniture.ts`.

IDs to review individually: `factory:authoring/living-room-kit/furniture.ts` (furniture.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/geometry.ts`.

IDs to review individually: `factory:authoring/living-room-kit/geometry.ts` (geometry.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/index.ts`.

IDs to review individually: `factory:authoring/living-room-kit/index.ts` (index.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/registry.ts`.

IDs to review individually: `factory:authoring/living-room-kit/registry.ts` (registry.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/resources.ts`.

IDs to review individually: `factory:authoring/living-room-kit/resources.ts` (resources.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/room.ts`.

IDs to review individually: `factory:authoring/living-room-kit/room.ts` (room.ts).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: authoring-source.

Fetch: `authoring/living-room-kit/types.ts`.

IDs to review individually: `factory:authoring/living-room-kit/types.ts` (types.ts).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/project-z-groceries-source/kit.ts`.

IDs to review individually: `factory:authoring/project-z-groceries-source/kit.ts` (kit.ts).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/manifest.json`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/manifest.json` (manifest.json).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/state.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/state.mjs` (state.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/shelf.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/shelf.mjs` (shelf.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/geometry.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/geometry.mjs` (geometry.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/host-bridge.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/host-bridge.mjs` (host-bridge.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/definitions.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/definitions.mjs` (definitions.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/contents.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/contents.mjs` (contents.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/export.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/export.mjs` (export.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/labels.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/labels.mjs` (labels.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/kit.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/kit.mjs` (kit.mjs).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: authoring-source.

Fetch: `authoring/Project_Z_Preserved_Food_R01/index.mjs`.

IDs to review individually: `factory:authoring/Project_Z_Preserved_Food_R01/index.mjs` (index.mjs).

Governing data: `game/data/factory-sources.json`.

### catalog-source-packages (29 records)

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: catalogued.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `package:bath-atelier-assets.zip` (bath-atelier-assets.zip).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: catalogued.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `package:chicken-r08-three.html` (chicken-r08-three.html).

**Master prompt:** Compare PZ_REF_017, PZ_REF_018, PZ_REF_020, PZ_REF_025 (exact PNG links above). Refine species anatomy, plumage/fur/scale response and grounded feet; preserve skeleton, movement, state, hitbox and habitat ownership. Recorded status: catalogued.

Fetch: `game/src/assets/animals/crocodile.mjs`.

IDs to review individually: `package:estuary_crocodile_R04.html` (estuary_crocodile_R04.html).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: catalogued.

Fetch: `authoring/laundry-utility-kit/appliances.ts`; `authoring/laundry-utility-kit/connections.ts`; `authoring/laundry-utility-kit/core.ts`; `authoring/laundry-utility-kit/definitions.ts`; `authoring/laundry-utility-kit/materials.ts`; `authoring/laundry-utility-kit/props.ts`; `authoring/laundry-utility-kit/room.ts`; `authoring/laundry-utility-kit/types.ts`.

IDs to review individually: `package:laundry-utility-kit.zip` (laundry-utility-kit.zip).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: catalogued.

Fetch: `authoring/living-room-kit/adapters.ts`; `authoring/living-room-kit/decor.ts`; `authoring/living-room-kit/export.ts`; `authoring/living-room-kit/furniture.ts`; `authoring/living-room-kit/geometry.ts`; `authoring/living-room-kit/index.ts`; `authoring/living-room-kit/registry.ts`; `authoring/living-room-kit/resources.ts`; `authoring/living-room-kit/room.ts`; `authoring/living-room-kit/types.ts`.

IDs to review individually: `package:living-room-kit.zip` (living-room-kit.zip).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/roads.mjs`.

IDs to review individually: `package:modular_road_system_aaa.html` (modular_road_system_aaa.html).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: catalogued.

Fetch: `game/src/assets/architecture/house.mjs`.

IDs to review individually: `package:modular_suburban_house_shell_kit_R02.html` (modular_suburban_house_shell_kit_R02.html).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: catalogued.

Fetch: `game/src/assets/environment/terrain.mjs`; `authoring/terrain-foundry/source/modular_terrain_tile_kit.html`.

IDs to review individually: `package:modular_terrain_tile_kit.html` (modular_terrain_tile_kit.html).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: native-source-recovered-owner-rights-confirmed-qa-host-candidate.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `package:oak-kitchen-showcase.html` (oak-kitchen-showcase.html).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: catalogued.

Fetch: `authoring/project-z-groceries-source/kit.ts`.

IDs to review individually: `package:project-z-groceries-source.zip` (project-z-groceries-source.zip).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/electrical.mjs`.

IDs to review individually: `package:Project_Z_Electrical_Utility_Infrastructure_Kit.html` (Project_Z_Electrical_Utility_Infrastructure_Kit.html).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: catalogued.

Fetch: `game/src/assets/environment/clutter.mjs`.

IDs to review individually: `package:Project_Z_Environmental_Clutter_Kit.html` (Project_Z_Environmental_Clutter_Kit.html).

**Master prompt:** Compare PZ_REF_011, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine realistic medical equipment, cleanable surface finishes, labels, hardware and packaging; preserve affordances and examination clearance. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/medical.mjs`.

IDs to review individually: `package:Project_Z_HVR09_Medical_Props_R04.html` (Project_Z_HVR09_Medical_Props_R04.html).

**Master prompt:** Compare PZ_REF_001, PZ_REF_024, PZ_REF_026 (exact PNG links above). Improve coherent sky, sun, shadow and wetness; compare fixed camera and time. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/portable-lighting.mjs`.

IDs to review individually: `package:Project_Z_HVR10_Portable_Lighting_R01.html` (Project_Z_HVR10_Portable_Lighting_R01.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/dumpster.mjs`.

IDs to review individually: `package:Project_Z_HVR14_Urban_Dumpster_R05.html` (Project_Z_HVR14_Urban_Dumpster_R05.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/architecture/boundary.mjs`.

IDs to review individually: `package:Project_Z_Modular_Boundary_Construction_Kit.html` (Project_Z_Modular_Boundary_Construction_Kit.html).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: catalogued.

Fetch: `authoring/Project_Z_Preserved_Food_R01/manifest.json`; `authoring/Project_Z_Preserved_Food_R01/state.mjs`; `authoring/Project_Z_Preserved_Food_R01/shelf.mjs`; `authoring/Project_Z_Preserved_Food_R01/geometry.mjs`; `authoring/Project_Z_Preserved_Food_R01/host-bridge.mjs`; `authoring/Project_Z_Preserved_Food_R01/definitions.mjs`; `authoring/Project_Z_Preserved_Food_R01/contents.mjs`; `authoring/Project_Z_Preserved_Food_R01/export.mjs`; `authoring/Project_Z_Preserved_Food_R01/labels.mjs`; `authoring/Project_Z_Preserved_Food_R01/kit.mjs`; `authoring/Project_Z_Preserved_Food_R01/index.mjs`.

IDs to review individually: `package:Project_Z_Preserved_Food_R01.zip` (Project_Z_Preserved_Food_R01.zip).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/resources.mjs`.

IDs to review individually: `package:Project_Z_Resource_Assets.html` (Project_Z_Resource_Assets.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/street.mjs`.

IDs to review individually: `package:Project_Z_Street_Furniture_Kit_R03.html` (Project_Z_Street_Furniture_Kit_R03.html).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/food-equipment.mjs`.

IDs to review individually: `package:Project_Z_ThreeJS_Viewer_R03.html` (Project_Z_ThreeJS_Viewer_R03.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/traffic.mjs`.

IDs to review individually: `package:Project_Z_Traffic_Infrastructure_Kit.html` (Project_Z_Traffic_Infrastructure_Kit.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/infrastructure/drainage.mjs`.

IDs to review individually: `package:Project_Z_Urban_Drainage_Network_Kit_R04_Optimized.html` (Project_Z_Urban_Drainage_Network_Kit_R04_Optimized.html).

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/wearable.mjs`.

IDs to review individually: `package:Project_Z_Wearable_Storage_Viewer_R05.html` (Project_Z_Wearable_Storage_Viewer_R05.html).

**Master prompt:** Compare PZ_REF_015, PZ_REF_016, PZ_REF_025 (exact PNG links above). Refine steel, rubber, wood and tool geometry, fasteners, localized wear, meaningful silhouettes; preserve support and interaction anchors. Recorded status: catalogued.

Fetch: `game/src/assets/equipment/workshop.mjs`.

IDs to review individually: `package:Project_Z_Workshop_Tools_R03.html` (Project_Z_Workshop_Tools_R03.html).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: catalogued.

Fetch: `game/src/assets/architecture/apartment.mjs`; `authoring/apartment-kit/source/residential_apartment_building_aaa_v1.6.html`.

IDs to review individually: `package:residential_apartment_building_aaa_v1.6.html` (residential_apartment_building_aaa_v1.6.html).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: catalogued.

Fetch: `game/src/assets/retail/shelving.mjs`; `authoring/shelving-aaa/source/retail_shelving_system_aaa.html`.

IDs to review individually: `package:retail_shelving_system_aaa.html` (retail_shelving_system_aaa.html).

**Master prompt:** Compare PZ_REF_013, PZ_REF_014, PZ_REF_025 (exact PNG links above). Improve shelving and packaging proportions, material contrast and realistic stock depletion; use shared atlases, retain interaction IDs, clear aisles. Recorded status: catalogued.

Fetch: `game/src/assets/retail/market.mjs`; `authoring/market-v5/source/small_town_supermarket_equipment_v5.html`.

IDs to review individually: `package:small_town_supermarket_equipment_v5.html` (small_town_supermarket_equipment_v5.html).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: catalogued.

Fetch: `game/src/assets/architecture/utility.mjs`; `authoring/utility-r02/source/small_utility_structures_r02.html`.

IDs to review individually: `package:small_utility_structures_r02.html` (small_utility_structures_r02.html).

**Master prompt:** Compare PZ_REF_007, PZ_REF_008, PZ_REF_010, PZ_REF_012, PZ_REF_025 (exact PNG links above). Refine joins, hardware, bevels, upholstery, textiles, wood/ceramic/metal and believable usage marks; preserve dimensions, opening pivots, plumbing, support and walking clearance. Recorded status: catalogued.

Fetch: `game/src/assets/retail/checkout-shelving.mjs`; `game/src/assets/retail/checkout.mjs`; `authoring/retail-r02/source/supermarket_interior_asset_pack_checkout_R02_1.html`.

IDs to review individually: `package:supermarket_interior_asset_pack_checkout_R02_1.html` (supermarket_interior_asset_pack_checkout_R02_1.html).

Governing data: `game/data/assets/registry.json`.

### public-ui-art (6 records)

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `public/assets/ui/loading-continue.webp`; `authoring/ui/loading/continue/PZ-UI-007.png.part-00`; `authoring/ui/loading/continue/PZ-UI-007.png.part-01`; `authoring/ui/loading/continue/PZ-UI-007.png.part-02`.

IDs to review individually: `PZ-UI-007` (PZ-UI-007 · Continue saved game loading screen(1).png).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `public/assets/ui/loading-initial.webp`; `authoring/ui/loading/initial/PZ-UI-004.png.part-00`; `authoring/ui/loading/initial/PZ-UI-004.png.part-01`.

IDs to review individually: `PZ-UI-004` (PZ-UI-004 · Initial loading screen(1).png).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `authoring/ui/main-menu/main-menu.png.part-00`; `authoring/ui/main-menu/main-menu.png.part-01`.

IDs to review individually: `PZ-UI-002` (PZ-UI-002).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `public/assets/ui/loading-native-assets.webp`; `authoring/ui/loading/native-assets/PZ-UI-005.png.part-00`; `authoring/ui/loading/native-assets/PZ-UI-005.png.part-01`.

IDs to review individually: `PZ-UI-005` (PZ-UI-005 · Native asset loading screen(1).png).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `public/assets/ui/project-z-title.webp`; `authoring/ui/title-screen/title.png`.

IDs to review individually: `PZ-UI-001` (PZ-UI-001).

**Master prompt:** Compare PZ_REF_001, PZ_REF_026 (exact PNG links above). Preserve separately approved UI artwork; improve in-engine capture readability and verify UI reference provenance, not gameplay geometry. Recorded status: tracked public UI; not a production deployment.

Fetch: `public/assets/ui/loading-world-streaming.webp`; `authoring/ui/loading/world-streaming/PZ-UI-006.png.part-00`; `authoring/ui/loading/world-streaming/PZ-UI-006.png.part-01`; `authoring/ui/loading/world-streaming/PZ-UI-006.png.part-02`.

IDs to review individually: `PZ-UI-006` (PZ-UI-006 · World streaming loading screen(2).png).

Governing data: `game/data/assets/public-continue-loading-ui.json`; `game/data/assets/public-loading-ui.json`; `game/data/assets/public-menu-ui.json`; `game/data/assets/public-native-loading-ui.json`; `game/data/assets/public-ui.json`; `game/data/assets/public-world-loading-ui.json`.

### identified-slice-and-release-gaps (6 records)

**Master prompt:** Compare PZ_REF_022, PZ_REF_023, PZ_REF_026, PZ_REF_025 (exact PNG links above). Refine anatomical silhouette, fabric construction, seams and natural material response; preserve skinning, equipment sockets, animation and capsule. Recorded status: required or considered; acceptance not demonstrated.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `gap:survivor-clothing-equip` (Playable survivor garment fit and equip).

**Master prompt:** Compare PZ_REF_001, PZ_REF_025, PZ_REF_026 (exact PNG links above). Inspect exact source, identify material and geometry weaknesses against applicable targets; retain functionality and record blockers rather than inventing geometry. Recorded status: required or considered; acceptance not demonstrated.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `gap:audio` (Licensed sound cue set).

**Master prompt:** Compare PZ_REF_003, PZ_REF_004, PZ_REF_016, PZ_REF_025 (exact PNG links above). Improve scale, joinery, cast metal/concrete, decals and wet/dry behavior; preserve road topology, access, utility and collision contracts. Recorded status: required or considered; acceptance not demonstrated.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `gap:drain-network` (Operational drainage/collection set).

**Master prompt:** Compare PZ_REF_018, PZ_REF_019, PZ_REF_004, PZ_REF_025 (exact PNG links above). Improve species/age-specific silhouettes, bark, stems/leaves, ground contact, slope fit, clustered variation, shared wind and LOD. For nonliving clutter use plausible scale and localized weathering. Recorded status: required or considered; acceptance not demonstrated.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `gap:aquatic-crops` (Aquatic plant and cultivated lifecycle variants); `gap:future-effects` (Fire, smoke and fishing scope).

**Master prompt:** Compare PZ_REF_005, PZ_REF_006, PZ_REF_008, PZ_REF_009, PZ_REF_010, PZ_REF_025 (exact PNG links above). Refine structural junctions, openings, roof, glazing and material variation; preserve plans, floor heights, stairs, nav and collision. Recorded status: required or considered; acceptance not demonstrated.

Fetch: No exact tracked source/runtime path in this record; resolve using the governing provenance/registry below, otherwise mark blocked..

IDs to review individually: `gap:long-term-systems` (Shelter construction, cooking/repair or farming gaps).

Governing data: `docs/assets/ASSET_PRODUCTION_MANIFEST.json`.

## Completion gate

Record one status per design record (reviewed, modified+verified, already adequate+evidence, historical preserved, blocked, or deferred), link all exact paths and matched before/after screenshots, report actual test commands and outputs, and never equate manifest coverage with visual completion. Scope actual commits by shared owner, not by 1,480 repetitive edits. Do not change public UI or unrelated files merely to inflate coverage.
