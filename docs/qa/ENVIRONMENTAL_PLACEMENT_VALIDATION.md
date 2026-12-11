# P03-007 environmental placement validation

[Registered technical zoning](evidence/phase-03/zoning-technical.svg) uses one world-metre projection. [Raster control points](evidence/phase-03/junction-screening.csv) remain separate screening evidence; the drawing is not owner-approved species zoning. No fixture or vegetation was replaced.

Test invocation: `node --test tests/{bamboo-r01-integration,grassland-r01-integration,woodland-r03-integration,shrubs-r02-integration,hillview-clutter-r01,hillview-traffic-r03,hillview-yard-landscape}.test.mjs` (covered in combined P03-007–009 run). Assertions cover donor identity, deterministic placement where implemented, supported grass/shrub/drain/court bounds and asset/LOD lifecycle. Still required: source-exact zoning calibration and full-world mounted corridor, doorway, spawn and slope-clearance audit. Raw fixture counts do not establish unobstructed actual movement.
