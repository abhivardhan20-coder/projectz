# Natural ground clutter texture work
Natural ground clutter (rock, bark, moss, leaf and fungi props) used the same
lattice corners and interpolation weights repeatedly while generating maps.
The generator now computes them once per field, and the optional merged
renderer copies whole atlas pixels instead of allocating a view per pixel.
Material dimensions, mipmaps, wrap flags and paints are unchanged. The source
maps and composition still run entirely offline.

## Verification
- Compared all 22 materials and the three padded atlases against the old
  generator. All 42,467,328 RGBA bytes were identical.
- Five alternating warm-Node trials of cold texture caches on one cloud CPU:
  median map construction 716 ms → 571 ms (20% less); median atlas packing
  after maps were ready 133 ms → 17 ms (88% less). The latter is the optional
  merged-renderer path. Neither figure is total game load time or FPS.
- Add `PZ_TEST_GROUND_CLUTTER=1` to `tools/qa/release-browser.cjs` to require
  playable scenery to contain the natural ground clutter on both launch and
  saved game continuation.
