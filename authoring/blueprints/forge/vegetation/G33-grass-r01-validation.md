# G33 · Native clump inspection

The [native clump factory](../../../../game/src/assets/environment/vegetation/grassland/forge-clumps.mjs)
packages eight distinct canonical botanical presets using no new global vegetation
provider. The [inspector](../../../../asset-gallery/forge/grass.html) uses the
repo's pinned Three.js and botanicals, so serve from the repository root
(for example `python -m http.server 8900` then open
`http://localhost:8900/asset-gallery/forge/grass.html`). It is not a
double-click standalone HTML file. Nothing in the running Hillview game was
changed.

## Reference and comparison

- [Generated reference](G33-grass-r01.png), [image brief](G33-grass-r01-image-prompt.md),
  [modeling brief](G33-grass-r01-modeling.md).
- Chromium captures: [front](evidence/G33-meadow-front.jpg),
  [side](evidence/G33-meadow-side.jpg), [rear](evidence/G33-meadow-rear.jpg),
  [top](evidence/G33-meadow-top.jpg), [three-quarter](evidence/G33-meadow-perspective.jpg),
  [cut and trampled](evidence/G33-meadow-disturbed.jpg).
- The first grassy shape was too sparse and long-stemmed against the image.
  The final meadow switches the central native grass to dense G2-04,
  increases stems (12 → 20 plant instances), lowers the dominant to 0.275 m
  and retains spaced low clover. The patch is still more open and less
  interwoven than the image. It is not a pixel-matched reconstruction.

## Tests

- `node --test tests/forge-grass.test.mjs`: three passing geometry and lifecycle
  checks: every preset at three LODs remains inside the 0.8 m rest envelope;
  per-instance visual state stays independent; native scalar channels record
  compaction and cutting independently and can be restored/recovered in lab.
- Native WebGL2 Chromium smoke used the real page, captured five angles,
  exercised changes in LOD/presets, verified actual trample compression and
  cut cell data, reset the field, and found no shader or runtime error. It
  did not test persistent mowing or harvest inside Hillview.
- [Exact snapshot](evidence/webgl-measurements.json): meadow LOD0/1/2 submit
  two native instanced draws each. Two additional draws are the viewer's
  grid and reference plate. The shared atlas and field cost 352 KiB as
  uncompressed RGBA texels before mip overhead. This is not a measurement of
  GPU memory allocation.
- Last-12 worst intervals describe the short capture sessions and setup on
  SwiftShader CPU WebGL only; no target-hardware FPS, temperature, or
  whole-world benchmark is implied.

Repeat the viewer test with Playwright installed:
`PZ_CHROMIUM_PATH=/path/to/chromium node asset-gallery/forge/grass-browser.cjs`.
Set `PZ_GRASS_CAPTURE` to a destination directory to regenerate captures.
