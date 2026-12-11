# Building completion register

Derived from [canonical layout and M69 mounts](BUILDING_PLACEMENT_MANIFEST.md), not a placement registry. Geometry-only survey room/fixture fields are partial: zero **means no entry in that survey field**, not an empty or unenterable runtime building. Coordinates are parcel centre XZ (m), not door anchors. Faces/floors are existing technical requirements. All whole-building completions remain unverified.

| Site | District | Variant | Face / storeys | Centre X,Z m | Survey rooms | Survey openings | Survey fixtures | Evidence / missing gate |
|---|---|---|---|---|---:|---:|---:|---|
| A01 | A | H04 | S / 1 | 64.5, 75 | 8 | 19 | 0 | Door and save route browser-smoked; every room check open |
| A02 | A | H03 | S / 1 | 97.5, 75 | 6 | 15 | 0 | Foundry furniture fixture; end-to-end entrance/save pending |
| A03 | A | H05 | S / 1 | 127.5, 75 | 6 | 15 | 0 | Shell and fixture evidence; whole route pending |
| A04 | A | H01 | N / 1 | 64.5, 126 | 6 | 15 | 0 | North-facing fit; west parcel redline; whole route pending |
| A05 | A | H02 | N / 2 | 97.5, 126 | 12 | 30 | 0 | Two decks and fitted furniture fixture; whole route pending |
| A06 | A | H06 | N / 1 | 127.5, 126 | 8 | 19 | 0 | Native shell and yard evidence; full live walk pending |
| B01 | B | APARTMENT | E / 3 | 186, 70.5 | 78 | 168 | 100 | Native stairs/units and one seeded eye view; court-to-roof-off path pending |
| B02 | B | APARTMENT | W / 4 | 237, 70.5 | 104 | 224 | 133 | Native stairs/units; east-road conflict and browser approach pending |
| C01 | C | CLINIC | S / 1 | 211.5, 130.5 | 0 | 6 | 10 | Native clinic rooms and door/loot subset; matched source and whole live route pending |
| D01 | D | MARKET | S / 1 | 85.5, 211.5 | 11 | 40 | 59 | Native aisle/access fixtures; aligned source and physical GPU run pending |
| E01 | E | UTIL_U06 | S / 1 | 192, 208.5 | 0 | 5 | 8 | Native workbench and bay; night readability and full route pending |
| F01 | F | UTIL_U04 | S / 1 | 238.5, 208.5 | 0 | 4 | 0 | Native gates/cabinets; east-road redline and whole route pending |
| G01-HOUSE | G | H03 | S / 1 | 69, 279 | 6 | 15 | 0 | Technical house fit; full route pending |
| G01 | G | CHICKEN_HABITAT | W / 1 | 114, 279 | 0 | 1 | 3 | Native farm compound and flock fixtures; full field/house route pending |

Physical priority: A01 exterior-to-bedroom/kitchen/save first, then the five additional residential routes, both courtyard routes/floors, clinic, market public and service, workshop and utility gate, and farm circuit. [Component/footprint contracts](ARCHITECTURAL_FOOTPRINT_CONTRACT.md) and [traversal matrix](../qa/WORLD_TRAVERSAL_TEST_MATRIX.md) remain applicable; do not infer a new route from a door drawn in a survey figure.
