# F30 · reconstruction notes

Inspect the generated sheet before modeling. The tall van reads as one
continuous body with dark bumper/wear trim, blank side panels, a long sliding
track, stamped roof ribs, vertical tail lenses and inset door panels. The
compact truck has nearly vertical cab glazing, steel wheels, visible chassis
below a flat bed, a chest against the cab, drop-side rails, rear lamp trays and
yellow restraints. Infer thickness and clearances from the cutaways rather
than extracting silhouettes or trusting the illustrated scale bar. The van cutaway
shows the side aperture too far aft relative to the orthographic guide for a single
rigid leaf with a full stroke; use the opening between axles with an aft track.

Use the host Three.js namespace and procedural geometry only. Metres, +Y up,
+Z nose, ground origin between axles; left is −X. Design dimensions (excluding
mirror protrusion) are 5.30 × 1.98 × 2.65 m / 3.65 × 1.60 × 1.96 m.
Wheelbase 3.28 m / 2.24 m. Keep separate moving islands for cab hinges, a
two-stage van slide, split rear hinges, drop gates and the chest lid. Do not
put blocking solid geometry across open apertures. Distinguish visibility and
render bounds from static collider proxies; expose articulated world bounds
without allocating any host collision bodies. Use modular cargo assembly
dimensions, dry cardboard, coated shelf steel and estimated textile straps.
Validate headless geometry, state, LOD and lifecycle; check real browser and
offline fallback before marking FUNCTIONAL_QA. No placement or deployment.
