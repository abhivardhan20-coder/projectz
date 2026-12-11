# World placement manifest — authored technical survey

This is a read-only index to [M68 parcels/roads](../../authoring/blueprints/forge/world/M68-hillview-world.json), [M69 homes](../../authoring/blueprints/forge/world/M69-houses.json), [apartments](../../authoring/blueprints/forge/world/M69-apartments.json) and [civic](../../authoring/blueprints/forge/world/M69-civic.json). Do not treat scene bounds as a roof or a civil footprint. Original authority, units and uncertainties are in the [map spec](CANONICAL_MAP_SPECIFICATION.md).

| Site | District / factory variant | Logical center / parcel bounds | World X,Z center / parcel bounds m | Floors / entry / quarter turns | World primary entry X,Y,Z m | Owner |
|---|---|---|---|---|---|---|
| A01 | A / H04 | 21.5, 25 / 16, 19, 27, 31 | 64.5, 75 / 48, 57, 81, 93 | 1 / S / 0 | 64.5, 6.435, 79.805 | 2:2 |
| A02 | A / H03 | 32.5, 25 / 28, 19, 37, 31 | 97.5, 75 / 84, 57, 111, 93 | 1 / S / 0 | 97.5, 5.474, 79.18 | 3:2 |
| A03 | A / H05 | 42.5, 25 / 38, 19, 47, 31 | 127.5, 75 / 114, 57, 141, 93 | 1 / S / 0 | 127.5, 4.604, 80.805 | 4:2 |
| A04 | A / H01 | 21.5, 42 / 16, 36, 27, 48 | 64.5, 126 / 48, 108, 81, 144 | 1 / N / 2 | 64.5, 6.43, 121.195 | 2:4 |
| A05 | A / H02 | 32.5, 42 / 28, 36, 37, 48 | 97.5, 126 / 84, 108, 111, 144 | 2 / N / 2 | 97.5, 5.474, 121.195 | 3:4 |
| A06 | A / H06 | 42.5, 42 / 38, 36, 47, 48 | 127.5, 126 / 114, 108, 141, 144 | 1 / N / 2 | 127.5, 4.609, 121.82 | 4:4 |
| B01 | B / APARTMENT | 62, 23.5 / 57, 17, 67, 30 | 186, 70.5 / 171, 51, 201, 90 | 3 / E / 1 | 193.825, 2.909, 70.5 | 6:2 |
| B02 | B / APARTMENT | 79, 23.5 / 74, 17, 84, 30 | 237, 70.5 / 222, 51, 252, 90 | 4 / W / 3 | 229.175, 1.43, 70.5 | 7:2 |
| C01 | C / CLINIC | 70.5, 43.5 / 62, 38, 79, 49 | 211.5, 130.5 / 186, 114, 237, 147 | 1 / S / 0 | 211.5, 2.01, 135.4 | 7:4 |
| D01 | D / MARKET | 28.5, 70.5 / 19, 63, 38, 78 | 85.5, 211.5 / 57, 189, 114, 234 | 1 / S / 0 | 98.5, 5.672, 222.33 | 2:7 |
| E01 | E / UTIL_U06 | 64, 69.5 / 58, 62, 70, 77 | 192, 208.5 / 174, 186, 210, 231 | 1 / S / 0 | 203.2, 2.585, 219.935 | 6:6 |
| F01 | F / UTIL_U04 | 79.5, 69.5 / 75, 62, 84, 77 | 238.5, 208.5 / 225, 186, 252, 231 | 1 / S / 0 | 238.5, 1.147, 221.5 | 7:6 |
| G01-HOUSE | G / H03 | 23, 93 / 18, 88, 28, 98 | 69, 279 / 54, 264, 84, 294 | 1 / S / 0 | 69, 6.3, 283.18 | 2:9 |
| G01 | G / CHICKEN_HABITAT | 38, 93 / 29, 87, 47, 99 | 114, 279 / 87, 261, 141, 297 | 1 / W / 0 | 107.8, 4.696, 281 | 3:9 |

The primary-entry point is a native factory survey point where supplied, not the precise exterior player spawn or the only legal door. M69 links floor polygons and collision segments, fixture/stock anchors, stairs, actual mounted XYZ extents and transforms. For civic sites whose factory omits a room polygon, use the documented navigation and floor collider only; do not synthesize rooms. Rooftop, ground footprint and yard/canopy envelopes need separate overlay. Validate clear approach on the [parity route](../qa/MAP_PARITY_ACCEPTANCE_PLAN.md).

Variant names are source factory keys, not claimed content-addressed asset IDs. Derivatives and converted props are recorded in [registry](../../game/data/public-native-registry.json) and live site adapters; preserve support relationships and stable saved component IDs. H and I are natural regions without building parcels.
