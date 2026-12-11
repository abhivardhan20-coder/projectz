# Hillview building placement manifest

P03-006 technical extract (source `dfce370`, 2026-12-11 UTC). [Authored layout](../../game/src/world/layout.mjs) remains executable authority. Parcel rectangles are XZ `minX,minZ,maxX,maxZ` logical units, not traced source roof polygons. Centre metres are XZ; entry is XYZ. Mounted sizes are recorded by the M69 native adapter survey (or not exported). Variant IDs denote the family selection, not a second registration namespace.

| ID | District | Variant | Centre logical | Parcel logical | Centre m | Pad Y m | Facing, storeys | Mounted dimensions m | Entry XYZ m | Owner chunk |
|---|---|---|---|---|---|---:|---|---|---|---|
| A01 | A | H04 | 21.5, 25 | 16, 19, 27, 31 | 64.5, 75 | 6.130 | S, 1 | 17.33 × 5.318 × 12.75 | 64.5, 6.435, 79.805 | 2:2 |
| A02 | A | H03 | 32.5, 25 | 28, 19, 37, 31 | 97.5, 75 | 5.174 | S, 1 | 15.33 × 5.313 × 14 | 97.5, 5.474, 79.18 | 3:2 |
| A03 | A | H05 | 42.5, 25 | 38, 19, 47, 31 | 127.5, 75 | 4.304 | S, 1 | 15.354 × 5.308 × 14.75 | 127.5, 4.604, 80.805 | 4:2 |
| A04 | A | H01 | 21.5, 42 | 16, 36, 27, 48 | 64.5, 126 | 6.130 | N, 1 | 15.33 × 5.313 × 12.75 | 64.5, 6.43, 121.195 | 2:4 |
| A05 | A | H02 | 32.5, 42 | 28, 36, 37, 48 | 97.5, 126 | 5.174 | N, 2 | 15.33 × 8.113 × 12.75 | 97.5, 5.474, 121.195 | 3:4 |
| A06 | A | H06 | 42.5, 42 | 38, 36, 47, 48 | 127.5, 126 | 4.304 | N, 1 | 17.33 × 5.318 × 14 | 127.5, 4.609, 121.82 | 4:4 |
| B01 | B | APARTMENT | 62, 23.5 | 57, 17, 67, 30 | 186, 70.5 | 2.609 | E, 3 | 22.05 × 10.627 × 32.44 | 193.825, 2.909, 70.5 | 6:2 |
| B02 | B | APARTMENT | 79, 23.5 | 74, 17, 84, 30 | 237, 70.5 | 1.130 | W, 4 | 22.05 × 13.627 × 32.44 | 229.175, 1.43, 70.5 | 7:2 |
| C01 | C | CLINIC | 70.5, 43.5 | 62, 38, 79, 49 | 211.5, 130.5 | 1.870 | S, 1 | 18.35 × 3.73 × 11.095 | 211.5, 2.01, 135.4 | 7:4 |
| D01 | D | MARKET | 28.5, 70.5 | 19, 63, 38, 78 | 85.5, 211.5 | 5.522 | S, 1 | 40 × 8.002 × 29.5 | 98.5, 5.672, 222.33 | 2:7 |
| E01 | E | UTIL_U06 | 64, 69.5 | 58, 62, 70, 77 | 192, 208.5 | 2.435 | S, 1 | 28.455 × 5.569 × 30.728 | 203.2, 2.585, 219.935 | 6:6 |
| F01 | F | UTIL_U04 | 79.5, 69.5 | 75, 62, 84, 77 | 238.5, 208.5 | 1.087 | S, 1 | 20.24 × 10.06 × 26.24 | 238.5, 1.147, 221.5 | 7:6 |
| G01-HOUSE | G | H03 | 23, 93 | 18, 88, 28, 98 | 69, 279 | 6.000 | S, 1 | 15.33 × 5.313 × 14 | 69, 6.3, 283.18 | 2:9 |
| G01 | G | CHICKEN_HABITAT | 38, 93 | 29, 87, 47, 99 | 114, 279 | 4.696 | W, 1 | 27.753 × 2.954 × 24.717 | 107.8, 4.696, 281 | 3:9 |

Read-only native [house](../../authoring/blueprints/forge/world/M69-houses.json), [apartment](../../authoring/blueprints/forge/world/M69-apartments.json) and [civic](../../authoring/blueprints/forge/world/M69-civic.json) exports contain exact mounted min/max bounds, yaw, entry orientation and interior/door/stair details where available. A bounding box is not a collision hull; consume the existing collision/navigation adapters. Preserve IDs, save ownership and orientation. Do not infer an exact owner-approved footprint from parcel geometry.
