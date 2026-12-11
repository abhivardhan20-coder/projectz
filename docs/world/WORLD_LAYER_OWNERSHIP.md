# Hillview layer ownership

| Layer | Authority | Derived consumers |
|---|---|---|
| Metric frame, districts, parcels, graph | [layout](../../game/src/world/layout.mjs) | Site mount, stream index, roads, placements |
| Terrain and wetlands | [civil mesh](../../game/src/world/civil-mesh.mjs), [water system](../../game/src/systems/water/water-system.mjs) | Geometry, physical support and water, species eligibility |
| Site and interiors | [native sites](../../game/src/world/native-sites.mjs), [extensions](../../game/src/world/district-extensions.mjs) | Fixture mounts, doors, supports, local navigation |
| Readiness and eviction | [world stream](../../game/src/world/world-stream.mjs) | Cell visibility, collision readiness, active site views |
| Persistent site state | [native capture/restore](../../game/src/world/native-world.mjs), [persistence](../engine/PERSISTENCE_INTEGRATION.md) | Stable IDs, saves |
| Vegetation and street props | [vegetation](VEGETATION_PLACEMENT_CONTRACT.md), [town sources](INFRASTRUCTURE_PLACEMENT_SPECIFICATION.md) | Visuals, colliders/resources where necessary |

Spanning features have one owner and may have several cell references. Batching, LOD and GPU leases never define authoritative existence.
