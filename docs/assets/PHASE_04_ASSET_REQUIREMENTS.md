# Phase 04 intake requirements (not authorized implementation)

Inputs: [existing asset manifest](ASSET_PRODUCTION_MANIFEST.json), [catalog](ASSET_CATALOG.md), [provenance](ASSET_PROVENANCE_REGISTER.md), [current placement](../world/BUILDING_PLACEMENT_MANIFEST.md).

| Priority | Family | Actual status / next evidence |
|---|---|---|
| P0 | A01 house, threshold and furniture | Existing native shell and furnishings. Reuse H04 and current interactions; verify fit/swing/collision and expose only a demonstrated missing component. |
| P0 | Clothing, backpack, resource and crafted visuals | Existing wearable, item and resource kits. Inventory-to-mount identity, interaction bounds and approved slots need validation before declaring missing models. |
| P0 | Woodland, shoreline and infected sample | Woodland/grass/bamboo and estuary rendering already exist; preserve detail and shared native IDs. Verify representative fixture alignment, LOD and rights; do not infer missing approved species. |
| P1 | Apartment, clinic, market, workshop, utility | Existing donors and native models; verify entrances, stairs, working doors, furniture clearance and physical-GPU budgets. Do not treat missing approach evidence as missing architecture. |
| P1 | Farm wildlife, water and infrastructure | Existing hens, wildlife and supported kits. Audit per-asset rights, scale, variant and registration. Exact new drains/crossings are unproven geographical requirements, not procurement tasks. |
| P1 | Additional model/LOD/collision and conversion gaps | No exact-source missing model is certified while geographic parity is open. Audit source vs public registry; maintain donor originals. Convert only proven requirements with approved rights; do not load GLB/GLTF at runtime or introduce placeholders. |

Each intake needs asset ID, rights, exact original/version/hash, mount/pivot and metric footprint, collision and interaction sockets, named LOD caps and browser acceptance. Never scale a model to distort it or move an approved footprint. Existing uncertain rights require explicit clearance, not inferred permission.
