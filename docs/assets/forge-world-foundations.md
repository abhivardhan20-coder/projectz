# Asset Forge: Hillview spatial foundation (M68–M70)

Baseline inspected: `18567b34d254e0def5fc3b28a0c578198ca5c893` in
`abhivardhan20-coder/projectz`. This is a read-only audit of the mounted world
and reusable assets. It changes no terrain, parcels, building placement,
gameplay, or saves. The figures are deterministic technical drawings, not
newly generated concept art or an approved redesign.

## M68: world and coordinates

[Technical map](../../authoring/blueprints/forge/world/M68-hillview-world.svg) ·
[Coordinate and terrain snapshot](../../authoring/blueprints/forge/world/M68-hillview-world.json)

The illustrated source and runtime use a **100 × 100 logical grid**. The active
runtime maps each logical step to **3 metres**: the playable envelope is
**300 × 300 m**, with origin at the northwest, +X east, +Y up, +Z south, and
30 m streaming cells. One unit in native Three.js model geometry is one metre;
3 is a layout-grid conversion, **not** an asset scale factor. A move to 100 m
physical would require a new placement decision rather than compressing
buildings and roads. Legacy Z offsets belong at a source adapter boundary only.

The diagram overlays all nine districts, 14 parcels, mounted scene AABBs,
entry arrows, 17 road links, the 6.5 m carriageway plus 1 m verge and 2 m
sidewalk on each side, some parking/service masks, and the sampled east
shoreline. The shared B01/B02 court and parking use the native exterior
adapter. Elevations are samples of the actual civil height function, not a new
terrain model. Drainage masks in the graph are not evidence of physically
linked flood plumbing. The geometry envelope can include canopies, fixtures and
related yard geometry; it is **not** the illustrated roof polygon.

The original [Hillview Alpha World Blueprint.png](https://chatgpt.com/library?file_id=libfile_f1b68ab7fb3481919678751cae10045c)
was retrieved, visually inspected, and verified to match the terrain source's
pinned 1536 × 1024 image and SHA-256
`608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea`.
Do not duplicate the source image to regenerate this technical map.
Use the [raster notes](forge-world-raster-check.md) as the starting point
for final blueprint registration; the overlay is not signed off.

## M69: native floor-plan survey

- [Homes](../../authoring/blueprints/forge/world/M69-houses.svg) with [geometry and openings](../../authoring/blueprints/forge/world/M69-houses.json).
- [Apartments](../../authoring/blueprints/forge/world/M69-apartments.svg) with [rooms, units and stairs](../../authoring/blueprints/forge/world/M69-apartments.json).
- [Clinic, supermarket, workshop, utilities and farm](../../authoring/blueprints/forge/world/M69-civic.svg) with [native descriptors](../../authoring/blueprints/forge/world/M69-civic.json).

These are 20 deck/site-plan slices from 14 actual host factories. The snapshots
preserve room polygons when authored, wall collision slices, floor/navigation
surfaces, opening positions, stair descriptors, known stock anchor positions
(no additional loot definitions), and the world transform. B01 is 3 storeys /
12 units; B02 is 4 storeys / 16 units. E01, F01, C01 and G01 lack the same room
polygon structure as A/B/D; their diagrams rely on floor and collider
descriptors, not inferred rooms. Stock anchors are not every furniture item.
Exact roof shapes, complete architectural sections, furniture model integration,
and full traversal in the user-facing renderer have not been approved or
newly tested here.

## M70: scale guard

[Scale chart](../../authoring/blueprints/forge/world/M70-scale-reference.svg) ·
[Native measurements](../../authoring/blueprints/forge/world/M70-scale-reference.json)

Twenty baseline samples include the standing collision envelope, native
skinned infected reference, native-template chicken and sofa, vegetation,
bed, desk, streetlight, pole, dumpster, selected sites, apartment opening
and stair flight. A rendered asset bounds measurement is different from a
collision spec; the JSON records the source of each. The automated guard also
compares all 87 converted public registry dimensions/bounds and rejects
empty, inconsistent or duplicate entries. Vehicle and unmeasured animal
models are not filled in with made-up dimensions.

## Reproduce and validate

```sh
node tools/validation/forge-world.mjs
node tools/validation/forge-world.mjs --check
node tools/validation/forge-world.mjs --check --verify-raster "/path/to/Hillview Alpha World Blueprint.png"
node --test tests/forge-world.test.mjs
```

No renderer is created by the generator. Factory extraction runs using
Three.js r170 and the repository's geometry-only Node canvas test double.
Vector sheets were rasterized locally and visually inspected. This is separate
from visual certification, production hardware performance, and gameplay QA.
