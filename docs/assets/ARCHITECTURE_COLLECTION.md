# Architectural collection (P04-003)

Use the [mounted 14-placement survey](../world/BUILDING_PLACEMENT_MANIFEST.md) and [existing factories](../../game/src/assets/architecture). The [native site library](../../game/src/world/native-sites.mjs) fits A01–A06/G01-HOUSE, apartments B01/B02, D01 and utilities E01/F01 at authored scale; [district extensions](../../game/src/world/district-extensions.mjs) place C01 and G01. B01 and B02 have three and four storeys and 28 furnished units. Site models expose actual roofs, stairs, walls and component pivots where applicable; reuse existing stateful parts.

A mounted bound is not a matched raster footprint. Exact east-road compatibility, clearance from every exterior approach and per-building physical GPU tests remain open. No source-proven missing mandatory building factory was found among measured placements; do not create a duplicate or scale a shell to hide a geography conflict. See [architecture QA](../qa/ARCHITECTURE_ASSET_VALIDATION.md).
