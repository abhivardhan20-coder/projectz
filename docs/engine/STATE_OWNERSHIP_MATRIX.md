# Authoritative state ownership

| State | Authoritative owner | Non-authoritative projections |
|---|---|---|
| Position/stance, vitals, clock | One host session and [survival](../../game/src/gameplay/survival-state.mjs); navigation resolves candidates, fixed clock emits steps | Camera interpolation, HUD meters, diagnostics |
| Inventory, equipment, resources | Survival, wearable/workshop/portable/resource domain ledgers | Meshes, menu rows, capacity display and actor equipment views |
| Doors/containers/site modifications | Host session world plus site-scoped capture/restore by stable ID in [stream](../../game/src/world/world-stream.mjs) | Owner-root group, rendered pose; collision query consumes current authoritative articulation |
| Entities and environment | Authored site/actor IDs, state modules and water snapshot rules | Streamed actors/terrain, optional lower-rate presentation |
| Session, graphics state | Host generation and native renderer barrier | Loading plate, focus, rendered view |
| Durable records | [Same-origin save store](../../game/src/persistence/save-store.mjs) current / previous / revision | UI success notice follows committed transaction; public read-only availability probe does not authorize mutation |

Do not add parallel mutable state, infer ownership from a mesh or maintain separate terrain clocks. See [entity lifecycle](ENTITY_LIFECYCLE.md) and [persistence](PERSISTENCE_INTEGRATION.md).
