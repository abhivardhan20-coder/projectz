# F29 · Native SUV and crew-cab pickup · R01

[Interactive studio](../../asset-gallery/forge/f29.html) ·
[SUV blueprint](../../authoring/blueprints/forge/vehicles/F29-suv-r01.png) ·
[Pickup blueprint](../../authoring/blueprints/forge/vehicles/F29-pickup-r01.png) ·
[Modeling notes](../../authoring/blueprints/forge/vehicles/F29-modeling.md) ·
[Image prompts](../../authoring/blueprints/forge/vehicles/F29-image-prompts.md)

These are independent fictional civilian models, not cosmetic variants of a
single sedan shell. Both reuse F28's native geometry helper and metre / axis
convention. Factories have no renderer, physics world, frame loop or hosted
model dependencies.

- [SUV source](../../game/src/assets/vehicles/suv.mjs): four doors, hood,
  roof-hinged hatch, rear bench and spare cover; distinct roof rails,
  dashboard, rear cargo and side-quarter glass.
- [Pickup source](../../game/src/assets/vehicles/pickup.mjs): four doors,
  hood and bottom-hinged tailgate; separate ribbed cargo bed with tie-downs,
  fitted cab, wheel tubs and workaday cladding.
- Both expose independent steering, wheel spin, lighting, sockets and
  serialized actuator states. The host owns real movement, dynamics,
  per-vehicle save IDs and material/LOD scheduling if integrated later.

The design boards were inspected before modeling. Draft native browser
renders then exposed a visible SUV fascia gap and overlapping pickup intake
panels. The subsequent refinement pass addressed those areas. The body
profiles, interior upholstery and fine lamp/trim detail remain stylized
relative to the reference. The parking, ride, physics and dedicated-GPU
gates have not been exercised, and neither vehicle is on Hillview's live map.

## Run and verify

Serve the repository root and open the studio URL above. The static landing
view shows four native renders immediately. Start interactive 3D to use orbit,
camera presets, openings, signals, LOD, grid, wireframe and collision views.
If WebGL fails, the real rendered stills remain usable.

To package a standalone file for download, pass an esbuild executable to
`node tools/build/build-f29-offline.mjs ProjectZ-F29-Offline.html /path/to/esbuild`.
The build tool embeds the actual preview imagery and one Three.js copy inline;
there are no separate downloads required by the resulting HTML.

Run `node --test tests/forge-{suv,pickup,f29-family}.test.mjs` in Bash for the
model fixtures, and `node tools/qa/forge-f29.cjs` with Playwright and Chromium
to exercise actual software WebGL. The browser harness can also run against
the generated file via `PZ_F29_OFFLINE`.

## Render evidence

[Rendered cameras](../../authoring/blueprints/forge/vehicles/f29-evidence) ·
[Served WebGL2 report](../../authoring/blueprints/forge/vehicles/f29-evidence/browser-report.json) ·
[Offline compatibility report](../../authoring/blueprints/forge/vehicles/f29-evidence/offline-report.json).

Chromium WebGL2 with ANGLE SwiftShader, fixed 1000 × 650 drawing buffer:
first interactive render was under two seconds in the sampled runs. The
browser replayed five closed camera angles and one open cargo view per model,
plus door, hood, cargo, lighting and LOD controls. Measured scene submissions
include the studio ground shadow and grid. This table is from the final offline run:

| Model | LOD | Render draw calls | Submitted triangles | Active unique model geometry |
|---|---:|---:|---:|---:|
| SUV | 0 | 107 | 46,226 | 1,194,384 bytes |
| SUV | 1 | 101 | 38,018 | 1,077,388 bytes |
| SUV | 2 | 50 | 10,906 | 359,880 bytes |
| Pickup | 0 | 138 | 70,728 | 1,726,068 bytes |
| Pickup | 1 | 125 | 54,448 | 1,435,956 bytes |
| Pickup | 2 | 67 | 14,674 | 372,512 bytes |

Rendered comparisons and these sizes do not measure GPU residency, simulation
cost, or sustained frame pacing on a player's hardware.
