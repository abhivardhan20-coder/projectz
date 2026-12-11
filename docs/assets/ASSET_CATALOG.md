# Hillview asset catalog
The [machine-readable catalog](../../game/data/assets/registry.json) is authoritative. Its 53 entries comprise 30 converted model families and 23 procedural factory modules; a factory can produce multiple models. The 87 converted representations include LODs and alternate poses, not 87 independently placed models.

| Donor package | Category | Native conversions | Published source files | Status |
| --- | --- | ---: | ---: | --- |
| `bath-atelier-assets.zip` | interiors/bathroom | 81 | 0 | catalogued |
| `chicken-r08-three.html` | animals/poultry | 3 | 0 | catalogued |
| `estuary_crocodile_R04.html` | animals | 0 | 1 | catalogued |
| `laundry-utility-kit.zip` | interiors/laundry | 1 | 8 | catalogued |
| `living-room-kit.zip` | interiors/living-room | 2 | 10 | catalogued |
| `modular_road_system_aaa.html` | infrastructure | 0 | 1 | catalogued |
| `modular_suburban_house_shell_kit_R02.html` | architecture | 0 | 1 | catalogued |
| `modular_terrain_tile_kit.html` | environment | 0 | 1 | catalogued |
| `oak-kitchen-showcase.html` | interiors/kitchen | 0 | 0 | extraction-incomplete |
| `project-z-groceries-source.zip` | equipment/groceries | 0 | 1 | catalogued |
| `Project_Z_Electrical_Utility_Infrastructure_Kit.html` | infrastructure | 0 | 1 | catalogued |
| `Project_Z_Environmental_Clutter_Kit.html` | environment | 0 | 1 | catalogued |
| `Project_Z_HVR09_Medical_Props_R04.html` | equipment | 0 | 1 | catalogued |
| `Project_Z_HVR10_Portable_Lighting_R01.html` | equipment | 0 | 1 | catalogued |
| `Project_Z_HVR14_Urban_Dumpster_R05.html` | infrastructure | 0 | 1 | catalogued |
| `Project_Z_Modular_Boundary_Construction_Kit.html` | architecture | 0 | 1 | catalogued |
| `Project_Z_Preserved_Food_R01.zip` | equipment/preserved-food | 0 | 11 | catalogued |
| `Project_Z_Resource_Assets.html` | equipment | 0 | 1 | catalogued |
| `Project_Z_Street_Furniture_Kit_R03.html` | infrastructure | 0 | 1 | catalogued |
| `Project_Z_ThreeJS_Viewer_R03.html` | equipment | 0 | 1 | catalogued |
| `Project_Z_Traffic_Infrastructure_Kit.html` | infrastructure | 0 | 1 | catalogued |
| `Project_Z_Urban_Drainage_Network_Kit_R04_Optimized.html` | infrastructure | 0 | 1 | catalogued |
| `Project_Z_Wearable_Storage_Viewer_R05.html` | equipment | 0 | 1 | catalogued |
| `Project_Z_Workshop_Tools_R03.html` | equipment | 0 | 1 | catalogued |
| `residential_apartment_building_aaa_v1.6.html` | architecture | 0 | 1 | catalogued |
| `retail_shelving_system_aaa.html` | retail | 0 | 1 | catalogued |
| `small_town_supermarket_equipment_v5.html` | retail | 0 | 1 | catalogued |
| `small_utility_structures_r02.html` | architecture | 0 | 1 | catalogued |
| `supermarket_interior_asset_pack_checkout_R02_1.html` | retail | 0 | 2 | catalogued |

## Phase 01 production view (2026-12-11)

The [asset production manifest](ASSET_PRODUCTION_MANIFEST.json) is a read-only view pinned to the [inspected main](../design/PROJECT_BASELINE.md). The runtime registry remains authoritative for loading. Snapshot: 1,480 unique design records, including 87 public native representations, 53 catalog families, 1,156 Wave 02 model IDs, 45 Forge deliverables, 45 Oak catalog models, 53 source-factory units, 29 package records, 6 public artwork manifests and 6 logged gap entries. Counts describe different levels; they are **not** unique world placements or total public models when summed by asset meaning. Standalone source references and aliases are retained. See [gaps](ASSET_GAP_ANALYSIS.md), [provenance](ASSET_PROVENANCE_REGISTER.md) and [acceptance](ASSET_ACCEPTANCE_CHECKLIST.md).

## Phase 04 intake

See the [audited asset baseline](PHASE_04_ASSET_BASELINE.md), [source versions](ASSET_VERSION_REGISTER.md) and [verified evidence gaps](ASSET_PRODUCTION_BACKLOG.md). Reproduce the checked runtime paths and 87 public native descriptors with the manifest audit; do not infer readiness from a registry entry.
