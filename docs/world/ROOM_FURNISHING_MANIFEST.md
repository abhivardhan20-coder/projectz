# Room furnishing manifest: technical join

Reuse [M69 room IDs/bounds/openings and mounted fixtures](BUILDING_PLACEMENT_MANIFEST.md). A record joins existing site ID, floor, local room ID, mounted asset/variant and anchor, local transform, collision/clearance, actual container ID if any, powered/light control and owning stream handle. Use [native world capture](../../game/src/world/native-world.mjs) and [inventory authority](../../game/src/gameplay/survival-state.mjs); do not create a second placement table or infer loot from decorations.

| Existing group | Room / furniture candidates in actual scope | Linked ownership or unresolved need |
|---|---|---|
| A01–A06, G01-HOUSE | Existing M69 living, kitchen, bathroom, bedrooms and hall; optional garage/office only where authored | [Furnishing adapters](../../game/src/world/home-furnishings.mjs) own mounts and preserve inherited slot IDs. Export lists zero dynamic furniture rows for these houses; full room/fixture join is pending. |
| B01/B02 | Four units per floor, lobby/core, shared stairs, living/kitchen, bathroom and bedroom/wardrobe slots where specified | [Apartment runtime](../../game/src/world/apartment-hillview.mjs) and [loot](../../game/src/world/apartment-loot.mjs); independent building+floor+unit, lazy visual activation. |
| C01 | Reception/waiting, two exam rooms, treatment and storage from source; confirm staff and sanitation before scope | [Clinic fixtures](../../game/src/world/clinic-medical.mjs); use existing treatment support and container IDs, distinguish staff/public doors. |
| D01 | Customer doors, aisles, checkout, cold/produce and service backroom | [Retail R02](../../game/src/world/market-retail-r02.mjs); keep stock and physical aisle widths, existing cooler light/power, no refills. |
| E01/F01/G01 | Workshop bay/worktop, utility gates/cabinets, farm shelter/service | [Utility ownership](../../game/src/world/utility-hillview.mjs) and [extensions](../../game/src/world/district-extensions.mjs); do not allocate new rooms or utilities while source scope disputed. |

The owner determines exact source geometry; any shelf/room whose approval is absent remains open. Use [interior placements](../assets/INTERIOR_PLACEMENT_REQUIREMENTS.md) as acceptance rules, not a proof that every floor is furnished.
