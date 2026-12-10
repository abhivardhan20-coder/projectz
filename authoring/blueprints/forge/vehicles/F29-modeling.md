# F29 · Independent SUV and crew-cab pickup · R01

Look-development guides: [SUV](F29-suv-r01.png), [pickup](F29-pickup-r01.png).
Use them for proportions and surfaces, not engineering compliance. Remove any
implied badges from runtime assets. The pickup text says “front-hinged” but
its lifted hood and engine-bay inset imply a rear cowl hinge. Use a cowl hinge.
The SUV suspension callouts are references, not physics requirements.

| Asset ID | Nominal body L × W × H, m | Wheelbase, m | Tire OD, m |
|---|---:|---:|---:|
| PZ-VEH-SUV-001 | 4.68 × 1.87 × 1.73 | 2.82 | 0.73 |
| PZ-VEH-PICKUP-001 | 5.08 × 1.89 × 1.79 | 3.16 | 0.76 |

Use +Z forward and +Y up; origin at wheelbase midpoint on the ground. Nominal
body width excludes mirrors. Keep measured bounds and open-panel sweeps
separate in metadata. Share F28's indexed geometry helpers and control style.
No external model, second renderer or factory-owned frame loop.

**SUV:** Tall olive-gray silhouette, rounded high hood, dark cladding, short
roof rails, tall rear lamps and raked glass. Separate four door openings,
hood and a full-height roof-hinged rear hatch with glazing. Keep the rear
pillars separate; opening should uncover a real cargo aperture. Model a
five-seat cabin, recognizable rear bench and cargo deck. Hint at suspension
and stowage without introducing a competing inventory.

**Pickup:** Rust-red crew cab, short bed, recognizable cab–bed seam and
molded gray bumpers. Use the top-panel view to model the approximately 1.53 m
usable bed cavity, distinct inner walls, floor ribs and wheel-well boxes.
Indicate four tie-down anchors. Use a bottom-hinged tailgate that opens to
horizontal and a real cowl-hinged engine aperture. Preserve broad tall
rear sidewalls and visible head/tail lamps. Dark grille bars, gray cabin
seats, four independent door openings. No tactical flourishes or badges.

**Shared validation:** Native root, IDs, sockets, broad colliders, controls,
steering, spin, lights, LOD, update, save/restore, disposal. Preserve distinct
instance state and batch static geometry inside movable islands. Record native
browser draw/triangle counts at each tier. Verify clearance before future
parking placement; isolated rendering does not make an asset drivable.
