# P03-004 road network parity report

Sources: [layout](../../game/src/world/layout.mjs), [road integration](../environment/MODULAR_ROAD_INTEGRATION.md), [calibration](../world/BLUEPRINT_CALIBRATION.md).

`node --test tests/hillview-modular-roads.test.mjs tests/civil-mesh.test.mjs`: seven tests passed in the 20-test terrain/road/water invocation. Donor: 192 configurations and 36,495 seam samples. Runtime fixture: 153 connected modules, 11 junctions (4 corners), 22 sectors, 111,706 triangles, 282 static mesh draws. Port coverage and lengths are checked against all authored links. A real movement sweep crosses the rendered WR–MR curb and lands within 1 cm of expected height. These are not framerate or district traversal results.

**Map parity is open.** The [registered control points](evidence/phase-03/junction-screening.csv) compare runtime centrelines with five visible junction picks; residuals span approximately 6–17 m in an unaccepted transform. No topology change was made to pass the overlay. Matched top-down imagery, representative junction captures and door-to-path physical routes remain acceptance gates.
