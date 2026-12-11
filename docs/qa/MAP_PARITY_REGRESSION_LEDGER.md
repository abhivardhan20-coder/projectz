# Hillview map-parity regression ledger

| ID | Evidence | Current disposition |
|---|---|---|
| MAP-R01 | [Technical lock](../../tests/hillview-map-lock.test.mjs) | Guards existing scale/geometry; does not mark it raster-approved. |
| MAP-R02 | [Registration residuals](evidence/phase-03/junction-screening.csv) | Five diagnostic offsets; resolve frame/control interpretation before edits. |
| MAP-R03 | [Coordinate tests](../../tests/hillview-coordinate-contract.test.mjs) | Corners, half-open chunk ownership, existing rotations and persistence units. |
| MAP-R04 | [Civil and road](ROAD_NETWORK_PARITY_REPORT.md) | Technical graph and curb pass; exact original road source coverage open. |
| MAP-R05 | [District views](DISTRICT_VISUAL_VERIFICATION.md), [walkthrough](WORLD_WALKTHROUGH_REPORT.md) | A–I seeded visual pass; matched full-world roof-off and continuous traversal are open. |
| MAP-R06 | [Water](WATER_GEOGRAPHY_VALIDATION.md), [district envelopes](DISTRICT_PARITY_REPORT.md) | Runtime sample and parcel evidence; independent redline against calibrated source remains required. |

Keep the current baseline and historical artifacts. A lock checksum change requires explicit review of the source-guided change, not replacement of the expected digest alone.
