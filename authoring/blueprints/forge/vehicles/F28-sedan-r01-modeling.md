# F28 · PZ-VEH-SEDAN-001 · R01 modeling brief

Visual reference: `F28-sedan-r01.png` in this directory. The sheet's top-left
"P28" is a lettering error; use F28 in all production IDs. For geometry,
the ID and dimensions here take priority over generated labels and underbody
perspective. Side-view checks: 0.92 + 2.68 + 0.95 = 4.55 m. The mirrors are
outside the nominal width. The design is fictional and unbranded.

## Metric packaging

Length 4.55 m, main body width 1.79 m, roof height 1.43 m, axle spacing 2.68 m,
tire OD 635 mm. Origin at wheelbase midpoint projected on the ground,
Y up and +Z forward. Front axle z=+1.34; rear −1.34; bumper planes +2.26 and −2.29.
Target track 1.50 m, tire section ~0.19 m, tire center y=.3175, shared wheel
local X axle. Roof occupies a short central plateau; windshield and rear glass
have distinct rake. Frame four independent side openings and actual trunk and
hood apertures. Cap non-visible surfaces without sealing openings.

## Component build

Use reviewed curving station profiles for front bumper, raised hood, taped
rockers and rear skirt, with shaped sill, wheel apertures and rolled shoulder.
Make the four glazed doors separate pivot trees. Doors carry black rub strips,
recessed handles, weather seals, panel cards and front door mirrors. Hood rotates
about a cowl pivot (~62°), trunk about a pivot below the rear glass (~55°).
Door hinges nearer each panel's leading edge, minimum visual separation at
the shut line, target ±70°. Keep glass tint subtle enough to expose the two
front seats, rear bench, center shifter and left-hand wheel. Passenger compartment
needs front and rear seat belt shapes, instrument cluster surface, foot pedals,
rear shelf, dashboard and engine/firewall split. Trunk has a true cargo cavity.
Underbody needs chassis members, sump/exhaust and a silencer; wheel modules
show black rubber shoulder grooves, alloy face and brake disc behind spokes.
Exterior charcoal lower grilles, satin slate-blue paint, neutral black trim,
translucent-ish lamp covers with distinct reflector/emitter colors, and slightly
worn fabric. Do not generate any branded logo.

Use native indexed `BufferGeometry` with named parts. Surface normals and UVs
must be finite; prefer shared materials and reusable wheel/trim geometry.
Retain moving assemblies and silhouette across three LODs where possible,
omit interior minutiae and wheel tread first. Do not rely on runtime GLB,
viewer globals, a second renderer or a frame loop in the factory.

## Factory and motion

Export `createSedan(THREE, config?)`. Return root/group, frozen identity and
dimensions, seated/cargo/camera/wheel sockets, broad colliders, stable action
names, `setActuator`, `setSteering`, `setWheelSpeed`, light/indicator and
wiper state, LOD, conditions, `update`, serialize/restore, and dispose. Define
explicit visual-only steering and wheel motion; no dynamics or road placement
without reconciling vehicle gameplay and the approved map. Serialize unitless
normalized lid/door targets and condition flags, validate before mutating state.
Free owned geometry/materials without touching other live instances.

## Verification

Reference horizontal sheets: compare front, rear, side, top and three-quarter
views against the source. Check actual buffers, actual apertures at full door
and hood/trunk angles, ground/axle spacing, independent state for two instances,
condition changes, LOD counts, normals/UVs, steering vs wheel spin, lamp and
wiper behavior, repeated disposal. Viewer supports orbit/zoom, angle presets,
control/LOD/collision toggles, dimensions, geometry statistics and capture.
Do not call the model a drivable car without a verified game integration.
