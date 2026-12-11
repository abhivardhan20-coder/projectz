# World-scale validation

Use [layout tests](../../tests/layout.test.mjs), [civil mesh tests](../../tests/civil-mesh.test.mjs), [native world](../../tests/native-world.test.mjs) and the [new coordinate fixture](../../tests/hillview-coordinate-contract.test.mjs). Verify corner vertices [0,0], [300,0], [0,300], [300,300]; 300 m edges have no extra cell. Check valid centers, fractional/negative or out-of-bounds claims, native entry round trips, chunk seam ownership, declared fences and record dimensions. Numeric comparisons of deterministic transforms allow floating-roundoff only; the independent raster sampling uncertainty in the calibration report is much larger and does not alter the physical world.

The layout and current survey are read-only verified geometry; no saved XY/Z migration, asset rescale, axis reversal or local offset adjustment performed. World/UI and collision continue to read native position after one mapper.
