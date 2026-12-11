# Placement exclusion rules

1. Land dressing: reject an invalid world footprint, mapped roads/parcel envelope overlap, ineligible terrain and existing reservations. [Terrain dressing](../../game/src/world/hillview-terrain-dressing.mjs) pads candidates and rechecks mounted bounds.
2. Yard/site dressing: retain actual parcel and module bounds, entry clearance, courtyard paths and safe door/gate movement. Do not use an asset centre point to certify clearance. [Shrub placement](../../game/src/world/shrub-layout.mjs) and [clutter placement](../../game/src/world/clutter-layout.mjs) handle family-specific support, spacing and reservations.
3. Intentional infrastructure exceptions: only existing road fixtures mounted in approved road surfaces; benches, poles and trees do not share that exception. Grate visual position is not a path obstruction or a drain simulation.
4. Release gate: validate spawn, slope/water, crossings, service routes and all critical door sweep volume against mounted collision geometry. These checks are more extensive than current placement fixtures; do not infer full route clearance.

LOD and visibility cannot revoke an authoritative blocking collider or persistent resource identity.
