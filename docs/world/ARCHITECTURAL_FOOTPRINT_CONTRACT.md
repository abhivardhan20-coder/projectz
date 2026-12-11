# Architectural footprint contract

Distinguish four geometries: original source roof/outline, interpreted logical parcel, actual mounted external envelope, and authoritative collision/support geometry. Compare like for like; do not substitute parcel rectangles for digitized roofs. [Native site mounting](../../game/src/world/native-sites.mjs) validates scale and fit, applies entry-derived yaw once, anchors the assembly to the graded parcel and checks mounted bounds. [District extensions](../../game/src/world/district-extensions.mjs) provide C01/G01; do not create duplicate site families.

- Preserve the original source and archived art. Validate native dimensions, pivot and yaw first; never move or distort an approved footprint to fit an asset.
- Plan and section from mounted bounds plus openings, walls, levels and stairs. Apply the same building-local conversion to geometry, door state, furnishings and collision.
- A placement is not ready for traversal until its threshold, support and collider are prepared and the route from the intended approach is physically verified.
- Stream with existing geographical site ownership; do not use render UUIDs, LOD or interior attachment to replace persistent door/container identities.

For evidence see [district parity](../qa/DISTRICT_PARITY_REPORT.md).
