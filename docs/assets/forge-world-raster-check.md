# M68: source-artwork reconciliation notes

The original 1536 × 1024 raster matches the terrain adapter's pinned SHA-256.
Its heading says **100 × 100 logical**, and its illustrated section calls out a
6.5 m asphalt carriageway with 1.0 m verges and 2.0 m sidewalks. Its printed
road bands and schematic ticks are not the same as the running placement model.
For example, the runtime main X/Z intersections share the X = 51.3 arterial and
Z = 53 centerline; the source prose prints bands X = 48–51 and Z = 47–50.
The runtime D01 loading zone is on the opposite side of the marked public
parking, consistent with the illustrated left loading / right parking.
B01/B02 face the shared courtyard in the runtime; the asset's drawn
centre stairwell/unit relationships inform the floor survey, not a direct
coordinate transform.

## Screening sample, not relocation guidance

This handpicked comparison projects approximate illustrated roof-center pixels
using the current adapter's single raster frame `[74,91,896,837]`. The other
point is the center of the runtime **whole mounted geometry envelope**. These
are deliberately not two equivalent building survey points: roofs and front-
facing projections have overhangs/perspective, draft ticks are nonuniform, and
rendered extents can include other assets. Values tell us *where to inspect*,
not how far to move a building. None were moved by this work.

| ID | Approx. image pixel X, Y | Projected artwork X, Z (m) | Runtime scene center X, Z (m) | Point separation (m) |
|---|---:|---:|---:|---:|
| A01 | 247, 267 | 63.1, 70.8 | 64.5, 75.0 | 4.4 |
| A03 | 407, 268 | 121.5, 71.2 | 127.5, 75.0 | 7.1 |
| B01 | 565, 256.5 | 179.2, 66.6 | 186.0, 70.5 | 7.9 |
| B02 | 693.5, 255.5 | 226.1, 66.2 | 237.0, 70.5 | 11.7 |
| C01 | 621.5, 409.5 | 199.8, 128.1 | 211.5, 131.1 | 12.1 |
| D01 | 300.5, 591 | 82.7, 201.1 | 85.5, 211.5 | 10.8 |
| E01 | 571, 586 | 181.4, 199.1 | 192.0, 205.2 | 12.3 |
| G01-HOUSE | 261.5, 750.5 | 68.4, 265.2 | 69.0, 279.0 | 13.8 |

Next check: register the raster with common road junctions and the same image
frame; compare like-for-like roof outlines, ground footprints and entry paths
on separate overlays. Validate the A01 door approach, B01/B02 courtyard path,
D01 public/loading entrances and the actual streaming seams. Until that gate,
treat the map data as faithfully generated from the running checkout, not as
proof that the world is pixel-identical to the artwork.
