# Asset version register

Baseline rows are authoritative in the [manifest](ASSET_PRODUCTION_MANIFEST.json) and historic selectors remain in the [alias catalog](../../game/data/assets/aliases.json). A file suffix is not approval. Use a repository-pinned original, its exact provenance check and actual runtime selection before promoting an alternate.

| Family | Existing verified source/runtime candidate | Historical/alternate treatment |
|---|---|---|
| Houses / B01–B02 / C01–G01 | Existing [site library](../../game/src/world/native-sites.mjs), [extension mounts](../../game/src/world/district-extensions.mjs), [M69 surveys](../world/BUILDING_PLACEMENT_MANIFEST.md) | Preserve exact model variants and storeys; roof drawing is not an independent replacement selection. |
| Oak kitchen / D01 / workshop | [Oak donor](../../authoring/oak-kitchen) reference recorded by extraction checks and [D01 R02](../environment/RETAIL_R02_INTEGRATION.md) / [workshop R03](../environment/WORKSHOP_R03_INTEGRATION.md) integration | Keep previous donors and stock aliases; an extraction does not prove a drop-in slot or clearance. |
| Bamboo R01 / Woodland R03 / grassland | [Exact archived originals](../../authoring/environment-labs/manifest.json), [native streamed policies](../world/VEGETATION_PLACEMENT_CONTRACT.md) | Do not substitute earlier canopy/cross-plane assets at close range. Live LOD selection is not owner approval for every variant. |
| Climbing, shrubs and conifers | [Wave sources](../../game/data/assets/hillview-wave-02-sources.json) and runtime [vegetation factory tree](../../game/src/assets/environment/vegetation) | Keep climbing R01 while validating R02 overlap. Old conifer R02 IDs and R03 source version are separate evidence; compare variant identity before replacing. |
| Medical / wearables / watering and food | [Medical R04](../environment/MEDICAL_R04_INTEGRATION.md), [wearable R05](../../authoring/wearable-r05), [food equipment R03](../environment/food-equipment-r03-integration.md) | Historical donor packaging and runtime item IDs differ. Store capacities, condition and empty packaging follow gameplay data. |
| Chicken R08 and crocodile R04 | [Original files](../../authoring/wildlife), [estuary runtime report](../environment/ESTUARY_WILDLIFE_PASS.md) | Archived, geometric and animation evidence do not blanket-clear commercial rights; keep known clearance separate by exact source. |
| Title/menu/loading | [Provenance ledger](ASSET_PROVENANCE_REGISTER.md) and build policy | Preserve source originals; only specifically allowlisted runtime artwork is publishable. |

No new source license or owner signoff inferred. Exact hashes for linked tracked sources are returned by the [audit evidence](../qa/evidence/phase-04/inventory-evidence.json).
