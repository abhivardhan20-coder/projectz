# Loot sources and persistence

Current [site/loot mounting](../../game/src/world/native-world.mjs) and [authored food stock](../../game/src/gameplay/food-equipment-r03.mjs) provide fixed or existing deterministic source data. [Host registration](../../game/src/gameplay/survival-state.mjs) initializes a stable ID once and keeps previous stock. [Targeting](../../game/src/player/loot-interaction.mjs) checks distance/approach and existing fixture access; a decorative asset is not a grant. No second generator or approved global rarity system was added.
