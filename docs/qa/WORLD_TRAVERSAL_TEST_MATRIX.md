# World traversal test matrix

| Route/test | Verified scope | Pending |
|---|---|---|
| MID (147,159) ↔ (153.9,159) m | [Native scene sweep](../../tests/hillview-traversal-foundation.test.mjs): unprepared rejects occupancy; both directions across X=150 m; endpoints and support within 0.01 m. | Continuous browser street route and visual seams. |
| WR–MR curb | [Native curb fixture](../../tests/hillview-modular-roads.test.mjs): movement and height interpolation. | All road junctions/sidewalk links. |
| A01 foyer/door | [Native fixture](../../tests/navigation.test.mjs) verifies closed vs open; previous exact Phase 02 native desktop smoke walked and saved A01. | A02–A06 and full district approach chain. |
| B01/B02 stairs/interiors | [Native fixture](../../tests/hillview-apartments.test.mjs): both core stairs; 28 apartment rooms/balconies. | Both court-to-door approaches and one unseeded browser traversal each. |
| C01 / G01 | [Extension fixture](../../tests/hillview-district-extensions.test.mjs): clinic doors and streaming persistence; farm geometry/access fixture. | Entire physical routes and approach coverage. |
| Other sites / H / I | Technical authored positions or seeded eye views are not walkthroughs. | Market public/service, workshop, utility gates, farm/woodland, estuary dry/shallow edge, all spawn cases. |

Do not add an obstruction or move a source landmark to make the matrix pass. Route failures require anchor, step, collision readiness and save-state repro evidence.
