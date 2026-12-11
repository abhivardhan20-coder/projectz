# Vegetation interaction contract

[Existing vegetation service](../../game/src/systems/vegetation/interactive-vegetation.mjs) owns procedural bend/trails. [Terrain dressing](../../game/src/world/hillview-terrain-dressing.mjs) owns streamed candidate/lease selection, while resource state and shrub actions use existing host state. Keep persistent IDs through LOD/remount. Collide only with authored trunks/hedges, not every leaf. Never grant harvest or regrowth by world rendering alone. [Current placement exclusions](../world/PLACEMENT_EXCLUSION_RULES.md) apply in every LOD.
