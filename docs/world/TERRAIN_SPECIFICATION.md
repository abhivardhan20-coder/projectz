# Hillview terrain specification (P03-003)

Audited against `d386089`, 2026-12-11 UTC. This preserves the technical terrain baseline; it does not certify visual parity or approve elevations absent from the source.

- **TER-01 | Extent:** 100 logical cells per side, 3 m per cell; 300 × 300 m in XZ; +Y up. Mesh boundaries include the outer vertices; runtime ownership is half-open. See the [coordinate contract](WORLD_COORDINATE_CONTRACT.md).
- **TER-02 | Shared height:** [civil-mesh.mjs](../../game/src/world/civil-mesh.mjs) supplies one triangulated height function. Its interpolant uses the same diagonal as the civil mesh and drives ground, road bases and water. Road and interior traversal may use an authored support surface rather than bare terrain; these are not competing terrain elevation fields.
- **TER-03 | Foundations:** Hold every authored parcel and road in place. The existing terrain flattens the parcel at its centre grade and transitions into adjacent ground. Report unsupported foundations, entrance steps or drainage conflicts against their own metrics; do not solve them by moving geography.
- **TER-04 | Seam and detail:** Adjacent 30 m sectors must agree on shared vertices, normals and sampled heights. [Foundry rendering](../../game/src/world/foundry-render.mjs) may reduce distant mesh detail only with compatible checked boundaries; rendering quality must not affect support or collision.
- **TER-05 | Phase limit:** Preserve local variation, material reuse and documented runoff/vegetation exclusions. Do not add major elevation features, change source-defined water or reduce gameplay resolution to offset cost.

See the [elevation and surface evidence](ELEVATION_AND_SURFACE_DATA.md) and [terrain QA](../qa/TERRAIN_VALIDATION_REPORT.md).
