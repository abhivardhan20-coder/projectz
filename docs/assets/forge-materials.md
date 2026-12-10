# L66 · Project Z shared procedural PBR surfaces

Scope: **24 reusable native surface definitions implemented**, including the 23 requested
materials and the charcoal plastic variant shown on the generated board. New factories
can opt in; no replacement of existing terrain, interiors, building materials, or saves.

[Original visual board](../../authoring/blueprints/forge/materials/PZ-L66-blueprint.png) ·
[Image prompt](../../authoring/blueprints/forge/materials/image-prompt.md) ·
[Modeling brief](../../authoring/blueprints/forge/materials/modeling-prompt.md) ·
[Material source](../../game/src/assets/materials/forge-pbr.mjs)

## Review and usage

Use an HTTP server at the repository root. The [standalone material viewer](../../authoring/blueprints/forge/materials/index.html)
is at `/authoring/blueprints/forge/materials/`. It serves the same vendored r170 runtime
as the game and does not need a CDN; opening it under `file://` is not the supported path.
Ordinary world startup does not import this authoring viewer.

```js
import * as T from './game/src/vendor/three.mjs';
import { createForgeMaterialPool } from './game/src/assets/materials/forge-pbr.mjs';

const surfaces = createForgeMaterialPool(T, { size: 64, idleLimit: 16 });
const lease = surfaces.acquire('brick', { wetness: 0.25, wear: 0.5, detail: 'full' });
// Use lease.material; map your geometry's UVs using lease.spec.tileMetres.
lease.release();      // when removing the consuming mesh
surfaces.dispose();   // once no mesh of this pool remains
```

The same style/state shares one native material. Different wet/wear states and detail
tiers share the color/non-color map objects when they need them; the final release can
evict idle data. Do not assign mutable texture transforms, change color or dispose
resources on a borrowed material. Bake UV repeat into geometry, pass the pool from
the host, and serialize gameplay-owned weather data elsewhere. No texture repeat is
imposed by a factory because actual UV density depends on the mesh. No object collision
or extra game loop is introduced. AO is packed in R as an opt-in channel for geometry
with a suitable UV1 channel; it is not implicitly added by default.

The public runtime already had a specialized civil-surface texture function
(`surface-detail.mjs`) and donor-specific material pools, which this work intentionally
doesn't replace. This is a new common palette for future model families, not an
automatic material replacement pass. Distinct hand-authored or rights-cleared donor
materials can remain better choices on a specific model.

## Validation limits

The supplied board was checked by eye for family ordering, palette and motifs. Its
slab photos, artwork dimensions, visual shadows and title typo are not PBR inputs.
The factory reimplements periodic motifs as original deterministic texels. These
represent material families, not calibrations against a physical measured specimen.
Glass uses opacity/material lighting, not transmission, caustics, or depth-aware
refraction. Closely observed microdetail and independent wear decals remain separate.

Run `node --test tests/forge-materials.test.mjs` for deterministic tile output,
sRGB/non-color separation, normal sanity, weather-variant ownership, cache eviction
and disposal. The board is intended for relative albedo/roughness and motif review;
it does not certify a complete game scene's frame pacing or dedicated GPU memory.

## Render evidence

[Dry board](../../authoring/blueprints/forge/materials/evidence/dry-material-board.jpg) ·
[Wet board](../../authoring/blueprints/forge/materials/evidence/wet-material-board.jpg) ·
[Machine report](../../authoring/blueprints/forge/materials/evidence/browser-results.json).

One Chromium WebGL2/ANGLE SwiftShader authoring run at a fixed 1280×550 drawing buffer
loaded the board in 1,015 ms from a loopback server. The 24 swatches plus two
glass contrast meshes submitted 26 draws and 912 triangles. The 69 distinct maps
released or shared by the pool were approximately 5.75 MiB including estimated
mip levels; this is not measured device memory. The browser test inspected a single
asphalt material, verified that the wetness control changed rasterized pixels,
switched to flat detail, then dragged the camera without reducing drawing-buffer
dimensions. No page, console or network errors were reported. Scope is functional
WebGL smoke, not physical-GPU timing or a shared-world frame-rate measurement.

Compared with the original reference, the production render keeps the warmer oak,
red offset brick, glass opacity contrast, dark aggregate and discrete oxide patches.
The filtered tiles use lower contrast and less microdetail than the source sheet
to survive reuse at terrain scale. Individual tile edges do not reproduce the
reference's beveled physical blocks; this is a material palette, not a block model.
For face-on closeups use the viewer's surface selector. Run the local sample with
`node authoring/blueprints/forge/materials/browser-check.cjs /tmp/forge-materials-evidence`
after installing Playwright and Chromium, or set `PZ_CHROMIUM_PATH` for an existing browser.
