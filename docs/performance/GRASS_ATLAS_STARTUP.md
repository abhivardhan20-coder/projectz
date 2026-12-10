# Hillview startup: runtime grass atlas and parcel lookups

The live terrain renderer uses the same deterministic 64-pixel-tile grass atlas
each session. It now copies the baked RGBA pixels into one shared canvas
instead of projecting and painting thousands of tiny triangles at startup.
The botanical workshop can still generate custom-size atlases. Map placement,
grass density, atlas dimensions, cutout threshold, mipmaps, sampling, weather
response, and save formats are unchanged.

The parcel lookup now indexes the static layout once. The renderer and player
collision still consume the same fourteen parcel descriptors in the same
order. On the full 100-cell grid, a regression test compares each bucket to the
original overlap query.

On the same Chromium/SwiftShader runner, 960 × 540 viewport, explicit Low
quality, the same spawn and residential door route:
- The sampled cold profile attributed 4,970.7 ms of self time to the old
  `buildAtlasCanvas`. The candidate no longer called that function and spent
  7.1 ms of sampled self time in the baked pixel decoder.
- Browser verification compared 131,072 RGBA channel bytes after drawing to
  each canvas. Zero channel bytes differed.
- A 30,000-lookup Node benchmark with equal results had medians of 147.2 ms
  for repeat overlap scans and 0.74 ms for index reads.

These are component measurements, not FPS or physical GPU claims. The same
software browser still had large early frame intervals and shader-compile
costs. Do not extrapolate to target hardware or sustained frame rate.

Regenerate the packed atlas from a Chromium renderer with
`node tools/build/bake-grass-atlas.cjs`; add `--check` to prove the output
has not changed on the source build runner, including pixel parity.
