# Woodland texture generation
The R03 woodland vista traces showed bark texture generation on the startup
path. The bark and cut maps use the same deterministic value noise as before;
precomputed lattice corners and separable weights avoid repeating hash setup
for every pixel. The temporary lookup arrays are only kept while making a map.
Trees of different species share the identical cut-face map until the last
user releases it. Bark still varies by species, and leaf maps and all geometry
are unchanged.

## Verification
- Compared six bark maps (512 × 1024) and one cut map (512 × 512): all
  13,631,488 RGBA bytes matched the previous generator. Tests retain the hashes,
  dimensions, wrapping and last-user disposal checks.
- On the same cloud CPU, separating texture generation from rendering and
  discarding the first run per map, the sum of six-run map medians went from
  1,338 ms to 880 ms (34% less time). This is texture generation only, not
  a frame-rate or total-load-time estimate.
- Set `PZ_TEST_WOODLAND=1` on `tools/qa/release-browser.cjs` to require that
  woodland vista instances and their draw batches actually mount during play.
