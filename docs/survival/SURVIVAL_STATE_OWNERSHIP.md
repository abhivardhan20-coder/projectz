# Authoritative survival state owners

| State | Authority |
|---|---|
| Health/bleeding damage and normalization | [player-vitals](../../game/src/gameplay/player-vitals.mjs) centralizes bounded damage. Actors call it without importing the survival coordinator; no per-render damage. |
| Time/vitals and bulk stock | [survival-state](../../game/src/gameplay/survival-state.mjs) commits the meter/clock updates, stack transfers, recipes, and basic consumption from validated host simulation. |
| Persistent equipment/pickups | [wearable](../../game/src/gameplay/wearable-state.mjs), [portable](../../game/src/gameplay/portable-light-state.mjs) and [workshop](../../game/src/gameplay/workshop-state.mjs) own their channel records; visuals don't allocate item instances. |
| Stock/fixtures | [resources](../../game/src/gameplay/resource-stock.mjs), [medical fixture state](../../game/src/gameplay/medical-state.mjs) and existing site/habitat owners; stock in stable world containers, no duplicate inventories in art. |
| Validation and lifecycle | [host](../../game/src/host/game.mjs), [loot selector](../../game/src/player/loot-interaction.mjs), [save store](../../game/src/persistence/save-store.mjs). UI resolves existing commands, snapshots commit only from valid authority, active transients are not serialized. |

Preserve actual registered ownership and conditional transactions while investigating gaps. Broad “all items are instances” migration, duplicate timer or blanket deep ownership schema is not proposed here.
