# Persisted state ownership

| State | Owner |
|---|---|
| Player, condition, carried counts | Canonical survival snapshot |
| Wearables, lamps, tools, supported resources | Existing separate ledgers inside the same world snapshot |
| Loot and building/object changes | Stable container/site records and streamed site snapshots |
| Time and living actors | Existing world clock, actor/resource ledgers and water configuration |
| Durable transaction | IndexedDB current/previous/revision |
| Inputs, meshes, audio and camera smoothing | Transient; not serialized |
