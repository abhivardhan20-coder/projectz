# Hillview elevation and surface data

| Layer | Source and interpretation | Authority |
|---|---|---|
| West-to-east profile | [Blueprint register](CANONICAL_BLUEPRINT_REGISTER.md) and [terrain metadata](../../game/src/world/terrain-regions.mjs): west 8 m, east 0 m, estuary bed −2.8 m | Profile reference only; no notated contour map or per-cell owner-approved elevation survey was established. |
| Landform and parcel grading | [Layout grade](../../game/src/world/layout.mjs) and [civil mesh](../../game/src/world/civil-mesh.mjs); piecewise shoreline/bed, flat parcel pads, deterministic cuts and local relief | Technical runtime baseline; exact placement parity not established. |
| Civil materials | grass, woodland, asphalt, verge, sidewalk, shore and estuary bed | Face grouping; not independent gameplay physics. |
| Foundry metadata | [terrain-regions.mjs](../../game/src/world/terrain-regions.mjs), including grass and woodland palettes plus dry, dirt, gravel, embankment, mud, parking, ditch, drainage, slope and transition treatments | Regional surface profile and eligibility; not a license to invent new habitats or surface categories. |
| Ground sample | `terrainSampleAt`: height, normal/slope-dependent traversal, optional road and water queries, and vegetation weight | Runtime interface for current traversal/environment consumers. |
| Derived samples | `terrainHeightfield`: Float32 samples with explicit origin/spacing, resolution 1–256 | Derived tooling/consumer view, not a second dataset. |

Sand/rock/agriculture may appear as existing visual materials or zones; a standalone authored gameplay surface with its own harvesting/weather rules is not established here. See the [Foundry donor integration](../environment/TERRAIN_FOUNDRY_INTEGRATION.md). Separate precise elevation/shoreline changes need source evidence and explicit review.
