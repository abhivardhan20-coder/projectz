# Hillview world foundation: technical freeze candidate 03.0

Reviewed runtime `18247d6d60ecf311b0894101e6a53eac277b6f9d`; reviewed evidence tree `809d823140637b282acacf418b5b598f6a809f94`, 2026-12-11 UTC. **Technical snapshot only: Phase 03 acceptance is blocked.** This version records what must not drift; it is not an authoritative owner signoff on inferred source features.

- Original: [Hillview Alpha World Blueprint.png](CANONICAL_BLUEPRINT_REGISTER.md), 1536 × 1024, SHA-256 `608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea`.
- Current dataset/export: [layout](../../game/src/world/layout.mjs) and [M68 survey](../../authoring/blueprints/forge/world/M68-hillview-world.json). Scope and normalized technical digest are pinned by [map lock](MAP_LOCK_CONTRACT.md). [Coordinate contract](WORLD_COORDINATE_CONTRACT.md): NW, X east, Z south, Y up, 3 m per logical square, 100 × 100, 300 × 300 m.
- Nine technical districts, 14 site IDs, 17 road links across 13 nodes, one named estuary. See [feature inventory](MAP_FEATURE_INVENTORY.md), [site manifest](BUILDING_PLACEMENT_MANIFEST.md), and [layer ownership](WORLD_LAYER_OWNERSHIP.md).
- No authored geography, save schema, original sources, registry, live rendering or asset payload changed in P03-001–011. Any later deviation needs source-supported redline, explicit owner approval and fresh regression evidence. See [acceptance](../qa/PHASE_03_ACCEPTANCE_REPORT.md).
