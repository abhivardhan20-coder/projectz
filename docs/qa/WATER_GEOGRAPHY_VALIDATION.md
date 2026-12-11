# P03-005 water geography validation

**Result:** technical consistency verified; source parity and physical shoreline traversal remain open.

`node --test tests/hillview-water.test.mjs`: seven passed in the combined terrain/road/water run. At Z=75 m, the fixture confirms X=265 dry with zero flow, X=280 shallow between 0.2 and 1 m, X=294 deeper than 2.5 m. Wet samples use authoritative terrain and depth is mean surface minus ground. Configuration survives round trip; deterministic wave checks compare host cadence/presets. Near-water mesh and pooled spray creation/cleanup and opt-in flood conservation are covered. The [civil terrain tests](../../tests/civil-mesh.test.mjs) check grading and authored boundaries, not a bridge or shoreline route.

For exact source parity, compare the [calibrated source](../world/BLUEPRINT_CALIBRATION.md) against both the named grading line and a derived mean-level wet polygon, with distinct legends. Until registration is approved, the existing screening overlay is diagnostic only. No verified water geography defect was repaired; a live shoreline route, signed-off overlay and GPU workload remain open.
