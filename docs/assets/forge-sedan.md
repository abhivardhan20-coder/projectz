# F28 · PZ-VEH-SEDAN-001 R01

[Blueprint](../../authoring/blueprints/forge/vehicles/F28-sedan-r01.png) ·
[Engineering brief](../../authoring/blueprints/forge/vehicles/F28-sedan-r01-modeling.md) ·
[Native factory](../../game/src/assets/vehicles/sedan.mjs) ·
[Viewer](../../asset-gallery/forge/sedan.html)

An original fictional civilian sedan, approximately 4.55 m long × 1.79 m body
width × 1.43 m high; measured full width with mirrors is 2.152 m. Uses the
vendored Three.js runtime; no runtime GLB, network CDN or independent renderer
inside the factory. Ordinary Hillview boot and saves don't load this model.

The actual reference was checked in front/rear/side/top and three-quarter.
The generated title says **P28**, so the repository uses the brief's proper
F28 ID. The visible test pass removed broad fascia seams and exposed the
lamp faces; the final shell is still squarer in its roof/pillars than the
reference, with simpler tire, interior and headlight materials. The deliverable
is a functional R01 art asset, not final photoreal visual acceptance.

## Inspect and reuse

Serve the checkout root, then open `/asset-gallery/forge/sedan.html`.
To produce a single file that opens offline, run
`node tools/build/build-forge-sedan-offline.mjs ./ProjectZ-F28-Sedan-R01.html`.
It embeds the same pinned renderer library and factory modules; it introduces
no runtime duplication into Hillview itself.

The four door pivots, hood, and trunk reveal actual openings. Inspection adds
wheel spin and steer, lamps and blinkers, wipers, condition presets and three
LODs. Metadata exposes seat, camera, cargo and wheel sockets and coarse
collision boxes. Native authority for any eventual driving, dynamic collisions,
charging, vehicle save slots and character entry is intentionally outside
this visual asset. Advanced damage/wear and engine mechanics aren't implemented.

Run `node --test tests/forge-sedan.test.mjs` for dimensions, aperture rays,
valid buffer attributes, separate state, articulation, LOD and disposal.
Run `node tools/qa/forge-sedan.cjs` with Playwright and compatible Chromium
for the real viewer. Set `PZ_FORGE_DIRECT_FILE` to test the offline export.

## R01 browser evidence

[Five camera presets and open assemblies](../../authoring/blueprints/forge/vehicles/evidence) ·
[Measured report](../../authoring/blueprints/forge/vehicles/evidence/browser-report.json).

Chromium WebGL2 / ANGLE SwiftShader rendered the actual self-contained HTML
at 960 × 792 (device scale 1), with no reported page, console or resource
errors. First nonzero native render took 2.27 seconds in that run.
After the fascia and batching pass, controlling for the same model scene:

| LOD | Draw submissions, including studio aids | Submitted triangles | Unique model vertices | Active model geometry bytes |
|---|---:|---:|---:|---:|
| 0 | 102 | 66,472 | 41,774 | 1,649,236 |
| 1 | 87 | 49,602 | 33,272 | 1,315,696 |
| 2 | 52 | 17,130 | 11,339 | 450,208 |

Shader/geometry benchmarks were a shared cloud software run; they do not
establish hardware FPS, VRAM allocation, or impact in the full world.
