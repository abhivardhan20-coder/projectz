# Asset-to-gameplay interface matrix

| Interface | Existing runtime authority | What to preserve |
|---|---|---|
| Shell and moving parts | [Native sites](../../game/src/world/native-sites.mjs), [navigation](../../game/src/player/navigation.mjs) | local transforms, named hinges, ready collision |
| Furniture, loot and wearables | [Native site lifecycle](../../game/src/world/native-world.mjs), [survival state](../../game/src/gameplay/survival-state.mjs) | stable containers/slots, accessibility, deterministic counts and persistence |
| Environmental dressing and resources | [terrain dressing](../../game/src/world/hillview-terrain-dressing.mjs), [resource world](../../game/src/world/resource-world.mjs) | native leases, harvest IDs and state separate from GPU objects |
| Wildlife, infected and effects | [existing host](../../game/src/host/game.mjs) and native world adapters | clock and world state ownership, local animation, teardown on retirement |

Readiness is per asset family and case. Do not infer new interaction or use a preview renderer as a production adapter.
