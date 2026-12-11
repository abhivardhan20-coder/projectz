# Equipment assets

| Collection | Existing implementation | Preserve |
|---|---|---|
| Packs / wearable storage | [Wearable R05](../../game/src/assets/equipment/wearable.mjs), [live binding](../../game/src/world/wearable-world.mjs) | Canonical PZ-BAG-001 and equipped container/volume semantics |
| Tools / medical | [Workshop R03](../environment/WORKSHOP_R03_INTEGRATION.md), [Medical R04](../environment/MEDICAL_R04_INTEGRATION.md) | Existing hand sockets, kit interlocks, mounted support and independent item state |
| Flashlights | [Native portable light](../../game/src/assets/equipment/portable-lighting.mjs), [existing host lighting](../environment/LIGHTING_EQUIPMENT_PASS.md) | Emission anchor and battery ID/charge stay authoritative; no second light loop |
| Food and resource supplies | [Food equipment](../environment/food-equipment-r03-integration.md), [resource kit](../environment/RESOURCES_R01_INTEGRATION.md) | Preserve gameplay units, stack identities and source packaging |

Full icon, world pickup, in-hand and equipped coverage for every item is not yet established.
